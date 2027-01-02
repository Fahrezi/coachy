/**
 * F02 — source pins for the 7B run review flow (AC-F02-11, AC-F02-12; DR-83,
 * DR-84, DR-86, DR-87, DR-89 C).
 *
 * These are static, positive pins on the shipped source; everything behavioural is
 * covered by the `*.acceptance.test.ts(x)` suites. What is pinned, and why:
 *
 * - the route tree and the nav stay **byte-identical** and `/reviews` selects the
 *   flow in-page with `?review=`: no new route, no path parameter, no nav entry
 *   (DR-84, AC-F02-12);
 * - no page module is added (`routes/` still holds the five Phase 01 pages) and no
 *   top-level module appears under `reviews/` beyond the F01 files plus this
 *   card's `run/` and `components/` directories (card §Scope In);
 * - the card's modules exist and export the contracted names (card §Interface
 *   Contract);
 * - no module of this card holds a sink — no logging, no network, no HTML
 *   injection, no dynamic code — and `runForm.ts` reads no clock, no randomness and
 *   no browser storage (REQ-F02-9, AGENTS invariants);
 * - the chrome copy lives in `reviews/translation.ts` (`REVIEW_UI_EN`) and no run
 *   module copies an enum label, which stays in `REVIEW_TRANSLATION_EN` (DR-87,
 *   DR-89 C "no enum label duplicated");
 * - F01's chrome keys are still present and unchanged (DR-89 C: additive only), and
 *   `apps/web` declares no new dependency (DR-83).
 *
 * Comments are stripped before scanning, so documentation may name a forbidden API.
 *
 * Run: node --test --test-concurrency=1 tests/phase-07/f02-run-review/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');
const reviewsRoot = path.join(webSrc, 'reviews');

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

/** The modules this card owns (card §Allowed Files), relative to `apps/web/src`. */
const F02_MODULES = [
  'reviews/run/runForm.ts',
  'reviews/run/RunReviewScreen.tsx',
  'reviews/run/RunReviewDetails.tsx',
  'reviews/components/ChipGroup.tsx',
  'reviews/components/ScaleRow.tsx',
  'reviews/components/PainBlock.tsx',
  'reviews/components/NoteField.tsx',
];

/** The pure module of the card: no clock, no randomness, no browser storage. */
const PURE_MODULES = ['reviews/run/runForm.ts'];

/** Forbidden in every module this card owns: a sink of any kind. */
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

/** Forbidden in the pure form module (the components may read no clock either). */
const FORBIDDEN_IN_PURE = [
  ['Date.now(', 'the clock is injected through the services seam (DR-86)'],
  ['performance.now(', 'the clock is injected through the services seam (DR-86)'],
  ['Math.random(', 'no unseeded randomness (AGENTS)'],
  ['localStorage', 'storage goes through the ReviewStore (DR-86)'],
  ['sessionStorage', 'storage goes through the ReviewStore (DR-86)'],
  ['indexedDB', 'storage goes through the ReviewStore (DR-86)'],
];

/** Option labels that must stay only in `REVIEW_TRANSLATION_EN` (DR-87/DR-89 C). */
const ENUM_LABELS = ['Very weak', 'Very strong', 'very easy', 'very hard', 'as planned', 'No pain'];

/** Route paths declared in `AppRoutes`, in order. */
function routePaths() {
  const app = strippedSource('App.tsx');

  return [...app.matchAll(/\bpath="([^"]*)"/g)].map((match) => match[1]);
}

/** Nav entries as `[to, label]` pairs, in order. */
const NAV_LABELS = {
  home: 'Home',
  plan: 'Plan',
  trends: 'Trends',
  advice: 'Advice',
  strength: 'Strength',
  fitness: 'Fitness',
  settings: 'Settings',
};

function navEntries() {
  const shell = stripComments(
    readFileSync(path.join(webSrc, 'components', 'AppShell.tsx'), 'utf8'),
  );

  return [
    ...shell.matchAll(/to:\s*'([^']+)',\s*label:\s*(?:'([^']+)'|UI_TRANSLATION_EN\.nav\.(\w+))/g),
  ].map((match) => [match[1], match[2] ?? NAV_LABELS[match[3]]]);
}

/** Production `.ts`/`.tsx` module names in a directory (no recursion, no tests). */
function moduleNames(directory) {
  return readdirSync(directory)
    .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
    .sort();
}

