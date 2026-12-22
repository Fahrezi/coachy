/**
 * F01 — source scans for the new modules (AC-F01-10; REQ-F01-3, REQ-F01-5, REQ-F01-8,
 * AGENTS privacy + untrusted-text rules).
 *
 * Contract under test:
 * - `crypto.subtle` has exactly one call site in `apps/web/src`: `import/duplicates.ts`
 *   (REQ-F01-5); `sha256Hex`/`findDuplicate` never touch the network.
 * - The F01 modules contain no network sink, no HTML sink, no `any`, no `require()`
 *   and no `console.` (no health data in logs).
 * - The pure import modules read no clock and no randomness (REQ-F01-3: `nowMs` and
 *   the byte source are parameters) and reach no browser storage API; storage access
 *   belongs to the `StorageAdapter` the store is given (REQ-F01-7).
 * - `storage/localDb.ts` is the one module allowed to build the real adapter and to
 *   read the clock for it (REQ-F01-8), and it must do so inside
 *   `createBrowserActivityStore`, never at module import time.
 *
 * Comments are stripped before scanning so a doc comment cannot trip a pin, and every
 * pin is positively re-checked so no allowance can decay into an unused hole.
 *
 * Run: node --test tests/phase-06/f01-activity-write-path/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { REPO_ROOT, readText } from '../../f01/lib.mjs';

const WEB_SRC = join(REPO_ROOT, 'apps', 'web', 'src');

/** The F01 import modules (REQ-F01-1..7). */
const IMPORT_MODULES = ['import/activity.ts', 'import/activityStore.ts', 'import/duplicates.ts'];

/** The draft schema lives in `types.ts`, or in `schema.ts` when the card's split is used. */
const DRAFT_MODULE_CANDIDATES = ['import/types.ts', 'import/schema.ts'];

/** The one module allowed to construct the browser store (REQ-F01-8). */
const BROWSER_STORE_MODULE = 'storage/localDb.ts';

/** Every F01 module that must exist. */
const REQUIRED_MODULES = [...IMPORT_MODULES, BROWSER_STORE_MODULE];

/** Forbidden in every F01 module: network sinks, HTML sinks, logging, dynamic code. */
const FORBIDDEN_EVERYWHERE = [
  ['console.', 'no logging of activity data (AGENTS)'],
  ['fetch(', 'no network call'],
  ['XMLHttpRequest', 'no network call'],
  ['WebSocket', 'no network call'],
  ['sendBeacon', 'no network call'],
  ['https://', 'no network endpoint'],
  ['http://', 'no network endpoint'],
  ['dangerouslySetInnerHTML', 'free text is rendered as text, never as markup'],
  ['innerHTML', 'free text is rendered as text, never as markup'],
  ['eval(', 'no dynamic code'],
  ['new Function(', 'no dynamic code'],
  ['require(', 'ESM only'],
];

/** Forbidden in the pure import modules (the browser store module is the exception). */
const FORBIDDEN_IN_IMPORT_MODULES = [
  ['Date.now(', 'the clock is injected (REQ-F01-3)'],
  ['new Date(', 'the clock is injected (REQ-F01-3)'],
  ['performance.now(', 'the clock is injected (REQ-F01-3)'],
  ['Math.random(', 'the byte source is injected (REQ-F01-3)'],
  ['localStorage', 'storage goes through the StorageAdapter (REQ-F01-7)'],
  ['sessionStorage', 'storage goes through the StorageAdapter (REQ-F01-7)'],
  ['indexedDB', 'storage goes through the StorageAdapter (REQ-F01-7)'],
  ['new Worker(', 'no worker in F01 (the worker boundary is F03)'],
];

/** Remove `//` and block comments so a pin can never match documentation. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

/** Every `.ts`/`.tsx` file under `dir`, relative, excluding colocated tests. */
function listModules(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      return listModules(join(dir, entry.name), relativePath);
    }

    const isSource = /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name);
    return isSource ? [relativePath] : [];
  });
}

/** The de-commented source of one `apps/web/src` file. */
function sourceOf(relativePath) {
  return stripComments(readText(join(WEB_SRC, relativePath)));
}

describe('AC-F01-10 — the F01 modules exist', () => {
  it('ships the four contracted modules plus the draft schema module', () => {
    for (const module of REQUIRED_MODULES) {
      assert.equal(
        existsSync(join(WEB_SRC, module)),
        true,
        `missing module apps/web/src/${module}`,
      );
    }

    const draftModule = DRAFT_MODULE_CANDIDATES.find((candidate) =>
      existsSync(join(WEB_SRC, candidate)),
    );
    assert.ok(
      draftModule,
      `expected one of ${DRAFT_MODULE_CANDIDATES.join(' / ')} (card §Interface Contract)`,
    );
    assert.match(
      sourceOf(draftModule),
      /activityDraftSchema/,
      `${draftModule} must export activityDraftSchema`,
    );
    assert.match(
      sourceOf(draftModule),
      /ActivityDraftError/,
      `${draftModule} must export ActivityDraftError`,
    );

    assert.match(sourceOf('import/activity.ts'), /buildActivityRecord/);
    assert.match(sourceOf('import/activity.ts'), /createActivityId/);
    assert.match(sourceOf('import/activity.ts'), /deriveLocalDate/);
    assert.match(sourceOf('import/duplicates.ts'), /findDuplicate/);
    assert.match(sourceOf('import/duplicates.ts'), /sha256Hex/);
    assert.match(sourceOf('import/duplicates.ts'), /DUPLICATE_START_TOLERANCE_S/);
    assert.match(sourceOf('import/activityStore.ts'), /createActivityStore/);
    assert.match(sourceOf(BROWSER_STORE_MODULE), /createBrowserActivityStore/);
  });
});

