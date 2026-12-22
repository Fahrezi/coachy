/**
 * F02 guard — module inventory and exported contract surface (AC-F02-11, card §Allowed Files).
 *
 * Contract under test:
 * - `apps/web/src/import/parse/` ships exactly the eight modules the card lists, and nothing else:
 *   no `.tsx`, no worker adapter, no UI component (the worker boundary and the UI are F03).
 * - `index.ts` is the public surface and reaches every sibling module.
 * - The aggregate of the modules exports the documented names: `MAX_IMPORT_BYTES`, `MAX_LAPS`,
 *   `ImportError` (extends `Error` and carries `code`), `parsedActivitySchema`, `detectFormat`,
 *   `parseActivityFile`, plus the `ImportFormat` / `ParsedActivity` types.
 * - `ImportError.code` is exactly the four documented values (REQ-F02-9, DR-75 item 11).
 *
 * Comments are stripped before scanning so documentation can never satisfy a pin. Every pin is
 * positive: a deleted export fails here even though the TypeScript suites would also notice.
 *
 * Run: node --test tests/phase-06/f02-parse/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { REPO_ROOT, readText } from '../../f01/lib.mjs';

const PARSE_DIR = join(REPO_ROOT, 'apps', 'web', 'src', 'import', 'parse');

/** The eight modules the card allows, in the card's order. */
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

/** The four documented `ImportError` codes (REQ-F02-9, DR-75 item 11). */
const ERROR_CODES = ['too-large', 'unsupported-format', 'corrupt', 'no-records'];

/** Documentation and test files are not production modules. */
const IGNORED_FILE = /(?:\.test\.tsx?|\.spec\.tsx?)$/;

/** Remove `//` and block comments so a pin can never match documentation. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

/** Every module file that exists, relative to `parse/`. */
function listModules() {
  if (!existsSync(PARSE_DIR)) {
    return [];
  }

  return readdirSync(PARSE_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name);
}

/** The de-commented source of one module, or `''` when the module is missing. */
function sourceOf(moduleName) {
  const path = join(PARSE_DIR, moduleName);
  return existsSync(path) ? stripComments(readText(path)) : '';
}

/** Every de-commented module source, keyed by file name. */
function allSources() {
  return REQUIRED_MODULES.map((moduleName) => [moduleName, sourceOf(moduleName)]);
}

describe('AC-F02-11 — the parse module inventory', () => {
  it('ships the eight contracted modules', () => {
    for (const moduleName of REQUIRED_MODULES) {
      assert.equal(
        existsSync(join(PARSE_DIR, moduleName)),
        true,
        `missing module apps/web/src/import/parse/${moduleName}`,
      );
    }
  });

  it('ships no extra module, no .tsx file, no worker adapter and no UI in parse/', () => {
    const modules = listModules().filter(
      (name) => name.endsWith('.ts') && !IGNORED_FILE.test(name),
    );

    assert.deepEqual(
      [...modules].sort(),
      [...REQUIRED_MODULES].sort(),
      'apps/web/src/import/parse must contain exactly the eight allowed modules',
    );

    const uiOrWorker = listModules().filter(
      (name) => /\.tsx$/.test(name) || /worker|component|panel|form/i.test(name),
    );

    assert.deepEqual(uiOrWorker, [], 'parse/ must stay DOM-free, worker-free and UI-free (F03)');
  });

  it('index.ts is the public surface and reaches every module the contract exposes', () => {
    const index = sourceOf('index.ts');

    // The contract surface (`limits`, `errors`, `schema`) is re-exported and the three parsers are
    // reached through `index.ts`. `normalize.ts` is internal, so it is pinned where it belongs: it
    // is imported by the format modules that use its rounding/split helpers.
    for (const moduleName of ['limits', 'errors', 'schema', 'fit', 'gpx', 'tcx']) {
      assert.match(
        index,
        new RegExp(`['"]\\./${moduleName}(?:\\.ts)?['"]`),
        `index.ts must reach ./${moduleName}`,
      );
    }

    const normalizeUsers = REQUIRED_MODULES.filter(
      (moduleName) =>
        moduleName !== 'normalize.ts' &&
        new RegExp(`['"]\\./normalize(?:\\.ts)?['"]`).test(sourceOf(moduleName)),
    );

    assert.notEqual(
      normalizeUsers.length,
      0,
      'normalize.ts must be used by at least one parse module (rounding, splits, instants)',
    );
  });

  it('exports every documented name, with ImportError extending Error and carrying code', () => {
    const sources = allSources();
    const aggregate = sources.map(([, source]) => source).join('\n');

    const exportLine = (name) => {
      const lines = aggregate.split('\n').filter((line) => /^\s*export\b/.test(line));
      return lines.some((line) => new RegExp(`\\b${name}\\b`).test(line));
    };

    for (const name of [
      'MAX_IMPORT_BYTES',
      'MAX_LAPS',
      'ImportError',
      'parsedActivitySchema',
      'detectFormat',
      'parseActivityFile',
      'ImportFormat',
      'ParsedActivity',
    ]) {
      assert.equal(exportLine(name), true, `no module exports ${name} (card §Interface Contract)`);
    }

    assert.match(aggregate, /class\s+ImportError\s+extends\s+Error/, 'ImportError extends Error');
    assert.match(aggregate, /readonly\s+code|code\s*:/, 'ImportError must expose `code`');

    const errorsModule = sources.find(([moduleName]) => moduleName === 'errors.ts')?.[1] ?? '';
    assert.notEqual(errorsModule, '', 'errors.ts must exist and hold the ImportError class');

    for (const code of ERROR_CODES) {
      assert.match(
        errorsModule,
        new RegExp(`['"\`]${code}['"\`]`),
        `errors.ts must declare the documented code "${code}"`,
      );
    }
  });

  it('pins the limits as literals, not as values read from the environment', () => {
    const aggregate = allSources()
      .map(([, source]) => source)
      .join('\n');

    assert.match(
      aggregate,
      /MAX_IMPORT_BYTES\s*(?::[^=]+)?=\s*(?:10\s*\*\s*1024\s*\*\s*1024|10_485_760|10485760)\b/,
      'MAX_IMPORT_BYTES must be the literal 10 * 1024 * 1024 (REQ-F02-2)',
    );
    assert.match(aggregate, /MAX_LAPS\s*(?::[^=]+)?=\s*500\b/, 'MAX_LAPS must be the literal 500');
    assert.doesNotMatch(
      aggregate,
      /process\.env/,
      'the limits must never come from the environment',
    );
  });
});
