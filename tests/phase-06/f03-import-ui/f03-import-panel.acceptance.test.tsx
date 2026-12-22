/**
 * @vitest-environment jsdom
 *
 * F03 — the upload / preview / save panel on `/plan` (AC-F03-1 … AC-F03-8,
 * AC-F03-12; REQ-F03-4 … REQ-F03-8, DR-75 items 2/6/10/11).
 *
 * Contract under test:
 * - The size gate runs **before** parsing: a file over 10 MiB is refused with the
 *   pinned message and `parseFile` is never called; exactly 10 MiB is accepted.
 * - A parsed file renders the editable preview, and saving writes exactly one
 *   `activities` record: the detected `source`, `sha256` of the bytes, `localDate`
 *   from `startTime` + the injected `timeZone`, `plannedSessionId: null` and a
 *   schema-valid envelope (REQ-F03-6).
 * - A duplicate (same digest, or a start time within ±300 s and a distance within
 *   5 %) writes nothing and shows `Already imported for …` (REQ-F03-7,
 *   DR-75 item 2, AC-F03-5/6).
 * - A corrupt file, a worker failure and a rejected write each surface a bounded
 *   `role="alert"` message, never a preview and never a write, and leave the panel
 *   retryable (AC-F03-7/8).
 * - Nothing is logged, nothing is fetched, nothing touches browser storage
 *   (AC-F03-10/12).
 *
 * The worker is the only thing replaced: the suites inject the pure
 * `parseActivityFile` through `ParseFile` (DR-74 §C), so parsing, the digest and the
 * record build are all the real code. A re-import is a fresh panel mount against the
 * same store, which is the "import the same file twice, a day later" case.
 */
