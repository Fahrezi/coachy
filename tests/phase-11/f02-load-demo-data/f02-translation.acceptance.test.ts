/**
 * Phase 11 F02 — translation acceptance (AC-F02-10; REQ-F02-1, REQ-F02-9; DR-132 C).
 *
 * Exactly 8 additive `settings.demoData*` keys with the contracted English text; no new
 * top-level group; every pre-F02 settings key and value stays byte-identical; the intro,
 * confirmation and status copy are honest and carry no URL or provider wording.
 *
 * The pre-F02 snapshot below is the Phase 9/10 settings group verbatim (46 keys); F02 adds
 * 8 keys and nothing else, so the settings group holds 54 keys after F02.
 */
import { describe, expect, it } from 'vitest';

import { UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';

const EXISTING_GROUPS = [
  'activity',
  'advice',
  'calendar',
  'charts',
  'common',
  'dashboard',
  'engine',
  'fitness',
  'glossary',
  'nav',
  'onboarding',
  'plan',
  'planUpdate',
  'reviewMarkers',
  'settings',
  'states',
  'strengthLog',
  'trends',
  'weeklyReview',
];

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

/** The pre-F02 `settings` group verbatim (46 keys) — no existing key may change. */
const PRE_F02_SETTINGS: Record<string, string> = {
  intro: 'Everything on this screen stays on this device.',
  storageHeading: 'Storage',
  whereDataLives: 'Your training data is stored only in this browser on this device.',
  storageDenied:
    'Storage permission was denied. Your data stays on this device, but the browser may clear it.',
  exportHeading: 'Export',
  exportDescription: 'Download every record on this device as one JSON file.',
  exportAction: 'Export data',
  exportLoading: 'Preparing export…',
  exportSuccess: 'Export ready: {filename}',
  exportEmpty: 'There is nothing stored on this device yet.',
  exportFailed: 'The export could not be prepared.',
  exportFileName: 'coach-export.json',
  importHeading: 'Import',
  importDescription: 'Choose an export file. It is validated before anything is written.',
  importLabel: 'Import file',
  importLoading: 'Reading the file…',
  importEmpty: 'No file chosen yet.',
  importSuccess:
    'Import finished. Added {added}, updated {updated}, deleted {deleted}, skipped {skipped}.',
  importInvalid: 'That file is not a valid export. Nothing was changed.',
  importFailed: 'The import could not be completed. Nothing was changed.',
  deleteHeading: 'Delete local data',
  deleteDescription: 'Delete every record stored on this device.',
  deleteAction: 'Delete all local data',
  deleteConfirmQuestion: 'Delete all local data? This cannot be undone.',
  deleteConfirmAction: 'Yes, delete',
  deleteCancelAction: 'Cancel',
  deleteLoading: 'Deleting local data…',
  deleteSuccess: 'Deleted {count} local records.',
  deleteEmpty: 'There are no local records to delete.',
  deleteFailed: 'The local data could not be deleted.',
  unitsHeading: 'Units',
  unitsLegend: 'Distance units',
  unitsMetric: 'Metric (km)',
  unitsImperial: 'Imperial (mi)',
  saveUnits: 'Save units',
  timezoneHeading: 'Time zone',
  timezoneLabel: 'Time zone',
  timezoneHint: 'An IANA zone name, for example Asia/Jakarta',
  saveTimezone: 'Save time zone',
  invalidTimezone: 'Enter a valid IANA time zone, for example Asia/Jakarta.',
  saveLoading: 'Saving…',
  saveSuccess: 'Saved.',
  saveFailed: 'That setting could not be saved.',
  settingsEmpty: 'No settings are stored yet. Defaults apply.',
  aiHeading: 'AI coach',
  aiNotInBuild: 'AI coach is not part of this build.',
};

const settings = UI_TRANSLATION_EN.settings as unknown as Record<string, string>;

describe('AC-F02-10 — exactly eight additive settings.demoData* keys, no new group', () => {
  it('keeps the seventeen translation groups unchanged and adds the 8 keys only to settings', () => {
    expect(Object.keys(UI_TRANSLATION_EN).sort()).toStrictEqual(EXISTING_GROUPS);
    expect(Object.keys(UI_TRANSLATION_EN)).not.toContain('demoData');
    expect(DEMO_KEYS).toHaveLength(8);
    expect(Object.keys(PRE_F02_SETTINGS)).toHaveLength(46);

    const actualKeys = Object.keys(settings).sort();
    const expectedKeys = [...Object.keys(PRE_F02_SETTINGS), ...DEMO_KEYS].sort();
    expect(actualKeys).toEqual(expect.arrayContaining(expectedKeys));
    expect(actualKeys.filter((key) => key.startsWith('demoData'))).toStrictEqual(
      [...DEMO_KEYS].sort(),
    );
  });

  it('keeps every pre-F02 settings key and value byte-identical', () => {
    for (const [key, value] of Object.entries(PRE_F02_SETTINGS)) {
      expect(settings[key], `settings.${key} changed`).toBe(value);
    }
    expect(settings.aiNotInBuild).toBe('AI coach is not part of this build.');
  });

  it('contracts the 8 new strings: exact heading/button/confirm/cancel/error and honest intro/confirm/status', () => {
    expect(settings.demoDataHeading).toBe('Demo data');
    expect(settings.demoDataButton).toBe('Load demo data');
    expect(settings.demoDataConfirmButton).toBe('Load anyway');
    expect(settings.demoDataCancel).toBe('Cancel');
    expect(settings.demoDataError).toBe('Demo data was not loaded. Try again.');

    for (const key of DEMO_KEYS) {
      expect(typeof settings[key], key).toBe('string');
      expect((settings[key] ?? '').trim().length, key).toBeGreaterThan(0);
    }

    const intro = settings.demoDataIntro ?? '';
    expect(intro).toMatch(/12\s+weeks/i);
    expect(intro).toMatch(/synthetic/i);
    expect(intro).toMatch(/this device/i);
    expect(intro).toMatch(/nothing\s+leaves/i);

    const confirm = settings.demoDataConfirm ?? '';
    expect(confirm).toMatch(/existing/i);
    expect(confirm).toMatch(/sample/i);
    expect(confirm).toMatch(
      /kept|preserved|untouched|remain|not\s+(?:deleted|removed|overwritten)/i,
    );
    expect(confirm).toMatch(/\badd(?:ed|s)?\b/i);

    const status = settings.demoDataStatus ?? '';
    expect(status).toMatch(/\{[a-zA-Z][a-zA-Z0-9]*\}/);
    expect(status).not.toMatch(/\bundefined\b/);

    for (const key of DEMO_KEYS) {
      expect(settings[key], `${key} URL`).not.toMatch(/https?:\/\/|www\./i);
      expect(settings[key], `${key} provider wording`).not.toMatch(
        /gateway|openai|api[ _-]?key|provider key/i,
      );
    }
  });
});
