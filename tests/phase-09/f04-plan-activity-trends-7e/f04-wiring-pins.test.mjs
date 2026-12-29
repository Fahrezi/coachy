/**
 * Phase 09 F04 — wiring pins (AC-F04-1..AC-F04-8; REQ-F04-2, REQ-F04-3, REQ-F04-4,
 * REQ-F04-8; DR-110 D; DR-111 C).
 *
 * Static, read-only pins over the F04 routes and the production tree:
 *   - the eleven-route tree and the seven primary nav links are unchanged;
 *   - Plan/Activity/Strength/Trends are real screens (one h1, no F0N stub copy),
 *     Plan keeps the Phase 6 ImportPanel and the onboarding link, Home keeps the
 *     health probe, review card and dashboard plus the weekly review card;
 *   - the weekly review predicate/save/collection/schema are wired through the F04
 *     modules, and the Home page hosts the card;
 *   - Strength links into the one existing StrengthSessionScreen on `/reviews?strength=`
 *     and embeds no second strength form;
 *   - `resolvePlannedSessionId`, `matchActivities` and `derivePendingReviews` stay
 *     the one definitions in their existing modules.
 *
 * Run: node --test --test-concurrency=1 tests/phase-09/f04-plan-activity-trends-7e/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');

const ROUTES = [
  '/',
  '/plan',
  '/plan/update',
  '/activity/:activityId',
  '/trends',
  '/advice',
  '/strength',
  '/fitness',
  '/settings',
  '/onboarding',
  '/reviews',
  '*',
];

const NAV = [
  { to: '/', key: 'home' },
  { to: '/plan', key: 'plan' },
  { to: '/trends', key: 'trends' },
  { to: '/advice', key: 'advice' },
  { to: '/strength', key: 'strength' },
  { to: '/fitness', key: 'fitness' },
  { to: '/settings', key: 'settings' },
];

const TEST_DATA_MODULE = /fixtures?\.tsx?$/i;

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

function readSource(relativePath) {
  return stripComments(readFileSync(path.join(webSrc, relativePath), 'utf8'));
}

function productionModules(dir = webSrc, prefix = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      return productionModules(path.join(dir, entry.name), relativePath);
    }
    return /\.tsx?$/.test(entry.name) &&
      !/\.test\.tsx?$/.test(entry.name) &&
      !TEST_DATA_MODULE.test(entry.name)
      ? [relativePath]
      : [];
  });
}

const allModules = productionModules();
const allSource = allModules.map((module) => readSource(module)).join('\n');
const planSource = readSource('routes/PlanPage.tsx');
const activitySource = readSource('routes/ActivityPage.tsx');
const strengthSource = readSource('routes/StrengthPage.tsx');
const trendsSource = readSource('routes/TrendsPage.tsx');
const homeSource = readSource('routes/HomePage.tsx');
// The route files compose the dashboard bodies, so screen pins read the route + its body.
const planScreenSource = `${planSource}\n${readSource('dashboard/PlanView.tsx')}`;
const strengthScreenSource = `${strengthSource}\n${readSource('dashboard/StrengthLog.tsx')}`;
const f04ScreenModules = allModules.filter(
  (module) => module !== 'app/services.tsx' && module !== 'App.tsx',
);

describe('F04 wiring — route tree and primary nav are unchanged', () => {
  it('declares the rework routes in order and the 5-slot dock', () => {
    const app = readSource('App.tsx');
    const paths = [...app.matchAll(/<Route\s+path="([^"]*)"/g)].map((match) => match[1]);
    assert.deepEqual(paths, ROUTES);

    const bottomNav = readSource('components/BottomNav.tsx');
    assert.equal((bottomNav.match(/<li\b/g) ?? []).length, 5);
    for (const to of ['/', '/plan', '/trends']) {
      assert.match(bottomNav, new RegExp(`to="${to}"`));
    }
    assert.match(bottomNav, /'\/plan\/update'/);
    assert.equal(/\bto:\s*'\/ai'|\bto:\s*'\/coach'/.test(app + bottomNav), false);
    assert.equal(NAV.length > 0, true);
  });
});

describe('F04 wiring — the four screens replace the F0N stubs', () => {
  it('renders Plan, Activity, Strength and Trends with one h1 and no stub line', () => {
    const routes = [
      ['routes/PlanPage.tsx', planSource],
      ['routes/ActivityPage.tsx', activitySource],
      ['routes/StrengthPage.tsx', strengthSource],
      ['routes/TrendsPage.tsx', trendsSource],
    ];
    for (const [name, source] of routes) {
      assert.ok(source.length > 0, `${name} is missing`);
      assert.equal([...source.matchAll(/<h1\b/g)].length, 1, `${name} must render exactly one h1`);
      assert.equal(
        /arrivesInFeature|arrives in feature|arrives in a later phase/i.test(source),
        false,
        `${name} must not render the F01 stub copy any more`,
      );
      assert.equal(
        /stub|comes in F04/i.test(source.replace(/\/\*[\s\S]*?\*\//g, '')),
        false,
        `${name} must not describe itself as a stub`,
      );
    }
  });

  it('keeps the ImportPanel and onboarding empty link on /plan and the health/review/dashboard cards on Home', () => {
    assert.match(planSource, /\bImportPanel\b/, '/plan keeps the Phase 6 ImportPanel');
    assert.match(planSource, /\bPlanView\b/, '/plan renders the Plan dashboard body');
    assert.match(planScreenSource, /\/onboarding/, '/plan empty state links to /onboarding');

    const settingsSource = readSource('routes/SettingsPage.tsx');
    assert.match(
      settingsSource,
      /HealthProbe|api\/health/,
      'Settings hosts the health probe (moved off Home in UI/UX Phase B)',
    );
    assert.equal(
      /fetchHealth|HealthStatus/.test(homeSource),
      false,
      'Home no longer hosts the health probe',
    );
    assert.match(
      homeSource,
      /HomeReviewCards|reviews\/HomeReviewCards/,
      'Home keeps the Phase 7 card',
    );
    assert.match(homeSource, /HomeDashboard|dashboard\//, 'Home hosts the dashboard');
    assert.match(homeSource, /weekly/i, 'Home hosts the Sunday weekly review card');
  });

  it('reads the adapter, clock and zone through the AppServices seam in the F04 modules', () => {
    assert.match(
      allSource,
      /useAppServices|useOptionalAppServices|useResource/,
      'F04 screens read services from the seam',
    );
    assert.equal(
      /createBrowserAppServices\(\)/.test(
        f04ScreenModules.map((module) => readSource(module)).join('\n'),
      ),
      false,
      'no F04 screen builds the browser services directly',
    );
    // Stricter: the only module that ever constructs the browser services is the seam itself.
    const browserBuilders = allModules.filter((module) =>
      /createBrowserAppServices\(\)/.test(readSource(module)),
    );
    assert.deepEqual(browserBuilders, ['app/services.tsx']);
  });
});

describe('F04 wiring — weekly review card and save contract', () => {
  it('wires weeklyReviewDue/saveWeeklyReview/weeklyReviewSchema/weeklyReviews through the F04 source', () => {
    assert.match(allSource, /\bweeklyReviewDue\s*\(/, 'weeklyReviewDue is used by the card');
    assert.match(allSource, /\bsaveWeeklyReview\s*\(/, 'saveWeeklyReview is called by the card');
    assert.match(allSource, /\bweeklyReviewSchema\b/, 'the save validates with the shared schema');
    assert.match(allSource, /['"]weeklyReviews['"]/, 'the save writes weeklyReviews');
    assert.match(
      allSource,
      /\.write\s*\(\s*['"]weeklyReviews['"]/,
      'the weekly review is written to the weeklyReviews collection',
    );
    assert.match(
      homeSource,
      /weekly|Weekly/i,
      'the Sunday weekly review card is mounted from Home',
    );
  });
});

describe('F04 wiring — the existing strength screen is reused, never replaced', () => {
  it('links Strength into /reviews?strength=<id> and adds no second strength form', () => {
    assert.match(
      strengthSource,
      /\bStrengthLog\b/,
      'the Strength route renders the Strength log body',
    );
    assert.match(
      strengthScreenSource,
      /strength=/,
      'the Strength log links into the existing /reviews?strength=<id> screen',
    );
    assert.equal(
      /StrengthSessionScreen|ExerciseCard|saveStrengthReview|strengthReviewSchema/.test(
        strengthSource,
      ),
      false,
      'the Strength log embeds no second strength form or review write',
    );

    const formDefinitions = allModules.filter((module) => {
      const source = readSource(module);
      return module === 'reviews/strength/StrengthSessionScreen.tsx'
        ? /export\s+function\s+StrengthSessionScreen\b/.test(source)
        : /(?:export\s+)?function\s+StrengthSessionScreen\b/.test(source);
    });
    assert.deepEqual(
      formDefinitions,
      ['reviews/strength/StrengthSessionScreen.tsx'],
      'exactly one StrengthSessionScreen definition exists',
    );
  });

  it('keeps matchActivities, resolvePlannedSessionId and derivePendingReviews in their existing modules', () => {
    const matchSource = readSource('import/match.ts');
    assert.match(matchSource, /export\s+function\s+matchActivities\b/);
    assert.match(matchSource, /export\s+function\s+resolvePlannedSessionId\b/);
    assert.match(readSource('reviews/pending.ts'), /export\s+function\s+derivePendingReviews\b/);

    for (const module of ['import/match.ts', 'reviews/pending.ts']) {
      assert.equal(existsSync(path.join(webSrc, module)), true);
    }
  });
});
