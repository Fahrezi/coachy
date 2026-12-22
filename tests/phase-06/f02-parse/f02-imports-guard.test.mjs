/**
 * F02 guard — the import graph of the parse modules (AC-F02-11, REQ-F02-10).
 *
 * Contract under test: the parsers may import only
 * - their own siblings (`./limits`, `./errors`, …) — `parse/**` is a closed module,
 * - the F01 import types (`../types`),
 * - `@coach/shared` (the `ActivityLap` type and its schema),
 * - `zod` (REQ-F02-2: the output schema),
 * - `fit-file-parser` in `fit.ts` only and `fast-xml-parser` in `gpx.ts`/`tcx.ts` only
 *   (DR-74 §A items 1-2).
 *
 * Everything else — React, the storage package, Dexie, a Node builtin, a test library — breaks the
 * "runs unchanged in a worker and in node" requirement and is refused here.
 *
 * Run: node --test tests/phase-06/f02-parse/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { REPO_ROOT, readText } from '../../f01/lib.mjs';

const PARSE_DIR = join(REPO_ROOT, 'apps', 'web', 'src', 'import', 'parse');

const REQUIRED_MODULES = [
  'limits.ts',
  'errors.ts',
  'schema.ts',
  'normalize.ts',
  'fit.ts',
  'gpx.ts',
  'tcx.ts',
  'index.ts',
];

/** Packages a parse module may import at all. */
const ALLOWED_PACKAGES = new Set(['@coach/shared', 'zod', 'fit-file-parser', 'fast-xml-parser']);

/** The one sibling directory a parse module may reach (the F01 draft types). */
const ALLOWED_PARENT_IMPORTS = new Set(['../types', '../types.ts', '../types.js']);

/** A sibling module inside `parse/`, with or without an explicit extension. */
const SIBLING_IMPORT = /^\.\/[A-Za-z0-9_-]+(?:\.(?:ts|js))?$/;

/** Which module may import which library (DR-74 §A items 1-2). */
const LIBRARY_OWNERS = {
  'fit-file-parser': ['fit.ts'],
  'fast-xml-parser': ['gpx.ts', 'tcx.ts'],
};

/** Explicitly refused specifiers, with the reason a reader needs. */
const FORBIDDEN = [
  ['react', 'no UI dependency in a pure parser'],
  ['react-dom', 'no UI dependency in a pure parser'],
  ['@coach/storage', 'the parser never touches storage (F01 owns the write path)'],
  ['@coach/planner', 'packages stay separate'],
  ['dexie', 'no browser database in a pure parser'],
  ['vitest', 'no test library in production code'],
  ['node:', 'no Node builtin inside the browser app'],
];

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

function sourceOf(moduleName) {
  const path = join(PARSE_DIR, moduleName);
  return existsSync(path) ? stripComments(readText(path)) : '';
}

/** The three import spellings TS/ESM allows here: `from 'x'`, `import 'x'`, `import('x')`. */
const SPECIFIER_PATTERNS = [
  /\bfrom\s+['"]([^'"]+)['"]/gu,
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/gu,
  /\bimport\s+['"]([^'"]+)['"]/gu,
];

/** Every module specifier in `source`, de-duplicated and sorted. */
function specifiersOf(source) {
  const found = new Set();

  for (const pattern of SPECIFIER_PATTERNS) {
    pattern.lastIndex = 0;
    let match = pattern.exec(source);
    while (match !== null) {
      found.add(match[1]);
      match = pattern.exec(source);
    }
  }

  return [...found].sort();
}

describe('AC-F02-11 — the parse import graph', () => {
  it('extracts specifiers from every import spelling (detector bite control)', () => {
    const sample = [
      "import { z } from 'zod';",
      "import type { ActivityLap } from '@coach/shared';",
      "import './sibling';",
      "const lazy = await import('../types');",
    ].join('\n');

    assert.deepEqual(specifiersOf(sample), ['../types', './sibling', '@coach/shared', 'zod']);
  });

  it('imports only siblings, ../types, @coach/shared, zod and the two approved libraries', () => {
    for (const moduleName of REQUIRED_MODULES) {
      const source = sourceOf(moduleName);
      assert.notEqual(source, '', `apps/web/src/import/parse/${moduleName} must exist`);

      for (const specifier of specifiersOf(source)) {
        const allowed =
          SIBLING_IMPORT.test(specifier) ||
          ALLOWED_PARENT_IMPORTS.has(specifier) ||
          ALLOWED_PACKAGES.has(specifier);

        assert.equal(
          allowed,
          true,
          `apps/web/src/import/parse/${moduleName} imports "${specifier}", which is outside the ` +
            'F02 import allowlist (card §Interface Contract / DR-74 §A)',
        );

        for (const [forbidden, reason] of FORBIDDEN) {
          assert.equal(
            specifier.startsWith(forbidden),
            false,
            `apps/web/src/import/parse/${moduleName} imports "${specifier}": ${reason}`,
          );
        }
      }
    }
  });

  it('imports each parser library only from the module that owns it', () => {
    for (const [library, owners] of Object.entries(LIBRARY_OWNERS)) {
      for (const moduleName of REQUIRED_MODULES) {
        const specifiers = specifiersOf(sourceOf(moduleName));
        if (!specifiers.includes(library)) {
          continue;
        }

        assert.equal(
          owners.includes(moduleName),
          true,
          `apps/web/src/import/parse/${moduleName} must not import ${library}; ` +
            `only ${owners.join(' / ')} may (DR-74 §A)`,
        );
      }
    }

    // Positive pin: the owners really do reach their library (or the one shared reader), so the
    // check above cannot pass on a tree where nobody parses anything. `gpx.ts` owns the single
    // configuration and `tcx.ts` imports it, which DR-74 §A item 2 allows: one reader, no drift.
    assert.equal(
      specifiersOf(sourceOf('fit.ts')).includes('fit-file-parser'),
      true,
      'apps/web/src/import/parse/fit.ts must import fit-file-parser',
    );
    assert.equal(
      specifiersOf(sourceOf('gpx.ts')).includes('fast-xml-parser'),
      true,
      'apps/web/src/import/parse/gpx.ts must import fast-xml-parser',
    );
    assert.equal(
      specifiersOf(sourceOf('tcx.ts')).some(
        (specifier) => specifier === 'fast-xml-parser' || specifier === './gpx',
      ),
      true,
      'apps/web/src/import/parse/tcx.ts must read XML through fast-xml-parser or the shared reader',
    );
  });

  it('never imports a test file, a fixture, a JSON blob or a URL', () => {
    for (const moduleName of REQUIRED_MODULES) {
      for (const specifier of specifiersOf(sourceOf(moduleName))) {
        assert.doesNotMatch(
          specifier,
          /(?:\.test|\.spec|fixture|fixtures|\.json$|^https?:)/u,
          `apps/web/src/import/parse/${moduleName} imports "${specifier}": production code may not ` +
            'depend on a test file, a fixture, a JSON blob or a URL',
        );
      }
    }
  });
});
