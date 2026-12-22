/**
 * @vitest-environment jsdom
 *
 * F04 — the manual entry form (REQ-F04-1, REQ-F04-3, REQ-F04-10; AC-F04-1, AC-F04-3,
 * AC-F04-12).
 *
 * Written from the card before the implementation exists, so this suite is expected to fail
 * first (`ManualEntryForm` is built in parallel). What it pins:
 * - the field set the card names: local date + time, distance (km), duration (`mm:ss` /
 *   `h:mm:ss`), avg HR, RPE 1-10, pain flag, notes (≤ 200 chars), of which only date/time,
 *   distance and duration are required;
 * - fail-closed validation: an invalid field blocks the save and reports *that* field, so a
 *   201-character note is refused rather than silently truncated;
 * - the wall-clock value is interpreted in the injected zone (DR-75 item 6) and the future
 *   limit is 5 minutes (DR-75 item 5), tested on both sides;
 * - backfill has no lower date bound (REQ-F04-3);
 * - untrusted text stays text, every control is labelled and ≥ 44 px, and a save makes no
 *   network call and writes nothing to the console (AC-F04-12).
 */
import { describe, expect, it } from 'vitest';

import { ManualEntryForm } from '../../../apps/web/src/import/ManualEntryForm';
import type { ActivityDraft } from '../../../apps/web/src/import/types';

import {
  clickSave,
  fieldByLabel,
  fillStart,
  fixedWidthViolations,
  installPrivacyTripwires,
  appConsoleCalls,
  renderWithServices,
  setChecked,
  setValue,
  tapTargetViolations,
  unlabelledControls,
  waitForAlert,
} from './f04-dom';
import { createFakeActivityStore } from './f04-fakes';
import {
  CONTROL_CHAR_NOTE,
  CONTROL_CHAR_NOTE_CLEANED,
  FIELD_LABELS,
  FIXED_NOW,
  FIXED_TIME_ZONE,
  XSS_PAYLOADS,
  localInputAt,
} from './f04-fixtures';

/* -------------------------------------------------------------------------- */
/* Harness                                                                    */
/* -------------------------------------------------------------------------- */

interface FormHarness {
  /** The submitted drafts, in order (the seam the save path is wired to). */
  readonly submissions: ActivityDraft[];
  readonly container: HTMLElement;
  unmount(): void;
}

/**
 * Render the manual form with injected services (DR-74 §C).
 *
 * `onSubmit` records the draft instead of saving: this suite is about what the form *captures*
 * and what it *refuses*; the save path is covered by `f04-manual-save.acceptance.test.tsx`.
 */
function renderForm(options: { now?: string; timeZone?: string } = {}): FormHarness {
  const submissions: ActivityDraft[] = [];

  const view = renderWithServices(
    {
      store: createFakeActivityStore(),
      // The manual form has no file: a parse call here would be a defect, so it rejects.
      parseFile: () => Promise.reject(new Error('the manual form must not parse a file')),
      now: () => options.now ?? FIXED_NOW,
      timeZone: options.timeZone ?? FIXED_TIME_ZONE,
    },
    <ManualEntryForm
      busy={false}
      onSubmit={(draft) => {
        submissions.push(draft);
      }}
    />,
  );

  return {
    submissions,
    container: view.container,
    unmount: () => {
      view.unmount();
    },
  };
}

/** Fill the three required fields with a valid run starting `2026-12-05T14:05` local. */
function fillRequired(container: HTMLElement): void {
  fillStart(container, '2026-12-05T14:05');
  setValue(fieldByLabel(container, FIELD_LABELS.distance), '10.5');
  setValue(fieldByLabel(container, FIELD_LABELS.duration), '45:30');
}

/** Fill every field the card names with a valid value. */
function fillEverything(container: HTMLElement, note = 'Steady aerobic run'): void {
  fillRequired(container);
  setValue(fieldByLabel(container, FIELD_LABELS.avgHr), '148');
  setValue(fieldByLabel(container, FIELD_LABELS.rpe), '7');
  setChecked(fieldByLabel(container, FIELD_LABELS.pain).element as HTMLInputElement, true);
  setValue(fieldByLabel(container, FIELD_LABELS.notes), note);
}

/* -------------------------------------------------------------------------- */
/* AC-F04-1 — the form captures a run                                         */
/* -------------------------------------------------------------------------- */

