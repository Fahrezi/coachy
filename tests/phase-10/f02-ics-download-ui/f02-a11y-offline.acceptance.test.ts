/**
 * Phase 10 F02 — 375 px, 44 px, keyboard, accessible status and offline click path on
 * both `/plan` and `/settings` (AC-F02-6, AC-F02-8, AC-F02-9; REQ-F02-5, REQ-F02-6).
 *
 * Both real pages are rendered with a stored plan and settings. The calendar control
 * must stay inside 375 px with a 44 px target and `dark:` classes, be a native
 * keyboard-focusable button with an `aria-describedby` hint, reveal the saved text in
 * `role="status"`, and touch no network, no browser storage, no console and no adapter
 * write in the click path.
 */
/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { UI_TRANSLATION_EN, formatUiText } from '../../../apps/web/src/ui/translation';

import {
  ICS_FILENAME,
  createMemoryAdapter,
  makeImportServices,
  makePlan,
  makeServices,
  makeSettings,
} from './f02-fixtures';
import {
  bodyText,
  cleanup,
  findStatusWith,
  fireEvent,
  fixedWidthOffenders,
  installDownloadSpy,
  renderPlanPage,
  renderSettingsPage,
  screen,
  statusTexts,
  tapTargetOffenders,
  waitFor,
  type DownloadSpy,
} from './f02-dom';

const TEXT = UI_TRANSLATION_EN.calendar;
const SETTINGS_TEXT = UI_TRANSLATION_EN.settings;
const PLAN_TITLE = 'Week 1 long run';
const SAVED_TEXT = formatUiText(TEXT.saved, { filename: ICS_FILENAME });
let spies: DownloadSpy[] = [];

function spyOnDownload(): DownloadSpy {
  const spy = installDownloadSpy({ url: 'blob:f02-a11y-test' });
  spies.push(spy);
  return spy;
}

async function findCalendarButton(): Promise<HTMLButtonElement> {
  const button = (await screen.findByRole('button', { name: TEXT.button })) as HTMLButtonElement;

  await waitFor(() => {
    expect(button.disabled).toBe(false);
  });

  return button;
}

type PageCase = {
  readonly name: string;
  readonly renderReady: () => { readonly container: HTMLElement; readonly cleanup: () => void };
  readonly waitForReady: () => Promise<void>;
};