describe('DR-84 / AC-F02-12 — the Phase 09 route tree and seven-link nav are exact', () => {
  it('keeps the Phase 09 routes and the seven primary nav entries exact', () => {
    assert.deepEqual(routePaths(), [
      '/',
      '/plan',
      '/activity/:activityId',
      '/trends',
      '/advice',
      '/strength',
      '/fitness',
      '/settings',
      '/onboarding',
      '/reviews',
      '*',
    ]);
    assert.deepEqual(navEntries(), [
      ['/', 'Home'],
      ['/plan', 'Plan'],
      ['/trends', 'Trends'],
      ['/advice', 'Advice'],
      ['/strength', 'Strength'],
      ['/fitness', 'Fitness'],
      ['/settings', 'Settings'],
    ]);
  });

  it('selects the run review in-page: only the activity route carries a path parameter', () => {
    const app = strippedSource('App.tsx');
    const reviewsPage = strippedSource('routes/ReviewsPage.tsx');

    assert.deepEqual(
      [...app.matchAll(/path="([^"]*:[^"]*)"/g)].map((match) => match[1]),
      ['/activity/:activityId'],
      'only the contracted /activity/:activityId route may carry a path parameter (DR-110 D)',
    );
    assert.doesNotMatch(
      app,
      /plannedSessionId|\?review=|\?strength=/,
      'App.tsx must not select a review',
    );
    assert.doesNotMatch(reviewsPage, /<Route\b|<Routes\b/, 'ReviewsPage must not nest routes');

    assert.deepEqual(moduleNames(path.join(webSrc, 'routes')), [
      'ActivityPage.tsx',
      'AdvicePage.tsx',
      'FitnessPage.tsx',
      'HomePage.tsx',
      'NotFoundPage.tsx',
      'OnboardingPage.tsx',
      'PlanPage.tsx',
      'ReviewsPage.tsx',
      'SettingsPage.tsx',
      'StrengthPage.tsx',
      'TrendsPage.tsx',
    ]);
  });

  it('mounts the flow on /reviews and reads the review query parameter there', () => {
    const reviewsPage = strippedSource('routes/ReviewsPage.tsx');

    assert.match(
      reviewsPage,
      /RunReviewScreen/,
      'ReviewsPage must mount the run review screen (REQ-F02-10)',
    );
    assert.match(
      reviewsPage,
      /review/,
      'ReviewsPage must select the review from the query string (DR-84)',
    );
  });

  it('adds no top-level module under reviews/ beyond run/ and components/', () => {
    assert.deepEqual(
      readdirSync(reviewsRoot, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() || !/\.test\.tsx?$/.test(entry.name))
        .map((entry) => entry.name)
        .sort(),
      [
        'HomeReviewCards.tsx',
        'WeeklyReviewCard.tsx',
        'components',
        'draft.ts',
        'pending.ts',
        'run',
        'services.tsx',
        'store.ts',
        'strength',
        'translation.ts',
        'weeklyReview.ts',
      ],
    );

    assert.deepEqual(moduleNames(path.join(reviewsRoot, 'run')).sort(), [
      'RunReviewDetails.tsx',
      'RunReviewScreen.tsx',
      'runForm.ts',
    ]);
    assert.deepEqual(moduleNames(path.join(reviewsRoot, 'components')).sort(), [
      'ChipGroup.tsx',
      'NoteField.tsx',
      'PainBlock.tsx',
      'ScaleRow.tsx',
    ]);
  });
});

describe('Card §Interface Contract — the contracted modules and exports', () => {
  it('ships every module the card names', () => {
    for (const module of F02_MODULES) {
      assert.equal(existsSync(path.join(webSrc, module)), true, `missing apps/web/src/${module}`);
    }

    const runForm = strippedSource('reviews/run/runForm.ts');
    for (const name of ['buildRunReview', 'canSaveQuick', 'toggleChallenge', 'painBlockIssues']) {
      assert.match(runForm, new RegExp(`\\b${name}\\b`), `runForm.ts must export ${name}`);
    }

    for (const [module, name] of [
      ['reviews/run/RunReviewScreen.tsx', 'RunReviewScreen'],
      ['reviews/run/RunReviewDetails.tsx', 'RunReviewDetails'],
      ['reviews/components/ChipGroup.tsx', 'ChipGroup'],
      ['reviews/components/ScaleRow.tsx', 'ScaleRow'],
      ['reviews/components/PainBlock.tsx', 'PainBlock'],
      ['reviews/components/NoteField.tsx', 'NoteField'],
    ]) {
      assert.match(
        strippedSource(module),
        new RegExp(`\\b${name}\\b`),
        `${module} must export ${name}`,
      );
    }
  });

  it('validates through the shared runReviewSchema and derives painLevel (REQ-F02-2/4)', () => {
    const runForm = strippedSource('reviews/run/runForm.ts');

    assert.match(runForm, /runReviewSchema/, 'the save must be validated by runReviewSchema');
    assert.match(runForm, /derivePainLevel/, 'painLevel must be derived, never typed');
    assert.match(runForm, /computeLateByHours/, 'lateByHours must come from the shared helper');
    assert.match(runForm, /matchActivities/, 'the activity link must come from matchActivities');
  });
});

