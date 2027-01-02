/**
 * Phase 09 F04 — source pins (AC-F04-1..AC-F04-12; REQ-F04-1..REQ-F04-12;
 * DR-108/110/111/113; Review §7E).
 *
 * Static, read-only pins over the F04 production files only: the F04 routes plus
 * every new production module added under `dashboard/**`, `reviews/**`, `app/**`
 * or `ui/**` (the F03/F01 baseline file names are listed below and skipped, so
 * existing Phase 7 review files are never mis-attributed to F04):
 *   - the contracted exports exist (`saveWeeklyReview`, `weeklyReviewDue`, the
 *     chart series) and the card's oracles are reused (`matchActivities`,
 *     `computeReadiness`, the one context builder, `ChartFrame`,
 *     `weeklyReviewSchema`, `REVIEW_TRANSLATION_EN`);
 *   - no package calculation/status rule is re-implemented, no new dependency,
 *     no network/AI/clock/randomness/timers, no HTML sink/console/browser
 *     storage/adapter construction;
 *   - only `activities` (note editor) and `weeklyReviews` (weekly card) are
 *     written, and nothing is deleted;
 *   - every chart uses ChartFrame with no animation/canvas, 375 px / 44 px /
 *     dark: classes and the one translation file own the copy;
 *   - `apps/web` keeps the exact F01 dependency set and scripts.
 *
 * Comments are stripped before scanning so prose may name a forbidden API.
 *
 * Run: node --test --test-concurrency=1 tests/phase-09/f04-plan-activity-trends-7e/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');

const DASHBOARD_BASELINE = new Set([
  'AdjustmentsSection.tsx',
  'AdviceCardsSection.tsx',
  'AdviceScreen.tsx',
  'DiffRows.tsx',
  'fixtures.ts',
  'HomeDashboard.tsx',
  'LastActivitySection.tsx',
  'snapshot.ts',
  'TodaySection.tsx',
  'useDashboard.ts',
]);

const REVIEWS_BASELINE = new Set([
  'components/ChipGroup.tsx',
  'components/NoteField.tsx',
  'components/PainBlock.tsx',
  'components/ScaleRow.tsx',
  'draft.ts',
  'HomeReviewCards.tsx',
  'pending.ts',
  'run/runForm.ts',
  'run/RunReviewDetails.tsx',
  'run/RunReviewScreen.tsx',
  'services.tsx',
  'store.ts',
  'strength/ExerciseCard.tsx',
  'strength/ExerciseChart.tsx',
  'strength/ExerciseHistory.tsx',
  'strength/followUp.ts',
  'strength/FollowUpCard.tsx',
  'strength/sessionForm.ts',
  'strength/SessionReviewFields.tsx',
  'strength/StrengthSessionScreen.tsx',
  'strength/templates.ts',
  'translation.ts',
]);

const APP_BASELINE = new Set(['services.tsx', 'useResource.ts']);
const UI_BASELINE = new Set([
  'ChartFrame.tsx',
  'formatters.ts',
  'index.ts',
  'states.tsx',
  'translation.ts',
]);

const F04_ROUTES = [
  'routes/PlanPage.tsx',
  'routes/ActivityPage.tsx',
  'routes/StrengthPage.tsx',
  'routes/TrendsPage.tsx',
  'routes/HomePage.tsx',
];

const WEB_DEPENDENCIES = [
  '@coach/coach-engine',
  '@coach/fitness',
  '@coach/planner',
  '@coach/shared',
  '@coach/storage',
  '@radix-ui/react-dialog',
  '@radix-ui/react-label',
  '@radix-ui/react-popover',
  '@radix-ui/react-progress',
  '@radix-ui/react-radio-group',
  '@radix-ui/react-scroll-area',
  '@radix-ui/react-select',
  '@radix-ui/react-separator',
  '@radix-ui/react-slot',
  '@radix-ui/react-switch',
  '@radix-ui/react-tabs',
  '@radix-ui/react-tooltip',
  'class-variance-authority',
  'clsx',
  'fast-xml-parser',
  'fit-file-parser',
  'lucide-react',
  'motion',
  'react',
  'react-dom',
  'react-router-dom',
  'tailwind-merge',
  'zod',
];

const WEB_DEV_DEPENDENCIES = [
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
];

const ALLOWED_BARRELS = new Set([
  '@coach/shared',
  '@coach/storage',
  '@coach/fitness',
  '@coach/planner',
  '@coach/coach-engine',
]);

const CHART_SERIES_EXPORTS = ['BarSeries', 'LineSeries', 'TimelineDots'];
const WEEKLY_EXPORTS = ['saveWeeklyReview', 'weeklyReviewDue'];

const PACKAGE_OWNED = [
  'matchActivities',
  'resolvePlannedSessionId',
  'derivePendingReviews',
  'computeReadiness',
  'derivePainLevel',
  'selectBaselineVdot',
  'trainingPaces',
  'vdotFromResult',
  'feasibility',
  'generatePlan',
  'rebaselinePlan',
  'diffPlans',
  'parseTemplate',
  'evaluate',
  'applyAdjustment',
  'undoAdjustment',
  'validateAdjustment',
];

const TEST_DATA_MODULE = /fixtures?\.tsx?$/i;

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

function productionFilesUnder(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      return productionFilesUnder(path.join(dir, entry.name)).map(
        (child) => `${entry.name}/${child}`,
      );
    }
    if (
      !/\.tsx?$/.test(entry.name) ||
      /\.test\.tsx?$/.test(entry.name) ||
      TEST_DATA_MODULE.test(entry.name)
    ) {
      return [];
    }
    return [entry.name];
  });
}

function newModules(dirName, baseline) {
  return productionFilesUnder(path.join(webSrc, dirName))
    .filter((file) => !baseline.has(file))
    .map((file) => `${dirName}/${file}`);
}

const newDashboard = newModules('dashboard', DASHBOARD_BASELINE);
const newReviews = newModules('reviews', REVIEWS_BASELINE);
const newApp = newModules('app', APP_BASELINE);
const newUi = newModules('ui', UI_BASELINE);

const F04_MODULES = [
  ...new Set([...newDashboard, ...newReviews, ...newApp, ...newUi, ...F04_ROUTES]),
].filter((relativePath) => existsSync(path.join(webSrc, relativePath)));

function readSource(relativePath) {
  return stripComments(readFileSync(path.join(webSrc, relativePath), 'utf8'));
}

function specifiersOf(source) {
  return [
    ...source.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
    ...source.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
    ...source.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm),
  ].map((match) => match[1]);
}

function exportPattern(name) {
  return new RegExp(
    `(?:export\\s+(?:async\\s+)?(?:function|const|let|type|interface|class)\\s+${name}\\b|export\\s+(?:type\\s+)?\\{[^}]*\\b${name}\\b[^}]*\\})`,
  );
}

const moduleSources = new Map(F04_MODULES.map((module) => [module, readSource(module)]));
const allSource = [...moduleSources.values()].join('\n');
const tsxModules = F04_MODULES.filter((module) => module.endsWith('.tsx'));
const translationSource = readSource('ui/translation.ts');

describe('F04 contract — modules, exports and the reused oracles', () => {
  it('ships new dashboard + reviews modules, the F04 routes and every contracted export', () => {
    for (const route of F04_ROUTES) {
      assert.equal(existsSync(path.join(webSrc, route)), true, `missing apps/web/src/${route}`);
    }
    assert.ok(newDashboard.length > 0, 'F04 must add modules under apps/web/src/dashboard');
    assert.ok(newReviews.length > 0, 'F04 must add modules under apps/web/src/reviews');
    assert.ok(tsxModules.length > 0, 'F04 must ship TSX screens');

    for (const name of [...WEEKLY_EXPORTS, ...CHART_SERIES_EXPORTS]) {
      assert.match(allSource, exportPattern(name), `F04 must export ${name}`);
    }
    assert.match(readSource('import/ImportPanel.tsx'), exportPattern('ImportPanel'));
    assert.match(readSource('import/ImportPanel.tsx'), exportPattern('selectPlan'));
    assert.match(
      readSource('reviews/strength/StrengthSessionScreen.tsx'),
      exportPattern('StrengthSessionScreen'),
      'the Phase 7 strength session screen is reused, never replaced',
    );
  });

  it('reuses matchActivities, computeReadiness, the context builder, ChartFrame, weeklyReviewSchema and REVIEW_TRANSLATION_EN', () => {
    assert.match(allSource, /\bmatchActivities\s*\(/, 'Plan statuses must call matchActivities');
    assert.match(allSource, /\bcomputeReadiness\s*\(/, 'readiness must call computeReadiness');
    assert.match(
      allSource,
      /buildEvaluateContext|loadEngineRecords|advice\/context/,
      'Trends readiness must use the one F03 context builder',
    );
    assert.match(allSource, /\bChartFrame\b/, 'every chart uses the F01 ChartFrame');
    assert.match(
      allSource,
      /\bweeklyReviewSchema\b/,
      'the weekly review validates with the shared schema',
    );
    assert.match(
      allSource,
      /['"]weeklyReviews['"]/,
      'the weekly review writes the weeklyReviews collection',
    );
    assert.match(
      allSource,
      /\bREVIEW_TRANSLATION_EN\b/,
      'review labels come from the shared translation',
    );
    assert.match(
      allSource,
      /\bderivePainLevel\b/,
      'the derived pain level comes from @coach/shared',
    );
  });

  it('never re-implements a package or status derivation in the F04 modules', () => {
    for (const name of PACKAGE_OWNED) {
      const pattern = new RegExp(
        `(?:^|\\n)\\s*(?:export\\s+)?(?:async\\s+)?(?:function|const|let)\\s+${name}\\b`,
      );
      assert.equal(
        pattern.test(allSource),
        false,
        `apps/web/src F04 modules must not define their own ${name}`,
      );
    }
    assert.equal(
      /\bfunction\s+StrengthSessionScreen\b|\bconst\s+StrengthSessionScreen\b/.test(allSource),
      false,
      'no second strength session form is defined under F04',
    );
  });
});

describe('F04 guardrails — no network, AI, clock, randomness or timers', () => {
  it('has no fetch, network API, external URL, AI/gateway surface or source:"ai" literal', () => {
    for (const module of F04_MODULES) {
      const source = moduleSources.get(module) ?? '';
      assert.equal(/(^|[^.\w])fetch\s*\(/.test(source), false, `fetch in ${module}`);
      assert.equal(
        /\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|navigator\.sendBeacon/.test(source),
        false,
        `network API in ${module}`,
      );
      assert.equal(/https?:\/\//i.test(source), false, `external URL in ${module}`);
      assert.equal(
        /\bgateway\b|\bopenai\b|api[ _-]?key|provider key/i.test(source),
        false,
        `AI/gateway copy in ${module}`,
      );
      assert.equal(/\bai_coach\b/.test(source), false, `ai_coach referenced in ${module}`);
      assert.equal(
        /\bsource\s*:\s*['"]ai['"]/.test(source),
        false,
        `a source: 'ai' record in ${module}`,
      );
    }
  });

  it('never reads the clock or randomness and runs no timer/animation loop', () => {
    for (const module of F04_MODULES) {
      const source = moduleSources.get(module) ?? '';
      assert.equal(/\bDate\.now\b/.test(source), false, `Date.now() in ${module}`);
      assert.equal(/\bMath\.random\b/.test(source), false, `Math.random() in ${module}`);
      assert.equal(/new\s+Date\s*\(\s*\)/.test(source), false, `bare new Date() in ${module}`);
      assert.equal(
        /\bsetInterval\s*\(|\bsetTimeout\s*\(|requestAnimationFrame\s*\(/.test(source),
        false,
        `timer/polling in ${module}`,
      );
    }
  });
});

describe('F04 guardrails — no HTML sink, console, browser storage or adapter construction', () => {
  it('has no dangerous HTML, eval, console output, browser storage or local adapter build', () => {
    for (const module of F04_MODULES) {
      const source = moduleSources.get(module) ?? '';
      assert.equal(
        /dangerouslySetInnerHTML|\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML/.test(source),
        false,
        `HTML sink in ${module}`,
      );
      assert.equal(
        /(^|[^.\w])eval\s*\(|\bnew\s+Function\s*\(/.test(source),
        false,
        `dynamic code in ${module}`,
      );
      assert.equal(/\bconsole\s*\./.test(source), false, `console output in ${module}`);
      if (module !== 'ui/themePreference.ts') {
        assert.equal(
          /localStorage|sessionStorage|indexedDB|document\.cookie|new\s+Dexie\b/.test(source),
          false,
          `browser storage/database in ${module}`,
        );
      }
      assert.equal(
        /createLocalAdapter|createBrowserAdapter|createBrowserAppServices|createReviewStore/.test(
          source,
        ),
        false,
        `adapter/store construction in ${module} (the AppServices seam owns it)`,
      );
    }
  });

  it('imports @coach/* only through the five public barrels, never a deep path', () => {
    for (const module of F04_MODULES) {
      for (const specifier of specifiersOf(moduleSources.get(module) ?? '')) {
        if (!specifier.startsWith('@coach/')) continue;
        assert.ok(
          ALLOWED_BARRELS.has(specifier),
          `${module} imports a deep or unknown workspace path ${specifier}`,
        );
      }
      assert.equal(
        /@coach\/[a-z-]+\/src\//.test(moduleSources.get(module) ?? ''),
        false,
        `${module} imports a deep workspace source path`,
      );
    }
  });
});

describe('F04 guardrails — privacy: only the note and the weekly review are written', () => {
  it('writes only activities and weeklyReviews, deletes nothing and never stores a template', () => {
    const writeCollections = [...allSource.matchAll(/\.write\s*\(\s*['"]([^'"]+)['"]/g)].map(
      (match) => match[1],
    );
    for (const collection of writeCollections) {
      assert.ok(
        collection === 'activities' || collection === 'weeklyReviews',
        `F04 must not write the "${collection}" collection`,
      );
    }
    assert.equal(
      /\b(?:adapter|store)\.delete\s*\(/.test(allSource),
      false,
      'the F04 read screens delete no stored records',
    );
    assert.equal(
      /\.write\s*\(\s*['"]templates['"]/.test(allSource),
      false,
      'templates are never stored',
    );
  });
});

describe('F04 guardrails — charts, 375 px/44 px/dark, translation ownership and dependency pins', () => {
  it('draws charts with ChartFrame and no animation/canvas or fixed wide layout', () => {
    assert.match(allSource, /ChartFrame/);
    for (const module of F04_MODULES) {
      const source = moduleSources.get(module) ?? '';
      assert.equal(
        /<animate\b|<animateTransform\b|<animateMotion\b|@keyframes/.test(source),
        false,
        `SVG/CSS animation in ${module}`,
      );
      assert.equal(/\banimate-/.test(source), false, `animation class in ${module}`);
      assert.equal(/<canvas\b/.test(source), false, `canvas chart in ${module}`);
      const widths = [...source.matchAll(/\b(?:min-|max-)?w-\[(\d{3,})px\]/g)];
      for (const match of widths) {
        const pixels = Number(match[1]);
        assert.ok(pixels <= 375, `${module} uses fixed width ${pixels}px (must fit 375 px)`);
      }
      assert.equal(
        /style=\{\{[^}]*width/.test(source),
        false,
        `${module} uses an inline pixel width`,
      );
      assert.equal(
        /matchMedia|prefers-color-scheme|data-theme|next-themes|colorScheme/.test(source),
        false,
        `${module} implements a theme toggle/preference`,
      );
    }
  });

  it('carries dark: variants and 44 px targets, and consumes the one translation file', () => {
    assert.match(allSource, /dark:/, 'F04 screens must carry dark: variants');
    assert.match(allSource, /min-h-11|h-11/, 'F04 interactive targets must be at least 44 px');

    for (const route of [
      'routes/PlanPage.tsx',
      'routes/ActivityPage.tsx',
      'routes/StrengthPage.tsx',
      'routes/TrendsPage.tsx',
    ]) {
      assert.match(
        moduleSources.get(route) ?? '',
        /UI_TRANSLATION_EN|ui\/translation/,
        `${route} must consume the one translation file`,
      );
    }
    assert.match(
      translationSource,
      /import an activity/i,
      'translation.ts owns the "Import an activity" section label',
    );
    for (const label of ['Legs felt heavy', 'Foot arch', 'Very strong', 'Slight niggle']) {
      assert.equal(
        allSource.includes(label),
        false,
        `the review label "${label}" comes from REVIEW_TRANSLATION_EN, not a component`,
      );
    }
  });

  it('leaves apps/web with exactly the F01 dependency set and scripts (no new dependency)', () => {
    const webPkg = JSON.parse(
      readFileSync(path.join(repoRoot, 'apps', 'web', 'package.json'), 'utf8'),
    );
    assert.deepEqual(Object.keys(webPkg.dependencies).sort(), WEB_DEPENDENCIES);
    assert.deepEqual(Object.keys(webPkg.devDependencies).sort(), WEB_DEV_DEPENDENCIES);
    assert.deepEqual(webPkg.scripts, {
      build: 'vite build',
      deploy: 'wrangler pages deploy dist',
      dev: 'vite',
      preview: 'vite preview',
      typecheck: 'tsc --noEmit',
    });
  });
});
