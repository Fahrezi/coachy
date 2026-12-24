/**
 * Phase 11 F02 — translation source pins (AC-F02-10; REQ-F02-1, REQ-F02-9;
 * DR-132 C, DR-133 C).
 *
 * Static, read-only checks over `apps/web/src/ui/translation.ts`:
 * - the seventeen Phase 9/10 top-level groups stay exact (no new `demoData` group);
 * - the `settings` block holds exactly the 46 pre-F02 keys plus the 8 contracted
 *   `demoData*` keys (54 keys, each declared once);
 * - the exact heading/button/confirm/cancel/error strings and the honest
 *   intro/confirmation/status copy are present in the `settings` block;
 *
 * The runtime values / byte-identical preservation of every existing key are pinned by
 * `f02-translation.acceptance.test.ts`; this guard keeps the source shape honest.
 *
 * Run: node --test --test-concurrency=1 tests/phase-11/f02-load-demo-data/*.test.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const translationPath = path.join(repoRoot, 'apps', 'web', 'src', 'ui', 'translation.ts');

/** The seventeen Phase 9/10 top-level translation groups (unchanged by F02). */
const EXISTING_GROUPS = [
  'activity',
  'advice',
  'calendar',
  'charts',
  'common',
  'dashboard',
  'engine',
  'fitness',
  'nav',
  'onboarding',
  'plan',
  'reviewMarkers',
  'settings',
  'states',
  'strengthLog',
  'trends',
  'weeklyReview',
];

/** The 46 pre-F02 keys of the `settings` group. */
const PRE_F02_SETTINGS_KEYS = [
  'aiHeading',
  'aiNotInBuild',
  'deleteAction',
  'deleteCancelAction',
  'deleteConfirmAction',
  'deleteConfirmQuestion',
  'deleteDescription',
  'deleteEmpty',
  'deleteFailed',
  'deleteHeading',
  'deleteLoading',
  'deleteSuccess',
  'exportAction',
  'exportDescription',
  'exportEmpty',
  'exportFailed',
  'exportFileName',
  'exportHeading',
  'exportLoading',
  'exportSuccess',
  'importDescription',
  'importEmpty',
  'importFailed',
  'importHeading',
  'importInvalid',
  'importLabel',
  'importLoading',
  'importSuccess',
  'intro',
  'invalidTimezone',
  'saveFailed',
  'saveLoading',
  'saveSuccess',
  'saveTimezone',
  'saveUnits',
  'settingsEmpty',
  'storageDenied',
  'storageHeading',
  'timezoneHeading',
  'timezoneHint',
  'timezoneLabel',
  'unitsHeading',
  'unitsImperial',
  'unitsLegend',
  'unitsMetric',
  'whereDataLives',
];

/** The eight additive F02 keys (exactly these names). */
const DEMO_KEYS = [
  'demoDataHeading',
  'demoDataIntro',
  'demoDataButton',
  'demoDataConfirm',
  'demoDataConfirmButton',
  'demoDataCancel',
  'demoDataStatus',
  'demoDataError',
];

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

