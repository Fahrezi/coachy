/**
 * Phase 10 F02 — the one download button component (AC-F02-1, AC-F02-2, AC-F02-4,
 * AC-F02-5, AC-F02-8, AC-F02-9; REQ-F02-1, REQ-F02-4..REQ-F02-6, REQ-F02-8).
 *
 * The component owns `loading | ready | preparing | saved | no-plan | error`, reads
 * only through the explicit `services` prop or the `AppServicesProvider`, shows the
 * translated hint via `aria-describedby`, puts the saved status in `role="status"`,
 * recovers through Retry, and never leaks a raw error, a console line or a download.
 */
/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppServicesProvider, type AppServices } from '../../../apps/web/src/app/services';
import { IcsDownloadButton } from '../../../apps/web/src/calendar/IcsDownloadButton';
import { UI_TRANSLATION_EN, formatUiText } from '../../../apps/web/src/ui/translation';

import {
  ICS_FILENAME,
  ICS_MIME,
  LONG_SESSION_ID,
  NOW,
  QUALITY_SESSION_ID,
  STORED_ZONE,
  STRENGTH_SESSION_ID,
  XSS_CONTROL,
  XSS_IMG,
  XSS_SCRIPT,
  createMemoryAdapter,
  makePlan,
  makeServices,
  makeSettings,
  oracleIcs,
  renameSession,
} from './f02-fixtures';
import {
  bodyText,
  cleanup,
  createElement,
  findStatusWith,
  fireEvent,
  flush,
  installDownloadSpy,
  readBlobText,
  render,
  screen,
  statusTexts,
  waitFor,
  type DownloadSpy,
} from './f02-dom';

const TEXT = UI_TRANSLATION_EN.calendar;
const SAVED_TEXT = formatUiText(TEXT.saved, { filename: ICS_FILENAME });
let spies: DownloadSpy[] = [];

function spyOnDownload(options: Parameters<typeof installDownloadSpy>[0] = {}): DownloadSpy {
  const spy = installDownloadSpy(options);
  spies.push(spy);
  return spy;
}

function renderButton(services: AppServices | null, options: { provider?: boolean } = {}) {
  if (options.provider === true && services !== null) {
    return render(
      createElement(AppServicesProvider, { services }, createElement(IcsDownloadButton)),
    );
  }

  return render(createElement(IcsDownloadButton, { services }));
}

async function findReadyButton(label = TEXT.button): Promise<HTMLButtonElement> {
  const button = (await screen.findByRole('button', { name: label })) as HTMLButtonElement;

  await waitFor(() => {
    expect(button.disabled).toBe(false);
  });

  return button;
}

function consoleSpies(): ReturnType<typeof vi.spyOn>[] {
  return (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
    vi.spyOn(console, method),
  );
}

afterEach(() => {
  for (const spy of [...spies].reverse()) {
    spy.restore();
  }
  spies = [];
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F02-1/AC-F02-4 — idle and no-plan states', () => {
  it('renders the translation name, hint link, type=button and no status or file while idle', async () => {
    const spy = spyOnDownload();
    const adapter = createMemoryAdapter({ plans: [makePlan()], settings: [makeSettings()] });
    const { container } = renderButton(makeServices(adapter.adapter));

    const button = await findReadyButton();

    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    const describedBy = button.getAttribute('aria-describedby');
    expect(describedBy).not.toBeNull();
    expect(document.getElementById(describedBy ?? '')?.textContent).toBe(TEXT.hint);
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(0);
    expect(bodyText()).not.toContain(TEXT.preparing);
    expect(bodyText()).not.toContain(SAVED_TEXT);
    expect(bodyText()).not.toContain(TEXT.noPlan);
    expect(bodyText()).not.toContain(TEXT.error);
    expect(spy.blobs).toHaveLength(0);
    expect(spy.clicks).toHaveLength(0);
  });

  it('disables the button and shows the noPlan hint linked by aria-describedby when no plan exists', async () => {
    const spy = spyOnDownload();
    const adapter = createMemoryAdapter({ settings: [makeSettings()] });
    renderButton(makeServices(adapter.adapter));

    expect(await screen.findByText(TEXT.noPlan)).toBeTruthy();
    const button = screen.getByRole('button', { name: TEXT.button }) as HTMLButtonElement;
    await waitFor(() => {
      expect(button.disabled).toBe(true);
    });

    const describedBy = button.getAttribute('aria-describedby');
    expect(document.getElementById(describedBy ?? '')?.textContent).toBe(TEXT.noPlan);
    fireEvent.click(button);
    expect(spy.blobs).toHaveLength(0);
    expect(spy.clicks).toHaveLength(0);
    expect(spy.revoked).toHaveLength(0);
    expect(bodyText()).not.toContain(TEXT.error);
    expect(bodyText()).not.toContain(SAVED_TEXT);
  });
});

