/**
 * F04 — source pins for the 7C after-session review, the next-morning follow-up and the
 * per-exercise history + progress chart (AC-F04-8, AC-F04-9 source side; DR-83, DR-84, DR-86,
 * DR-87, DR-92; DR-89 C).
 *
 * These are static, positive pins on the shipped source; everything behavioural is covered by
 * the `*.acceptance.test.ts(x)` suites. What is pinned, and why:
 *
 * - no route or nav entry is added and `/reviews` stays the one page: the route tree and the nav
 *   are byte-identical (DR-84), `routes/` still holds the five Phase 01 pages and
 *   `reviews/strength/` holds exactly the F03 + F04 modules the cards name;
 * - the five F04 modules exist and export the contracted names (card §Interface Contract:
 *   `SessionReviewFields`, `deriveDueFollowUps`, `FollowUpCard`, `ExerciseChart`,
 *   `ExerciseHistory`, `buildStrengthReview`), `sessionForm.ts` keeps every F03 export and
 *   validates through the shared `strengthReviewSchema` deriving `painLevel` with
 *   `derivePainLevel` and `lateByHours` with `computeLateByHours`;
 * - the follow-up card is mounted on Home (`HomeReviewCards.tsx`) and on `/reviews`
 *   (`ReviewsPage.tsx`), Home keeps its one `h1` and `/reviews` keeps its one `h1`;
 * - `followUp.ts` is pure (no clock, no randomness, no storage) and no module of the card holds
 *   a sink — no logging, no network, no HTML injection, no dynamic code, no `any`;
 * - every label lives in the translation files: the chrome in `reviews/translation.ts`
 *   (`REVIEW_UI_EN`, one chrome file only) — including the follow-up copy "How do your legs feel
 *   today?" — and no shared enum label is copied into an F04 component;
 * - **AC-F04-9 / DR-92 A**: `REVIEW_UI_EN.reviewsPage.strengthPending` and its sentence are
 *   gone, `intro` / `pendingHeading` / `unknownReview` keep their exact values, and neither
 *   `ReviewsPage.tsx` nor the chrome carries a `later phase` claim for `/reviews`;
 * - the chart is a hand-written inline `<svg>` with an accessible text summary and no chart
 *   dependency: `apps/web/package.json` declares no new package and no F04 module imports a
 *   specifier outside the delivered workspace set (DR-83);
 * - `tests/f04/source-guards.test.mjs`'s exact zod-importer pin is untouched by construction: no
 *   F04 module imports `zod` except the one site its card names as the validation seam
 *   (`followUp.ts`), which is the pre-authorized DR-89 A.4 additive re-pin if the developer
 *   takes it.
 *
 * Comments are stripped before scanning, so documentation may name a forbidden API.
 *
 * Run: node --test --test-concurrency=1 tests/phase-07/f04-strength-review-followup/*.test.mjs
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

/** The five modules this card creates (card §Scope In / §Allowed Files). */
const F04_MODULES = [
  'reviews/strength/SessionReviewFields.tsx',
  'reviews/strength/followUp.ts',
  'reviews/strength/FollowUpCard.tsx',
  'reviews/strength/ExerciseChart.tsx',
  'reviews/strength/ExerciseHistory.tsx',
];

/** The modules this card edits (card §Scope In). */
const EDITED_MODULES = [
  'reviews/HomeReviewCards.tsx',
  'reviews/strength/StrengthSessionScreen.tsx',
  'reviews/strength/sessionForm.ts',
  'routes/ReviewsPage.tsx',
  'reviews/translation.ts',
];

const ALL_MODULES = [...F04_MODULES, ...EDITED_MODULES];

/** The pure module of the card: no clock, no randomness, no browser storage. */
const PURE_MODULES = ['reviews/strength/followUp.ts'];

/** The modules that may carry the contracted `buildStrengthReview(input)` builder. */
const BUILDER_SITES = [
  'reviews/strength/sessionForm.ts',
  'reviews/strength/followUp.ts',
  'reviews/strength/SessionReviewFields.tsx',
];

/** Forbidden in every module this card touches: a sink of any kind. */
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

