/**
 * Phase 09 F02 — source pins (AC-F02-7/11/12; REQ-F02-8/11/12; DR-108/110/111).
 *
 * Static, read-only pins over the F02 production files only:
 *   - contracted onboarding/fitness exports exist and the built-in template is
 *     validated through `parseTemplate`, with the byte-identical fallback copy;
 *   - no network/AI/Drive/Calendar integration, no clock/randomness, no
 *     re-implemented package calculation, no deep `@coach/*` imports, no HTML
 *     sink / console / browser storage;
 *   - 375 px / 44 px / dark classes and no theme toggle;
 *   - all copy lives in `ui/translation.ts` (the single static note included),
 *     only `profile`/`plans` collections are written, and `apps/web` still has
 *     the exact F01 dependency set (no new dependency).
 *
 * Run: node --test --test-concurrency=1 tests/phase-09/f02-onboarding-and-fitness/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');

const STATIC_NOTE = 'Drive sync, Calendar and the AI coach are not part of this build.';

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

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

function productionFilesUnder(dir, prefix = '') {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) return productionFilesUnder(path.join(dir, entry.name), relativePath);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [relativePath] : [];
  });
}

const F02_MODULES = [
  ...productionFilesUnder(path.join(webSrc, 'onboarding'), 'onboarding'),
  ...productionFilesUnder(path.join(webSrc, 'fitness'), 'fitness'),
  'routes/OnboardingPage.tsx',
  'routes/FitnessPage.tsx',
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

const moduleSources = new Map(F02_MODULES.map((module) => [module, readSource(module)]));
const allSource = [...moduleSources.values()].join('\n');
const onboardingSource = F02_MODULES.filter((module) => module.startsWith('onboarding/'))
  .map((module) => moduleSources.get(module) ?? '')
  .join('\n');
const fitnessSource = F02_MODULES.filter((module) => module.startsWith('fitness/'))
  .map((module) => moduleSources.get(module) ?? '')
  .join('\n');
const tsxModules = F02_MODULES.filter((module) => module.endsWith('.tsx'));
const translationSource = readSource('ui/translation.ts');

describe('F02 contract — modules, exports and the built-in template', () => {
  it('ships the contracted onboarding and fitness exports and routes', () => {
    assert.equal(existsSync(path.join(webSrc, 'onboarding', 'builtinTemplates.ts')), true);
    assert.equal(existsSync(path.join(webSrc, 'routes', 'OnboardingPage.tsx')), true);
    assert.equal(existsSync(path.join(webSrc, 'routes', 'FitnessPage.tsx')), true);

    for (const name of [
      'OnboardingStepId',
      'loadBuiltinTemplate',
      'readTemplateFile',
      'demoProfileFixture',
      'previewPlan',
    ]) {
      assert.match(
        onboardingSource,
        exportPattern(name),
        `apps/web/src/onboarding must export ${name}`,
      );
    }
    for (const name of ['saveProfile', 'previewRebaseline']) {
      assert.match(fitnessSource, exportPattern(name), `apps/web/src/fitness must export ${name}`);
    }
  });

  it('validates the built-in template through parseTemplate and pins the byte-identical fallback', () => {
    const builtinSource = readSource('onboarding/builtinTemplates.ts');
    assert.match(builtinSource, /parseTemplate\s*\(/);

    const rootTemplatePath = path.join(repoRoot, 'templates', 'marathon-2day-v1.json');
    const fallbackPath = path.join(webSrc, 'onboarding', 'marathon-2day-v1.json');
    const rootTemplate = readFileSync(rootTemplatePath, 'utf8');

    if (existsSync(fallbackPath)) {
      assert.equal(
        readFileSync(fallbackPath, 'utf8'),
        rootTemplate,
        'the onboarding fallback template must be byte-identical to templates/marathon-2day-v1.json',
      );
      assert.match(builtinSource, /marathon-2day-v1\.json/);
    } else {
      assert.match(
        builtinSource,
        /templates\/marathon-2day-v1\.json/,
        'without a local copy, builtinTemplates.ts must import the root template',
      );
    }
  });
});

describe('F02 guardrails — no network, no AI/Drive/Calendar, no clock or randomness', () => {
  it('has no fetch/network API, external URL, AI/gateway copy or Drive/Calendar integration', () => {
    for (const module of F02_MODULES) {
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
        /Google\s+(?:Drive|Calendar)|drive\.google|calendar\.google|accounts\.google/i.test(source),
        false,
        `Drive/Calendar integration in ${module}`,
      );
    }
    assert.equal(
      allSource.includes(STATIC_NOTE),
      false,
      'the static Drive/Calendar/AI note must come from translation.ts, not a component',
    );
  });

  it('never reads the clock or randomness directly in F02 modules', () => {
    for (const module of F02_MODULES) {
      const source = moduleSources.get(module) ?? '';
      assert.equal(/\bDate\.now\b/.test(source), false, `Date.now() in ${module}`);
      assert.equal(/\bMath\.random\b/.test(source), false, `Math.random() in ${module}`);
      assert.equal(/new\s+Date\s*\(\s*\)/.test(source), false, `bare new Date() in ${module}`);
    }
  });
});

describe('F02 guardrails — calculations stay in the packages', () => {
  it('imports @coach/* only through public barrels and imports fitness + planner', () => {
    const seen = new Set();
    for (const module of F02_MODULES) {
      for (const specifier of specifiersOf(moduleSources.get(module) ?? '')) {
        if (!specifier.startsWith('@coach/')) continue;
        seen.add(specifier);
        assert.ok(
          ALLOWED_BARRELS.has(specifier),
          `${module} imports a deep or unknown workspace path ${specifier}`,
        );
      }
    }
    assert.ok(seen.has('@coach/fitness'), 'F02 must use @coach/fitness, never re-implement it');
    assert.ok(seen.has('@coach/planner'), 'F02 must use @coach/planner, never re-implement it');
  });

  it('does not re-implement any contracted package calculation', () => {
    for (const name of [
      'feasibility',
      'selectBaselineVdot',
      'smoothVdot',
      'trainingPaces',
      'equivalentTime',
      'vdotFromResult',
      'volumeReadiness',
      'generatePlan',
      'rebaselinePlan',
      'diffPlans',
      'parseTemplate',
    ]) {
      const pattern = new RegExp(
        `(?:^|\\n)\\s*(?:export\\s+)?(?:async\\s+)?(?:function|const|let)\\s+${name}\\b`,
      );
      assert.equal(
        pattern.test(allSource),
        false,
        `apps/web/src must not define its own ${name} (packages/** owns it)`,
      );
    }
    assert.equal(/\/\/\s*TODO[^\n]*VDOT/i.test(allSource), false);
  });
});

describe('F02 guardrails — no HTML sink, console output or browser storage', () => {
  it('has no dangerous HTML, eval, console, browser storage or new database', () => {
    for (const module of F02_MODULES) {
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
    }
  });
});

describe('F02 guardrails — 375 px / 44 px / dark and translation ownership', () => {
  it('uses semantic tokens, 44 px min height classes and no fixed wide layout', () => {
    assert.ok(tsxModules.length > 0, 'F02 must ship TSX screens');
    assert.match(allSource, /var\(--|dark:/, 'F02 screens must use theme tokens');
    assert.match(allSource, /min-h-11|h-11/, 'F02 interactive targets must be at least 44 px');

    for (const module of F02_MODULES) {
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
      assert.equal(
        /(?:localStorage|sessionStorage)[^\n]{0,80}theme|theme[^\n]{0,80}(?:localStorage|sessionStorage)/i.test(
          source,
        ),
        false,
        `${module} stores a theme preference`,
      );
    }
  });

  it('keeps every F02 copy string in translation.ts including the static note and Demo label', () => {
    assert.match(translationSource, /\bonboarding:\s*\{/, 'translation.ts onboarding group');
    assert.match(translationSource, /\bfitness:\s*\{/, 'translation.ts fitness group');
    assert.ok(
      translationSource.includes(STATIC_NOTE),
      'translation.ts must own the single static note',
    );
    assert.match(translationSource, /load example profile \(demo\)/i);
    assert.match(translationSource, /\bBack\b/);
    assert.match(translationSource, /\bNext\b/);
    assert.match(translationSource, /Save plan/);

    assert.match(onboardingSource, /UI_TRANSLATION_EN/);
    assert.match(fitnessSource, /UI_TRANSLATION_EN/);
    for (const route of ['routes/OnboardingPage.tsx', 'routes/FitnessPage.tsx']) {
      assert.match(
        readSource(route),
        /UI_TRANSLATION_EN|ui\/translation/,
        `${route} must consume the one translation file`,
      );
    }
  });
});

describe('F02 guardrails — privacy and dependency pins', () => {
  it('writes only to the profile and plans collections, never templates/settings', () => {
    const writeCollections = [...allSource.matchAll(/\.write\s*\(\s*['"]([^'"]+)['"]/g)].map(
      (match) => match[1],
    );
    for (const collection of writeCollections) {
      assert.ok(
        collection === 'profile' || collection === 'plans',
        `F02 must not write the "${collection}" collection`,
      );
    }
    assert.equal(
      /\.write\s*\(\s*['"]templates['"]/.test(allSource),
      false,
      'templates are validated and used immediately, never stored',
    );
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