function pageCases(): PageCase[] {
  return [
    {
      name: '/plan',
      renderReady: () => {
        const adapter = createMemoryAdapter({ plans: [makePlan()], settings: [makeSettings()] });
        const services = makeServices(adapter.adapter);
        const view = renderPlanPage(services, makeImportServices(services));
        return { container: view.container, cleanup: () => view.unmount() };
      },
      waitForReady: async () => {
        expect(await screen.findByText(new RegExp(PLAN_TITLE))).toBeTruthy();
      },
    },
    {
      name: '/settings',
      renderReady: () => {
        const adapter = createMemoryAdapter({ plans: [makePlan()], settings: [makeSettings()] });
        const view = renderSettingsPage(makeServices(adapter.adapter));
        return { container: view.container, cleanup: () => view.unmount() };
      },
      waitForReady: async () => {
        expect(
          await screen.findByRole('button', { name: SETTINGS_TEXT.exportAction }),
        ).toBeTruthy();
      },
    },
  ];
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

describe('AC-F02-8 — 375 px, 44 px targets and dark/light on both pages', () => {
  it('keeps both pages inside 375 px with a 44 px calendar button, wrapping width and dark: variants', async () => {
    for (const page of pageCases()) {
      const rendered = page.renderReady();
      await page.waitForReady();
      const button = await findCalendarButton();

      expect(fixedWidthOffenders(rendered.container), `${page.name} fixed widths`).toEqual([]);
      expect(rendered.container.innerHTML, `${page.name} token surfaces`).toContain('var(--');
      expect(rendered.container.innerHTML, `${page.name} no dark utility pairs`).not.toMatch(
        /\bdark:[a-z-]/,
      );
      expect(button.className).toContain('min-h-11');
      expect(button.className).toContain('w-full');
      expect(button.className).toContain('sm:w-auto');
      const hintId = button.getAttribute('aria-describedby');
      expect(hintId).not.toBeNull();
      expect(document.getElementById(hintId ?? '')?.className ?? '').toContain('var(--');
      expect(tapTargetOffenders(rendered.container), `${page.name} 44 px targets`).toEqual([]);

      rendered.cleanup();
      cleanup();
    }
  });
});

describe('AC-F02-8 — keyboard, accessible name, hint and text status', () => {
  it('keeps the button keyboard-focusable with the translation name, described-by hint and role=status saved text', async () => {
    spyOnDownload();

    for (const page of pageCases()) {
      const rendered = page.renderReady();
      await page.waitForReady();
      const button = await findCalendarButton();

      expect(button.tagName).toBe('BUTTON');
      expect(button.getAttribute('type')).toBe('button');
      expect(button.tabIndex).toBeGreaterThanOrEqual(0);
      expect(button.getAttribute('tabindex')).not.toBe('-1');
      expect(button.getAttribute('aria-label') ?? button.textContent).toContain(TEXT.button);
      button.focus();
      expect(document.activeElement).toBe(button);

      const describedBy = button.getAttribute('aria-describedby');
      expect(describedBy).not.toBeNull();
      expect(document.getElementById(describedBy ?? '')?.textContent).toBe(TEXT.hint);
      expect(rendered.container.querySelectorAll('[role="button"]:not(button)')).toHaveLength(0);
      for (const control of Array.from(
        rendered.container.querySelectorAll<HTMLElement>('button, a, input, select, textarea'),
      )) {
        if (control.closest('[role="radiogroup"], [role="tablist"]') !== null) continue;
        expect(control.getAttribute('tabindex'), `${page.name} tabindex`).not.toBe('-1');
      }

      fireEvent.click(button);
      await waitFor(() => {
        expect(bodyText()).toContain(SAVED_TEXT);
      });
      expect(findStatusWith(rendered.container, SAVED_TEXT), `${page.name} status`).not.toBeNull();
      expect(statusTexts(rendered.container)).toContain(SAVED_TEXT);
      expect(bodyText()).not.toContain(TEXT.preparing);
      expect(screen.getByRole('button', { name: TEXT.button })).toBe(button);

      rendered.cleanup();
      cleanup();
    }
  });
});

describe('AC-F02-6/AC-F02-9 — the click path is offline and read-only on both pages', () => {
  it('uses no network API, no browser storage write, no console and no adapter write', async () => {
    const fetchMock = vi.fn(() => {
      throw new Error('network is forbidden in F02');
    });
    const networkCtor = vi.fn(() => {
      throw new Error('network is forbidden in F02');
    });
    class ForbiddenNetwork {
      constructor() {
        networkCtor();
        throw new Error('network is forbidden in F02');
      }
    }

    for (const page of pageCases()) {
      const spy = spyOnDownload();
      const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
        vi.spyOn(console, method),
      );
      vi.stubGlobal('fetch', fetchMock);
      vi.stubGlobal('XMLHttpRequest', ForbiddenNetwork);
      vi.stubGlobal('WebSocket', ForbiddenNetwork);
      vi.stubGlobal('EventSource', ForbiddenNetwork);
      const setItem = vi.spyOn(Storage.prototype, 'setItem');

      let adapter: ReturnType<typeof createMemoryAdapter> | null = null;
      let rendered: { container: HTMLElement; cleanup: () => void };
      if (page.name === '/plan') {
        adapter = createMemoryAdapter({ plans: [makePlan()], settings: [makeSettings()] });
        const services = makeServices(adapter.adapter);
        const view = renderPlanPage(services, makeImportServices(services));
        rendered = { container: view.container, cleanup: () => view.unmount() };
        await page.waitForReady();
      } else {
        adapter = createMemoryAdapter({ plans: [makePlan()], settings: [makeSettings()] });
        const view = renderSettingsPage(makeServices(adapter.adapter));
        rendered = { container: view.container, cleanup: () => view.unmount() };
        await page.waitForReady();
      }

      const button = await findCalendarButton();
      fireEvent.click(button);
      await waitFor(() => {
        expect(bodyText()).toContain(SAVED_TEXT);
      });

      const fetchUrls = fetchMock.mock.calls.map(([url]) => String(url));
      expect(
        fetchUrls.every((url) => url === '/api/health'),
        `${page.name} only the same-origin health probe`,
      ).toBe(true);
      expect(fetchUrls.length, `${page.name} health probe count`).toBeLessThanOrEqual(
        page.name === '/settings' ? 1 : 0,
      );
      expect(networkCtor, `${page.name} network constructor`).not.toHaveBeenCalled();
      expect(setItem, `${page.name} storage write`).not.toHaveBeenCalled();
      expect(adapter.writes, `${page.name} adapter writes`).toHaveLength(0);
      expect(adapter.deletes, `${page.name} adapter deletes`).toHaveLength(0);
      expect(spy.blobs, `${page.name} one Blob`).toHaveLength(1);
      expect(spy.clicks, `${page.name} one anchor click`).toHaveLength(1);
      expect(spy.urls, `${page.name} one object URL`).toHaveLength(1);
      expect(spy.revoked, `${page.name} revoked URL`).toEqual(spy.urls);
      expect(
        Array.from(rendered.container.querySelectorAll('a')).map((anchor) =>
          anchor.getAttribute('href'),
        ),
      ).toEqual(
        page.name === '/plan' ? expect.arrayContaining(['/plan/update']) : expect.any(Array),
      );
      for (const log of logs) {
        expect(log, `${page.name} console`).not.toHaveBeenCalled();
      }

      rendered.cleanup();
      cleanup();
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    }
  });
});