/** Forbidden in the pure follow-up module and the F04 components: clock, randomness, storage. */
const FORBIDDEN_CLOCK_OR_STORAGE = [
  ['Date.now(', 'the clock is injected through the services seam (DR-86)'],
  ['performance.now(', 'the clock is injected through the services seam (DR-86)'],
  ['Math.random(', 'no unseeded randomness (AGENTS)'],
  ['localStorage', 'storage goes through the ReviewStore (DR-86)'],
  ['sessionStorage', 'storage goes through the ReviewStore (DR-86)'],
  ['indexedDB', 'storage goes through the ReviewStore (DR-86)'],
  ['createLocalAdapter', 'no component builds an adapter (DR-86)'],
  ['createReviewStore', 'no component builds a store (DR-86)'],
];

/** Shared option labels that must stay only in `REVIEW_TRANSLATION_EN` (DR-87/DR-89 C). */
const ENUM_LABELS = [
  'Very weak',
  'Very strong',
  'No pain',
  'Clean',
  'Breaking down',
  'Easier',
  'As expected',
  'Harder',
  'very easy',
  'very hard',
  'Low energy',
  'Form breaking down',
  'Quads',
  'Hamstrings',
  'Glutes',
  'Calves',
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

/** Every production `.ts`/`.tsx` file under `apps/web/src`, recursively, as repo-relative paths. */
function productionFiles(directory) {
  const found = [];

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      found.push(...productionFiles(absolute));
      continue;
    }

    if (/\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) {
      found.push(path.relative(repoRoot, absolute).split(path.sep).join('/'));
    }
  }

  return found.sort();
}

