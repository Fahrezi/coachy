/**
 * Phase 10 F02 — `/plan` and `/settings` acceptance (AC-F02-1..AC-F02-5, AC-F02-7,
 * AC-F02-9; REQ-F02-1, REQ-F02-4..REQ-F02-7; DR-122 items 10–11).
 *
 * The real route components are rendered with injected `AppServices`:
 * - `/plan` mounts the button only in the ready-with-plan view, never in the loading
 *   shell or the no-plan empty shell, and keeps its one `h1`, DR-118 idle shape,
 *   `PlanView` content and `ImportPanel`;
 * - `/settings` gains a `Calendar` `<h2>` section between Export and Import while every
 *   existing heading and control remains;
 * - clicking downloads the byte-equal `buildPlanIcs` output for the stored plan and
 *   settings (or the documented fallbacks), with no network, storage write or console.
 */
/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { UI_TRANSLATION_EN, formatUiText } from '../../../apps/web/src/ui/translation';

import {
  DEFAULT_TIMES,
  FALLBACK_ZONE,
  ICS_FILENAME,
  ICS_MIME,
  NOW,
  STORED_ZONE,
  createMemoryAdapter,
  makeImportServices,
  makePlan,
  makeServices,
  makeSettings,
  oracleIcs,
  type MemoryAdapter,
} from './f02-fixtures';
import {
  bodyText,
  cleanup,
  fireEvent,
  flush,
  installDownloadSpy,
  readBlobText,
  renderPlanPage,
  renderSettingsPage,
  screen,
  statusTexts,
  waitFor,
  type DownloadSpy,
} from './f02-dom';

const TEXT = UI_TRANSLATION_EN.calendar;
const SETTINGS_TEXT = UI_TRANSLATION_EN.settings;
const SAVED_TEXT = formatUiText(TEXT.saved, { filename: ICS_FILENAME });
const PLAN_TITLE = 'Week 1 long run';
let spies: DownloadSpy[] = [];

function spyOnDownload(): DownloadSpy {
  const spy = installDownloadSpy({ url: 'blob:f02-pages-test' });
  spies.push(spy);
  return spy;
}

function servicesFor(adapter: MemoryAdapter, timeZone = FALLBACK_ZONE) {
  const services = makeServices(adapter.adapter, { now: () => NOW, timeZone });
  return { services, importServices: makeImportServices(services) };
}

async function findCalendarButton(): Promise<HTMLButtonElement> {
  const button = (await screen.findByRole('button', { name: TEXT.button })) as HTMLButtonElement;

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

describe('AC-F02-7 — /plan keeps its page contract and mounts the button only when ready with a plan', () => {
  it('keeps the DR-118 loading shell (one h1, two paragraphs, ImportPanel) with no calendar control', async () => {
    const adapter = createMemoryAdapter({
      plans: [makePlan()],
      settings: [makeSettings()],
    });
    let release = (): void => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    adapter.setGate(gate);
    const { services, importServices } = servicesFor(adapter);
    const view = renderPlanPage(services, importServices);

    expect([...view.container.querySelectorAll('h1')].map((h) => h.textContent)).toEqual(['Plan']);
    expect(view.container.querySelectorAll('main')).toHaveLength(0);
    const paragraphs = [...view.container.querySelectorAll('p')];
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0]?.getAttribute('role')).toBe('status');
    expect(paragraphs[0]?.textContent).toBe(UI_TRANSLATION_EN.states.loading);
    expect([...view.container.querySelectorAll('h2')].map((h) => h.textContent)).toEqual([
      'Import an activity',
      'Add a run manually',
    ]);
    expect([...view.container.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      '/plan/update',
    ]);
    expect(screen.queryByRole('button', { name: TEXT.button })).toBeNull();
    expect(screen.queryByText(TEXT.hint)).toBeNull();
    expect(screen.queryByText(TEXT.noPlan)).toBeNull();
    expect(screen.queryByText(TEXT.error)).toBeNull();

    view.unmount();
    release();
    await flush();
  });

  it('keeps the no-plan empty shell with only the onboarding link and no calendar button', async () => {
    const adapter = createMemoryAdapter({ settings: [makeSettings()] });
    const { services, importServices } = servicesFor(adapter);
    const view = renderPlanPage(services, importServices);

    expect(await screen.findByText(UI_TRANSLATION_EN.plan.empty)).toBeTruthy();
    expect([...view.container.querySelectorAll('h1')].map((h) => h.textContent)).toEqual(['Plan']);
    expect([...view.container.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      '/plan/update',
      '/onboarding',
    ]);
    expect(screen.queryByRole('button', { name: TEXT.button })).toBeNull();
    expect(screen.queryByText(TEXT.hint)).toBeNull();
    expect(screen.queryByText(TEXT.noPlan)).toBeNull();
    expect(screen.queryByText(TEXT.error)).toBeNull();
    expect(screen.queryByText(TEXT.preparing)).toBeNull();
  });

  it('renders the ready plan, downloads the buildPlanIcs oracle content and shows the saved status', async () => {
    const plan = makePlan();
    const settings = makeSettings();
    const spy = spyOnDownload();
    const adapter = createMemoryAdapter({ plans: [plan], settings: [settings] });
    const { services, importServices } = servicesFor(adapter);
    const view = renderPlanPage(services, importServices);

    expect(await screen.findByText(new RegExp(PLAN_TITLE))).toBeTruthy();
    expect([...view.container.querySelectorAll('h1')].map((h) => h.textContent)).toEqual(['Plan']);
    expect(view.container.querySelectorAll('main')).toHaveLength(0);
    expect(view.container.querySelector('input[type="file"]')).not.toBeNull();
    expect(screen.getByText(UI_TRANSLATION_EN.plan.weeksHeading)).toBeTruthy();
    const button = await findCalendarButton();
    expect(button.getAttribute('type')).toBe('button');

    fireEvent.click(button);
    await waitFor(() => {
      expect(bodyText()).toContain(SAVED_TEXT);
    });

    const oracle = oracleIcs({
      plan,
      timeZone: STORED_ZONE,
      defaultSessionTimes: settings.defaultSessionTimes,
      now: NOW,
    });
    expect(spy.blobs).toHaveLength(1);
    const blob = spy.blobs[0] as Blob;
    expect(blob.type).toBe(ICS_MIME);
    expect(await readBlobText(blob)).toBe(oracle.content);
    expect(spy.clicks[0]?.download).toBe(ICS_FILENAME);
    expect(spy.revoked).toEqual(spy.urls);
    expect(statusTexts()).toContain(SAVED_TEXT);
    expect([...view.container.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      '/plan/update',
    ]);
    expect(adapter.writes).toHaveLength(0);
    expect(adapter.deletes).toHaveLength(0);
  });
});