describe('AC-F01-10 — no network, no HTML sink, no logging, no any', () => {
  it('keeps every F01 module free of forbidden sinks and of any', () => {
    const modules = [...REQUIRED_MODULES, ...DRAFT_MODULE_CANDIDATES].filter((module) =>
      existsSync(join(WEB_SRC, module)),
    );

    for (const module of modules) {
      const source = sourceOf(module);

      for (const [token, reason] of FORBIDDEN_EVERYWHERE) {
        assert.equal(
          source.includes(token),
          false,
          `apps/web/src/${module} must not contain "${token}": ${reason}`,
        );
      }

      // No `any`: not as a type annotation, not as a cast, not as a generic or array.
      assert.equal(
        /(?::\s*any\b|\bas\s+any\b|<any>|\bany\[\])/.test(source),
        false,
        `apps/web/src/${module} must not use any (AGENTS: TypeScript strict)`,
      );
    }
  });

  it('keeps the pure import modules free of clock, randomness, browser storage and workers', () => {
    for (const module of IMPORT_MODULES) {
      const source = sourceOf(module);

      for (const [token, reason] of FORBIDDEN_IN_IMPORT_MODULES) {
        assert.equal(
          source.includes(token),
          false,
          `apps/web/src/${module} must not contain "${token}": ${reason}`,
        );
      }
    }

    // Positive pin (bite control): the browser store module *does* build the real
    // adapter, so the import-module allowance above cannot hide a missing wiring.
    const browserStore = sourceOf(BROWSER_STORE_MODULE);
    assert.match(browserStore, /createLocalAdapter/, 'localDb.ts must build the LocalAdapter');
    assert.match(
      browserStore,
      /createBrowserActivityStore/,
      'localDb.ts must export createBrowserActivityStore',
    );

    // …and it must construct the adapter inside the factory, not at import time:
    // a top-level call would run on every module load (REQ-F01-8).
    const topLevelCalls = browserStore
      .split('\n')
      .filter((line) => /^(?:const|let|var|export const|export let)\b/.test(line))
      .filter((line) => /createLocalAdapter\s*\(/.test(line));
    assert.deepEqual(
      topLevelCalls,
      [],
      `apps/web/src/${BROWSER_STORE_MODULE} must not build the adapter at module import time`,
    );
  });
});

/**
 * The WebCrypto surface, however a module reaches it: `crypto.subtle`,
 * `crypto?.subtle`, `globalThis.crypto`, or an already-aliased
 * `subtle.digest(…)`. A plain `crypto.subtle` substring match is not enough in
 * either direction — it misses the optional-chained/aliased form
 * (`const subtle = globalThis.crypto?.subtle`) and it can match an error message
 * instead of a call, so the pin is expressed as the whole surface.
 */
const WEB_CRYPTO_PATTERN =
  /(?:\bcrypto\s*(?:\?\.|\.)\s*subtle\b|\bglobalThis\s*\.\s*crypto\b|\bsubtle\s*(?:\?\.|\.)\s*digest\b)/;

describe('AC-F01-10 — crypto.subtle has exactly one call site', () => {
  it('is reached only from import/duplicates.ts and nowhere else in apps/web/src', () => {
    const callSites = listModules(WEB_SRC)
      .filter((module) => WEB_CRYPTO_PATTERN.test(sourceOf(module)))
      .sort();

    assert.deepEqual(callSites, ['import/duplicates.ts'], 'WebCrypto call sites in apps/web/src');

    // Bite control: the detector really fires on the optional-chained/aliased form
    // the implementation uses, and stays quiet on a mere `crypto` identifier, so
    // the exact-set assertion above cannot pass by decay.
    assert.match(
      'const subtle = globalThis.crypto?.subtle; await subtle.digest("SHA-256", bytes);',
      WEB_CRYPTO_PATTERN,
    );
    assert.match('await crypto.subtle.digest("SHA-256", bytes);', WEB_CRYPTO_PATTERN);
    assert.doesNotMatch('const crypto = 1; const subtle = 2;', WEB_CRYPTO_PATTERN);

    // Positive pin: the one allowed site really hashes with SHA-256 (the algorithm
    // is pinned, not the receiver spelling) and builds the hex digest byte-wise.
    const duplicates = sourceOf('import/duplicates.ts');
    assert.match(duplicates, /\.digest\s*\(\s*['"]SHA-256['"]\s*,/);
    assert.match(duplicates, /toString\(16\)/);

    // No third-party hashing library and no node builtin smuggled into the app.
    for (const module of [
      'import/duplicates.ts',
      'import/activity.ts',
      'import/activityStore.ts',
    ]) {
      const source = sourceOf(module);
      for (const specifier of ['node:crypto', 'crypto-js', 'sha256', 'object-hash']) {
        for (const quote of ["'", '"']) {
          assert.equal(
            source.includes(`${quote}${specifier}${quote}`),
            false,
            `apps/web/src/${module} must not import ${specifier}`,
          );
        }
      }
    }
  });
});