import { fireEvent, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';

import { activitySchema, type Activity } from '@coach/shared';

import { sha256Hex } from '../../../apps/web/src/import/duplicates';
import { ImportError } from '../../../apps/web/src/import/parse';
import {
  GPX_MALFORMED,
  GPX_RUN,
  gpxPaddedToBytes,
  type Fixture,
} from '../../fixtures/phase-06/activity-files';
import {
  createFakeParseFile,
  createHarness,
  createRealParseHarness,
  FIXED_NOW,
  GPX_LOCAL_DATE,
  GPX_START_UTC,
  syntheticParsed,
  TEN_MIB,
  ULID_PATTERN,
  type FakeActivityStore,
} from './f03-fakes';
import {
  alertText,
  appConsoleCalls,
  editableControls,
  fieldByLabel,
  fileFromBytes,
  fileInput,
  fixedWidthViolations,
  installPrivacyTripwires,
  installWebCrypto,
  labelledControls,
  parseDurationInput,
  renderPanel,
  returnToIdle,
  statusText,
  tapTargets,
  uploadFile,
  waitForEditableControls,
} from './f03-dom';

beforeAll(() => {
  installWebCrypto();
});

const AVG_HR_PATTERN = /(?:avg|average).*(?:hr|heart)/i;
const MAX_HR_PATTERN = /max\w*.*(?:hr|heart)/i;
const DISTANCE_PATTERN = /^distance/i;
const MOVING_TIME_PATTERN = /^(?:moving time|duration)/i;

/** The fixture's expected activity, with the "must parse" cases asserted non-null. */
function expectedOf(fixture: Fixture): NonNullable<Fixture['expected']> {
  if (fixture.expected === null) {
    throw new Error(`fixture ${fixture.id} is not a valid-parse fixture`);
  }

  return fixture.expected;
}

/** The one button that saves the preview ("Save"/"Import …"), else the submit button. */
function saveButton(container: HTMLElement): HTMLButtonElement {
  const buttons = [...container.querySelectorAll('button')];
  const byName = buttons.filter((button) => /save|import/i.test(button.textContent ?? ''));
  const candidates =
    byName.length > 0 ? byName : buttons.filter((button) => button.type === 'submit');

  if (candidates.length !== 1) {
    throw new Error(
      `expected exactly one save button, found ${String(candidates.length)}: ` +
        JSON.stringify(buttons.map((button) => button.textContent ?? '')),
    );
  }

  return candidates[0] as HTMLButtonElement;
}

/** Any visible "cancel/discard the preview" control. */
function cancelButton(container: HTMLElement): HTMLButtonElement | null {
  const matches = [...container.querySelectorAll('button')].filter((button) =>
    /cancel|discard|clear|reset|back/i.test(button.textContent ?? ''),
  );

  return (matches[0] as HTMLButtonElement | undefined) ?? null;
}

/**
 * Upload `file` and wait for the editable preview (ten fields).
 *
 * When the panel is still in its `error`/`saved` state (a retry after a failure), the file picker
 * only comes back through the panel's own recovery control, so the helper takes that path and
 * fails loudly if there is none — a panel with no way back is "stuck" (AC-F03-8).
 */
async function uploadAndPreview(container: HTMLElement, file: File): Promise<void> {
  await returnToIdle(container);
  uploadFile(fileInput(container), file);
  await waitForEditableControls(container, 10);
}

/** Upload `file` and wait for a *new* alert message. */
async function uploadAndAwaitAlert(container: HTMLElement, file: File): Promise<string> {
  await returnToIdle(container);
  const previous = alertText(container);
  uploadFile(fileInput(container), file);

  let message = '';
  await waitFor(() => {
    const current = alertText(container);
    if (current === null || current === '' || current === previous) {
      throw new Error(`no new alert message yet (current: ${String(current)})`);
    }
    message = current;
  });

  return message;
}

/** Save the preview and return the record the store received. */
async function saveAndAwaitRecord(
  container: HTMLElement,
  store: FakeActivityStore,
): Promise<Activity> {
  fireEvent.click(saveButton(container));

  await waitFor(() => {
    if (store.records.length === 0) {
      throw new Error(`nothing was written (attempts: ${String(store.attempts.length)})`);
    }
  });

  return store.records[0] as Activity;
}

/** The record without the envelope fields the panel mints (id, timestamps) and the laps. */
function withoutEnvelopeAndLaps(record: Activity): Record<string, unknown> {
  const {
    id: unusedId,
    createdAt: unusedCreatedAt,
    updatedAt: unusedUpdatedAt,
    laps: unusedLaps,
    ...rest
  } = record;
  void unusedId;
  void unusedCreatedAt;
  void unusedUpdatedAt;
  void unusedLaps;

  return rest as unknown as Record<string, unknown>;
}

describe('AC-F03-1 — the 10 MiB size gate runs before parsing', () => {
  it('refuses a file over 10 MiB with the pinned message and never calls parseFile', async () => {
    const harness = createHarness();
    const view = renderPanel(harness.services);

    const message = await uploadAndAwaitAlert(
      view.container,
      fileFromBytes('oversized.gpx', new Uint8Array(TEN_MIB + 1)),
    );

    expect(message).toBe(new ImportError('too-large').message);
    expect(message.length).toBeLessThanOrEqual(200);
    expect(harness.parser.calls).toHaveLength(0);
    expect(editableControls(view.container)).toHaveLength(0);
    expect(harness.store.attempts).toHaveLength(0);
  });

  it('accepts a file of exactly 10 MiB (the cap is inclusive) and parses it', async () => {
    const parser = createFakeParseFile();
    parser.queueResult(syntheticParsed());
    const harness = createHarness({ parser });
    const view = renderPanel(harness.services);

    await uploadAndPreview(view.container, fileFromBytes('at-cap.gpx', new Uint8Array(TEN_MIB)));

    expect(parser.calls).toHaveLength(1);
    expect(parser.calls[0]?.bytes).toHaveLength(TEN_MIB);
    expect(alertText(view.container)).toBeNull();
  });
});

describe('AC-F03-2 — a parsed file renders the editable preview', () => {
  it('shows the parsed distance, time, HR, cadence, elevation and the laps for a real GPX file', async () => {
    const expected = expectedOf(GPX_RUN);
    const harness = createRealParseHarness();
    const view = renderPanel(harness.services);

    await uploadAndPreview(view.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));

    // A display-precision tolerance (one decimal of a kilometre), not a spec tolerance:
    // the card fixes the unit (km in the UI), not the number of decimals shown.
    expect(Number(fieldByLabel(view.container, DISTANCE_PATTERN).element.value)).toBeCloseTo(
      expected.distanceM / 1_000,
      1,
    );
    expect(
      parseDurationInput(fieldByLabel(view.container, MOVING_TIME_PATTERN).element.value),
    ).toBe(expected.movingTimeS);
    expect(fieldByLabel(view.container, AVG_HR_PATTERN).element.value).toBe(String(expected.avgHr));
    expect(fieldByLabel(view.container, MAX_HR_PATTERN).element.value).toBe(String(expected.maxHr));
    expect(fieldByLabel(view.container, /cadence/i).element.value).toBe(String(expected.cadence));
    expect(fieldByLabel(view.container, /elevation/i).element.value).toBe(
      String(expected.elevationGainM),
    );

    // Exactly the ten editable fields: the laps are visible but not editable.
    expect(editableControls(view.container)).toHaveLength(10);
    expect(view.container.textContent ?? '').toMatch(/lap/i);
    expect(alertText(view.container)).toBeNull();
  });
});