describe('AC-F04-1 — the manual form captures a run', () => {
  it('submits one manual draft in stored units (meters, seconds, m:ss and h:mm:ss)', () => {
    const harness = renderForm();
    fillEverything(harness.container);
    clickSave(harness.container);

    expect(harness.submissions).toHaveLength(1);
    const draft = harness.submissions[0] as ActivityDraft;

    expect(draft.source).toBe('manual');
    expect(draft.distanceM).toBe(10_500);
    expect(draft.movingTimeS).toBe(2_730);
    expect(draft.avgHr).toBe(148);
    expect(draft.rpe).toBe(7);
    expect(draft.painFlag).toBe(true);
    expect(draft.note).toBe('Steady aerobic run');
    // REQ-F04-2: a manual draft has no file, no laps and no digest of its own.
    expect(draft.laps).toEqual([]);
    expect(draft.fileSha256).toBeNull();

    // REQ-F04-1 / DR-75 item 6: the wall clock is read in the injected zone (UTC+7 here).
    expect(draft.startTime).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/);
    expect(Date.parse(draft.startTime)).toBe(Date.parse('2026-12-05T07:05:00.000Z'));

    // The second duration spelling the card allows is `h:mm:ss`.
    setValue(fieldByLabel(harness.container, FIELD_LABELS.duration), '1:05:00');
    clickSave(harness.container);

    expect(harness.submissions).toHaveLength(2);
    expect((harness.submissions[1] as ActivityDraft).movingTimeS).toBe(3_900);
  });

  it('requires only date/time, distance and duration; the optional fields stay unset', () => {
    const harness = renderForm();
    fillRequired(harness.container);
    clickSave(harness.container);

    expect(harness.submissions).toHaveLength(1);
    const draft = harness.submissions[0] as ActivityDraft;

    expect(draft.distanceM).toBe(10_500);
    expect(draft.movingTimeS).toBe(2_730);
    // The draft contract has no `undefined`: an unrecorded measurement is `null` (F01).
    expect(draft.avgHr).toBeNull();
    expect(draft.rpe).toBeNull();
    expect(draft.painFlag).toBe(false);
    // The card does not pin `null` vs `''` for an empty note; both mean "no note".
    expect(draft.note ?? '').toBe('');
  });

  it('blocks the save and reports the field for each missing required field', async () => {
    const cases: readonly {
      readonly missing: string;
      readonly fill: (container: HTMLElement) => void;
      readonly expected: RegExp;
    }[] = [
      {
        missing: 'start date/time',
        fill: (container) => {
          setValue(fieldByLabel(container, FIELD_LABELS.distance), '10.5');
          setValue(fieldByLabel(container, FIELD_LABELS.duration), '45:30');
        },
        expected: /date|time|start/i,
      },
      {
        missing: 'distance',
        fill: (container) => {
          fillStart(container, '2026-12-05T14:05');
          setValue(fieldByLabel(container, FIELD_LABELS.duration), '45:30');
        },
        expected: /distance/i,
      },
      {
        missing: 'duration',
        fill: (container) => {
          fillStart(container, '2026-12-05T14:05');
          setValue(fieldByLabel(container, FIELD_LABELS.distance), '10.5');
        },
        expected: /duration/i,
      },
    ];

    for (const testCase of cases) {
      const harness = renderForm();
      testCase.fill(harness.container);
      clickSave(harness.container);

      expect(
        harness.submissions,
        `a missing ${testCase.missing} must not submit a draft (fail closed, REQ-F04-1)`,
      ).toHaveLength(0);

      const alert = await waitForAlert(harness.container);
      expect(alert, `the ${testCase.missing} error must name the field`).toMatch(testCase.expected);
      expect(alert.length, 'a field error is bounded (DR-75 item 11)').toBeLessThanOrEqual(200);

      harness.unmount();
    }
  });

  it('rejects RPE 0 and RPE 11 (the card range is 1-10)', async () => {
    for (const value of ['0', '11']) {
      const harness = renderForm();
      fillRequired(harness.container);
      setValue(fieldByLabel(harness.container, FIELD_LABELS.rpe), value);
      clickSave(harness.container);

      expect(harness.submissions, `RPE ${value} is out of range`).toHaveLength(0);
      expect(await waitForAlert(harness.container)).toMatch(/rpe|effort/i);

      harness.unmount();
    }
  });

  it('accepts a 200-character note and refuses a 201-character note instead of truncating it', async () => {
    const harness = renderForm();
    const note200 = 'x'.repeat(200);
    fillEverything(harness.container, note200);
    clickSave(harness.container);

    expect(harness.submissions).toHaveLength(1);
    expect((harness.submissions[0] as ActivityDraft).note).toBe(note200);

    setValue(fieldByLabel(harness.container, FIELD_LABELS.notes), 'y'.repeat(201));
    clickSave(harness.container);

    // Fail closed: the second save is refused, and the first draft was not silently shortened.
    expect(harness.submissions).toHaveLength(1);
    expect((harness.submissions[0] as ActivityDraft).note).toBe(note200);
    expect(await waitForAlert(harness.container)).toMatch(/note/i);
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F04-3 — backfill has no lower bound; the future limit is 5 minutes      */
/* -------------------------------------------------------------------------- */

describe('AC-F04-3 — backfill is unbounded below, bounded 5 minutes above', () => {
  it('accepts a 2020 date, long before the app and before any plan, and converts it in the zone', () => {
    const harness = renderForm();
    fillStart(harness.container, '2020-03-14T07:30');
    setValue(fieldByLabel(harness.container, FIELD_LABELS.distance), '8');
    setValue(fieldByLabel(harness.container, FIELD_LABELS.duration), '40:00');
    clickSave(harness.container);

    expect(harness.submissions).toHaveLength(1);
    const draft = harness.submissions[0] as ActivityDraft;

    expect(Date.parse(draft.startTime)).toBe(Date.parse('2020-03-14T00:30:00.000Z'));
    expect(draft.distanceM).toBe(8_000);
  });

  it('accepts a start exactly 5 minutes ahead and rejects one 6 minutes ahead', async () => {
    // `FIXED_NOW` is 17:00 local in Asia/Jakarta, so the filter boundary is exact.
    expect(localInputAt(0)).toBe('2026-12-06T17:00');
    expect(localInputAt(5)).toBe('2026-12-06T17:05');
    expect(localInputAt(6)).toBe('2026-12-06T17:06');

    const harness = renderForm();
    fillRequired(harness.container);
    fillStart(harness.container, localInputAt(5));
    clickSave(harness.container);

    expect(
      harness.submissions,
      'a start 5 minutes ahead is inside the DR-75 item 5 tolerance',
    ).toHaveLength(1);

    fillStart(harness.container, localInputAt(6));
    clickSave(harness.container);

    expect(harness.submissions, 'a start 6 minutes ahead must be refused').toHaveLength(1);
    expect(await waitForAlert(harness.container)).toMatch(/future|ahead/i);
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F04-12 — untrusted text, 375 px, offline, privacy                       */
/* -------------------------------------------------------------------------- */

describe('AC-F04-12 — untrusted text stays text', () => {
  it('keeps a script payload in the notes verbatim as data and strips control characters', () => {
    const harness = renderForm();
    const payload = XSS_PAYLOADS[0];

    fillEverything(harness.container, payload);
    clickSave(harness.container);

    expect(harness.submissions).toHaveLength(1);
    // AGENTS: HTML is kept verbatim as plain text, never interpreted.
    expect((harness.submissions[0] as ActivityDraft).note).toBe(payload);
    expect(harness.container.querySelectorAll('script')).toHaveLength(0);
    expect(harness.container.querySelectorAll('img, svg')).toHaveLength(0);

    setValue(fieldByLabel(harness.container, FIELD_LABELS.notes), CONTROL_CHAR_NOTE);
    clickSave(harness.container);

    expect(harness.submissions).toHaveLength(2);
    expect((harness.submissions[1] as ActivityDraft).note).toBe(CONTROL_CHAR_NOTE_CLEANED);
  });
});

describe('AC-F04-10 — 375 px, labelled controls and 44 px tap targets', () => {
  it('labels every control, offers ≥ 44 px tap targets and sets no fixed width above 320 px', () => {
    const harness = renderForm();
    fillEverything(harness.container);

    expect(harness.container.querySelectorAll('input, textarea, select').length).toBeGreaterThan(0);
    expect(unlabelledControls(harness.container), 'every field needs a label').toEqual([]);

    const tooSmall = tapTargetViolations(harness.container);
    expect(tooSmall, `tap targets below 44 px: ${tooSmall.join(', ')}`).toEqual([]);

    expect(
      fixedWidthViolations(harness.container.outerHTML),
      'the form must stay fluid at 375 px',
    ).toEqual([]);
  });
});

describe('AC-F04-12 — the manual save is offline and silent', () => {
  it('makes no network call, touches no browser storage and logs nothing', () => {
    const tripwires = installPrivacyTripwires();

    try {
      const harness = renderForm();
      fillEverything(harness.container);
      clickSave(harness.container);

      expect(harness.submissions).toHaveLength(1);
      expect(tripwires.networkCalls, 'no network call of any kind (AGENTS)').toEqual([]);
      expect(tripwires.storageCalls, 'storage goes through the adapter').toEqual([]);
      expect(appConsoleCalls(tripwires.consoleCalls), 'no health data in logs (AGENTS)').toEqual(
        [],
      );
    } finally {
      tripwires.restore();
    }
  });
});
