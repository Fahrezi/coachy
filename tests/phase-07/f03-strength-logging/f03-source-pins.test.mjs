/**
 * F03 — source pins for the 7C strength session logging (AC-F03-11, AC-F03-10
 * source side; DR-83, DR-84, DR-86, DR-87, DR-89 C).
 *
 * These are static, positive pins on the shipped source; everything behavioural is
 * covered by the `*.acceptance.test.ts(x)` suites. What is pinned, and why:
 *
 * - the route tree and the nav stay **byte-identical** and `/reviews` selects the
 *   strength session in-page with `?strength=`: no new route, no path parameter, no
 *   nav entry (DR-84, AC-F03-11);
 * - no page module is added (`routes/` still holds the five Phase 01 pages) and no
 *   top-level module appears under `reviews/` beyond the F01/F02 files plus this
 *   card's `strength/` directory (card §Scope In);
 * - `reviews/strength/` holds exactly the four modules this card creates, and they
 *   export the names the card §Interface Contract fixes;
 * - `sessionForm.ts` validates through the shared `strengthReviewSchema`, and the
 *   modules hold no sink — no logging, no network, no HTML injection, no dynamic
 *   code — and read no clock, no randomness and no browser storage;
 * - the chrome copy lives in `reviews/translation.ts` (`REVIEW_UI_EN`) and no
 *   strength module copies an enum label, which stays in `REVIEW_TRANSLATION_EN`
 *   (DR-87, DR-89 C "no enum label duplicated");
 * - F01's chrome keys are still present and unchanged (DR-89 C: additive only), and
 *   `apps/web` declares no new dependency (DR-83);
 * - the only strength module allowed to import `zod` is `sessionForm.ts` (DR-89 A.4:
 *   a further `apps/web/src/reviews/**` zod site is an exact additive re-pin of
 *   `tests/f04/source-guards.test.mjs`, owned by the QA round).
 *
 * Comments are stripped before scanning, so documentation may name a forbidden API.
 *
 * Run: node --test --test-concurrency=1 tests/phase-07/f03-strength-logging/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');
const reviewsRoot = path.join(webSrc, 'reviews');
const strengthRoot = path.join(reviewsRoot, 'strength');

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

/** The four modules this card creates (card §Scope In / §Allowed Files). */
const F03_MODULES = [
  'reviews/strength/templates.ts',
  'reviews/strength/sessionForm.ts',
  'reviews/strength/StrengthSessionScreen.tsx',
  'reviews/strength/ExerciseCard.tsx',
];

/** The two pure modules of the card: no clock, no randomness, no browser storage. */
const PURE_MODULES = ['reviews/strength/templates.ts', 'reviews/strength/sessionForm.ts'];