describe('REQ-F02-9 / AGENTS — no sink, no clock, no storage in the new modules', () => {
  it('holds no network, HTML, logging or dynamic-code sink', () => {
    for (const module of F02_MODULES) {
      const source = strippedSource(module);

      for (const [token, reason] of FORBIDDEN_EVERYWHERE) {
        assert.equal(
          source.includes(token),
          false,
          `apps/web/src/${module} must not contain "${token}": ${reason}`,
        );
      }

      assert.equal(
        /(?::\s*any\b|\bas\s+any\b|<any>|\bany\[\])/.test(source),
        false,
        `apps/web/src/${module} must not use any (AGENTS: TypeScript strict)`,
      );
    }
  });

  it('keeps runForm.ts free of the clock, randomness and browser storage', () => {
    for (const module of PURE_MODULES) {
      const source = strippedSource(module);

      for (const [token, reason] of FORBIDDEN_IN_PURE) {
        assert.equal(
          source.includes(token),
          false,
          `apps/web/src/${module} must not contain "${token}": ${reason}`,
        );
      }

      assert.doesNotMatch(
        source,
        /new\s+Date\s*\(\s*\)/,
        `apps/web/src/${module} must not read the clock (DR-86)`,
      );
    }
  });
});

describe('DR-87 / DR-89 C — one chrome file, one option-label source', () => {
  it('keeps "Add details" and "Save" in reviews/translation.ts', () => {
    const translation = strippedSource('reviews/translation.ts');

    assert.match(translation, /REVIEW_UI_EN/, 'translation.ts must export REVIEW_UI_EN');
    assert.match(translation, /Add details/i, 'the "Add details" copy must live in REVIEW_UI_EN');
    assert.match(translation, /'Save'|"Save"/, 'the "Save" copy must live in REVIEW_UI_EN');

    for (const [key, value] of [
      ['homeCard.title', 'Review: {title}'],
      ['homeCard.empty', 'No reviews pending'],
      ['homeCard.pendingBadge', '{count} pending'],
    ]) {
      assert.equal(
        translation.includes(value),
        true,
        `F01's ${key} copy must stay unchanged (DR-89 C: additive only)`,
      );
    }
  });

  it('copies no enum label into a run or component module', () => {
    for (const module of F02_MODULES) {
      const source = strippedSource(module);

      for (const label of ENUM_LABELS) {
        assert.equal(
          source.includes(`'${label}'`) || source.includes(`"${label}"`),
          false,
          `apps/web/src/${module} must not copy the enum label "${label}" (DR-87)`,
        );
      }
    }
  });
});

describe('DR-83 — no new dependency', () => {
  it('declares exactly the packages apps/web already had', () => {
    const manifest = JSON.parse(
      readFileSync(path.join(repoRoot, 'apps', 'web', 'package.json'), 'utf8'),
    );

    assert.deepEqual(Object.keys(manifest.dependencies).sort(), [
      '@coach/coach-engine',
      '@coach/fitness',
      '@coach/planner',
      '@coach/shared',
      '@coach/storage',
      'fast-xml-parser',
      'fit-file-parser',
      'motion',
      'react',
      'react-dom',
      'react-router-dom',
      'zod',
    ]);
    assert.deepEqual(Object.keys(manifest.devDependencies).sort(), [
      '@tailwindcss/vite',
      '@testing-library/react',
      '@types/react',
      '@types/react-dom',
      '@vitejs/plugin-react',
      'jsdom',
      'tailwindcss',
      'vite',
      'vite-plugin-pwa',
      'vitest',
      'wrangler',
    ]);
  });

  it('imports no specifier outside the delivered workspace set', () => {
    const allowed = new Set([
      '@coach/shared',
      '@coach/storage',
      'react',
      'react-router-dom',
      'zod',
    ]);

    for (const module of F02_MODULES) {
      const source = strippedSource(module);
      const specifiers = [
        ...source.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...source.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
      ].map((match) => match[1]);

      for (const specifier of specifiers) {
        if (specifier.startsWith('.')) {
          continue;
        }

        assert.equal(
          allowed.has(specifier),
          true,
          `apps/web/src/${module} must not import ${specifier} (DR-83: no new dependency)`,
        );
      }
    }
  });
});
