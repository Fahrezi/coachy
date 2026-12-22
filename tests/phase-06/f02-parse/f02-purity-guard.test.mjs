/**
 * F02 guard — purity of the parse modules (AC-F02-11, REQ-F02-10).
 *
 * Contract under test (REQ-F02-10): the parse modules are pure and DOM-free — no `DOMParser`, no
 * `document`/`window`, no `fetch`/XHR/WebSocket, no `Worker`, no `console.`, no clock read, no
 * randomness, no timers, no module state — so they run unchanged in a worker and in `node`.
 * AGENTS adds: no health data in logs, no `any`, ESM only, and no Node builtin smuggled into the app.
 *
 * Positive pins keep the guard honest: the FIT library is used by `fit.ts`, the XML library by
 * `gpx.ts`/`tcx.ts` (DR-74 §A), and the DOCTYPE/ENTITY refusal really exists somewhere in `parse/`
 * (REQ-F02-4) — a guard that only forbade tokens could pass on an empty implementation.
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

/** Remove `//` and block comments so a pin can never match documentation. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

function sourceOf(moduleName) {
  const path = join(PARSE_DIR, moduleName);
  return existsSync(path) ? stripComments(readText(path)) : '';
}

/** Every existing module as `[name, source]`. */
function sources() {
  return REQUIRED_MODULES.map((moduleName) => [moduleName, sourceOf(moduleName)]).filter(
    ([, source]) => source !== '',
  );
}

/** Forbidden constructs with the requirement they would break. */
const FORBIDDEN = [
  ['DOMParser', 'no DOM parser in a worker (DR-74 §A, REQ-F02-10)'],
  ['fetch(', 'no network call (AGENTS)'],
  ['XMLHttpRequest', 'no network call (AGENTS)'],
  ['WebSocket', 'no network call (AGENTS)'],
  ['sendBeacon', 'no network call (AGENTS)'],
  ['new Worker(', 'the worker boundary is F03, not the pure parser'],
  ['postMessage(', 'the worker boundary is F03, not the pure parser'],
  ['console.', 'no logging of health data (AGENTS)'],
  ['Date.now(', 'no clock read; the instant comes from the file (REQ-F02-10)'],
  ['performance.now(', 'no clock read (REQ-F02-10)'],
  ['Math.random(', 'no unseeded randomness (AGENTS)'],
  ['setTimeout(', 'no timers in a pure module'],
  ['setInterval(', 'no timers in a pure module'],
  ['localStorage', 'no browser storage in a pure module'],
  ['sessionStorage', 'no browser storage in a pure module'],
  ['indexedDB', 'no browser storage in a pure module'],
  ['innerHTML', 'free text is rendered as text, never as markup (AGENTS)'],
  ['eval(', 'no dynamic code'],
  ['new Function(', 'no dynamic code'],
  ['require(', 'ESM only'],
  ['process.env', 'no environment read in a pure module'],
];

/** Whole-word DOM globals: a substring match would trip on ordinary words. */
const FORBIDDEN_WORDS = [
  [/\bdocument\b/, 'no DOM (REQ-F02-10)'],
  [/\bwindow\b/, 'no DOM (REQ-F02-10)'],
  [/\bnavigator\b/, 'no browser API (REQ-F02-10)'],
];

/**
 * A Node builtin imported by specifier. A bare `node:` substring is *not* a valid signal: a
 * TypeScript parameter annotation (`node: XmlNode`) contains it too.
 */
const NODE_BUILTIN_IMPORT =
  /\bfrom\s+['"]node:[^'"]*['"]|\bimport\s*\(\s*['"]node:[^'"]*['"]\s*\)|\bimport\s+['"]node:[^'"]*['"]/u;