/** Forbidden in every module this card owns: a sink of any kind. */
const FORBIDDEN_EVERYWHERE = [
  ['console.', 'no logging of session data (AGENTS)'],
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

/** Forbidden in every module of the card: the clock, randomness and browser storage. */
const FORBIDDEN_EVERYWHERE_TIME_OR_STORAGE = [
  ['Date.now(', 'the clock is injected through the services seam (DR-86)'],
  ['Math.random(', 'no unseeded randomness (AGENTS)'],
  ['localStorage', 'storage goes through the ReviewStore (DR-86)'],
  ['sessionStorage', 'storage goes through the ReviewStore (DR-86)'],
  ['indexedDB', 'storage goes through the ReviewStore (DR-86)'],
  ['createLocalAdapter', 'the screen never builds an adapter (DR-86)'],
  ['createReviewStore', 'the screen never builds a store (DR-86)'],
];

/** Option labels that must stay only in `REVIEW_TRANSLATION_EN` (DR-87/DR-89 C). */
const ENUM_LABELS = [
  'Very weak',
  'Very strong',
  'very easy',
  'very hard',
  'as planned',
  'No pain',
  'Clean',
  'Breaking down',
  'Easier',
  'As expected',
  'Harder',
  'Knee',
  'Achilles',
  'Lower back',
];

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

describe('DR-84 / AC-F03-11 — the Phase 09 route tree and seven-link nav are exact', () => {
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

  it('selects the strength session in-page: only the activity route carries a path parameter', () => {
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

  it('mounts the strength screen on /reviews from the strength query parameter', () => {
    const reviewsPage = strippedSource('routes/ReviewsPage.tsx');

    assert.match(
      reviewsPage,
      /StrengthSessionScreen/,
      'ReviewsPage must mount the strength session screen (REQ-F03-10)',
    );
    assert.match(
      reviewsPage,
      /['"]strength['"]/,
      'ReviewsPage must select the strength session from the query string (DR-84)',
    );
  });
});

describe('Card §Scope In — the contracted modules and exports', () => {
  it('ships the four F03 modules plus the five F04 modules and no other module under reviews/strength', () => {
    for (const module of F03_MODULES) {
      assert.equal(existsSync(path.join(webSrc, module)), true, `missing apps/web/src/${module}`);
    }

    assert.deepEqual(moduleNames(strengthRoot), [
      'ExerciseCard.tsx',
      'ExerciseChart.tsx',
      'ExerciseHistory.tsx',
      'FollowUpCard.tsx',
      'SessionReviewFields.tsx',
      'StrengthSessionScreen.tsx',
      'followUp.ts',
      'sessionForm.ts',
      'templates.ts',
    ]);
  });

  it('adds no top-level module under reviews/ beyond the F01/F02 files and strength/', () => {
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
  });

  it('exports every name the card §Interface Contract fixes', () => {
    const templates = strippedSource('reviews/strength/templates.ts');
    const sessionForm = strippedSource('reviews/strength/sessionForm.ts');

    for (const name of ['STRENGTH_TEMPLATES', 'templateExercises']) {
      assert.match(templates, new RegExp(`\\b${name}\\b`), `templates.ts must export ${name}`);
    }

    for (const name of [
      'prefillExercises',
      'sessionFormToReview',
      'canRecordEffort',
      'toggleSetDone',
      'addSet',
      'removeSet',
      'skipExercise',
    ]) {
      assert.match(sessionForm, new RegExp(`\\b${name}\\b`), `sessionForm.ts must export ${name}`);
    }

    assert.match(
      strippedSource('reviews/strength/StrengthSessionScreen.tsx'),
      /\bStrengthSessionScreen\b/,
      'StrengthSessionScreen.tsx must export StrengthSessionScreen',
    );
    assert.match(
      strippedSource('reviews/strength/ExerciseCard.tsx'),
      /\bExerciseCard\b/,
      'ExerciseCard.tsx must export ExerciseCard',
    );
  });

  it('validates the record through the shared strengthReviewSchema', () => {
    const sessionForm = strippedSource('reviews/strength/sessionForm.ts');

    assert.match(
      sessionForm,
      /strengthReviewSchema/,
      'the strength record must be validated by the shared strengthReviewSchema (REQ-F03-7)',
    );
    assert.match(
      sessionForm,
      /from '@coach\/shared'|from "@coach\/shared"/,
      'the schema is consumed read-only from @coach/shared (DR-83)',
    );
  });

  it('freezes the template library', () => {
    const templates = strippedSource('reviews/strength/templates.ts');

    assert.match(templates, /Object\.freeze/, 'STRENGTH_TEMPLATES must be frozen (REQ-F03-1)');
    assert.doesNotMatch(
      templates,
      /plannedWeightKg\s*:\s*[0-9]/,
      'no planned weight is invented: plannedWeightKg is always null (DR-87)',
    );
  });
});

describe('REQ-F03-8 / AGENTS — no sink, no clock, no randomness, no storage', () => {
  it('holds no network, HTML, logging or dynamic-code sink', () => {
    for (const module of F03_MODULES) {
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

  it('keeps the clock, randomness and browser storage out of the strength modules', () => {
    for (const module of [...PURE_MODULES, ...F03_MODULES]) {
      const source = strippedSource(module);

      for (const [token, reason] of FORBIDDEN_EVERYWHERE_TIME_OR_STORAGE) {
        assert.equal(
          source.includes(token),
          false,
          `apps/web/src/${module} must not contain "${token}": ${reason}`,
        );
      }

      assert.doesNotMatch(
        source,
        /new\s+Date\s*\(\s*\)/,
        `apps/web/src/${module} must not read the wall clock (DR-86)`,
      );
    }
  });

  it('imports zod only from sessionForm.ts among the strength modules (DR-89 A.4)', () => {
    const importers = F03_MODULES.filter((module) =>
      /from\s+['"]zod['"]/.test(strippedSource(module)),
    );

    assert.deepEqual(
      importers,
      importers.filter((module) => module === 'reviews/strength/sessionForm.ts'),
      `a strength zod importer outside sessionForm.ts needs a PM ruling: ${JSON.stringify(importers)}`,
    );
  });
});

describe('DR-87 / DR-89 C — one chrome file, one option-label source', () => {
  it('keeps F01’s chrome keys intact and the strength copy in reviews/translation.ts', () => {
    const translation = strippedSource('reviews/translation.ts');

    assert.match(translation, /REVIEW_UI_EN/, 'translation.ts must export REVIEW_UI_EN');
    assert.match(translation, /formatReviewUi/, 'translation.ts must export formatReviewUi');

    for (const [key, value] of [
      ['homeCard.title', 'Review: {title}'],
      ['homeCard.empty', 'No reviews pending'],
      ['homeCard.pendingBadge', '{count} pending'],
      ['reviewsPage.pendingHeading', 'Pending reviews'],
    ]) {
      assert.equal(
        translation.includes(value),
        true,
        `F01's ${key} copy must stay unchanged (DR-89 C: additive only)`,
      );
    }

    assert.match(
      translation,
      /skip/i,
      'the skip copy must live in REVIEW_UI_EN (DR-89 C: F03 adds keys additively)',
    );
    assert.match(
      translation,
      /reps|weight/i,
      'the sets/reps/weight copy must live in REVIEW_UI_EN (DR-89 C)',
    );
  });

  it('copies no enum label into a strength module', () => {
    for (const module of F03_MODULES) {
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

  it('adds no second chrome file under reviews/', () => {
    const chromeFiles = moduleNames(reviewsRoot).filter((name) =>
      /translation|copy|strings/i.test(name),
    );

    assert.deepEqual(chromeFiles, ['translation.ts'], 'one chrome file only (DR-87)');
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

    for (const module of F03_MODULES) {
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