describe('AC-F03-4 — saving writes exactly one schema-valid activity', () => {
  it('stores the detected source, the file digest, the local date and no planned-session link', async () => {
    const expected = expectedOf(GPX_RUN);
    const harness = createRealParseHarness();
    const view = renderPanel(harness.services);

    await uploadAndPreview(view.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));
    const shownKm = fieldByLabel(view.container, DISTANCE_PATTERN).element.value;
    const record = await saveAndAwaitRecord(view.container, harness.store);

    expect(activitySchema.safeParse(record).success).toBe(true);
    expect(record.schemaVersion).toBe(1);
    expect(record.deletedAt).toBeNull();
    expect(record.createdAt).toBe(FIXED_NOW);
    expect(record.updatedAt).toBe(FIXED_NOW);
    expect(record.id).toMatch(ULID_PATTERN);

    expect(record.source).toBe('gpx');
    expect(record.fileSha256).toBe(await sha256Hex(GPX_RUN.bytes));
    expect(record.startTime).toBe(GPX_START_UTC);
    expect(record.localDate).toBe(GPX_LOCAL_DATE);
    expect(record.plannedSessionId).toBeNull();

    // The stored distance is exactly the distance the preview showed, converted at the form
    // boundary (REQ-F03-5: km in the UI, meters in the model). The card pins the unit, not the
    // display precision, so the parsed value may move by at most one display step (0.01 km) —
    // measured here rather than assumed: 11509 m renders as 11.51 km and stores 11510 m.
    expect(record.distanceM).toBe(Math.round(Number(shownKm) * 1_000));
    expect(Math.abs(record.distanceM - expected.distanceM)).toBeLessThanOrEqual(5);
    expect(record.movingTimeS).toBe(expected.movingTimeS);
    expect(record.elapsedTimeS).toBe(expected.elapsedTimeS);
    expect(record.avgHr).toBe(expected.avgHr);
    expect(record.maxHr).toBe(expected.maxHr);
    expect(record.cadence).toBe(expected.cadence);
    expect(record.elevationGainM).toBe(expected.elevationGainM);
    expect(record.rpe).toBeNull();
    expect(record.painFlag).toBe(false);
    expect(record.note).toBeNull();

    expect(expected.laps.kind).toBe('auto');
    expect(record.laps).toHaveLength(expected.laps.kind === 'auto' ? expected.laps.count : 0);
    expect(record.laps.at(-1)?.distanceM).toBe(
      expected.laps.kind === 'auto' ? expected.laps.partialM : 0,
    );

    // Exactly one write per save, and a visible confirmation (the card pins a
    // save-success surface; its exact copy is not pinned).
    expect(harness.store.calls.filter((call) => call === 'saveActivity')).toHaveLength(1);
    expect(`${statusText(view.container) ?? ''} ${view.container.textContent ?? ''}`).toMatch(
      /saved|imported/i,
    );
  });
});

