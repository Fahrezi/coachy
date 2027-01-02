/**
 * Phase 10 F02 — source pins (AC-F02-6, AC-F02-10; REQ-F02-2, REQ-F02-3, REQ-F02-5,
 * REQ-F02-8; DR-121 A, DR-122, DR-123 C).
 *
 * Static, read-only checks over the delivered `apps/web/src` tree:
 *   - `calendar/**` is the exact three-module production directory with the contracted
 *     exports and `buildPlanIcs` integration, and no `.ics` formatting lives in `apps/web`;
 *   - the calendar modules and pages carry no network, external origin, Google/OAuth
 *     token, console, HTML sink, browser storage, adapter construction or storage write;
 *   - `/api/health` stays the only fetch call site; no production file imports `ical.js`;
 *   - `apps/web` keeps its exact dependency set and scripts; the root scripts and
 *     devDependency set are unchanged; `calendar` is the only new source directory.
 *
 * Comments are stripped before scanning so prose may name a forbidden API.
 * Run: node --test --test-concurrency=1 tests/phase-10/f02-ics-download-ui/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');
const calendarSrc = path.join(webSrc, 'calendar');

const CALENDAR_FILES = ['downloadIcs.ts', 'IcsDownloadButton.tsx', 'planIcsExport.ts'];

const WEB_DEPENDENCIES = [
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

const ROOT_DEV_DEPENDENCIES = [
  '@eslint/js',
  'eslint',
  'ical.js',
  'prettier',
  'typescript',
  'typescript-eslint',
  'vitest',
];

const ROOT_SCRIPTS = {
  dev: 'pnpm -r --parallel --if-present run dev',
  'dev:web': 'pnpm --filter @coach/web dev',
  'dev:api': 'pnpm --filter @coach/api dev',
  build: 'pnpm -r --if-present run build',
  test: 'vitest run',
  lint: 'eslint .',
  typecheck: 'pnpm -r run typecheck',
  'format:check': 'prettier --check .',
  'deploy:api': 'pnpm --filter @coach/api deploy',
  'deploy:web': 'pnpm --filter @coach/web deploy',
  'test:e2e': 'node scripts/test-e2e-placeholder.mjs',
};

const TOP_LEVEL_DIRECTORIES = [
  'advice',
  'api',
  'app',
  'calendar',
  'components',
  'config',
  'dashboard',
  'demoData',
  'dev',
  'fitness',
  'import',
  'onboarding',
  'pwa',
  'reviews',
  'routes',
  'storage',
  'ui',
];

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

function readSource(relativePath) {
  return stripComments(readFileSync(path.join(webSrc, relativePath), 'utf8'));
}

function productionModules(dir = webSrc, prefix = '') {
  if (!existsSync(dir)) {
    return [];
  }

  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;

    if (entry.isDirectory()) {
      return productionModules(path.join(dir, entry.name), relativePath);
    }

    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [relativePath] : [];
  });
}

const calendarSources = new Map(
  CALENDAR_FILES.filter((file) => existsSync(path.join(calendarSrc, file))).map((file) => [
    file,
    readSource(`calendar/${file}`),
  ]),
);
const allCalendar = [...calendarSources.values()].join('\n');
const allModules = productionModules();
const moduleSources = new Map(allModules.map((module) => [module, readSource(module)]));

describe('REQ-F02-2 — calendar modules, contract exports and buildPlanIcs integration', () => {
  it('ships exactly the three calendar production modules and the contracted exports', () => {
    assert.equal(existsSync(calendarSrc), true, 'apps/web/src/calendar is missing');
    const entries = readdirSync(calendarSrc, { withFileTypes: true });

    assert.deepEqual(
      entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
      [],
      'calendar must not grow a subdirectory',
    );
    const production = entries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .filter((name) => !/\.test\.tsx?$/.test(name))
      .sort();
    assert.deepEqual(production, [...CALENDAR_FILES].sort());

    const planIcsExport = calendarSources.get('planIcsExport.ts') ?? '';
    const downloadIcs = calendarSources.get('downloadIcs.ts') ?? '';
    const button = calendarSources.get('IcsDownloadButton.tsx') ?? '';

    assert.match(planIcsExport, /export\s+interface\s+PlanIcsPayload\b/);
    assert.match(planIcsExport, /readonly\s+filename:\s*string/);
    assert.match(planIcsExport, /readonly\s+content:\s*string/);
    assert.match(planIcsExport, /readonly\s+eventCount:\s*number/);
    assert.match(
      planIcsExport,
      /export\s+async\s+function\s+loadPlanIcs\s*\(\s*services:\s*AppServices\s*\)\s*:\s*Promise<\s*PlanIcsPayload\s*\|\s*null\s*>/,
    );

    assert.match(downloadIcs, /export\s+function\s+downloadIcsText\s*\(/);
    assert.match(downloadIcs, /\)\s*:\s*boolean\s*\{/);

    assert.match(button, /export\s+interface\s+IcsDownloadButtonProps\b/);
    assert.match(button, /readonly\s+services\?\s*:\s*AppServices\s*\|\s*null/);
    assert.match(button, /export\s+function\s+IcsDownloadButton\s*\(/);
    assert.match(button, /\)\s*:\s*ReactElement\s*\{/);
    assert.match(
      button,
      /useOptionalAppServices/,
      'the prop-only provider seam must stay optional',
    );
  });

  it('reads through loadPlanRecords and userSettingsSchema and generates only through buildPlanIcs', () => {
    const planIcsExport = calendarSources.get('planIcsExport.ts') ?? '';

    assert.match(planIcsExport, /\bloadPlanRecords\s*\(/);
    assert.match(planIcsExport, /\buserSettingsSchema\b/);
    assert.match(planIcsExport, /\.list\s*\(\s*['"]settings['"]\s*\)/);
    assert.match(planIcsExport, /\bbuildPlanIcs\s*\(/);
    assert.match(planIcsExport, /\bservices\.now\s*\(\s*\)/);
    assert.match(planIcsExport, /\bservices\.timeZone\b/);
    assert.match(
      planIcsExport,
      /import\s*\{[^}]*\bbuildPlanIcs\b[^}]*\}\s*from\s*['"](?:@coach\/planner|(?:\.\.\/){4}packages\/planner\/src\/index(?:\.ts)?)['"]/,
      'buildPlanIcs must be imported through the planner barrel or its Phase 09 relative bridge',
    );
    for (const time of ['05:30', '05:00', '18:00']) {
      assert.ok(
        allCalendar.includes(`'${time}'`) || allCalendar.includes(`"${time}"`),
        `the UI fallback default ${time} is missing`,
      );
    }
  });

  it('re-implements no .ics formatting rule inside apps/web', () => {
    for (const token of [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'BEGIN:VTIMEZONE',
      'VTIMEZONE',
      'VALARM',
      'PRODID',
      'DTSTART',
      'DTEND',
      'UID:',
    ]) {
      assert.equal(
        allCalendar.includes(token),
        false,
        `apps/web/src/calendar must not contain ICS token ${token}`,
      );
    }
  });

  it('pins the Blob MIME, object URL, temporary anchor and revoke in downloadIcs.ts', () => {
    const downloadIcs = calendarSources.get('downloadIcs.ts') ?? '';

    assert.match(downloadIcs, /text\/calendar;charset=utf-8/);
    assert.match(downloadIcs, /URL\.createObjectURL/);
    assert.match(downloadIcs, /URL\.revokeObjectURL/);
    assert.match(downloadIcs, /\.download\s*=/);
    assert.match(downloadIcs, /createElement\s*\(\s*['"]a['"]\s*\)/);
  });
});

describe('REQ-F02-5/REQ-F02-8 — no network, secrets, HTML sink, console, storage or writes', () => {
  it('keeps the calendar modules free of network, external origin, console, HTML sinks, storage and timers', () => {
    for (const file of CALENDAR_FILES) {
      const source = calendarSources.get(file);
      assert.ok(source !== undefined && source.length > 100, `${file} is missing or a stub`);

      const forbidden = [
        [/\bfetch\s*\(/, 'fetch'],
        [/\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|navigator\.sendBeacon/, 'network API'],
        [/https?:\/\//i, 'external URL'],
        [/\bconsole\s*\./, 'console output'],
        [/dangerouslySetInnerHTML|\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML/, 'HTML sink'],
        [/(^|[^.\w])eval\s*\(|\bnew\s+Function\s*\(/, 'dynamic code'],
        [/localStorage|sessionStorage|indexedDB|document\.cookie|new\s+Dexie\b/, 'browser storage'],
        [/createLocalAdapter|createBrowserAdapter|createBrowserAppServices/, 'adapter build'],
        [
          /\bDate\.now\b|\bnew\s+Date\s*\(\s*\)|\bMath\.random\b|\bsetInterval\s*\(|\bsetTimeout\s*\(|requestAnimationFrame\s*\(/,
          'clock/random/timer',
        ],
        [/\.(?:write|delete|import)\s*\(/, 'storage mutation'],
      ];

      for (const [pattern, label] of forbidden) {
        assert.equal(pattern.test(source), false, `${file} must not use ${label}`);
      }
    }
  });

  it('keeps /api/health as the only fetch call site with no other transport', () => {
    const offenders = allModules
      .filter((module) => module !== 'api/health.ts')
      .filter((module) =>
        /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/.test(
          moduleSources.get(module) ?? '',
        ),
      );
    assert.deepEqual(offenders, []);

    const health = moduleSources.get('api/health.ts') ?? '';
    assert.match(health, /'\/api\/health'/);
    assert.match(health, /\bfetch\s*\(/);
    assert.doesNotMatch(health, /XMLHttpRequest|WebSocket|EventSource|sendBeacon/);
  });

  it('has no Google Calendar/OAuth/scope token, external origin or HTML sink anywhere in production', () => {
    const googleAuth =
      /\bgoogleapis\b|accounts\.google\.com|google[ _-]?calendar|\boauth2?\b|calendar\.readonly|access_token|refresh_token|client_secret|authorization\s*:\s*['"]bearer/i;

    for (const module of allModules) {
      const source = moduleSources.get(module) ?? '';
      assert.equal(googleAuth.test(source), false, `Google/OAuth surface in ${module}`);
      assert.equal(/https?:\/\//i.test(source), false, `external origin in ${module}`);
      assert.equal(
        /dangerouslySetInnerHTML|\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML/.test(source),
        false,
        `HTML sink in ${module}`,
      );
    }
  });

  it('imports ical.js in no production file (test-only root devDependency)', () => {
    const offenders = allModules.filter((module) =>
      /(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"]ical\.js['"]|^\s*import\s+['"]ical\.js['"]/m.test(
        moduleSources.get(module) ?? '',
      ),
    );
    assert.deepEqual(offenders, []);
  });
});

describe('AC-F02-10 — dependency set, root scripts and the only new source directory', () => {
  it('leaves apps/web with exactly its dependency set and scripts (no new dependency)', () => {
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

  it('keeps the root devDependency list and scripts unchanged', () => {
    const rootPkg = JSON.parse(readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));

    assert.deepEqual(Object.keys(rootPkg.devDependencies).sort(), ROOT_DEV_DEPENDENCIES);
    assert.deepEqual(rootPkg.scripts, ROOT_SCRIPTS);
  });

  it('adds calendar and demoData as the only top-level source directories', () => {
    const directories = readdirSync(webSrc, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    assert.deepEqual(directories, [...TOP_LEVEL_DIRECTORIES].sort());
    assert.equal(directories.includes('calendar'), true);
  });
});
