/**
 * Phase 10 F02 — wiring, page contract and translation pins (AC-F02-1, AC-F02-7,
 * AC-F02-9, AC-F02-10; REQ-F02-1, REQ-F02-7, REQ-F02-9; DR-122 item 10).
 *
 * Static, read-only checks:
 *   - the eleven-route tree and seven primary nav links are unchanged, with no
 *     `/calendar` route or nav entry;
 *   - both `/plan` and `/settings` import and mount the one `IcsDownloadButton`
 *     component; Settings gains the `Calendar` `h2` between Export and Import while
 *     every existing heading and control remains; `PlanPage` keeps `PlanView`,
 *     `ImportPanel` and its one `h1`;
 *   - the eight additive `calendar.*` translation keys exist and existing keys keep
 *     their values; `source-scan.test.ts` lists the three new calendar modules.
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

const ROUTES = [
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

const CALENDAR_KEYS = [
  'heading',
  'button',
  'hint',
  'preparing',
  'saved',
  'noPlan',
  'error',
  'retry',
];

const SETTINGS_HEADINGS = [
  'storageHeading',
  'exportHeading',
  'importHeading',
  'deleteHeading',
  'unitsHeading',
  'timezoneHeading',
  'aiHeading',
];

const EXISTING_TRANSLATION_LINES = [
  "plan: 'Plan'",
  "settings: 'Settings'",
  "exportHeading: 'Export'",
  "importHeading: 'Import'",
  "deleteHeading: 'Delete local data'",
  "unitsHeading: 'Units'",
  "timezoneHeading: 'Time zone'",
  "aiHeading: 'AI coach'",
  "exportFileName: 'coach-export.json'",
  "aiNotInBuild: 'AI coach is not part of this build.'",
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

const appSource = readSource('App.tsx');
const shellSource = readSource('components/AppShell.tsx');
const planSource = readSource('routes/PlanPage.tsx');
const planViewSource = readSource('dashboard/PlanView.tsx');
const settingsSource = readSource('routes/SettingsPage.tsx');
const translationSource = readSource('ui/translation.ts');
const sourceScan = readFileSync(path.join(webSrc, 'source-scan.test.ts'), 'utf8');
const allModules = productionModules();

describe('REQ-F02-1 — no new route and no nav change', () => {
  it('declares the eleven routes in order and no /calendar route', () => {
    const paths = [...appSource.matchAll(/<Route\s+path="([^"]*)"/g)].map((match) => match[1]);

    assert.deepEqual(paths, ROUTES);
    assert.equal(
      paths.some((routePath) => /calendar/i.test(routePath)),
      false,
      'F02 adds no route',
    );
    const routeString = allModules.some((module) => /['"]\/calendar['"]/.test(readSource(module)));
    assert.equal(routeString, false, 'no production file may point at a /calendar route');
  });

  it('keeps the seven primary nav items in order and adds no calendar entry', () => {
    const items = [
      ...shellSource.matchAll(/to:\s*'([^']+)',\s*label:\s*UI_TRANSLATION_EN\.nav\.(\w+)/g),
    ].map((match) => ({ to: match[1], key: match[2] }));

    assert.deepEqual(items, NAV);
    assert.equal((shellSource.match(/\bto:\s*'/g) ?? []).length, 7);
    assert.equal(/calendar/i.test(shellSource), false, 'the shell nav gains no calendar entry');
  });
});

describe('REQ-F02-1 — one component mounted on /plan and in the Settings Calendar section', () => {
  it('imports and mounts the one IcsDownloadButton from both page contracts', () => {
    assert.equal(existsSync(path.join(webSrc, 'calendar/IcsDownloadButton.tsx')), true);
    assert.match(planSource, /from\s+['"]\.\.\/calendar\/IcsDownloadButton['"]/);
    assert.match(settingsSource, /from\s+['"]\.\.\/calendar\/IcsDownloadButton['"]/);
    const planMount = `${planSource}\n${planViewSource}`;
    assert.match(planMount, /<IcsDownloadButton\b/, '/plan must mount IcsDownloadButton');

    const definitions = allModules.filter((module) =>
      /(?:export\s+)?function\s+IcsDownloadButton\b|(?:export\s+)?const\s+IcsDownloadButton\b/.test(
        readSource(module),
      ),
    );
    assert.deepEqual(definitions, ['calendar/IcsDownloadButton.tsx']);
  });

  it('adds Calendar as an h2 between Export and Import in Settings', () => {
    const exportIndex = settingsSource.indexOf('exportHeading');
    const calendarIndex = settingsSource.indexOf('calendar.heading');
    const importIndex = settingsSource.indexOf('importHeading');

    assert.ok(exportIndex >= 0, 'Export heading index');
    assert.ok(calendarIndex >= 0, 'Calendar heading index');
    assert.ok(importIndex >= 0, 'Import heading index');
    assert.ok(exportIndex < calendarIndex, 'Calendar must come after Export');
    assert.ok(calendarIndex < importIndex, 'Calendar must come before Import');
    assert.match(
      settingsSource,
      /<h2[^>]*>\s*\{[^}]*calendar\.heading[^}]*\}\s*<\/h2>/,
      'the Calendar section must use an h2 from the translation',
    );

    for (const heading of SETTINGS_HEADINGS) {
      assert.match(
        settingsSource,
        new RegExp(`\\b${heading}\\b`),
        `the existing ${heading} section must stay`,
      );
    }
    for (const control of [
      'handleExport',
      'handleImportFile',
      'handleDeleteAll',
      'saveSettings',
      'exportAction',
      'importLabel',
      'deleteAction',
      'unitsMetric',
      'saveTimezone',
    ]) {
      assert.match(settingsSource, new RegExp(`\\b${control}\\b`), `Settings keeps ${control}`);
    }
  });

  it('keeps /plan’s one h1, PlanView, ImportPanel and loading contract', () => {
    assert.equal((planSource.match(/<h1\b/g) ?? []).length, 1, 'PlanPage keeps one h1');
    assert.match(planSource, /UI_TRANSLATION_EN\.nav\.plan/);
    assert.match(planSource, /\bPlanView\b/);
    assert.match(planSource, /\bImportPanel\b/);
    assert.match(planSource, /\bloadPlanRecords\b/);
    assert.match(planSource, /\bmatchActivities\b/);
    assert.equal((planSource.match(/<a\b/g) ?? []).length, 0, 'PlanPage adds no anchor');
  });
});

describe('REQ-F02-9 — additive translation keys and the source-scan entries', () => {
  it('declares all eight calendar keys and leaves the existing strings unchanged', () => {
    const match = translationSource.match(/\bcalendar:\s*\{([\s\S]*?)\n {2}\},/);
    assert.ok(match, 'the calendar translation group is missing');
    const block = match[1];

    for (const key of CALENDAR_KEYS) {
      assert.match(
        block,
        new RegExp(`\\b${key}\\s*:\\s*['"\`][^'"\`]+`),
        `calendar.${key} must be a non-empty translation`,
      );
    }
    assert.match(block, /heading:\s*['"]Calendar['"]/);
    for (const line of EXISTING_TRANSLATION_LINES) {
      assert.equal(
        translationSource.includes(line),
        true,
        `existing translation value changed or vanished: ${line}`,
      );
    }
  });

  it('lists the three new calendar modules in apps/web/src/source-scan.test.ts', () => {
    for (const module of [
      './calendar/planIcsExport.ts',
      './calendar/downloadIcs.ts',
      './calendar/IcsDownloadButton.tsx',
    ]) {
      assert.equal(sourceScan.includes(module), true, `source-scan is missing ${module}`);
    }
  });
});