describe('AC-F02-2 — preparing, saved status and a single generation', () => {
  it('moves idle → preparing (disabled + calendar.preparing) → saved in role=status', async () => {
    const spy = spyOnDownload();
    const adapter = createMemoryAdapter({ plans: [makePlan()], settings: [makeSettings()] });
    const services = makeServices(adapter.adapter, { now: () => NOW });
    renderButton(services);

    const button = await findReadyButton();
    let release = (): void => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    adapter.setGate(gate);
    fireEvent.click(button);

    await waitFor(() => {
      expect(button.disabled).toBe(true);
    });
    expect(bodyText()).toContain(TEXT.preparing);
    expect(bodyText()).not.toContain(SAVED_TEXT);
    expect(spy.blobs).toHaveLength(0);

    release();
    await waitFor(() => {
      expect(bodyText()).toContain(SAVED_TEXT);
    });

    const status = findStatusWith(document.body, SAVED_TEXT);
    expect(status).not.toBeNull();
    expect(statusTexts()).toContain(SAVED_TEXT);
    expect(bodyText()).not.toContain(TEXT.preparing);
    expect(spy.blobs).toHaveLength(1);
    const oracle = oracleIcs({
      plan: makePlan(),
      timeZone: STORED_ZONE,
      defaultSessionTimes: makeSettings().defaultSessionTimes,
      now: NOW,
    });
    const blob = spy.blobs[0] as Blob;
    expect(blob.type).toBe(ICS_MIME);
    expect(await readBlobText(blob)).toBe(oracle.content);
    expect(spy.clicks[0]?.download).toBe(ICS_FILENAME);
    expect(spy.revoked).toEqual(spy.urls);
  });

  it('ignores a second click while preparing so only one file is generated', async () => {
    const spy = spyOnDownload();
    const adapter = createMemoryAdapter({ plans: [makePlan()], settings: [makeSettings()] });
    renderButton(makeServices(adapter.adapter));

    const button = await findReadyButton();
    let release = (): void => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    adapter.setGate(gate);
    fireEvent.click(button);
    fireEvent.click(button);

    await waitFor(() => {
      expect(button.disabled).toBe(true);
    });
    fireEvent.click(button);
    release();
    await waitFor(() => {
      expect(bodyText()).toContain(SAVED_TEXT);
    });

    expect(spy.blobs).toHaveLength(1);
    expect(spy.clicks).toHaveLength(1);
  });

  it('renders hostile plan text only in the generated file and never as DOM markup', async () => {
    const spy = spyOnDownload();
    const hostile = renameSession(
      renameSession(
        renameSession(makePlan(), QUALITY_SESSION_ID, XSS_IMG),
        LONG_SESSION_ID,
        XSS_SCRIPT,
      ),
      STRENGTH_SESSION_ID,
      XSS_CONTROL,
    );
    const adapter = createMemoryAdapter({
      plans: [hostile],
      settings: [makeSettings()],
    });
    const { container } = renderButton(makeServices(adapter.adapter));

    const button = await findReadyButton();
    fireEvent.click(button);
    await waitFor(() => {
      expect(bodyText()).toContain(SAVED_TEXT);
    });

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
    expect(container.innerHTML).not.toContain('onerror=');
    expect(window.document.body.innerHTML).not.toContain('onerror=alert');
    const oracle = oracleIcs({
      plan: hostile,
      timeZone: STORED_ZONE,
      defaultSessionTimes: makeSettings().defaultSessionTimes,
    });
    expect(await readBlobText(spy.blobs[0] as Blob)).toBe(oracle.content);
  });
});

