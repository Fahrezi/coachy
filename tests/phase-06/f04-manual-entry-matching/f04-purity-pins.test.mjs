/**
 * F04 — purity and wiring pins for matching, manual entry and the summary (REQ-F04-1, REQ-F04-5,
 * REQ-F04-6, REQ-F04-9, REQ-F04-10; AC-F04-10, AC-F04-12).
 *
 * The runtime suites prove what these modules *do*; these pins prove what they are allowed to
 * *contain*, because three card rules are invisible at runtime:
 * - `matchActivities` is pure (REQ-F04-5): no clock, no randomness, no I/O, no DOM, no mutation
 *   of its inputs;
 * - the components build none of their own infrastructure (REQ-F04-1/10): the injected
 *   `ImportServices` is the only seam, exactly as DR-74 §C designed it;
 * - the form validates with the shared draft schema and reports field errors in an alert
 *   region (REQ-F04-1), so a failure is visible to the user and to assistive tech.
 *
 * Comments are stripped first, so a doc comment may name a forbidden API.
 *
 * Run: node --test --test-concurrency=1 tests/phase-06/f04-manual-entry-matching/*.test.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');

const F04_MODULES = ['import/match.ts', 'import/ManualEntryForm.tsx', 'import/MatchSummary.tsx'];

/** Clock and randomness reads that must be injected instead (a `now`/`today` is a parameter). */
const CLOCK_TOKENS = ['Date.now(', 'new Date(', 'new Date()', 'performance.now(', 'Math.random('];

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

function strippedSource(relativePath) {
  return stripComments(readFileSync(path.join(webSrc, relativePath), 'utf8'));
}

describe('REQ-F04-5 — match.ts is a pure module', () => {
  it('reads no clock, no randomness, no DOM and no I/O', () => {
    const match = strippedSource('import/match.ts');

    for (const token of [
      ...CLOCK_TOKENS,
      'document.',
      'window.',
      'localStorage',
      'indexedDB',
      'fetch(',
      'console.',
      'process.',
      'node:',
      '@coach/storage',
      'dexie',
    ]) {
      assert.equal(
        match.includes(token),
        false,
        `match.ts must not contain "${token}" (REQ-F04-5)`,
      );
    }

    // No UI framework and no adapter in the pure matcher: `match.ts` is data in, data out.
    assert.equal(/from\s+['"]react/.test(match), false, 'match.ts must not import React');

    // Synchronous and pure: nothing is awaited and no promise is created.
    assert.equal(/\bawait\b/.test(match), false, 'matchActivities must be synchronous');
    assert.equal(/\bPromise\b/.test(match), false, 'match.ts must create no promise');

    // Bite control: the clock detector really fires on the token it forbids.
    assert.equal(
      CLOCK_TOKENS.some((token) => 'const now = Date.now();'.includes(token)),
      true,
    );
    assert.equal(
      CLOCK_TOKENS.some((token) => 'const today = input.today;'.includes(token)),
      false,
    );
  });

  it('does not sort or reverse its own inputs in place (AC-F04-10: inputs unmutated)', () => {
    const match = strippedSource('import/match.ts');

    for (const pattern of [
      /activities\s*\.\s*sort\s*\(/,
      /activities\s*\.\s*reverse\s*\(/,
      /plan\.weeks\s*\.\s*sort\s*\(/,
      /plan\.weeks\s*\.\s*reverse\s*\(/,
    ]) {
      assert.equal(
        pattern.test(match),
        false,
        `match.ts must not mutate its input: ${String(pattern)}`,
      );
    }

    // A copy-then-sort is allowed and is what the ordering contract needs.
    assert.match('[...sessions].sort(byWeekThenDateThenId)', /\.\.\.[A-Za-z]/);
  });
});

describe('REQ-F04-1/10 — the components own no infrastructure', () => {
  it('reads the injected services instead of building a store, worker or clock', () => {
    const form = strippedSource('import/ManualEntryForm.tsx');
    const summary = strippedSource('import/MatchSummary.tsx');

    for (const source of [form, summary]) {
      for (const token of [
        'new Worker(',
        'createLocalAdapter',
        'createBrowserActivityStore',
        'createBrowserImportServices',
        'new Dexie',
        'dexie',
        '@coach/storage',
        'crypto.subtle',
        'console.',
        ...CLOCK_TOKENS,
      ]) {
        assert.equal(
          source.includes(token),
          false,
          `the F04 components must not contain "${token}": the services are injected (DR-74 §C)`,
        );
      }
    }

    // The form needs `now` and `timeZone` for REQ-F04-3/DR-75 item 6, and the card's props are
    // `{ busy, onSubmit }` — so the injected context is the only seam it can use.
    assert.match(form, /useImportServices/, 'ManualEntryForm must read the injected services');
  });

  it('validates with the shared draft schema and reports field errors in an alert region', () => {
    const form = strippedSource('import/ManualEntryForm.tsx');

    assert.match(
      form,
      /activityDraftSchema|parseActivityDraft/,
      'ManualEntryForm must validate with the shared draft schema (REQ-F04-1)',
    );
    assert.match(
      form,
      /role=\{?\s*['"]alert['"]/,
      'ManualEntryForm must report a field error in a role="alert" region (REQ-F04-10)',
    );
    // The form must not truncate a too-long note: failing closed is the card's rule (REQ-F04-1).
    assert.equal(
      /slice\s*\(\s*0\s*,\s*200\s*\)/.test(form),
      false,
      'a long note is refused, not cut',
    );
  });
});

describe('AGENTS.md — no node builtins, no process access and no `any`', () => {
  it('keeps every F04 module portable to the browser target', () => {
    const anyPattern = /(?::\s*any\b|\bas\s+any\b|<any>|\bany\[\])/;

    for (const module of F04_MODULES) {
      const source = strippedSource(module);

      for (const token of ["from 'node:", 'from "node:', 'require(', 'process.']) {
        assert.equal(
          source.includes(token),
          false,
          `apps/web/src/${module} must not contain "${token}" (browser build)`,
        );
      }

      assert.equal(anyPattern.test(source), false, `apps/web/src/${module} must not use any`);
    }
  });
});