describe('AC-F02-1/AC-F02-3 — Settings Calendar section and stored-settings download', () => {
  it('adds the Calendar h2 between Export and Import and keeps every existing heading and control', async () => {
    const adapter = createMemoryAdapter({
      plans: [makePlan()],
      settings: [makeSettings()],
    });
    const { services } = servicesFor(adapter);
    renderSettingsPage(services);

    expect(await screen.findByRole('button', { name: SETTINGS_TEXT.exportAction })).toBeTruthy();
    expect(await findCalendarButton()).toBeTruthy();

    const headings = [...document.querySelectorAll('h2')].map((h) => h?.textContent);
    expect(headings).toEqual([
      UI_TRANSLATION_EN.settings.appearanceHeading,
      SETTINGS_TEXT.storageHeading,
      UI_TRANSLATION_EN.settings.connectionHeading,
      SETTINGS_TEXT.exportHeading,
      TEXT.heading,
      SETTINGS_TEXT.importHeading,
      SETTINGS_TEXT.deleteHeading,
      SETTINGS_TEXT.unitsHeading,
      SETTINGS_TEXT.timezoneHeading,
      SETTINGS_TEXT.aiHeading,
      SETTINGS_TEXT.demoDataHeading,
    ]);
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
      'Settings',
    ]);
    expect(screen.getByText(SETTINGS_TEXT.intro)).toBeTruthy();
    expect(screen.getByText(SETTINGS_TEXT.whereDataLives)).toBeTruthy();
    expect(screen.getByText(SETTINGS_TEXT.aiNotInBuild)).toBeTruthy();
    expect(screen.getByLabelText(SETTINGS_TEXT.importLabel)).toBeTruthy();
    expect(screen.getByLabelText(SETTINGS_TEXT.timezoneLabel)).toBeTruthy();
    expect(screen.getByRole('radio', { name: SETTINGS_TEXT.unitsMetric })).toBeTruthy();
    expect(screen.getByRole('radio', { name: SETTINGS_TEXT.unitsImperial })).toBeTruthy();
    expect(screen.getByRole('button', { name: SETTINGS_TEXT.deleteAction })).toBeTruthy();
    expect(screen.getByRole('button', { name: SETTINGS_TEXT.saveUnits })).toBeTruthy();
    expect(screen.getByRole('button', { name: SETTINGS_TEXT.saveTimezone })).toBeTruthy();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('downloads the same oracle content from Settings using the stored timezone and session times', async () => {
    const plan = makePlan();
    const settings = makeSettings();
    const spy = spyOnDownload();
    const adapter = createMemoryAdapter({ plans: [plan], settings: [settings] });
    const { services } = servicesFor(adapter);
    renderSettingsPage(services);

    const button = await findCalendarButton();
    fireEvent.click(button);
    await waitFor(() => {
      expect(bodyText()).toContain(SAVED_TEXT);
    });

    const oracle = oracleIcs({
      plan,
      timeZone: STORED_ZONE,
      defaultSessionTimes: settings.defaultSessionTimes,
      now: NOW,
    });
    expect(spy.blobs).toHaveLength(1);
    const blob = spy.blobs[0] as Blob;
    expect(blob.type).toBe(ICS_MIME);
    expect(await readBlobText(blob)).toBe(oracle.content);
    expect(spy.clicks[0]?.download).toBe(ICS_FILENAME);
    expect(spy.revoked).toEqual(spy.urls);
    expect(statusTexts()).toContain(SAVED_TEXT);
    expect(oracle.content).toContain(`DTSTART;TZID=${STORED_ZONE}:20261201T061500`);
    expect(adapter.writes).toHaveLength(0);
  });

  it('falls back to services.timeZone and 05:30/05:00/18:00 on Settings when no settings are stored', async () => {
    const plan = makePlan();
    const spy = spyOnDownload();
    const adapter = createMemoryAdapter({ plans: [plan] });
    const { services } = servicesFor(adapter, FALLBACK_ZONE);
    renderSettingsPage(services);

    const button = await findCalendarButton();
    fireEvent.click(button);
    await waitFor(() => {
      expect(bodyText()).toContain(SAVED_TEXT);
    });

    const oracle = oracleIcs({
      plan,
      timeZone: FALLBACK_ZONE,
      defaultSessionTimes: DEFAULT_TIMES,
      now: NOW,
    });
    expect(await readBlobText(spy.blobs[0] as Blob)).toBe(oracle.content);
    expect(oracle.content).toContain(`DTSTART;TZID=${FALLBACK_ZONE}:20261201T053000`);
    expect(oracle.content).toContain(`DTSTART;TZID=${FALLBACK_ZONE}:20261203T180000`);
    expect(oracle.content).toContain(`DTSTART;TZID=${FALLBACK_ZONE}:20261205T050000`);
  });

  it('disables the Settings button and shows the noPlan hint when no plan is stored', async () => {
    const spy = spyOnDownload();
    const adapter = createMemoryAdapter({ settings: [makeSettings()] });
    const { services } = servicesFor(adapter);
    renderSettingsPage(services);

    expect(await screen.findByText(TEXT.noPlan)).toBeTruthy();
    const button = screen.getByRole('button', { name: TEXT.button }) as HTMLButtonElement;
    await waitFor(() => {
      expect(button.disabled).toBe(true);
    });
    fireEvent.click(button);

    expect(spy.blobs).toHaveLength(0);
    expect(spy.clicks).toHaveLength(0);
    expect(spy.revoked).toHaveLength(0);
    expect(bodyText()).not.toContain(TEXT.error);
    expect(bodyText()).not.toContain(SAVED_TEXT);
  });

  it('shows the Calendar error state with Retry on a plan read failure and recovers without raw text or console', async () => {
    const plan = makePlan();
    const settings = makeSettings();
    const spy = spyOnDownload();
    const logs = consoleSpies();
    const adapter = createMemoryAdapter({ plans: [plan], settings: [settings] });
    adapter.setFail((collection) => collection === 'plans');
    const { services } = servicesFor(adapter);
    renderSettingsPage(services);

    expect(await screen.findByText(TEXT.error)).toBeTruthy();
    expect(bodyText()).not.toContain('storage offline raw');
    expect(screen.getByRole('button', { name: TEXT.retry })).toBeTruthy();
    expect(spy.blobs).toHaveLength(0);

    adapter.setFail(null);
    fireEvent.click(screen.getByRole('button', { name: TEXT.retry }));
    const button = await findCalendarButton();
    fireEvent.click(button);
    await waitFor(() => {
      expect(bodyText()).toContain(SAVED_TEXT);
    });

    const oracle = oracleIcs({
      plan,
      timeZone: STORED_ZONE,
      defaultSessionTimes: settings.defaultSessionTimes,
      now: NOW,
    });
    expect(await readBlobText(spy.blobs[0] as Blob)).toBe(oracle.content);
    expect(adapter.writes).toHaveLength(0);
    expect(adapter.deletes).toHaveLength(0);
    for (const log of logs) {
      expect(log).not.toHaveBeenCalled();
    }
  });
});