describe('AC-F02-5/AC-F02-9 — failure modes, recovery and silence', () => {
  it('shows calendar.error + Retry on a storage failure without raw text and recovers on Retry', async () => {
    const spy = spyOnDownload();
    const logs = consoleSpies();
    const adapter = createMemoryAdapter({
      plans: [makePlan()],
      settings: [makeSettings()],
    });
    adapter.setFail((collection) => collection === 'plans');
    renderButton(makeServices(adapter.adapter));

    expect(await screen.findByText(TEXT.error)).toBeTruthy();
    expect(bodyText()).not.toContain('storage offline raw');
    expect(screen.getByRole('button', { name: TEXT.retry })).toBeTruthy();
    expect(spy.blobs).toHaveLength(0);
    expect(adapter.writes).toHaveLength(0);

    adapter.setFail(null);
    fireEvent.click(screen.getByRole('button', { name: TEXT.retry }));
    const button = await findReadyButton();
    fireEvent.click(button);
    await waitFor(() => {
      expect(bodyText()).toContain(SAVED_TEXT);
    });

    expect(spy.blobs).toHaveLength(1);
    expect(adapter.deletes).toHaveLength(0);
    for (const log of logs) {
      expect(log).not.toHaveBeenCalled();
    }
  });

  it('turns an invalid stored timezone RangeError into the error state, never a crash or a raw message', async () => {
    const spy = spyOnDownload();
    const logs = consoleSpies();
    const adapter = createMemoryAdapter({
      plans: [makePlan()],
      settings: [makeSettings({ timezone: 'Mars/Olympus' })],
    });
    renderButton(makeServices(adapter.adapter));

    expect(await screen.findByText(TEXT.error)).toBeTruthy();
    expect(screen.getByRole('button', { name: TEXT.retry })).toBeTruthy();
    const text = bodyText();
    expect(text).not.toContain('RangeError');
    expect(text).not.toContain('Intl.DateTimeFormat');
    expect(text).not.toContain('Mars/Olympus');
    expect(text).not.toContain(SAVED_TEXT);
    expect(spy.blobs).toHaveLength(0);
    expect(spy.clicks).toHaveLength(0);
    for (const log of logs) {
      expect(log).not.toHaveBeenCalled();
    }
  });

  it('does not claim saved when URL.createObjectURL is unavailable', async () => {
    const spy = spyOnDownload({ available: false });
    const logs = consoleSpies();
    const adapter = createMemoryAdapter({ plans: [makePlan()], settings: [makeSettings()] });
    renderButton(makeServices(adapter.adapter));

    const button = await findReadyButton();
    fireEvent.click(button);

    expect(await screen.findByText(TEXT.error)).toBeTruthy();
    expect(bodyText()).not.toContain(SAVED_TEXT);
    expect(findStatusWith(document.body, SAVED_TEXT)).toBeNull();
    expect(spy.blobs).toHaveLength(0);
    expect(spy.clicks).toHaveLength(0);
    expect(document.querySelector('a[download]')).toBeNull();
    for (const log of logs) {
      expect(log).not.toHaveBeenCalled();
    }
  });

  it('surfaces a missing provider/services as the error state, never a throw', async () => {
    spyOnDownload();
    const logs = consoleSpies();
    const view = render(createElement(IcsDownloadButton));

    expect(await screen.findByText(TEXT.error)).toBeTruthy();
    expect(screen.getByRole('button', { name: TEXT.retry })).toBeTruthy();
    expect(view.container.querySelector('[role="status"]')).toBeNull();
    for (const log of logs) {
      expect(log).not.toHaveBeenCalled();
    }
  });

  it('reads the provider value when no explicit prop is supplied', async () => {
    const spy = spyOnDownload();
    const adapter = createMemoryAdapter({ plans: [makePlan()], settings: [makeSettings()] });
    renderButton(makeServices(adapter.adapter), { provider: true });

    const button = await findReadyButton();
    fireEvent.click(button);
    await waitFor(() => {
      expect(bodyText()).toContain(SAVED_TEXT);
    });

    expect(spy.blobs).toHaveLength(1);
    expect(spy.clicks[0]?.download).toBe(ICS_FILENAME);
  });

  it('ignores a late resolve after unmount without a state write or console output', async () => {
    const logs = consoleSpies();
    const adapter = createMemoryAdapter({ plans: [makePlan()], settings: [makeSettings()] });
    let release = (): void => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    adapter.setGate(gate);
    const view = renderButton(makeServices(adapter.adapter));
    view.unmount();
    release();
    await flush();
    await flush();

    for (const log of logs) {
      expect(log).not.toHaveBeenCalled();
    }
  });
});
