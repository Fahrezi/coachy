/**
 * Phase 09 F03 — source pins (AC-F03-1, AC-F03-2, AC-F03-8, AC-F03-9;
 * REQ-F03-1, REQ-F03-2, REQ-F03-8, REQ-F03-9, REQ-F03-10; DR-108/110/111).
 *
 * Static, read-only pins over the F03 production files only (the `advice/**` and
 * `dashboard/**` modules plus `routes/HomePage.tsx` and `routes/AdvicePage.tsx`):
 *   - the contracted engine exports exist and the context builder reuses the
 *     package oracles (`selectBaselineVdot`, `trainingPaces`, `evaluate`,
 *     `applyAdjustment`, `undoAdjustment`, `validateAdjustment`, `RULES`);
 *   - no network, no AI/gateway copy, no `source: 'ai'`, no clock or randomness,
 *     no timers/polling, no deep `@coach/*` import, no re-implemented calculation,
 *     no hardcoded rule id or rule message;
 *   - no HTML sink, console output, browser storage or dynamic code;
 *   - only `advice`, `adjustments` and `plans` are written, and no plan row is
 *     deleted (append-only versions for Undo);
 *   - all copy lives in `ui/translation.ts`, 375 px / 44 px / dark classes, no
 *     theme toggle, and `apps/web` keeps the exact F01 dependency set.
 *
 * Comments are stripped before scanning so prose may name a forbidden API.
 *
 * Run: node --test --test-concurrency=1 tests/phase-09/f03-dashboard-home-advice/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');

const ALLOWED_BARRELS = new Set([
  '@coach/shared',
  '@coach/storage',
  '@coach/fitness',
  '@coach/planner',
  '@coach/coach-engine',
]);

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

const ENGINE_EXPORTS = [
  'runEngine',
  'acceptAdjustment',
  'rejectAdjustment',
  'undoLastAccepted',
  'buildEvaluateContext',
];

const PACKAGE_OWNED = [
  'evaluate',
  'applyAdjustment',
  'undoAdjustment',
  'validateAdjustment',
  'computeReadiness',
  'proposeAdjustment',
  'diffPlans',
  'selectBaselineVdot',
  'trainingPaces',
  'generatePlan',
  'rebaselinePlan',
  'parseTemplate',
  'feasibility',
  'equivalentTime',
];

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

/**
 * Test-data modules that live next to the colocated tests (`fixtures.ts`,
 * `test-fixtures.ts`) are not part of the delivered UI — they are never imported by
 * app code — so the source pins scan production modules only. The rule-message pin
 * below still applies to every production module.
 */
const TEST_DATA_MODULE = /^(?:test-)?fixtures?\.tsx?$/;

function productionFilesUnder(dir, prefix = '') {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) return productionFilesUnder(path.join(dir, entry.name), relativePath);
    return /\.tsx?$/.test(entry.name) &&
      !/\.test\.tsx?$/.test(entry.name) &&
      !TEST_DATA_MODULE.test(entry.name)
      ? [relativePath]
      : [];
  });
}

/**
 * Phase 09 F04 QA-only re-pin (DR-111 C, exact and stricter): F04 adds its own
 * modules under the shared `dashboard/**` directory (`PlanView`, `ActivityDetail`,
 * `StrengthLog`, `TrendsScreen`, `records`, `charts`, `ReviewMarkers`, `trendsData`,
 * `trendsFixture`). The F03 pins below stay scoped to the exact F03-owned dashboard
 * modules (pinned by name, so an F03-file change still fails); the F04 modules are
 * pinned by `tests/phase-09/f04-plan-activity-trends-7e/f04-source-pins.test.mjs`.
 */
const F03_DASHBOARD_MODULES = [
  'dashboard/AdjustmentsSection.tsx',
  'dashboard/AdviceCardsSection.tsx',
  'dashboard/AdviceScreen.tsx',
  'dashboard/DiffRows.tsx',
  'dashboard/HomeDashboard.tsx',
  'dashboard/LastActivitySection.tsx',
  'dashboard/TodaySection.tsx',
  'dashboard/snapshot.ts',
  'dashboard/useDashboard.ts',
];

for (const module of F03_DASHBOARD_MODULES) {
  assert.equal(existsSync(path.join(webSrc, module)), true, `missing apps/web/src/${module}`);
}

