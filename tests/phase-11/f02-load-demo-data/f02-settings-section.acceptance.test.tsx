/**
 * Phase 11 F02 — /settings Demo data section acceptance (AC-F02-1, AC-F02-3,
 * AC-F02-4, AC-F02-9; REQ-F02-1, REQ-F02-2, REQ-F02-3, REQ-F02-8, REQ-F02-9;
 * DR-132 B/C/E/F).
 *
 * jsdom over the real `SettingsPage` with injected `AppServices` and an in-memory fake
 * adapter:
 * - the new `<h2>` "Demo data" section carries the honest intro and the "Load demo data"
 *   button, alongside the unchanged Settings page (one h1, existing sections, AI line);
 * - the section is wired to the injected services (one click loads the dataset and shows
 *   the counts);
 * - it never loads on mount and never writes anything unasked;
 * - 375 px / 44 px / keyboard / dark classes / no theme toggle on the new section;
 * - the F06 dev stub label never appears inside the Demo data section.
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type DemoDataCounts } from '@coach/shared';

import { UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';
import {
  DEMO_COLLECTIONS,
  createFakeAdapter,
  expectedCounts,
  expectedDemoData,
  expectedWriteTotal,
  makeExistingRecord,
  makeServices,
  spyOnConsole,
} from './f02-fixtures';
import {
  clean,
  coloredElementsMissingDark,
  demoScopeOf,
  fixedWidthOffenders,
  renderSettingsPage,
  tapTargetOffenders,
  waitForDemoCounts,
} from './f02-dom';

const TEXT = UI_TRANSLATION_EN.settings;
const COUNTS: DemoDataCounts = expectedCounts(expectedDemoData());

async function waitForSettingsReady(): Promise<void> {
  expect(await screen.findByRole('button', { name: TEXT.exportAction })).toBeTruthy();
}

async function findDemoHeading(): Promise<HTMLElement> {
  return (await screen.findByRole('heading', {
    level: 2,
    name: TEXT.demoDataHeading,
  })) as HTMLElement;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

describe('AC-F02-1 — the Demo data section on /settings', () => {
  it('renders the h2 heading, the honest intro and the Load demo data button next to the unchanged page', async () => {
    const harness = createFakeAdapter();
    renderSettingsPage(makeServices(harness));

    await waitForSettingsReady();
    const heading = await findDemoHeading();
    expect(clean(heading.textContent)).toBe('Demo data');
    expect(TEXT.demoDataHeading).toBe('Demo data');

    const scope = demoScopeOf(heading);
    const intro = within(scope).getByText(TEXT.demoDataIntro);
    expect(clean(intro.textContent)).toBe(TEXT.demoDataIntro);
    expect(TEXT.demoDataIntro).toMatch(/12\s+weeks/i);
    expect(TEXT.demoDataIntro).toMatch(/synthetic/i);
    expect(TEXT.demoDataIntro).toMatch(/this device/i);
    expect(TEXT.demoDataIntro).toMatch(/nothing\s+leaves/i);

    const button = within(scope).getByRole('button', { name: TEXT.demoDataButton });
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(TEXT.demoDataButton).toBe('Load demo data');

    // The Demo data section is not the page heading and never reuses the F06 stub label.
    expect(within(scope).queryByRole('heading', { level: 1 })).toBeNull();
    expect(within(scope).queryByRole('button', { name: /load demo profile/i })).toBeNull();
    for (const stub of screen.queryAllByRole('button', { name: 'Load demo profile' })) {
      expect(stub).not.toBe(button);
    }

    // The existing Settings page keeps its one h1, sections, AI line and no theme toggle.
    const h1s = screen.getAllByRole('heading', { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(clean(h1s[0]?.textContent)).toBe('Settings');
    expect(screen.getByRole('heading', { level: 2, name: TEXT.storageHeading })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: TEXT.aiHeading })).toBeTruthy();
    expect(screen.getByText(TEXT.aiNotInBuild)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /theme|dark mode|light mode/i })).toBeNull();
  });
});

describe('AC-F02-4/AC-F02-5 — the section is wired to the injected services', () => {
  it('loads the full dataset on one click and shows the counts in role=status', async () => {
    const harness = createFakeAdapter();
    const data = expectedDemoData();
    const { container } = renderSettingsPage(makeServices(harness));

    await waitForSettingsReady();
    const heading = await findDemoHeading();
    const scope = demoScopeOf(heading);
    const button = within(scope).getByRole('button', { name: TEXT.demoDataButton });

    fireEvent.click(button);

    const status = await waitForDemoCounts(container, COUNTS);
    expect(status).toContain(String(COUNTS.activities));
    expect(status).toContain(String(COUNTS.runReviews));
    expect(status).toContain(String(COUNTS.strengthSessions));

    expect(harness.writes).toHaveLength(expectedWriteTotal(data));
    expect(harness.deletes).toStrictEqual([]);
    expect(harness.calls.delete).toBe(0);
    expect(harness.writes.every((call) => DEMO_COLLECTIONS.includes(call.collection))).toBe(true);
    expect(harness.writes.filter((call) => call.collection === 'advice')).toStrictEqual([]);
    expect(harness.records('activities')).toHaveLength(data.activities.length);
  });

  it('does not load or write anything until the button is clicked', async () => {
    const consoleSpies = spyOnConsole();
    const harness = createFakeAdapter();
    renderSettingsPage(makeServices(harness));

    await waitForSettingsReady();
    await findDemoHeading();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: TEXT.demoDataButton })).toBeTruthy();
    });

    expect(harness.writes).toStrictEqual([]);
    expect(harness.writeAttempts).toStrictEqual([]);
    expect(harness.deletes).toStrictEqual([]);
    expect(harness.records('activities')).toStrictEqual([]);
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});

describe('AC-F02-9 — 375 px, 44 px, keyboard and dark classes on the new section', () => {
  it('keeps the Demo data section at 375 px with 44 px focusable buttons and dark: classes', async () => {
    const harness = createFakeAdapter({ activities: [makeExistingRecord()] });
    const { container } = renderSettingsPage(makeServices(harness));

    await waitForSettingsReady();
    const heading = await findDemoHeading();
    const scope = demoScopeOf(heading);
    const primary = within(scope).getByRole('button', {
      name: TEXT.demoDataButton,
    }) as HTMLButtonElement;

    expect(primary.className).toContain('min-h-11');
    expect(primary.className).toMatch(/var\(--/);
    expect(primary.className).not.toMatch(/\bdark:[a-z-]/);
    expect(primary.tabIndex).toBeGreaterThanOrEqual(0);
    expect(primary.getAttribute('tabindex')).not.toBe('-1');
    primary.focus();
    expect(document.activeElement).toBe(primary);

    expect(fixedWidthOffenders(scope)).toStrictEqual([]);
    expect(tapTargetOffenders(scope)).toStrictEqual([]);
    expect(coloredElementsMissingDark(scope)).toStrictEqual([]);
    expect(scope.querySelectorAll('[role="button"]:not(button)')).toHaveLength(0);
    expect(fixedWidthOffenders(container)).toStrictEqual([]);
    expect(screen.getByRole('radiogroup', { name: /theme/i })).toBeTruthy();

    fireEvent.click(primary);
    const confirm = (await within(scope).findByRole('button', {
      name: TEXT.demoDataConfirmButton,
    })) as HTMLButtonElement;
    const cancel = within(scope).getByRole('button', {
      name: TEXT.demoDataCancel,
    }) as HTMLButtonElement;

    for (const button of [confirm, cancel]) {
      expect(button.tagName).toBe('BUTTON');
      expect(button.getAttribute('type')).toBe('button');
      expect(button.className).toContain('min-h-11');
      expect(button.className).toMatch(/var\(--/);
      expect(button.className).not.toMatch(/\bdark:[a-z-]/);
      expect(button.tabIndex).toBeGreaterThanOrEqual(0);
      button.focus();
      expect(document.activeElement).toBe(button);
    }

    expect(fixedWidthOffenders(scope)).toStrictEqual([]);
    expect(tapTargetOffenders(scope)).toStrictEqual([]);
    expect(coloredElementsMissingDark(scope)).toStrictEqual([]);
    expect(harness.writes).toStrictEqual([]);
  });
});