describe('AC-F03-3 — the edits are exactly what gets saved', () => {
  it('saves the edited values and re-derives the local date from the edited start time', async () => {
    const expected = expectedOf(GPX_RUN);
    const harness = createRealParseHarness();
    const view = renderPanel(harness.services);

    await uploadAndPreview(view.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));

    fireEvent.change(fieldByLabel(view.container, /^start/i).element, {
      // 01:00 on the 16th in Asia/Jakarta is 18:00Z on the 15th: the local date must
      // follow the edited wall-clock time, not the file.
      target: { value: '2026-11-16T01:00' },
    });
    fireEvent.change(fieldByLabel(view.container, DISTANCE_PATTERN).element, {
      target: { value: '21.1' },
    });
    fireEvent.change(fieldByLabel(view.container, MOVING_TIME_PATTERN).element, {
      target: { value: '1:45:30' },
    });
    fireEvent.change(fieldByLabel(view.container, AVG_HR_PATTERN).element, {
      target: { value: '152' },
    });
    fireEvent.change(fieldByLabel(view.container, MAX_HR_PATTERN).element, {
      target: { value: '178' },
    });
    fireEvent.change(fieldByLabel(view.container, /cadence/i).element, {
      target: { value: '180' },
    });
    fireEvent.change(fieldByLabel(view.container, /elevation/i).element, {
      target: { value: '310' },
    });
    fireEvent.change(fieldByLabel(view.container, /rpe|effort/i).element, {
      target: { value: '7' },
    });
    fireEvent.click(fieldByLabel(view.container, /pain/i).element);
    fireEvent.change(fieldByLabel(view.container, /^note/i).element, {
      target: { value: 'Long run, felt strong' },
    });

    const record = await saveAndAwaitRecord(view.container, harness.store);

    expect(withoutEnvelopeAndLaps(record)).toEqual({
      schemaVersion: 1,
      deletedAt: null,
      source: 'gpx',
      startTime: '2026-11-15T18:00:00.000Z',
      localDate: '2026-11-16',
      distanceM: 21_100,
      movingTimeS: 6_330,
      elapsedTimeS: expected.elapsedTimeS,
      avgHr: 152,
      maxHr: 178,
      cadence: 180,
      elevationGainM: 310,
      rpe: 7,
      painFlag: true,
      note: 'Long run, felt strong',
      plannedSessionId: null,
      fileSha256: await sha256Hex(GPX_RUN.bytes),
    });

    // The laps are the parsed ones, untouched by the edits.
    expect(expected.laps.kind).toBe('auto');
    expect(record.laps).toHaveLength(expected.laps.kind === 'auto' ? expected.laps.count : 0);
    expect(record.laps.at(-1)?.distanceM).toBe(
      expected.laps.kind === 'auto' ? expected.laps.partialM : 0,
    );
  });
});

describe('AC-F03-5 — importing the same file twice creates one activity', () => {
  it('refuses the second import with the pinned message and writes nothing', async () => {
    const harness = createRealParseHarness();
    const firstView = renderPanel(harness.services);

    await uploadAndPreview(firstView.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));
    const record = await saveAndAwaitRecord(firstView.container, harness.store);
    expect(harness.store.records).toHaveLength(1);

    // A fresh panel over the same store: the "import it again later" case.
    const secondView = renderPanel(harness.services);
    const message = await uploadAndAwaitAlert(
      secondView.container,
      fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes),
    );

    expect(message.startsWith('Already imported for ')).toBe(true);
    expect(message).toContain(GPX_LOCAL_DATE);
    expect(message).toContain('km');
    expect(message.length).toBeLessThanOrEqual(200);
    // The message names only the matched local date and distance: never the file name or a
    // measurement the file carried (REQ-F03-7, DR-75 item 11).
    expect(message).not.toContain(GPX_RUN.fileName);
    expect(message).toMatch(/^Already imported for \d{4}-\d{2}-\d{2} \(\d+(?:\.\d+)? km\)$/);

    // Nothing was written and no preview was offered for the duplicate.
    expect(harness.store.records).toHaveLength(1);
    expect(harness.store.records[0]?.id).toBe(record.id);
    expect(harness.store.calls.filter((call) => call === 'saveActivity')).toHaveLength(1);
    expect(editableControls(secondView.container)).toHaveLength(0);
  });
});