const F03_MODULES = [
  ...productionFilesUnder(path.join(webSrc, 'advice'), 'advice'),
  ...F03_DASHBOARD_MODULES,
  'routes/HomePage.tsx',
  'routes/AdvicePage.tsx',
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

const moduleSources = new Map(F03_MODULES.map((module) => [module, readSource(module)]));
const allSource = [...moduleSources.values()].join('\n');
const adviceSource = F03_MODULES.filter((module) => module.startsWith('advice/'))
  .map((module) => moduleSources.get(module) ?? '')
  .join('\n');
const tsxModules = F03_MODULES.filter((module) => module.endsWith('.tsx'));
const translationSource = readSource('ui/translation.ts');

describe('F03 contract — modules and the engine exports', () => {
  it('ships the advice modules, both routes and every contracted export', () => {
    assert.equal(existsSync(path.join(webSrc, 'advice', 'engine.ts')), true, 'advice/engine.ts');
    assert.equal(existsSync(path.join(webSrc, 'routes', 'HomePage.tsx')), true);
    assert.equal(existsSync(path.join(webSrc, 'routes', 'AdvicePage.tsx')), true);
    assert.ok(adviceSource.length > 0, 'apps/web/src/advice must ship the engine integration');

    for (const name of ENGINE_EXPORTS) {
      assert.match(adviceSource, exportPattern(name), `apps/web/src/advice must export ${name}`);
    }
    for (const name of ['EngineRun', 'AdjustResult', 'UndoResult']) {
      assert.match(adviceSource, new RegExp(`\\b${name}\\b`), `the contract type ${name}`);
    }
  });

  it('reuses the package oracles instead of recomputing them', () => {
    assert.match(adviceSource, /\bevaluate\s*\(/, 'runEngine must call evaluate()');
    assert.match(adviceSource, /\bapplyAdjustment\s*\(/, 'Accept must use applyAdjustment');
    assert.match(adviceSource, /\bRULES\b/, 'the plain-English why comes from the RULES registry');
    assert.match(
      adviceSource,
      /\bvalidateAdjustment\s*\(/,
      'Accept must be gated by validateAdjustment',
    );
    assert.match(
      adviceSource,
      /\bcomputeReadiness\s*\(/,
      'the adjustment context carries readiness',
    );
    assert.match(adviceSource, /\bselectBaselineVdot\b/, 'the baseline comes from fitness');
    assert.match(adviceSource, /\btrainingPaces\b/, 'the paces come from fitness');
    assert.match(
      adviceSource,
      /templateId/,
      'the built-in template is selected by plan.templateId',
    );
    assert.match(
      adviceSource,
      /builtinTemplate|builtinTemplates/,
      'the built-in template is imported through the onboarding loader',
    );
  });
});

describe('F03 guardrails — no network, no AI, no clock or timers', () => {
  it('has no fetch, network API, external URL, AI surface or source:"ai" literal', () => {
    for (const module of F03_MODULES) {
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
      assert.equal(/['"]ai['"]\s*:/.test(source), false, `an AI flag/setting written in ${module}`);
    }
  });

  it('never reads the clock or randomness and runs no timer or poll', () => {
    for (const module of F03_MODULES) {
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

describe('F03 guardrails — calculations stay in the packages', () => {
  it('imports @coach/* only through public barrels and uses fitness + coach-engine', () => {
    const seen = new Set();
    for (const module of F03_MODULES) {
      for (const specifier of specifiersOf(moduleSources.get(module) ?? '')) {
        if (!specifier.startsWith('@coach/')) continue;
        seen.add(specifier);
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
    assert.ok(seen.has('@coach/coach-engine'), 'F03 must use @coach/coach-engine');
    assert.ok(seen.has('@coach/fitness'), 'F03 must use @coach/fitness');
  });

  it('does not re-implement a package calculation and hardcodes no rule id or rule message', () => {
    for (const name of PACKAGE_OWNED) {
      const pattern = new RegExp(
        `(?:^|\\n)\\s*(?:export\\s+)?(?:async\\s+)?(?:function|const|let)\\s+${name}\\b`,
      );
      assert.equal(
        pattern.test(allSource),
        false,
        `apps/web/src must not define its own ${name} (packages/** owns it)`,
      );
    }
    assert.equal(
      /['"]R(?:0[1-9]|1[0-9]|2[0-2])['"]/.test(allSource),
      false,
      'rule ids come from the engine registry, never hardcoded in the UI',
    );
    assert.equal(
      /\bwhy\s*:\s*['"`]/.test(allSource),
      false,
      'the rule why text is read from RULES, never re-written in the UI',
    );
  });
});

describe('F03 guardrails — no HTML sink, console output or browser storage', () => {
  it('has no dangerous HTML, eval, console, browser storage or a second database', () => {
    for (const module of F03_MODULES) {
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
      assert.equal(
        /localStorage|sessionStorage|indexedDB|document\.cookie|new\s+Dexie\b/.test(source),
        false,
        `browser storage/database in ${module}`,
      );
      assert.equal(
        /createLocalAdapter|createBrowserAdapter|createBrowserAppServices|createReviewStore/.test(
          source,
        ),
        false,
        `adapter/store construction in ${module} (the AppServices seam owns it)`,
      );
    }
  });
});

describe('F03 guardrails — privacy: only advice, adjustments and plans are written', () => {
  it('writes only the advice, adjustments and plans collections and never deletes a plan row', () => {
    const writeCollections = [...allSource.matchAll(/\.write\s*\(\s*['"]([^'"]+)['"]/g)].map(
      (match) => match[1],
    );
    for (const collection of writeCollections) {
      assert.ok(
        collection === 'advice' || collection === 'adjustments' || collection === 'plans',
        `F03 must not write the "${collection}" collection`,
      );
    }
    assert.equal(
      /\.delete\s*\(\s*['"]plans['"]/.test(allSource),
      false,
      'plan rows are append-only so Undo survives a reload',
    );
    assert.equal(
      /\.write\s*\(\s*['"]templates['"]/.test(allSource),
      false,
      'templates are never stored',
    );
  });
});

describe('F03 guardrails — 375 px / 44 px / dark and translation ownership', () => {
  it('uses semantic tokens, 44 px targets and no fixed wide layout', () => {
    assert.ok(tsxModules.length > 0, 'F03 must ship TSX screens');
    assert.match(allSource, /var\(--|dark:/, 'F03 screens must use theme tokens');
    assert.match(allSource, /min-h-11|h-11/, 'F03 interactive targets must be at least 44 px');

    for (const module of F03_MODULES) {
      const source = moduleSources.get(module) ?? '';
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

  it('keeps every F03 copy string in translation.ts including the honest empty lines', () => {
    assert.match(
      translationSource,
      /\b(?:advice|dashboard|home):\s*\{/,
      'translation.ts needs an F03 string group',
    );
    assert.match(translationSource, /no session today|no session planned today|no sessions today/i);
    assert.match(translationSource, /no plan yet|no plan (?:is )?saved/i);
    assert.match(translationSource, /no plan change/i);
    assert.match(translationSource, /\bAccept\b/);
    assert.match(translationSource, /\bReject\b/);
    assert.match(translationSource, /\bUndo\b/);

    assert.match(allSource, /UI_TRANSLATION_EN/, 'F03 modules consume the one translation file');
    for (const module of tsxModules) {
      if (module === 'routes/HomePage.tsx') {
        // HomePage still renders the F01 health-probe copy verbatim (pinned by F01);
        // every new F03 surface it hosts lives in dashboard/** and is checked below.
        continue;
      }
      assert.match(
        moduleSources.get(module) ?? '',
        /UI_TRANSLATION_EN|ui\/translation/,
        `${module} must consume the one translation file`,
      );
    }
    const dashboardTsx = tsxModules.filter((module) => module.startsWith('dashboard/'));
    assert.ok(dashboardTsx.length > 0, 'F03 must ship the dashboard components');
    for (const module of dashboardTsx) {
      assert.match(
        moduleSources.get(module) ?? '',
        /UI_TRANSLATION_EN|ui\/translation/,
        `${module} must consume the one translation file`,
      );
    }
    for (const phrase of [/no session today/i, /no plan yet/i, /no plan change/i]) {
      assert.equal(
        phrase.test(allSource),
        false,
        `the copy ${String(phrase)} must come from translation.ts, not from a component`,
      );
    }
  });
});

describe('F03 guardrails — dependency pins', () => {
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