function topLevelGroups(source) {
  return stripComments(source)
    .split('\n')
    .map((line) => /^ {2}([A-Za-z0-9_]+):\s*\{/.exec(line)?.[1])
    .filter((name) => name !== undefined);
}

function settingsBlockLines(source) {
  const lines = stripComments(source).split('\n');
  const start = lines.findIndex((line) => /^ {2}settings:\s*\{$/.test(line));
  assert.notEqual(start, -1, 'the settings group must exist as a top-level block');
  const end = lines.findIndex((line, index) => index > start && /^ {2}\},?$/.test(line));
  assert.notEqual(end, -1, 'the settings group must close at top-level indentation');
  return lines.slice(start + 1, end);
}

function settingsKeysFromLines(blockLines) {
  return blockLines
    .map((line) => /^ {4}([A-Za-z0-9_]+):/.exec(line)?.[1])
    .filter((name) => name !== undefined);
}

/** The source lines of one key's value inside the settings block (until the next key). */
function valueSlice(blockLines, key) {
  const start = blockLines.findIndex((line) => new RegExp(`^ {4}${key}:`).test(line));
  if (start === -1) {
    return '';
  }
  let end = start + 1;
  while (end < blockLines.length && !/^ {4}[A-Za-z0-9_]+:/.test(blockLines[end])) {
    end += 1;
  }
  return blockLines.slice(start, end).join('\n');
}

const source = readFileSync(translationPath, 'utf8');
const blockLines = settingsBlockLines(source);
const keys = settingsKeysFromLines(blockLines);

describe('AC-F02-10 — translation source keeps the exact group and key shape', () => {
  it('keeps the seventeen top-level groups and adds no demoData group', () => {
    const groups = topLevelGroups(source);
    assert.equal(groups.length, EXISTING_GROUPS.length, 'expected the seventeen top-level groups');
    assert.deepEqual([...groups].sort(), [...EXISTING_GROUPS].sort());
    assert.equal(groups.includes('demoData'), false);
  });

  it('declares exactly the 46 pre-F02 settings keys plus the 8 additive demoData keys', () => {
    assert.equal(PRE_F02_SETTINGS_KEYS.length, 46);
    assert.equal(DEMO_KEYS.length, 8);
    assert.equal(new Set(keys).size, keys.length, 'no duplicate settings key');

    const expected = [...PRE_F02_SETTINGS_KEYS, ...DEMO_KEYS].sort();
    assert.deepEqual([...keys].sort(), expected);
    assert.equal(keys.length, 54);
    assert.deepEqual(
      keys.filter((key) => key.startsWith('demoData')).sort(),
      [...DEMO_KEYS].sort(),
    );
  });
});

describe('AC-F02-10 — the contracted demo data strings live in the settings group', () => {
  it('pins the exact heading, button, confirm button, cancel and error strings', () => {
    assert.match(valueSlice(blockLines, 'demoDataHeading'), /demoDataHeading:\s*'Demo data'/);
    assert.match(valueSlice(blockLines, 'demoDataButton'), /demoDataButton:\s*'Load demo data'/);
    assert.match(
      valueSlice(blockLines, 'demoDataConfirmButton'),
      /demoDataConfirmButton:\s*'Load anyway'/,
    );
    assert.match(valueSlice(blockLines, 'demoDataCancel'), /demoDataCancel:\s*'Cancel'/);
    assert.match(
      valueSlice(blockLines, 'demoDataError'),
      /demoDataError:\s*'Demo data was not loaded\. Try again\.'/,
    );
  });

  it('keeps the intro honest, the confirmation non-destructive and the status a counts template', () => {
    const intro = valueSlice(blockLines, 'demoDataIntro');
    assert.match(intro, /12\s+weeks/i);
    assert.match(intro, /synthetic/i);
    assert.match(intro, /this device/i);
    assert.match(intro, /nothing\s+leaves/i);

    const confirm = valueSlice(blockLines, 'demoDataConfirm');
    assert.match(confirm, /existing/i);
    assert.match(confirm, /sample/i);
    assert.match(confirm, /kept|preserved|untouched|remain|not\s+(?:deleted|removed|overwritten)/i);
    assert.match(confirm, /\badd(?:ed|s)?\b/i);

    const status = valueSlice(blockLines, 'demoDataStatus');
    assert.match(status, /\{[a-zA-Z][a-zA-Z0-9]*\}/, 'demoDataStatus must carry placeholders');
    assert.equal(/\bundefined\b/.test(status), false);
  });
});

describe('guard bite control — the translation source parsers are not a no-op', () => {
  it('extracts planted groups, keys and value slices', () => {
    const planted = [
      'export const X = {',
      '  nav: {',
      "    home: 'Home',",
      '  },',
      '  settings: {',
      "    intro: 'a',",
      '    longIntro:',
      "      'b',",
      "    aiNotInBuild: 'c',",
      '  },',
      '  demoData: {',
      '  },',
      '};',
    ].join('\n');

    assert.deepEqual(topLevelGroups(planted), ['nav', 'settings', 'demoData']);
    const block = settingsBlockLines(planted);
    assert.deepEqual(settingsKeysFromLines(block), ['intro', 'longIntro', 'aiNotInBuild']);
    const slice = valueSlice(block, 'longIntro');
    assert.match(slice, /longIntro:/);
    assert.match(slice, /'b'/);
    assert.equal(slice.includes('aiNotInBuild'), false);
  });
});