describe('AC-F02-11 — the parse modules are pure', () => {
  it('contains no DOM, network, worker, logging, clock, randomness or timer API', () => {
    for (const [moduleName, source] of sources()) {
      for (const [token, reason] of FORBIDDEN) {
        assert.equal(
          source.includes(token),
          false,
          `apps/web/src/import/parse/${moduleName} must not contain "${token}": ${reason}`,
        );
      }

      for (const [pattern, reason] of FORBIDDEN_WORDS) {
        assert.doesNotMatch(
          source,
          pattern,
          `apps/web/src/import/parse/${moduleName} must not use ${pattern}: ${reason}`,
        );
      }

      assert.doesNotMatch(
        source,
        NODE_BUILTIN_IMPORT,
        `apps/web/src/import/parse/${moduleName} must not import a Node builtin: the app and the ` +
          'worker have no `node:` modules (REQ-F02-10)',
      );
    }
  });

  it('reads no clock, not even an empty new Date()', () => {
    for (const [moduleName, source] of sources()) {
      assert.doesNotMatch(
        source,
        /new\s+Date\s*\(\s*\)/,
        `apps/web/src/import/parse/${moduleName} must not read the current time`,
      );
      assert.doesNotMatch(
        source,
        /Intl\.DateTimeFormat/,
        `apps/web/src/import/parse/${moduleName} must not format in a local timezone`,
      );
    }
  });

  it('keeps no module state and declares no top-level mutable binding', () => {
    for (const [moduleName, source] of sources()) {
      for (const line of source.split('\n')) {
        assert.doesNotMatch(
          line,
          /^(?:export\s+)?(?:let|var)\s+[A-Za-z_$]/,
          `apps/web/src/import/parse/${moduleName} must not declare module-level mutable state: ${line.trim()}`,
        );
      }
    }
  });

  it('uses no any', () => {
    for (const [moduleName, source] of sources()) {
      assert.equal(
        /(?::\s*any\b|\bas\s+any\b|<any>|\bany\[\])/.test(source),
        false,
        `apps/web/src/import/parse/${moduleName} must not use any (AGENTS: TypeScript strict)`,
      );
    }
  });
});

describe('AC-F02-11 — the positive pins', () => {
  it('uses fit-file-parser in fit.ts and reaches fast-xml-parser only from the XML reader', () => {
    for (const moduleName of ['fit.ts', 'gpx.ts', 'tcx.ts']) {
      const source = sourceOf(moduleName);
      assert.notEqual(source, '', `apps/web/src/import/parse/${moduleName} must exist`);
    }

    assert.match(
      sourceOf('fit.ts'),
      /from\s+['"]fit-file-parser['"]/u,
      'fit.ts uses fit-file-parser',
    );
    assert.match(
      sourceOf('gpx.ts'),
      /from\s+['"]fast-xml-parser['"]/u,
      'gpx.ts owns the one shared XML reader (DR-74 §A item 2)',
    );
    // TCX reads through that shared reader instead of a second configuration: either it imports the
    // library directly or it imports the reader from `./gpx`. One reader, one guard, no drift.
    assert.match(
      sourceOf('tcx.ts'),
      /from\s+['"](?:fast-xml-parser|\.\/gpx)['"]/u,
      'tcx.ts must read XML through fast-xml-parser or the shared reader in gpx.ts',
    );

    for (const [moduleName, source] of sources()) {
      if (moduleName !== 'fit.ts') {
        assert.doesNotMatch(
          source,
          /fit-file-parser/,
          `${moduleName} must not import the FIT library (DR-74 §A item 1)`,
        );
      }
      if (moduleName !== 'gpx.ts' && moduleName !== 'tcx.ts') {
        assert.doesNotMatch(
          source,
          /fast-xml-parser/,
          `${moduleName} must not import the XML library (DR-74 §A item 2)`,
        );
      }
    }
  });

  it('refuses DOCTYPE/ENTITY before parsing, with the refusal written in parse/', () => {
    // The refusal is a case-insensitive declaration test in one of the parse modules, so
    // `<!DOCtype` and `<!ENTITY` are both refused before the parser sees the text (REQ-F02-4).
    const declarationGuards = sources().filter(([, source]) =>
      /\/[^\n]*DOCTYPE[^\n]*ENTITY[^\n]*\/[a-z]*i[a-z]*;/.test(source),
    );

    assert.equal(
      declarationGuards.length > 0,
      true,
      'a parse module must refuse <!DOCTYPE/<!ENTITY with a case-insensitive declaration check ' +
        '(REQ-F02-4)',
    );

    // The guard only proves the check exists in `parse/`; that it is case-insensitive and that it
    // runs before the parser is pinned behaviourally by the corrupt suite (`<!doctype`, `<!EnTiTy`),
    // which is the assertion that cannot rot when the spelling changes.
    const aggregate = sources()
      .map(([, source]) => source)
      .join('\n');
    assert.match(aggregate, /htmlEntities\s*:\s*false/, 'the XML reader must disable htmlEntities');
    assert.match(
      aggregate,
      /processEntities\s*:\s*false/,
      'the XML reader must not process entities',
    );
    assert.match(
      aggregate,
      /removeNSPrefix\s*:\s*true/,
      'the XML reader must strip namespace prefixes',
    );
    assert.match(aggregate, /ignoreAttributes\s*:\s*false/, 'the XML reader must keep attributes');
    assert.match(
      aggregate,
      /parseTagValue\s*:\s*false/,
      'the XML reader must not coerce tag values',
    );
  });
});