describe('AC-F03-6 — the start-time/distance similarity rule refuses a near-duplicate', () => {
  it('refuses a re-recording of the same run whose bytes differ', async () => {
    const harness = createRealParseHarness();
    const firstView = renderPanel(harness.services);

    await uploadAndPreview(firstView.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));
    await saveAndAwaitRecord(firstView.container, harness.store);
    expect(harness.store.records).toHaveLength(1);

    // Same track and same start instant, different bytes (an added XML comment), so the
    // digest rule cannot fire and only the ±300 s / 5 % rule can.
    const reRecording = gpxPaddedToBytes(GPX_RUN.bytes.length + 200);
    const secondView = renderPanel(harness.services);
    const message = await uploadAndAwaitAlert(
      secondView.container,
      fileFromBytes(GPX_RUN.fileName, reRecording.bytes),
    );

    expect(message.startsWith('Already imported for ')).toBe(true);
    expect(await sha256Hex(reRecording.bytes)).not.toBe(await sha256Hex(GPX_RUN.bytes));
    expect(harness.store.records).toHaveLength(1);
    expect(harness.store.calls.filter((call) => call === 'saveActivity')).toHaveLength(1);
  });
});

describe('AC-F03-7 — a corrupt file shows the bounded error, no preview and no write', () => {
  it('reports the corrupt-file message, writes nothing, and stays usable for the next file', async () => {
    const harness = createRealParseHarness();
    const view = renderPanel(harness.services);

    const message = await uploadAndAwaitAlert(
      view.container,
      fileFromBytes(GPX_MALFORMED.fileName, GPX_MALFORMED.bytes),
    );

    expect(message).toBe(new ImportError('corrupt').message);
    expect(message.length).toBeLessThanOrEqual(200);
    expect(message).not.toContain(GPX_MALFORMED.fileName);
    expect(editableControls(view.container)).toHaveLength(0);
    expect(harness.store.attempts).toHaveLength(0);

    // An unsupported extension is the other invalid-input path the card names: it must surface the
    // parse layer's bounded `unsupported-format` message, still with no preview and no write.
    const unsupported = await uploadAndAwaitAlert(
      view.container,
      fileFromBytes('notes.txt', new Uint8Array([1, 2, 3, 4])),
    );
    expect(unsupported).toBe(new ImportError('unsupported-format').message);
    expect(unsupported).not.toContain('notes.txt');
    expect(editableControls(view.container)).toHaveLength(0);
    expect(harness.store.attempts).toHaveLength(0);

    // Retryable: the next good file previews normally and the error clears.
    await uploadAndPreview(view.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));
    expect(alertText(view.container)).toBeNull();
  });
});

describe('AC-F03-8 — a worker failure leaves the panel in error, retryable', () => {
  it('surfaces an ImportError and an unexpected rejection as bounded alerts with no preview or write', async () => {
    // (a) The worker client's ImportError (a failure reply / timeout): shown verbatim.
    const workerFailure = createRealParseHarness();
    workerFailure.parser.queueError(new ImportError('corrupt'));
    const failureView = renderPanel(workerFailure.services);

    const importErrorMessage = await uploadAndAwaitAlert(
      failureView.container,
      fileFromBytes('first.gpx', new Uint8Array([1, 2, 3])),
    );
    expect(importErrorMessage).toBe(new ImportError('corrupt').message);
    expect(editableControls(failureView.container)).toHaveLength(0);
    expect(workerFailure.store.attempts).toHaveLength(0);

    // (b) Any other rejection must still be bounded and must not echo internals.
    const crash = createRealParseHarness();
    crash.parser.queueError(new Error('worker exploded at /Users/owner/secret.fit'));
    const crashView = renderPanel(crash.services);

    const crashMessage = await uploadAndAwaitAlert(
      crashView.container,
      fileFromBytes('second.gpx', new Uint8Array([4, 5, 6])),
    );
    expect(crashMessage.length).toBeLessThanOrEqual(200);
    expect(crashMessage).not.toContain('/Users/owner/secret.fit');
    expect(crashMessage).not.toContain('exploded');
    expect(editableControls(crashView.container)).toHaveLength(0);
    expect(crash.store.attempts).toHaveLength(0);

    // Not stuck: a valid parse after the failure shows the preview again.
    crash.parser.queueResult(syntheticParsed());
    await uploadAndPreview(crashView.container, fileFromBytes('third.gpx', new Uint8Array([7, 8])));
    expect(alertText(crashView.container)).toBeNull();
  });
});

