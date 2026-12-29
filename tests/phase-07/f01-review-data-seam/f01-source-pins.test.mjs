/**
 * F01 — source pins for the review data seam (AC-F01-1, AC-F01-7, AC-F01-8).
 *
 * These are static, positive pins on the shipped source; the behaviour behind them
 * is covered by the `*.acceptance.test.ts(x)` suites, which cannot observe a call
 * site that never runs in jsdom (the browser wiring) or a label that a component
 * happens to carry outside the translation file.
 *
 * What is pinned, and why:
 * - the six contracted modules exist and export the contracted names (card
 *   §Interface Contract: `ReviewServices`, `ReviewStore`, `ReviewDraft`,
 *   `draftTargetKey`, `derivePendingReviews`, `PendingReviews`, `zonedInstantFromLocalDate`,
 *   `REVIEW_UI_EN`, `HomeReviewCards`; DR-86 names the browser factories);
 * - the browser wiring is **lazy**: no adapter and no service bundle is built at
 *   module import time, so importing a route never opens IndexedDB (REQ-F01-1);
 *   only `services.tsx` may reach for the browser store;
 * - the pure modules read no clock, no randomness and no browser storage
 *   (`now`/`timeZone` are injected, REQ-F01-4/5) and no module in `reviews/**`
 *   holds a network, HTML-injection, logging or dynamic-code sink (AC-F01-8,
 *   AGENTS);
 * - `HomePage` keeps its one `h1`, its health probe and adds only the card mount
 *   (DR-84, DR-88: keep the Phase 01/05/06 pins narrow);
 * - the card copy lives in the web-local translation file, and no enum label is
 *   copied into a component (REQ-F01-7, DR-87).
 *
 * Comments are stripped before scanning, so documentation may name a forbidden
 * API, and every allowance is positively re-checked so it cannot decay into a hole.
 *
 * Run: node --test --test-concurrency=1 tests/phase-07/f01-review-data-seam/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');

/** The six modules this feature owns (card §Allowed Files). */
const F01_MODULES = [
  'reviews/store.ts',
  'reviews/draft.ts',
  'reviews/pending.ts',
  'reviews/services.tsx',
  'reviews/translation.ts',
  'reviews/HomeReviewCards.tsx',
];

/** Modules that must stay pure: no clock, no randomness, no browser storage. */
const PURE_MODULES = [
  'reviews/store.ts',
  'reviews/draft.ts',
  'reviews/pending.ts',
  'reviews/translation.ts',
];

/** The one module allowed to know about the browser adapter (REQ-F01-1, DR-86). */
const SERVICES_MODULE = 'reviews/services.tsx';

/** The one module allowed to carry screen copy (REQ-F01-7, DR-87). */
const TRANSLATION_MODULE = 'reviews/translation.ts';

/** Forbidden in every module under `reviews/**`: sinks of any kind. */
const FORBIDDEN_EVERYWHERE = [
  ['console.', 'no logging of review content (AGENTS)'],
  ['fetch(', 'no network call'],
  ['XMLHttpRequest', 'no network call'],
  ['WebSocket', 'no network call'],
  ['sendBeacon', 'no network call'],
  ['http://', 'no network origin'],
  ['https://', 'no network origin'],
  ['dangerouslySetInnerHTML', 'free text is rendered as text, never as markup'],
  ['.innerHTML', 'free text is rendered as text, never as markup'],
  ['.outerHTML', 'free text is rendered as text, never as markup'],
  ['insertAdjacentHTML', 'free text is rendered as text, never as markup'],
  ['eval(', 'no dynamic code'],
  ['new Function(', 'no dynamic code'],
  ['require(', 'ESM only'],
];

/** Forbidden in the pure modules (the browser wiring is the documented exception). */
const FORBIDDEN_IN_PURE = [
  ['Date.now(', 'the clock is injected (REQ-F01-1)'],
  ['performance.now(', 'the clock is injected (REQ-F01-1)'],
  ['Math.random(', 'no unseeded randomness (AGENTS)'],
  ['localStorage', 'storage goes through the ReviewStore adapter (REQ-F01-2)'],
  ['sessionStorage', 'storage goes through the ReviewStore adapter (REQ-F01-2)'],
  ['indexedDB', 'storage goes through the ReviewStore adapter (REQ-F01-2)'],
];

/** Remove `//` and block comments so a pin can never match documentation. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

function readSource(relativePath) {
  return readFileSync(path.join(webSrc, relativePath), 'utf8');
}

function strippedSource(relativePath) {
  return stripComments(readSource(relativePath));
}

/** Every production `.ts`/`.tsx` file under `dir`, relative to `apps/web/src`. */
function productionModules(dir = webSrc, prefix = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      return productionModules(path.join(dir, entry.name), relativePath);
    }

    const isProductionSource = /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name);
    return isProductionSource ? [relativePath] : [];
  });
}

