/**
 * @vitest-environment jsdom
 *
 * F03 — the editable preview form (REQ-F03-5; AC-F03-2, AC-F03-3, AC-F03-9).
 *
 * Contract under test:
 * - `PreviewForm` exposes exactly the ten editable fields the card names —
 *   `startTime` (a local `datetime-local` interpreted in the injected `timeZone`),
 *   `distanceM` (km in the UI, meters in the model), `movingTimeS`
 *   (`mm:ss` / `h:mm:ss`), `avgHr`, `maxHr`, `cadence`, `elevationGainM`, `rpe`
 *   (1–10), `painFlag` and `note` (≤ 200 characters) — and shows the laps read-only.
 * - Values are validated with `activityDraftSchema`: invalid input blocks the submit
 *   and reports the field, without echoing the submitted text (DR-75 item 11).
 * - The form invents nothing: a measurement the file did not carry stays empty
 *   (DR-75 item 8, "absent means null, never guessed").
 *
 * The submitted draft is exactly the `ActivityDraft` contract: the ten edited fields
 * plus the parsed `elapsedTimeS`/`laps`/`source`, with `fileSha256: null` and
 * `plannedSessionId: null` — the panel owns the digest (REQ-F03-6) and F04 owns the
 * planned-session link.
 *
 * The form reads the timezone from `useImportServices()` (REQ-F03-3), so every
 * render here happens inside the provider with an explicit IANA zone.
 */
import { fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';

import { PreviewForm } from '../../../apps/web/src/import/PreviewForm';
import type { ParsedActivity } from '../../../apps/web/src/import/parse';
import type { ActivityDraft } from '../../../apps/web/src/import/types';
import { createHarness, draftFromParsed, FIXED_TIME_ZONE, syntheticParsed } from './f03-fakes';
import {
  alertText,
  buttonByLabel,
  editableControls,
  fieldByLabel,
  fixedWidthViolations,
  parseDurationInput,
  renderWithServices,
  tapTargets,
} from './f03-dom';

/** The ten editable fields, matched by the REQ-F03-5 field identity (not by copy). */
const FIELD_PATTERNS = {
  startTime: /^start/i,
  distanceM: /^distance/i,
  movingTimeS: /^(?:moving time|duration)/i,
  avgHr: /(?:avg|average).*(?:hr|heart)/i,
  maxHr: /max\w*.*(?:hr|heart)/i,
  cadence: /cadence/i,
  elevationGainM: /elevation/i,
  rpe: /rpe|effort/i,
  painFlag: /pain/i,
  note: /^note/i,
} as const;

type FieldName = keyof typeof FIELD_PATTERNS;

interface PreviewHarness {
  readonly container: HTMLElement;
  readonly onSubmit: Mock<(draft: ActivityDraft) => void>;
  readonly onCancel: Mock<() => void>;
  set(name: FieldName, value: string): void;
  submit(): void;
  /** Let any handler the click started finish (microtask flush, no real-time wait). */
  settle(): Promise<void>;
  submitted(): ActivityDraft | undefined;
  errorSignals(): number;
}

/** The parsed file every render below is driven from (synthetic, AGENTS). */
const PARSED = syntheticParsed();

/** Three microtask turns: enough for a synchronous handler and any promise it queues. */
async function settle(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

function renderPreview(options: { parsed?: ParsedActivity; busy?: boolean } = {}): PreviewHarness {
  const parsed = options.parsed ?? PARSED;
  const onSubmit = vi.fn<(draft: ActivityDraft) => void>();
  const onCancel = vi.fn<() => void>();

  const view = renderWithServices(
    createHarness().services,
    <PreviewForm
      parsed={parsed}
      busy={options.busy ?? false}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />,
  );

  return {
    container: view.container,
    onSubmit,
    onCancel,
    set: (name: FieldName, value: string): void => {
      fireEvent.change(fieldByLabel(view.container, FIELD_PATTERNS[name]).element, {
        target: { value },
      });
    },
    submit: (): void => {
      fireEvent.click(buttonByLabel(view.container, /save|import/i));
    },
    settle,
    submitted: (): ActivityDraft | undefined => onSubmit.mock.calls[0]?.[0],
    errorSignals: (): number =>
      (alertText(view.container) === null ? 0 : 1) +
      view.container.querySelectorAll('[aria-invalid="true"]').length,
  };
}

describe('REQ-F03-5 / AC-F03-2 — the preview exposes exactly the ten editable fields', () => {
  it('renders the parsed values in labelled, editable controls and shows the laps read-only', () => {
    const harness = renderPreview();

    // Exactly the ten contracted fields, each resolvable by its field identity.
    const labels = new Set<string>();
    for (const pattern of Object.values(FIELD_PATTERNS)) {
      labels.add(fieldByLabel(harness.container, pattern).label);
    }
    expect(labels.size).toBe(10);
    expect(editableControls(harness.container)).toHaveLength(10);
    for (const control of editableControls(harness.container)) {
      expect(control.label).not.toBe('');
    }

    // AC-F03-2: the parsed measurements, in the units the card pins.
    expect(fieldByLabel(harness.container, FIELD_PATTERNS.startTime).element.value).toBe(
      '2026-11-15T14:05',
    );

    // A display-precision tolerance (one decimal of a kilometre), not a spec tolerance:
    // the card fixes the unit (km in the UI), not the number of decimals shown.
    expect(
      Number(fieldByLabel(harness.container, FIELD_PATTERNS.distanceM).element.value),
    ).toBeCloseTo(PARSED.distanceM / 1_000, 1);

    expect(
      parseDurationInput(fieldByLabel(harness.container, FIELD_PATTERNS.movingTimeS).element.value),
    ).toBe(PARSED.movingTimeS);

    expect(fieldByLabel(harness.container, FIELD_PATTERNS.avgHr).element.value).toBe('150');
    expect(fieldByLabel(harness.container, FIELD_PATTERNS.maxHr).element.value).toBe('160');
    expect(fieldByLabel(harness.container, FIELD_PATTERNS.cadence).element.value).toBe('175');
    expect(fieldByLabel(harness.container, FIELD_PATTERNS.elevationGainM).element.value).toBe(
      '207',
    );

    // The form invents nothing: RPE, the pain flag and the note come from the user.
    expect(fieldByLabel(harness.container, FIELD_PATTERNS.rpe).element.value).toBe('');
    expect(
      (fieldByLabel(harness.container, FIELD_PATTERNS.painFlag).element as HTMLInputElement)
        .checked,
    ).toBe(false);
    expect(fieldByLabel(harness.container, FIELD_PATTERNS.note).element.value).toBe('');

    // The laps are shown, and no lap is an editable control (the count above is ten).
    expect(harness.container.textContent ?? '').toMatch(/lap/i);
  });
});

describe('REQ-F03-5 — units are converted at the form boundary', () => {
  it('submits distance in meters and accepts mm:ss as well as h:mm:ss', async () => {
    const shortForm = renderPreview();
    shortForm.set('distanceM', '12.5');
    shortForm.set('movingTimeS', '52:30');
    shortForm.submit();
    await shortForm.settle();

    expect(shortForm.onSubmit).toHaveBeenCalledTimes(1);
    expect(shortForm.submitted()?.distanceM).toBe(12_500);
    expect(shortForm.submitted()?.movingTimeS).toBe(3_150);

    const longForm = renderPreview();
    longForm.set('movingTimeS', '1:02:03');
    longForm.submit();
    await longForm.settle();

    expect(longForm.submitted()?.movingTimeS).toBe(3_723);
  });
});

describe('REQ-F03-5 — invalid input blocks the submit and reports the field', () => {
  it('rejects RPE outside 1–10 and a note longer than 200 characters, without echoing the text', async () => {
    const tooLow = renderPreview();
    tooLow.set('rpe', '0');
    tooLow.submit();
    await tooLow.settle();
    expect(tooLow.onSubmit).not.toHaveBeenCalled();
    expect(tooLow.errorSignals()).toBeGreaterThan(0);

    const tooHigh = renderPreview();
    tooHigh.set('rpe', '11');
    tooHigh.submit();
    await tooHigh.settle();
    expect(tooHigh.onSubmit).not.toHaveBeenCalled();
    expect(tooHigh.errorSignals()).toBeGreaterThan(0);

    const ten = renderPreview();
    ten.set('rpe', '10');
    ten.submit();
    await ten.settle();
    expect(ten.submitted()?.rpe).toBe(10);

    const atLimit = renderPreview();
    atLimit.set('note', 'n'.repeat(200));
    atLimit.submit();
    await atLimit.settle();
    expect(atLimit.submitted()?.note).toHaveLength(200);

    const overLimit = renderPreview();
    const longNote = `n${'o'.repeat(200)}`;
    overLimit.set('note', longNote);
    overLimit.submit();
    await overLimit.settle();
    expect(overLimit.onSubmit).not.toHaveBeenCalled();
    expect(overLimit.errorSignals()).toBeGreaterThan(0);
    // DR-75 item 11: a validation message never echoes the submitted value.
    expect(alertText(overLimit.container) ?? '').not.toContain(longNote);
  });
});

describe('DR-75 item 6 / REQ-F03-5 — the start time is interpreted in the injected timezone', () => {
  it(`shows ${FIXED_TIME_ZONE} wall-clock time, converts it to a UTC instant, and blocks an unusable value`, async () => {
    const harness = renderPreview();
    expect(fieldByLabel(harness.container, FIELD_PATTERNS.startTime).element.value).toBe(
      '2026-11-15T14:05',
    );

    harness.set('startTime', '2026-12-06T12:30');
    harness.submit();
    await harness.settle();

    // 12:30 in Asia/Jakarta (UTC+7) is 05:30 UTC — not "12:30 Z".
    expect(harness.submitted()?.startTime).toBe('2026-12-06T05:30:00.000Z');

    // An empty/invalid value cannot become a UTC instant, so save stays blocked.
    const blocked = renderPreview();
    blocked.set('startTime', '');
    blocked.submit();
    await blocked.settle();

    expect(blocked.onSubmit).not.toHaveBeenCalled();
    expect(blocked.errorSignals()).toBeGreaterThan(0);
  });
});

describe('AC-F03-3 — every edit lands in the submitted draft, and nothing else changes', () => {
  it('submits a draft deep-equal to the parsed values plus exactly the edits made', async () => {
    const harness = renderPreview();

    harness.set('startTime', '2026-12-06T06:15');
    harness.set('distanceM', '21.1');
    harness.set('movingTimeS', '1:45:30');
    harness.set('avgHr', '152');
    harness.set('maxHr', '178');
    harness.set('cadence', '180');
    harness.set('elevationGainM', '310');
    harness.set('rpe', '7');
    fireEvent.click(fieldByLabel(harness.container, FIELD_PATTERNS.painFlag).element);
    harness.set('note', 'Long run, felt strong');
    harness.submit();
    await harness.settle();

    expect(harness.onSubmit).toHaveBeenCalledTimes(1);
    expect(harness.submitted()).toEqual(
      draftFromParsed(PARSED, {
        // 06:15 on the 6th in Asia/Jakarta is 23:15Z on the 5th.
        startTime: '2026-12-05T23:15:00.000Z',
        distanceM: 21_100,
        movingTimeS: 6_330,
        avgHr: 152,
        maxHr: 178,
        cadence: 180,
        elevationGainM: 310,
        rpe: 7,
        painFlag: true,
        note: 'Long run, felt strong',
      }),
    );
  });
});

describe('AC-F03-4 support — the form cannot submit while it is busy', () => {
  it('disables the save control and never calls onSubmit', async () => {
    const harness = renderPreview({ busy: true });
    // The busy label is the panel's own progress copy ("Saving…"), so the locator matches the
    // submit role, not one exact caption.
    const save = buttonByLabel(harness.container, /sav(e|ing)|import/i);

    expect(save.disabled || save.getAttribute('aria-disabled') === 'true').toBe(true);
    fireEvent.click(save);
    await harness.settle();
    expect(harness.onSubmit).not.toHaveBeenCalled();
  });
});

describe('AC-F03-9 — labelling, 44 px targets and fluid layout', () => {
  it('labels every control, keeps every target ≥ 44 px and uses no fixed width above 320 px', () => {
    const harness = renderPreview();

    for (const control of editableControls(harness.container)) {
      expect(control.label).not.toBe('');
    }

    for (const target of tapTargets(harness.container)) {
      expect(
        target.heightPx,
        `tap target "${target.label}" is ${String(
          target.heightPx,
        )}px tall (classes: ${String(target.className)})`,
      ).toBeGreaterThanOrEqual(44);
    }

    expect(fixedWidthViolations(harness.container.innerHTML)).toEqual([]);
    expect(/(?:^|[\s"'])overflow-x-(?:hidden|clip)/.test(harness.container.innerHTML)).toBe(false);
  });
});
