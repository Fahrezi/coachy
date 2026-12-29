/**
 * Phase 11 F02 — LoadDemoDataButton acceptance (AC-F02-1, AC-F02-4..AC-F02-9;
 * REQ-F02-1, REQ-F02-4..REQ-F02-9; DR-132).
 *
 * jsdom over the real component with injected `AppServices` and an in-memory fake adapter:
 * - real native button, exact accessible name, enabled, keyboard-focusable;
 * - empty store: one click writes the dataset and shows the counts in role="status";
 * - loading: the button is disabled and role="status" says loading;
 * - non-empty store: the first click only reveals the confirmation, Cancel writes nothing,
 *   "Load anyway" writes and keeps every existing record;
 * - a store holding only `settings` is non-empty; a store holding only `advice` is not one
 *   of the collections the loader writes (REQ-F02-5 / DR-132 E);
 * - a bad clock/timezone, a failing read and a failing/partial write show the one fixed
 *   error line with no raw error text, no console output and no writes;
 * - retry after a partial write upserts with no duplicate; a second load through the button
 *   does not duplicate records;
 * - 375 px, 44 px, dark: classes, text-only status, no network, no browser storage, no theme.
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type DemoDataCounts } from '@coach/shared';

import { UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';
import {
  DEMO_COLLECTIONS,
  EXISTING_ID,
  NON_DEMO_COLLECTIONS,
  XSS_IMG,
  XSS_PAYLOAD,
  createFakeAdapter,
  expectedCounts,
  expectedDemoData,
  expectedWriteTotal,
  expectedWritesByCollection,
  makeExistingRecord,
  makeServices,
  sortById,
  spyOnConsole,
} from './f02-fixtures';
import {
  bodyText,
  clean,
  coloredElementsMissingDark,
  fixedWidthOffenders,
  renderDemoButton,
  statusTexts,
  tapTargetOffenders,
  waitForDemoCounts,
} from './f02-dom';

const TEXT = UI_TRANSLATION_EN.settings;
const COUNTS: DemoDataCounts = expectedCounts(expectedDemoData());

function normalize<T>(records: readonly T[]): T[] {
  return JSON.parse(JSON.stringify(records)) as T[];
}

function primaryButton(): HTMLButtonElement {
  return screen.getByRole('button', { name: TEXT.demoDataButton }) as HTMLButtonElement;
}

function expectCountsStatus(text: string): void {
  expect(text).toContain(String(COUNTS.activities));
  expect(text).toContain(String(COUNTS.runReviews));
  expect(text).toContain(String(COUNTS.strengthSessions));
}

async function clickToConfirm(): Promise<void> {
  fireEvent.click(primaryButton());
  await screen.findByRole('button', { name: TEXT.demoDataConfirmButton });
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  document.cookie = '';
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
  delete (navigator as unknown as Record<string, unknown>).sendBeacon;
});

describe('AC-F02-1/AC-F02-9 — the primary control is a real, labelled, focusable button', () => {
  it('renders an enabled native <button type="button"> named exactly Load demo data', () => {
    const harness = createFakeAdapter();
    const { container } = renderDemoButton(makeServices(harness));

    const button = primaryButton();
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.disabled).toBe(false);
    expect(button.tabIndex).toBeGreaterThanOrEqual(0);
    expect(button.getAttribute('tabindex')).not.toBe('-1');
    expect(clean(button.textContent)).toBe(TEXT.demoDataButton);
    expect(TEXT.demoDataButton).toBe('Load demo data');

    button.focus();
    expect(document.activeElement).toBe(button);
    expect(container.querySelectorAll('[role="button"]:not(button)')).toHaveLength(0);
    expect(harness.writes).toStrictEqual([]);
    expect(harness.writeAttempts).toStrictEqual([]);
    expect(harness.deletes).toStrictEqual([]);
  });
});

describe('AC-F02-4 — an empty store loads in one click and reports the counts', () => {
  it('writes the whole 12-week dataset and keeps the counts visible in role=status', async () => {
    const harness = createFakeAdapter();
    const data = expectedDemoData();
    const { container } = renderDemoButton(makeServices(harness));

    fireEvent.click(primaryButton());

    const status = await waitForDemoCounts(container, COUNTS);
    expectCountsStatus(status);

    expect(harness.writes).toHaveLength(expectedWriteTotal(data));
    expect(harness.writeAttempts).toHaveLength(expectedWriteTotal(data));
    expect(harness.deletes).toStrictEqual([]);
    expect(harness.calls.delete).toBe(0);
    expect(harness.calls.export).toBe(0);
    expect(harness.calls.import).toBe(0);

    for (const collection of NON_DEMO_COLLECTIONS) {
      expect(harness.records(collection)).toStrictEqual([]);
    }
    expect(sortById(harness.records('activities'))).toHaveLength(data.activities.length);

    // The counts stay visible and the primary control is enabled again.
    await waitFor(() => {
      expect(statusTexts(container).some((text) => text.includes(String(COUNTS.activities)))).toBe(
        true,
      );
    });
    expect(primaryButton().disabled).toBe(false);
    expect(screen.queryByRole('button', { name: TEXT.demoDataConfirmButton })).toBeNull();
  });

  it('disables the button and reports loading in role=status while a load is in progress', async () => {
    const harness = createFakeAdapter();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    harness.setListGate(gate);
    const { container } = renderDemoButton(makeServices(harness));

    const button = primaryButton();
    fireEvent.click(button);

    await waitFor(() => expect(button.disabled).toBe(true));
    await waitFor(() => {
      expect(statusTexts(container).some((text) => /loading/i.test(text))).toBe(true);
    });
    expect(harness.writes).toStrictEqual([]);

    harness.setListGate(null);
    release();

    const status = await waitForDemoCounts(container, COUNTS);
    expectCountsStatus(status);
    await waitFor(() => expect(primaryButton().disabled).toBe(false));
  });
});

describe('AC-F02-5 — a non-empty store requires the two-step confirmation', () => {
  it('shows the confirmation on the first click and writes nothing yet', async () => {
    const harness = createFakeAdapter({ activities: [makeExistingRecord()] });
    const { container } = renderDemoButton(makeServices(harness));

    fireEvent.click(primaryButton());

    const confirm = (await screen.findByRole('button', {
      name: TEXT.demoDataConfirmButton,
    })) as HTMLButtonElement;
    const cancel = screen.getByRole('button', { name: TEXT.demoDataCancel }) as HTMLButtonElement;

    expect(clean(screen.getByText(TEXT.demoDataConfirm).textContent)).toBe(TEXT.demoDataConfirm);
    expect(confirm.tagName).toBe('BUTTON');
    expect(confirm.getAttribute('type')).toBe('button');
    expect(cancel.tagName).toBe('BUTTON');
    expect(cancel.getAttribute('type')).toBe('button');
    expect(TEXT.demoDataConfirmButton).toBe('Load anyway');
    expect(TEXT.demoDataCancel).toBe('Cancel');

    // Nothing was written, attempted or deleted by the first click.
    expect(harness.writes).toStrictEqual([]);
    expect(harness.writeAttempts).toStrictEqual([]);
    expect(harness.deletes).toStrictEqual([]);
    expect(harness.records('activities')).toHaveLength(1);
    expect(statusTexts(container).some((text) => text.includes(String(COUNTS.activities)))).toBe(
      false,
    );
  });

  it('Cancel dismisses the confirmation, writes nothing and leaves the existing record unchanged', async () => {
    const existing = makeExistingRecord();
    const harness = createFakeAdapter({ activities: [existing] });
    renderDemoButton(makeServices(harness));

    await clickToConfirm();
    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataCancel }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: TEXT.demoDataConfirmButton })).toBeNull();
    });
    expect(screen.queryByText(TEXT.demoDataConfirm)).toBeNull();
    expect(harness.writes).toStrictEqual([]);
    expect(harness.writeAttempts).toStrictEqual([]);
    expect(harness.deletes).toStrictEqual([]);
    expect(harness.records('activities')).toStrictEqual([existing]);
    expect(primaryButton().disabled).toBe(false);
  });

  it('Load anyway writes the dataset, keeps the existing record and reports the counts', async () => {
    const existing = makeExistingRecord(EXISTING_ID);
    const harness = createFakeAdapter({ activities: [existing] });
    const data = expectedDemoData();
    const expected = expectedWritesByCollection(data);
    const { container } = renderDemoButton(makeServices(harness));

    await clickToConfirm();
    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataConfirmButton }));

    const status = await waitForDemoCounts(container, COUNTS);
    expectCountsStatus(status);

    const activities = harness.records('activities');
    expect(activities).toHaveLength(expected.activities.length + 1);
    expect(activities.find((record) => record.id === existing.id)).toStrictEqual(existing);
    expect(new Set(activities.map((record) => record.id)).size).toBe(activities.length);
    expect(harness.deletes).toStrictEqual([]);

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: TEXT.demoDataConfirmButton })).toBeNull();
    });
    expect(primaryButton().disabled).toBe(false);
  });

  it('treats a store holding only a settings record as non-empty and asks first', async () => {
    const existing = makeExistingRecord();
    const harness = createFakeAdapter({ settings: [existing] });
    renderDemoButton(makeServices(harness));

    fireEvent.click(primaryButton());
    expect(await screen.findByRole('button', { name: TEXT.demoDataConfirmButton })).toBeTruthy();

    expect(harness.writes).toStrictEqual([]);
    expect(harness.writeAttempts).toStrictEqual([]);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataCancel }));
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: TEXT.demoDataConfirmButton })).toBeNull();
    });

    expect(harness.writes).toStrictEqual([]);
    expect(harness.records('settings')).toStrictEqual([existing]);
  });

  it('ignores a store holding only advice (not one of the ten written collections) and loads directly', async () => {
    // REQ-F02-5 / DR-132 E: the guard checks the collections the loader writes.
    // advice/adjustments/drafts/syncQueue are never written; they must stay untouched.
    const advice = makeExistingRecord();
    const harness = createFakeAdapter({ advice: [advice] });
    const { container } = renderDemoButton(makeServices(harness));

    fireEvent.click(primaryButton());

    const status = await waitForDemoCounts(container, COUNTS);
    expectCountsStatus(status);
    expect(screen.queryByRole('button', { name: TEXT.demoDataConfirmButton })).toBeNull();
    expect(harness.writes.filter((call) => call.collection === 'advice')).toStrictEqual([]);
    expect(harness.records('advice')).toStrictEqual([advice]);
    expect(harness.deletes).toStrictEqual([]);
  });
});

describe('AC-F02-6 — repeated loads through the button never duplicate records', () => {
  it('a second load upserts the same ids and keeps the record count equal', async () => {
    const harness = createFakeAdapter();
    const data = expectedDemoData();
    const expected = expectedWritesByCollection(data);
    const { container } = renderDemoButton(makeServices(harness));

    fireEvent.click(primaryButton());
    await waitForDemoCounts(container, COUNTS);
    const firstLengths = Object.fromEntries(
      DEMO_COLLECTIONS.map((collection) => [collection, harness.recordCount(collection)]),
    );
    const firstSnapshot = Object.fromEntries(
      DEMO_COLLECTIONS.map((collection) => [
        collection,
        normalize(sortById(harness.records(collection))),
      ]),
    );

    await clickToConfirm();
    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataConfirmButton }));

    await waitFor(() => {
      expect(harness.writes).toHaveLength(expectedWriteTotal(data) * 2);
    });
    const status = await waitForDemoCounts(container, COUNTS);
    expectCountsStatus(status);
    for (const collection of DEMO_COLLECTIONS) {
      const records = harness.records(collection);
      expect(records).toHaveLength(expected[collection].length);
      expect(records).toHaveLength(firstLengths[collection]);
      expect(new Set(records.map((record) => record.id)).size).toBe(records.length);
      expect(normalize(sortById(records))).toStrictEqual(firstSnapshot[collection]);
      if (collection === 'laps') {
        continue;
      }
      expect(normalize(sortById(records))).toStrictEqual(normalize(sortById(expected[collection])));
    }
    expect(harness.deletes).toStrictEqual([]);
  });
});

describe('AC-F02-7 — one fixed error line, no raw error text and no console output', () => {
  it('shows the fixed error line when the guard read fails and logs nothing', async () => {
    const consoleSpies = spyOnConsole();
    const harness = createFakeAdapter();
    harness.setListFailure(() => new Error(`RAW-LIST ${XSS_IMG} ${XSS_PAYLOAD}`));
    const { container } = renderDemoButton(makeServices(harness));

    fireEvent.click(primaryButton());

    const error = await screen.findByText(TEXT.demoDataError);
    expect(clean(error.textContent)).toBe('Demo data was not loaded. Try again.');
    expect(TEXT.demoDataError).toBe('Demo data was not loaded. Try again.');
    expect(bodyText()).not.toContain('RAW-LIST');
    expect(bodyText()).not.toContain('onerror');
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(harness.writes).toStrictEqual([]);
    expect(harness.writeAttempts).toStrictEqual([]);
    expect(harness.deletes).toStrictEqual([]);
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('shows the fixed error line when a write fails and leaks no raw error text', async () => {
    const consoleSpies = spyOnConsole();
    const harness = createFakeAdapter();
    harness.setWriteFailure(() => new Error(`RAW-WRITE ${XSS_PAYLOAD}`));
    const { container } = renderDemoButton(makeServices(harness));

    fireEvent.click(primaryButton());

    const error = await screen.findByText(TEXT.demoDataError);
    expect(clean(error.textContent)).toBe(TEXT.demoDataError);
    expect(bodyText()).not.toContain('RAW-WRITE');
    expect(bodyText()).not.toContain('<script>');
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(harness.writes).toStrictEqual([]);
    expect(harness.deletes).toStrictEqual([]);
    expect(harness.calls.delete).toBe(0);
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
    expect(primaryButton().disabled).toBe(false);
  });

  it('recovers from a partial write on retry without duplicating any record', async () => {
    const harness = createFakeAdapter();
    let failed = false;
    harness.setWriteFailure((_call, attemptIndex) => {
      if (attemptIndex === 5 && !failed) {
        failed = true;
        return new Error('RAW-PARTIAL');
      }
      return null;
    });
    const data = expectedDemoData();
    const expected = expectedWritesByCollection(data);
    const { container } = renderDemoButton(makeServices(harness));

    fireEvent.click(primaryButton());
    expect(await screen.findByText(TEXT.demoDataError)).toBeTruthy();
    expect(harness.writes.length).toBeGreaterThan(0);
    expect(harness.writes.length).toBeLessThan(expectedWriteTotal(data));
    expect(harness.deletes).toStrictEqual([]);

    harness.setWriteFailure(null);

    // The partial load left the store non-empty, so the retry goes through the confirmation.
    await clickToConfirm();
    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataConfirmButton }));

    await waitFor(() => {
      expect(harness.totalRecords()).toBe(expectedWriteTotal(data));
    });
    const status = await waitForDemoCounts(container, COUNTS);
    expectCountsStatus(status);
    for (const collection of DEMO_COLLECTIONS) {
      const records = harness.records(collection);
      expect(records).toHaveLength(expected[collection].length);
      expect(new Set(records.map((record) => record.id)).size).toBe(records.length);
      if (collection === 'laps') {
        continue;
      }
      expect(normalize(sortById(records))).toStrictEqual(normalize(sortById(expected[collection])));
    }
    expect(harness.deletes).toStrictEqual([]);
  });

  it('treats a bad injected clock or timezone as a fixed error with no raw text and no writes', async () => {
    const consoleSpies = spyOnConsole();

    for (const overrides of [
      { now: (): string => 'not-a-timestamp' },
      { timeZone: 'Mars/Olympus' },
    ]) {
      const harness = createFakeAdapter();
      renderDemoButton(makeServices(harness, overrides));

      fireEvent.click(primaryButton());

      const error = await screen.findByText(TEXT.demoDataError);
      expect(clean(error.textContent)).toBe(TEXT.demoDataError);
      expect(bodyText()).not.toMatch(/RangeError|not-a-timestamp|Mars\/Olympus/);
      expect(harness.writes).toStrictEqual([]);
      expect(harness.writeAttempts).toStrictEqual([]);
      expect(harness.deletes).toStrictEqual([]);
      cleanup();
    }

    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});

describe('AC-F02-8/AC-F02-9 — 375 px, 44 px, dark mode, keyboard and no network/storage shortcuts', () => {
  it('meets 375 px, 44 px, dark: and keyboard rules in the default and confirmation states', async () => {
    const harness = createFakeAdapter({ activities: [makeExistingRecord()] });
    const { container } = renderDemoButton(makeServices(harness));

    const primary = primaryButton();
    expect(primary.className).toContain('min-h-11');
    expect(primary.className).toContain('var(--');
    expect(primary.className).not.toMatch(/\bdark:[a-z-]/);
    expect(fixedWidthOffenders(container)).toStrictEqual([]);
    expect(tapTargetOffenders(container)).toStrictEqual([]);
    expect(coloredElementsMissingDark(container)).toStrictEqual([]);
    expect(container.querySelectorAll('[role="button"]:not(button)')).toHaveLength(0);
    expect(screen.queryByRole('button', { name: /theme|dark mode|light mode/i })).toBeNull();

    fireEvent.click(primary);
    await screen.findByRole('button', { name: TEXT.demoDataConfirmButton });

    expect(fixedWidthOffenders(container)).toStrictEqual([]);
    expect(tapTargetOffenders(container)).toStrictEqual([]);
    expect(coloredElementsMissingDark(container)).toStrictEqual([]);

    for (const button of Array.from(container.querySelectorAll('button'))) {
      expect(button.getAttribute('type')).toBe('button');
      expect(button.className).toContain('min-h-11');
      expect(button.className).toMatch(/var\(--/);
      expect(button.className).not.toMatch(/\bdark:[a-z-]/);
    }

    const confirm = screen.getByRole('button', {
      name: TEXT.demoDataConfirmButton,
    }) as HTMLButtonElement;
    const cancel = screen.getByRole('button', { name: TEXT.demoDataCancel }) as HTMLButtonElement;
    for (const button of [confirm, cancel]) {
      expect(button.tabIndex).toBeGreaterThanOrEqual(0);
      button.focus();
      expect(document.activeElement).toBe(button);
    }
  });

  it('uses no network, no browser storage, no IndexedDB, no cookie and no console on the click path', async () => {
    const fetchMock = vi.fn(() => {
      throw new Error('network is forbidden');
    });
    const xhrMock = vi.fn(() => {
      throw new Error('network is forbidden');
    });
    const wsMock = vi.fn(() => {
      throw new Error('network is forbidden');
    });
    const eventSourceMock = vi.fn(() => {
      throw new Error('network is forbidden');
    });
    const beaconMock = vi.fn(() => {
      throw new Error('network is forbidden');
    });
    const indexedDbOpen = vi.fn(() => {
      throw new Error('indexedDB is forbidden');
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('XMLHttpRequest', xhrMock);
    vi.stubGlobal('WebSocket', wsMock);
    vi.stubGlobal('EventSource', eventSourceMock);
    vi.stubGlobal('indexedDB', { open: indexedDbOpen });
    Object.defineProperty(navigator, 'sendBeacon', {
      configurable: true,
      writable: true,
      value: beaconMock,
    });
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem');
    const clearSpy = vi.spyOn(Storage.prototype, 'clear');
    const consoleSpies = spyOnConsole();
    const harness = createFakeAdapter();
    const { container } = renderDemoButton(makeServices(harness));

    fireEvent.click(primaryButton());
    await waitForDemoCounts(container, COUNTS);

    for (const mock of [fetchMock, xhrMock, wsMock, eventSourceMock, beaconMock, indexedDbOpen]) {
      expect(mock).not.toHaveBeenCalled();
    }
    expect(setItemSpy).not.toHaveBeenCalled();
    expect(removeItemSpy).not.toHaveBeenCalled();
    expect(clearSpy).not.toHaveBeenCalled();
    expect(document.cookie).toBe('');
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
    expect(harness.writes.every((call) => DEMO_COLLECTIONS.includes(call.collection))).toBe(true);
    expect(harness.writes.some((call) => NON_DEMO_COLLECTIONS.includes(call.collection))).toBe(
      false,
    );
  });
});