/** Every production module under `reviews/**`, relative to `apps/web/src`. */
function reviewModules() {
  const root = path.join(webSrc, 'reviews');
  assert.equal(existsSync(root), true, 'apps/web/src/reviews must exist');

  return productionModules(root, 'reviews');
}

describe('AC-F01-1 — the contracted modules and exports', () => {
  it('ships the six F01 modules and exports the contracted names', () => {
    for (const module of F01_MODULES) {
      assert.equal(existsSync(path.join(webSrc, module)), true, `missing apps/web/src/${module}`);
    }

    const pending = strippedSource('reviews/pending.ts');
    for (const name of [
      'derivePendingReviews',
      'countPendingReviews',
      'zonedInstantFromLocalDate',
    ]) {
      assert.match(pending, new RegExp(`\\b${name}\\b`), `pending.ts must export ${name}`);
    }

    const draft = strippedSource('reviews/draft.ts');
    assert.match(draft, /draftTargetKey/, 'draft.ts must export draftTargetKey');
    assert.match(draft, /ReviewDraft/, 'draft.ts must declare the ReviewDraft record');

    const store = strippedSource('reviews/store.ts');
    assert.match(store, /ReviewStore/, 'store.ts must declare ReviewStore');
    for (const method of [
      'listRunReviews',
      'saveRunReview',
      'listStrengthReviews',
      'saveStrengthReview',
      'listFollowUps',
      'saveFollowUp',
      'listDrafts',
      'saveDraft',
      'deleteDraft',
      'listPlans',
      'listActivities',
    ]) {
      assert.match(store, new RegExp(`\\b${method}\\b`), `store.ts must expose ${method}`);
    }

    const services = strippedSource(SERVICES_MODULE);
    assert.match(
      services,
      /ReviewServices\b/,
      'services.tsx must declare the ReviewServices bundle',
    );
    for (const field of ['store', 'now', 'timeZone']) {
      assert.match(services, new RegExp(`\\b${field}\\b`), `ReviewServices must carry ${field}`);
    }

    // The seam ships a provider and a hook (DR-86: it mirrors `ImportServices`). The
    // identifiers are not fixed by the card, so they are pinned by shape.
    assert.match(
      services,
      /export\s+(?:function|const)\s+\w*Provider\b/,
      'services.tsx must export a provider component',
    );
    assert.match(
      services,
      /export\s+(?:function|const)\s+use[A-Z]\w*/,
      'services.tsx must export a `use*` hook',
    );
    // …and the missing provider is a wiring error, never a silent fallback (REQ-F01-1).
    assert.match(
      services,
      /throw\s+new\s+Error\([\s\S]{0,160}?[Pp]rovider/,
      'the hook must throw when no provider is mounted',
    );

    assert.match(
      strippedSource(TRANSLATION_MODULE),
      /REVIEW_UI_EN/,
      'translation.ts must export REVIEW_UI_EN',
    );
    assert.match(
      strippedSource(TRANSLATION_MODULE),
      /Review:/,
      'the "Review: <title>" card copy must live in REVIEW_UI_EN',
    );
    assert.match(
      strippedSource('reviews/HomeReviewCards.tsx'),
      /HomeReviewCards/,
      'HomeReviewCards.tsx must export HomeReviewCards',
    );
  });
});

describe('AC-F01-1 — the browser wiring is lazy', () => {
  it('builds the adapter and the service bundle inside its factory only', () => {
    const services = strippedSource(SERVICES_MODULE);

    assert.match(services, /createBrowserReviewServices/, 'the browser factory must be exported');
    assert.match(services, /getBrowserReviewServices/, 'the singleton getter must be exported');

    // A top-level call would run on every module load and open IndexedDB (REQ-F01-1).
    const topLevelCalls = services
      .split('\n')
      .filter((line) => /^(?:const|let|var|export const|export let)\b/.test(line))
      .filter((line) => /createBrowserReviewServices\s*\(|createLocalAdapter\s*\(/.test(line));
    assert.deepEqual(topLevelCalls, [], 'the service bundle must not be built at import time');

    // …and the allowance is real: the factory builds the contracted bundle shape.
    assert.match(
      services,
      /return\s*\{[\s\S]*\bstore\b[\s\S]*\bnow\b[\s\S]*\btimeZone\b/,
      'createBrowserReviewServices must return { store, now, timeZone }',
    );
  });

  it('keeps the browser adapter reach out of every other review module', () => {
    const callSites = reviewModules()
      .filter((module) =>
        /createBrowserReviewServices|createLocalAdapter|getBrowserReviewServices/.test(
          strippedSource(module),
        ),
      )
      .sort();

    assert.deepEqual(callSites, [SERVICES_MODULE], 'browser wiring call sites');
  });
});

describe('AC-F01-8 — no sink, no clock, no storage in the review modules', () => {
  it('holds no network, HTML, logging or dynamic-code sink', () => {
    for (const module of reviewModules()) {
      const source = strippedSource(module);

      for (const [token, reason] of FORBIDDEN_EVERYWHERE) {
        assert.equal(
          source.includes(token),
          false,
          `apps/web/src/${module} must not contain "${token}": ${reason}`,
        );
      }

      // No `any`: not as an annotation, a cast, a generic or an array.
      assert.equal(
        /(?::\s*any\b|\bas\s+any\b|<any>|\bany\[\])/.test(source),
        false,
        `apps/web/src/${module} must not use any (AGENTS: TypeScript strict)`,
      );
    }
  });

  it('keeps the pure modules free of the clock, randomness and browser storage', () => {
    for (const module of PURE_MODULES) {
      const source = strippedSource(module);

      for (const [token, reason] of FORBIDDEN_IN_PURE) {
        assert.equal(
          source.includes(token),
          false,
          `apps/web/src/${module} must not contain "${token}": ${reason}`,
        );
      }

      // A no-argument `new Date()` is a clock read; `new Date(ms)` is arithmetic and
      // stays allowed (formatting an instant the caller supplied).
      assert.doesNotMatch(
        source,
        /new\s+Date\s*\(\s*\)/,
        `apps/web/src/${module} must not read the clock (REQ-F01-1)`,
      );
    }
  });

  it('never writes a plan or an activity and never imports Dexie directly', () => {
    for (const module of reviewModules()) {
      const source = strippedSource(module);

      assert.doesNotMatch(
        source,
        /write\(\s*['"](?:plans|activities)['"]|savePlan\s*\(|saveActivity\s*\(/,
        `apps/web/src/${module} must treat plans and activities as read-only`,
      );
      assert.doesNotMatch(
        source,
        /from\s+['"]dexie['"]|\bnew Dexie\s*\(/,
        `apps/web/src/${module} must use the injected StorageAdapter, not Dexie`,
      );
    }
  });

  it('keeps `console.` at zero across the whole web source (AC-F01-8)', () => {
    const offenders = productionModules()
      .filter((module) => /(^|[^\w])console\s*\./.test(strippedSource(module)))
      .sort();

    assert.deepEqual(offenders, [], 'no console output may carry review or health data');
  });
});

describe('AC-F01-6/AC-F01-7 — the Home mount and the single copy', () => {
  it('mounts the card on Home and keeps the one h1 (health probe lives on Settings)', () => {
    const home = strippedSource('routes/HomePage.tsx');

    assert.match(home, /HomeReviewCards/, 'HomePage must mount the pending-review card (DR-84)');
    assert.doesNotMatch(
      home,
      /fetchHealth|HealthStatus/,
      'the health probe moved to Settings (UI/UX Phase B carryover)',
    );
    const probe = strippedSource('components/HealthProbe.tsx');
    assert.match(probe, /fetchHealth/, 'the health probe component calls fetchHealth');
    const settings = strippedSource('routes/SettingsPage.tsx');
    assert.match(settings, /HealthProbe/, 'SettingsPage mounts the health probe');

    const h1s = home.match(/<h1\b/g) ?? [];
    assert.equal(h1s.length, 1, 'Home keeps exactly one h1');
    assert.match(home, /<h1[^>]*>\s*Home\s*<\/h1>/, 'the h1 still reads "Home"');

    // The card supplies the link into `/reviews`; Home adds no anchor of its own.
    assert.doesNotMatch(home, /<a\s|\bLink\b|\bto=\{/, 'HomePage must not add an anchor');
  });

  it('keeps the "Review:" card copy in one file and copies no enum label', () => {
    const copySites = reviewModules()
      .filter((module) => /Review:/.test(strippedSource(module)))
      .sort();

    assert.deepEqual(copySites, [TRANSLATION_MODULE], 'the card copy lives in REVIEW_UI_EN only');

    const enumLabels = ['Very weak', 'Very strong', 'very easy', 'very hard', 'as planned'];
    for (const module of reviewModules()) {
      const source = strippedSource(module);
      for (const label of enumLabels) {
        assert.equal(
          source.includes(`'${label}'`) || source.includes(`"${label}"`),
          false,
          `apps/web/src/${module} must not copy the enum label "${label}" (REQ-F01-7)`,
        );
      }
    }
  });
});
