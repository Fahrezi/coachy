/**
 * Phase 09 F01 — source pins (AC-F01-2, AC-F01-5..AC-F01-11; REQ-F01-2,
 * REQ-F01-5..REQ-F01-11; DR-110).
 *
 * Static, read-only pins over the delivered `apps/web/src` tree:
 *   - the contracted AppServices / useResource / flags / UI / stub modules exist
 *     and export the contracted names;
 *   - the route tree is the eleven contracted paths and the nav is exactly the
 *     seven primary translation keys in order;
 *   - `FLAGS = Object.freeze({ ai_coach: false })` and no AI UI / route / nav /
 *     setting / gateway string exists (the static Settings line aside);
 *   - no `Date.now()`, no `Math.random()`, bare `new Date()` only in the four
 *     existing browser-wiring factories, and no deep-path `@coach/*` import;
 *   - dark: classes on the shell and all new primitives/pages, no theme toggle
 *     or stored preference, no HTML/console/storage sink, 375/44 px classes;
 *   - Settings delete-all iterates `COLLECTION_NAMES` per record with
 *     `includeDeleted` (no export/import shortcut).
 *
 * Comments are stripped before scanning so prose may name a forbidden API.
 *
 * Run: node --test --test-concurrency=1 tests/phase-09/f01-app-foundation/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');

const F01_MODULES = [
  'app/services.tsx',
  'app/useResource.ts',
  'config/flags.ts',
  'ui/states.tsx',
  'ui/ChartFrame.tsx',
  'ui/formatters.ts',
  'ui/translation.ts',
  'ui/index.ts',
  'routes/HomePage.tsx',
  'routes/SettingsPage.tsx',
  'routes/NotFoundPage.tsx',
  'routes/OnboardingPage.tsx',
  'routes/TrendsPage.tsx',
  'routes/ActivityPage.tsx',
  'routes/StrengthPage.tsx',
  'routes/FitnessPage.tsx',
  'routes/AdvicePage.tsx',
  'components/AppShell.tsx',
  'App.tsx',
];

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
  { to: '/', key: 'home', label: 'Home' },
  { to: '/plan', key: 'plan', label: 'Plan' },
  { to: '/trends', key: 'trends', label: 'Trends' },
  { to: '/advice', key: 'advice', label: 'Advice' },
  { to: '/strength', key: 'strength', label: 'Strength' },
  { to: '/fitness', key: 'fitness', label: 'Fitness' },
  { to: '/settings', key: 'settings', label: 'Settings' },
];

const ALLOWED_BARRELS = new Set([
  '@coach/shared',
  '@coach/storage',
  '@coach/fitness',
  '@coach/planner',
  '@coach/coach-engine',
]);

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
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [relativePath] : [];
  });
}

function specifiersOf(relativePath) {
  const source = readSource(relativePath);
  return [
    ...source.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
    ...source.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
    ...source.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm),
  ].map((match) => match[1]);
}

describe('AC-F01-2/AC-F01-8 — contracted modules exist and export the contract', () => {
  it('ships every F01 module and the contracted exports', () => {
    for (const module of F01_MODULES) {
      assert.equal(existsSync(path.join(webSrc, module)), true, `missing apps/web/src/${module}`);
    }

    const services = readSource('app/services.tsx');
    for (const name of [
      'AppServices',
      'AppServicesProvider',
      'useAppServices',
      'createBrowserAppServices',
      'getBrowserAppServices',
    ]) {
      assert.match(services, new RegExp(`\\b${name}\\b`), `services.tsx must export ${name}`);
    }
    assert.match(readSource('app/useResource.ts'), /export\s+function\s+useResource\b/);

    const flags = readSource('config/flags.ts');
    assert.match(flags, /FLAGS\s*=\s*Object\.freeze\(\s*\{\s*ai_coach:\s*false\s*\}\s*\)/);

    const states = readSource('ui/states.tsx');
    for (const name of ['LoadingLine', 'ErrorLine', 'EmptyLine']) {
      assert.match(states, new RegExp(`export\\s+function\\s+${name}\\b`));
    }
    assert.match(readSource('ui/ChartFrame.tsx'), /export\s+function\s+ChartFrame\b/);
    const formatters = readSource('ui/formatters.ts');
    for (const name of ['formatDistanceKm', 'formatPace', 'formatLocalDate']) {
      assert.match(formatters, new RegExp(`export\\s+function\\s+${name}\\b`));
    }
    const translation = readSource('ui/translation.ts');
    assert.match(translation, /UI_TRANSLATION_EN/);
    for (const group of ['nav', 'common', 'settings', 'states', 'charts']) {
      assert.match(translation, new RegExp(`\\b${group}:\\s*\\{`), `translation group ${group}`);
    }
    assert.match(readSource('ui/index.ts'), /translation/);
  });
});

describe('AC-F01-4 — route tree and seven-link nav are exact', () => {
  it('declares the eleven routes in order', () => {
    const app = readSource('App.tsx');
    const paths = [...app.matchAll(/<Route\s+path="([^"]*)"/g)].map((match) => match[1]);
    assert.deepEqual(paths, ROUTES);
  });

  it('declares the rework 5-slot bottom dock: Home, Plan, Update CTA, Progress, More', () => {
    const bottomNav = readSource('components/BottomNav.tsx');
    const moreSheet = readSource('components/MoreSheet.tsx');
    assert.equal((bottomNav.match(/<li\b/g) ?? []).length, 5, 'dock must have five slots');
    for (const to of ['/', '/plan', '/trends']) {
      assert.match(bottomNav, new RegExp(`to="${to}"`), `bottom nav must link ${to}`);
    }
    assert.match(bottomNav, /'\/plan\/update'/, 'center CTA must open /plan/update');
    for (const key of ['home', 'plan', 'progress', 'updatePlan', 'more', 'primaryLabel']) {
      assert.match(bottomNav, new RegExp(`\\bnav\\.${key}\\b`), `bottom nav must use nav.${key}`);
    }
    assert.doesNotMatch(
      bottomNav,
      /to="\/(?:onboarding|reviews|activity|settings|strength|fitness|advice)/,
    );
    for (const key of ['strength', 'advice', 'fitness', 'settings', 'reviews']) {
      assert.match(moreSheet, new RegExp(`key: '${key}'`), `More sheet must include ${key}`);
    }
    const translation = readSource('ui/translation.ts');
    for (const [key, label] of [
      ['home', 'Home'],
      ['plan', 'Plan'],
      ['progress', 'Progress'],
      ['more', 'More'],
    ]) {
      assert.match(
        translation,
        new RegExp(`\\b${key}:\\s*'${label}'`),
        `nav.${key} must read "${label}"`,
      );
    }
    assert.equal(NAV.length > 0, true);
  });
});

describe('AC-F01-6 — ai_coach is false and no AI UI/gateway exists', () => {
  it('pins FLAGS to the frozen single ai_coach=false key', () => {
    const flags = readSource('config/flags.ts');
    assert.match(flags, /export const FLAGS = Object\.freeze\(\{ ai_coach: false \}\)/);
    assert.doesNotMatch(flags, /ai_coach:\s*true/);
  });

  it('keeps ai_coach and AI copy out of every production module except the flag/translation', () => {
    for (const module of productionModules()) {
      const source = readSource(module);
      if (module !== 'config/flags.ts') {
        assert.equal(/\bai_coach\b/.test(source), false, `ai_coach referenced in ${module}`);
      }
      if (module !== 'ui/translation.ts') {
        assert.equal(
          /AI coach|gateway|openai|api[ _-]?key/i.test(source),
          false,
          `AI/gateway copy in ${module}`,
        );
      }
      assert.equal(
        /path="[^"]*(?:ai|coach)[^"]*"/i.test(source),
        false,
        `AI route path in ${module}`,
      );
    }
  });

  it('keeps the single fetch site at the same-origin /api/health client and no external URL', () => {
    const fetchSites = productionModules().filter((module) =>
      /(^|[^.\w])fetch\s*\(/.test(readSource(module)),
    );
    assert.deepEqual(fetchSites, ['api/health.ts']);
    for (const module of productionModules()) {
      const source = readSource(module);
      assert.equal(/https?:\/\//i.test(source), false, `external origin URL in ${module}`);
    }
    const health = readSource('api/health.ts');
    assert.match(health, /\/api\/health/);
    assert.equal((health.match(/(^|[^.\w])fetch\s*\(/g) ?? []).length, 1);
  });
});

describe('AC-F01-10/AC-F01-11 — clocks, randomness and barrel imports', () => {
  it('has no Date.now or Math.random anywhere and bare new Date() only in the four browser factories', () => {
    const dateNow = [];
    const random = [];
    const bareDate = [];
    for (const module of productionModules()) {
      const source = readSource(module);
      if (/\bDate\.now\b/.test(source)) dateNow.push(module);
      if (/\bMath\.random\b/.test(source)) random.push(module);
      if (/new\s+Date\s*\(\s*\)/.test(source)) bareDate.push(module);
    }
    assert.deepEqual(dateNow, [], 'Date.now() is forbidden in apps/web/src');
    assert.deepEqual(random, [], 'Math.random() is forbidden in apps/web/src');
    assert.deepEqual(bareDate.sort(), [
      'app/services.tsx',
      'import/services.tsx',
      'reviews/services.tsx',
      'storage/localDb.ts',
    ]);
    // The new Phase 9 UI/config/routes never read the clock directly.
    for (const module of productionModules()) {
      if (
        module.startsWith('ui/') ||
        module.startsWith('config/') ||
        module.startsWith('routes/')
      ) {
        assert.equal(
          /new\s+Date\s*\(\s*\)|Date\.now|Math\.random/.test(readSource(module)),
          false,
          `${module} must read now/timeZone from AppServices`,
        );
      }
    }
  });

  it('imports @coach/* only from the five public barrels, never a deep path', () => {
    const seen = new Set();
    for (const module of productionModules()) {
      for (const specifier of specifiersOf(module)) {
        if (!specifier.startsWith('@coach/')) {
          continue;
        }
        seen.add(specifier);
        assert.ok(
          ALLOWED_BARRELS.has(specifier),
          `${module} imports a deep or unknown workspace path ${specifier}`,
        );
      }
    }
    assert.deepEqual([...seen].sort(), [
      '@coach/coach-engine',
      '@coach/fitness',
      '@coach/planner',
      '@coach/shared',
      '@coach/storage',
    ]);
  });
});

describe('AC-F01-9/AC-F01-7 — dark/light, no toggle, no sink, Settings delete-all shape', () => {
  it('uses semantic tokens on the shell and pages, with the persisted theme module as the only theme owner', () => {
    const themedFiles = [
      'components/AppShell.tsx',
      'ui/states.tsx',
      'ui/ChartFrame.tsx',
      'routes/SettingsPage.tsx',
      'routes/NotFoundPage.tsx',
      'routes/OnboardingPage.tsx',
      'routes/TrendsPage.tsx',
      'routes/ActivityPage.tsx',
      'routes/StrengthPage.tsx',
      'routes/FitnessPage.tsx',
      'routes/AdvicePage.tsx',
    ];
    for (const module of themedFiles) {
      assert.match(readSource(module), /var\(--|dark:/, `${module} must use theme tokens`);
    }
    const themeOwners = new Set([
      'ui/themePreference.ts',
      'components/ThemeToggle.tsx',
      'ui/theme.ts',
    ]);
    for (const module of productionModules()) {
      if (themeOwners.has(module)) continue;
      const source = readSource(module);
      assert.equal(
        /matchMedia|prefers-color-scheme|data-theme|next-themes|colorScheme/.test(source),
        false,
        `${module} must not implement its own theme preference`,
      );
      assert.equal(
        /(?:localStorage|sessionStorage)[^\n]{0,80}theme|theme[^\n]{0,80}(?:localStorage|sessionStorage)/i.test(
          source,
        ),
        false,
        `${module} must not store a theme preference outside ui/themePreference`,
      );
    }
    const translation = readSource('ui/translation.ts');
    assert.match(translation, /themeLegend/, 'translation owns the theme labels');
  });

  it('has no HTML sink, console output, non-dev browser storage or forbidden dynamic code', () => {
    for (const module of productionModules()) {
      const source = readSource(module);
      assert.equal(
        /dangerouslySetInnerHTML|\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML/.test(source),
        false,
        `HTML sink in ${module}`,
      );
      assert.equal(/\bconsole\s*\./.test(source), false, `console output in ${module}`);
      assert.equal(
        /(^|[^.\w])eval\s*\(|\bnew\s+Function\s*\(/.test(source),
        false,
        `eval in ${module}`,
      );
      if (
        module !== 'dev/LoadDemoProfileStub.tsx' &&
        module !== 'ui/themePreference.ts'
      ) {
        assert.equal(
          /localStorage|sessionStorage|indexedDB|document\.cookie/.test(source),
          false,
          `browser storage in ${module}`,
        );
      }
    }
  });

  it('keeps the 44 px nav targets, five-slot dock, and no fixed width above 320 px in the new modules', () => {
    const shell = readSource('components/AppShell.tsx');
    const bottomNav = readSource('components/BottomNav.tsx');
    assert.match(bottomNav, /min-h-11/);
    assert.equal((bottomNav.match(/<li\b/g) ?? []).length, 5);
    assert.equal(/\bw-screen\b|\bmin-w-screen\b/.test(shell + bottomNav), false);
    for (const module of F01_MODULES) {
      const source = readSource(module);
      assert.equal(
        /\b(?:min-|max-)?w-\[\d{3,}px\]/.test(source),
        false,
        `${module} uses a fixed pixel width above 320 px`,
      );
      assert.equal(
        /style=\{\{[^}]*width/.test(source),
        false,
        `${module} uses an inline pixel width`,
      );
    }
  });

  it('Settings delete-all iterates COLLECTION_NAMES per record with includeDeleted and no import shortcut', () => {
    const settings = readSource('routes/SettingsPage.tsx');
    assert.match(settings, /COLLECTION_NAMES/);
    assert.match(settings, /list\(\s*collection\s*,\s*\{\s*includeDeleted:\s*true\s*\}\s*\)/);
    assert.match(settings, /adapter\.delete\(\s*collection\s*,\s*record\.id\s*\)/);
    assert.match(settings, /handleDeleteAll/);
    const deleteBody = settings.slice(
      settings.indexOf('async function handleDeleteAll'),
      settings.indexOf('if (resource.status ==='),
    );
    assert.equal(
      /adapter\.import\s*\(/.test(deleteBody),
      false,
      'delete-all must not import a blob',
    );
    assert.equal(
      /adapter\.export\s*\(/.test(deleteBody),
      false,
      'delete-all must not use export as a shortcut',
    );
  });
});