describe('DR-84 — the Phase 09 route tree and seven-link nav are exact', () => {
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

  it('keeps the eleven page modules and both query-parameter flows inside /reviews', () => {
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
});

describe('Card §Scope In — the contracted modules, exports and mounts', () => {
  it('ships the five F04 modules, adds no other module under reviews/strength and no top-level file', () => {
    for (const module of F04_MODULES) {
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
    for (const [module, name] of [
      ['reviews/strength/SessionReviewFields.tsx', 'SessionReviewFields'],
      ['reviews/strength/followUp.ts', 'deriveDueFollowUps'],
      ['reviews/strength/FollowUpCard.tsx', 'FollowUpCard'],
      ['reviews/strength/ExerciseChart.tsx', 'ExerciseChart'],
      ['reviews/strength/ExerciseHistory.tsx', 'ExerciseHistory'],
    ]) {
      assert.match(
        strippedSource(module),
        new RegExp(`\\b${name}\\b`),
        `${module} must export ${name}`,
      );
    }

    const builderSites = BUILDER_SITES.filter((module) =>
      /\bbuildStrengthReview\b/.test(strippedSource(module)),
    );

    assert.ok(
      builderSites.length >= 1,
      'buildStrengthReview must be exported by the F04 validation seam (card §Interface Contract)',
    );

    const builderSource = builderSites.map((module) => strippedSource(module)).join('\n');

    assert.match(
      builderSource,
      /strengthReviewSchema/,
      'the composed record is validated by the shared strengthReviewSchema (REQ-F04-2)',
    );
    assert.match(
      builderSource,
      /derivePainLevel/,
      'painLevel is derived from the stored entries, never typed (REQ-F04-1)',
    );
    assert.match(
      builderSource,
      /computeLateByHours/,
      'lateByHours comes from the shared helper over the DR-87 anchor (REQ-F04-2)',
    );
  });

  it('keeps every F03 export of sessionForm.ts untouched (F03 behaviour unchanged)', () => {
    const sessionForm = strippedSource('reviews/strength/sessionForm.ts');

    for (const name of [
      'prefillExercises',
      'sessionFormToReview',
      'canRecordEffort',
      'toggleSetDone',
      'addSet',
      'removeSet',
      'skipExercise',
      'buildStrengthDraft',
      'strengthFormFromReview',
      'strengthFormFromDraft',
    ]) {
      assert.match(
        sessionForm,
        new RegExp(`\\b${name}\\b`),
        `F04 owns the save path only: sessionForm.ts must keep ${name} (card §Risks)`,
      );
    }
  });

  it('mounts the follow-up card on Home and on /reviews and keeps one h1 on each page', () => {
    const homeCards = strippedSource('reviews/HomeReviewCards.tsx');
    const homePage = strippedSource('routes/HomePage.tsx');
    const reviewsPage = strippedSource('routes/ReviewsPage.tsx');

    assert.match(
      homeCards,
      /\bFollowUpCard\b/,
      'HomeReviewCards.tsx must mount the next-morning follow-up card (REQ-F04-4)',
    );
    assert.match(
      reviewsPage,
      /\bFollowUpCard\b/,
      '/reviews must render the next-morning follow-up card (REQ-F04-4)',
    );
    assert.match(homePage, /\bHomeReviewCards\b/, 'Home still hosts the review cards (DR-84)');

    assert.equal((homePage.match(/<h1\b/g) ?? []).length, 1, 'Home keeps its one h1 (REQ-F04-7)');
    assert.equal(
      (reviewsPage.match(/<h1\b/g) ?? []).length,
      1,
      '/reviews keeps its one h1 (REQ-F04-7, AC-F04-9)',
    );
  });
});

describe('REQ-F04-1/3/4/6 — the shared blocks, the pure derivation and the inline SVG', () => {
  it('reuses the shared pain block and the translation files in SessionReviewFields', () => {
    const fields = strippedSource('reviews/strength/SessionReviewFields.tsx');

    assert.match(
      fields,
      /PainBlock/,
      'REQ-F04-1: the after-session block uses the shared pain block',
    );
    assert.match(
      fields,
      /REVIEW_UI_EN/,
      'every label comes from REVIEW_UI_EN / REVIEW_TRANSLATION_EN (REQ-F04-7)',
    );
  });

  it('keeps the follow-up card on the injected store and the pure derivation', () => {
    const card = strippedSource('reviews/strength/FollowUpCard.tsx');

    assert.match(
      card,
      /deriveDueFollowUps/,
      'the card decides what is due with the pure deriveDueFollowUps (REQ-F04-3/4)',
    );
    assert.match(
      card,
      /listStrengthReviews/,
      'the card reads the strength reviews through the store',
    );
    assert.match(card, /listFollowUps/, 'the card reads the stored follow-ups through the store');
    assert.match(card, /saveFollowUp/, 'the card writes the follow-up through the store');
    assert.match(card, /REVIEW_UI_EN/, 'the card copy comes from REVIEW_UI_EN (REQ-F04-7)');
  });

  it('makes the chart a hand-written inline svg with an accessible summary and no chart library', () => {
    for (const module of [
      'reviews/strength/ExerciseChart.tsx',
      'reviews/strength/ExerciseHistory.tsx',
    ]) {
      assert.match(
        strippedSource(module),
        /REVIEW_UI_EN/,
        `${module} must take its copy from REVIEW_UI_EN (REQ-F04-7)`,
      );
    }

    const chart = strippedSource('reviews/strength/ExerciseChart.tsx');

    assert.match(chart, /<svg\b/, 'REQ-F04-6: the chart is an inline <svg>');
    assert.match(
      chart,
      /<title\b|<desc\b|aria-label|sr-only|visually-hidden|<table\b/,
      'REQ-F04-6: the chart carries an accessible text summary',
    );
    assert.doesNotMatch(chart, /<canvas\b/, 'REQ-F04-6: no canvas chart');
  });
});

describe('REQ-F04-8 / AGENTS — no sink, no clock, no randomness, no storage, no any', () => {
  it('holds no network, HTML, logging or dynamic-code sink in any module the card touches', () => {
    for (const module of ALL_MODULES) {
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

  it('keeps followUp.ts pure and the F04 components off the clock, randomness and browser storage', () => {
    for (const module of [...PURE_MODULES, ...F04_MODULES]) {
      const source = strippedSource(module);

      for (const [token, reason] of FORBIDDEN_CLOCK_OR_STORAGE) {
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

  it('adds no zod importer beyond the one seam the card names, and never outside reviews/**', () => {
    const importers = productionFiles(webSrc)
      .filter((file) =>
        /from\s+['"]zod['"]/.test(stripComments(readFileSync(path.join(repoRoot, file), 'utf8'))),
      )
      .sort();

    // The exact-set pin is `tests/f04/source-guards.test.mjs`; any further reviews/** zod site is
    // the pre-authorized DR-89 A.4 additive re-pin owned by the QA verification round.
    const allowed = new Set([
      'apps/web/src/api/health.ts',
      'apps/web/src/import/parse/schema.ts',
      'apps/web/src/import/types.ts',
      'apps/web/src/reviews/draft.ts',
      'apps/web/src/reviews/strength/followUp.ts',
    ]);

    for (const importer of importers) {
      assert.equal(
        allowed.has(importer),
        true,
        `unexpected zod importer ${importer} (DR-89 A.4 needs a PM-pre-authorized re-pin)`,
      );
    }

    const unexpectedF04Sites = F04_MODULES.filter(
      (module) =>
        module !== 'reviews/strength/followUp.ts' &&
        /from\s+['"]zod['"]/.test(strippedSource(module)),
    );

    assert.deepEqual(
      unexpectedF04Sites,
      [],
      'no F04 module other than the followUp.ts seam may import zod directly',
    );
  });
});

describe('DR-87 / DR-89 C — one chrome file, one option-label source', () => {
  it('keeps the chrome in reviews/translation.ts with the follow-up copy and F01/F03 keys intact', () => {
    const translation = strippedSource('reviews/translation.ts');

    assert.match(translation, /REVIEW_UI_EN/, 'translation.ts must export REVIEW_UI_EN');
    assert.match(translation, /formatReviewUi/, 'translation.ts must export formatReviewUi');

    for (const [key, value] of [
      ['homeCard.title', 'Review: {title}'],
      ['homeCard.empty', 'No reviews pending'],
      ['homeCard.pendingBadge', '{count} pending'],
      ['reviewsPage.pendingHeading', 'Pending reviews'],
      ['reviewsPage.unknownReview', 'That review is not available. Open one from the list.'],
      ['reviewsPage.intro', 'Your run reviews stay on this device. Nothing is uploaded.'],
    ]) {
      assert.equal(
        translation.includes(value),
        true,
        `${key} must stay unchanged (DR-89 C / DR-92 A)`,
      );
    }

    assert.equal(
      translation.includes('How do your legs feel today?'),
      true,
      'REQ-F04-4: the follow-up question lives in REVIEW_UI_EN (additive key)',
    );
  });

  it('removes the stale strengthPending key and any "later phase" claim for /reviews (DR-92 A)', () => {
    const translation = strippedSource('reviews/translation.ts');
    const reviewsPage = strippedSource('routes/ReviewsPage.tsx');

    assert.equal(
      /\bstrengthPending\b/.test(translation),
      false,
      'DR-92 A: reviewsPage.strengthPending is removed (the single named exception to DR-89 C)',
    );
    assert.equal(
      /Strength reviews arrive/i.test(translation),
      false,
      'DR-92 A: the stale "Strength reviews arrive in a later phase." sentence is gone',
    );
    assert.equal(
      /\bstrengthPending\b/.test(reviewsPage),
      false,
      'DR-92 A: ReviewsPage.tsx no longer renders the stale key',
    );
    assert.doesNotMatch(
      reviewsPage,
      /later phase/i,
      'DR-92 A / AC-F04-9: /reviews carries no claim that strength is unshipped',
    );
    assert.match(
      reviewsPage,
      /reviewsPage\.intro/,
      'AC-F04-9: the accurate intro line is still rendered',
    );
  });

  it('copies no shared enum label into an F04 component', () => {
    for (const module of F04_MODULES) {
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

describe('DR-83 — no new dependency, no chart library', () => {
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

  it('imports no specifier outside the delivered workspace set from any F04 module', () => {
    const allowed = new Set([
      '@coach/shared',
      '@coach/storage',
      'react',
      'react-router-dom',
      'zod',
    ]);
    const forbiddenPackages = [
      'recharts',
      'chart.js',
      'react-chartjs-2',
      'd3',
      'victory',
      '@nivo/',
      'apexcharts',
      'plotly',
      'highcharts',
      'i18next',
      'react-i18next',
      'date-fns',
      'luxon',
      'moment',
    ];

    for (const module of F04_MODULES) {
      const source = strippedSource(module);
      const specifiers = [
        ...source.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...source.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
      ].map((match) => match[1]);

      for (const specifier of specifiers) {
        if (specifier.startsWith('.')) {
          continue;
        }

        for (const forbidden of forbiddenPackages) {
          assert.equal(
            specifier.includes(forbidden),
            false,
            `apps/web/src/${module} must not import ${specifier} (DR-83: no chart/i18n library)`,
          );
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