describe('failure mode — a rejected write is reported, not swallowed, and is retryable', () => {
  it('shows a bounded alert, writes no record, and succeeds when the retry is accepted', async () => {
    const harness = createRealParseHarness();
    const view = renderPanel(harness.services);

    await uploadAndPreview(view.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));

    harness.store.failNextSave(new Error('quota exceeded while writing activity 11509 m'));
    fireEvent.click(saveButton(view.container));

    let message = '';
    await waitFor(() => {
      message = alertText(view.container) ?? '';
      if (message === '') throw new Error('the rejected write produced no alert');
    });

    expect(message.length).toBeLessThanOrEqual(200);
    expect(harness.store.records).toHaveLength(0);
    expect(harness.store.attempts).toHaveLength(1);

    // Retry through the panel's own recovery control: the failed save lands in the `error` state,
    // whose only escape is `Start over` (AC-F03-8 "not stuck"). Choosing the file again must then
    // save normally, and the second attempt must be a single write.
    await returnToIdle(view.container);
    await uploadAndPreview(view.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));
    fireEvent.click(saveButton(view.container));

    await waitFor(() => {
      expect(harness.store.records).toHaveLength(1);
    });
    expect(harness.store.attempts).toHaveLength(2);
  });
});

describe('invalid input — a field the schema rejects blocks the save', () => {
  it('refuses a 201-character note without writing or echoing the text', async () => {
    const harness = createRealParseHarness();
    const view = renderPanel(harness.services);

    await uploadAndPreview(view.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));

    const longNote = `n${'o'.repeat(200)}`;
    fireEvent.change(fieldByLabel(view.container, /^note/i).element, {
      target: { value: longNote },
    });
    fireEvent.click(saveButton(view.container));

    let message = '';
    await waitFor(() => {
      message = alertText(view.container) ?? '';
      if (message === '') throw new Error('the rejected note produced no alert');
    });

    expect(message.length).toBeLessThanOrEqual(200);
    expect(message).not.toContain(longNote);
    expect(harness.store.attempts).toHaveLength(0);
    expect(harness.store.records).toHaveLength(0);
  });
});

describe('security — untrusted text stays text', () => {
  it('saves a script payload as literal text, strips control characters and renders no markup', async () => {
    const harness = createRealParseHarness();
    const view = renderPanel(harness.services);

    await uploadAndPreview(view.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));

    const payload = '<script>alert(1)</script>\u0000tail';
    fireEvent.change(fieldByLabel(view.container, /^note/i).element, {
      target: { value: payload },
    });

    const record = await saveAndAwaitRecord(view.container, harness.store);

    // The shared text schema strips control characters and keeps markup as data.
    expect(record.note).toBe('<script>alert(1)</script>tail');
    expect(view.container.querySelectorAll('script, img, svg, iframe, object, embed')).toHaveLength(
      0,
    );
    const handlerAttributes = [...view.container.querySelectorAll('*')].flatMap((element) =>
      [...element.attributes].filter((attribute) => /^on/i.test(attribute.name)),
    );
    expect(handlerAttributes).toEqual([]);
  });
});

describe('boundary — cancelling the preview writes nothing and returns to idle', () => {
  it('clears the preview, keeps the upload control, and allows a new import', async () => {
    const harness = createRealParseHarness();
    const view = renderPanel(harness.services);

    // Idle: an upload control is present, nothing else.
    expect(fileInput(view.container)).toBeDefined();
    expect(editableControls(view.container)).toHaveLength(0);

    // An empty selection (the user closed the picker) changes nothing at all.
    fireEvent.change(fileInput(view.container), { target: { files: [] } });
    expect(fileInput(view.container)).toBeDefined();
    expect(editableControls(view.container)).toHaveLength(0);
    expect(alertText(view.container)).toBeNull();
    expect(harness.store.calls).toEqual([]);

    await uploadAndPreview(view.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));
    const cancel = cancelButton(view.container);
    expect(cancel, 'the preview must offer a way to cancel the import').not.toBeNull();
    fireEvent.click(cancel as HTMLButtonElement);

    await waitFor(() => {
      expect(editableControls(view.container)).toHaveLength(0);
    });
    expect(harness.store.attempts).toHaveLength(0);
    expect(alertText(view.container)).toBeNull();

    // The panel is still usable after a cancel.
    await uploadAndPreview(view.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));
  });
});

describe('REQ-F03-7 — the duplicate rule is re-checked on the save attempt, edits included', () => {
  it('refuses an edited draft that lands in the ±300 s / 5 % window and writes nothing', async () => {
    const harness = createRealParseHarness();
    const firstView = renderPanel(harness.services);

    await uploadAndPreview(firstView.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));
    await saveAndAwaitRecord(firstView.container, harness.store);
    expect(harness.store.records).toHaveLength(1);

    // A second, different file: another digest and a start time far outside the window, so the
    // upload-time check lets it through and only an edit can make it a duplicate.
    const parser = createFakeParseFile();
    parser.queueResult(
      syntheticParsed({ startTime: '2026-12-01T05:00:00.000Z', distanceM: 5_000 }),
    );
    const secondView = renderPanel({ ...harness.services, parseFile: parser.parseFile });
    await uploadAndPreview(
      secondView.container,
      fileFromBytes('other-run.gpx', new Uint8Array([9, 9, 9])),
    );
    expect(alertText(secondView.container)).toBeNull();

    // 14:08 in Asia/Jakarta is 07:08Z, three minutes after the stored run, and 11.5 km is within
    // 5 % of it: the saved-preview re-check must refuse this draft.
    fireEvent.change(fieldByLabel(secondView.container, /^start/i).element, {
      target: { value: '2026-11-15T14:08' },
    });
    fireEvent.change(fieldByLabel(secondView.container, DISTANCE_PATTERN).element, {
      target: { value: '11.5' },
    });
    fireEvent.click(saveButton(secondView.container));

    await waitFor(() => {
      expect(alertText(secondView.container) ?? '').toContain('Already imported for ');
    });
    expect(alertText(secondView.container) ?? '').toContain(GPX_LOCAL_DATE);
    expect(harness.store.records).toHaveLength(1);
    expect(harness.store.attempts).toHaveLength(1);
  });
});

describe('AC-F03-9 — 375 px: labelled controls, 44 px targets and fluid layout in every state', () => {
  it('keeps every control labelled and ≥ 44 px tall in idle, preview, saved and error', async () => {
    const harness = createRealParseHarness();
    const view = renderPanel(harness.services);

    const checkLayout = (label: string): void => {
      for (const control of labelledControls(view.container)) {
        expect(control.label, `${label}: an unlabelled control`).not.toBe('');
      }

      for (const target of tapTargets(view.container)) {
        expect(
          target.heightPx,
          `${label}: tap target "${target.label}" is ${String(
            target.heightPx,
          )}px tall (classes: ${String(target.className)})`,
        ).toBeGreaterThanOrEqual(44);
      }

      expect(fixedWidthViolations(view.container.innerHTML), `${label}: fixed width`).toEqual([]);
      expect(
        /(?:^|[\s"'])overflow-x-(?:hidden|clip)/.test(view.container.innerHTML),
        `${label}: overflow masking`,
      ).toBe(false);
    };

    checkLayout('idle');

    await uploadAndPreview(view.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));
    checkLayout('preview');

    await saveAndAwaitRecord(view.container, harness.store);
    checkLayout('saved');

    // Re-importing the same file is the duplicate path: `role="alert"` plus `Start over`.
    const duplicate = await uploadAndAwaitAlert(
      view.container,
      fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes),
    );
    expect(duplicate.startsWith('Already imported for ')).toBe(true);
    checkLayout('error');
  });
});

describe('AC-F03-10 / AC-F03-12 — offline and privacy', () => {
  it('imports and saves without a network call, a browser-storage call or console output', async () => {
    const tripwires = installPrivacyTripwires();

    try {
      const harness = createRealParseHarness();
      const view = renderPanel(harness.services);

      await uploadAndPreview(view.container, fileFromBytes(GPX_RUN.fileName, GPX_RUN.bytes));
      await saveAndAwaitRecord(view.container, harness.store);

      expect(harness.store.records).toHaveLength(1);
      expect(tripwires.networkCalls).toEqual([]);
      expect(tripwires.storageCalls).toEqual([]);
      expect(appConsoleCalls(tripwires.consoleCalls)).toEqual([]);
      // jsdom has no IndexedDB and the panel must not pretend otherwise.
      expect(globalThis.indexedDB).toBeUndefined();
    } finally {
      tripwires.restore();
    }
  });
});
