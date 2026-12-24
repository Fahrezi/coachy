/**
 * F03 — UX, accessibility, offline and no-AI acceptance
 * (AC-F03-8, AC-F03-9; REQ-F03-8, REQ-F03-9; DR-110 E/F; Review §4).
 *
 * - `ai_coach` stays false and no AI surface, gateway string or `source: 'ai'`
 *   record exists on Home or the Advice tab;
 * - the only network call is the same-origin `/api/health` probe on Home and
 *   nothing is logged;
 * - 375 px hygiene and ≥ 44 px targets on both screens;
 * - native keyboard controls, text-only severity and diff meaning, and markup in
 *   free text rendered as text (never as markup).
 */
/** @vitest-environment jsdom */
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Adjustment } from '@coach/shared';

import { FLAGS } from '../../../apps/web/src/config/flags';
import { UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';

import {
  XSS_IMG,
  XSS_PAYLOAD,
  createMemoryAdapter,
  makeAdviceRecord,
  makeGoalRecord,
  makeProfileRecord,
  makeProposedAdjustment,
  makeTestServices,
  mutableWeekNo,
  nowOn,
  oracleApply,
  oracleValidate,
  ownerPlan,
  pickToday,
  readStored,
  type MemoryAdapterDouble,
  type TestServices,
} from './f03-fixtures';
import {
  accessibleLabel,
  buttonName,
  buttonsIn,
  h1s,
  mainEl,
  mainText,
  numberPattern,
  renderAppAt,
  stubFetch,
  waitForMainText,
  type FetchDouble,
} from './f03-dom';

let fetchDouble: FetchDouble | null = null;

function installFetch(): FetchDouble {
  fetchDouble ??= stubFetch();
  return fetchDouble;
}

interface ScreenCase {
  readonly adapter: MemoryAdapterDouble;
  readonly services: TestServices;
  readonly today: string;
  readonly adjustment: Adjustment;
}

/** Home/Advice with one proposed adjustment and one advice line on screen. */
function seedScreens(): ScreenCase {
  const plan = ownerPlan();
  const today = pickToday(plan).date;
  const now = nowOn(today);
  const adapter = createMemoryAdapter();
  adapter.seed('profile', makeGoalRecord());
  adapter.seed('profile', makeProfileRecord({}));
  adapter.seed('plans', plan);
  const weekNo = mutableWeekNo(plan, today);
  const adjustment = makeProposedAdjustment(weekNo);
  adapter.seed('adjustments', adjustment);
  adapter.seed(
    'advice',
    makeAdviceRecord(0, {
      ruleId: 'R14',
      severity: 'alert',
      date: today,
      message: 'QA screen advice line',
    }),
  );
  const validation = oracleValidate(readStored(adapter), now, adjustment, []);
  expect(validation.ok, JSON.stringify(validation.violations)).toBe(true);

  return { adapter, services: makeTestServices(adapter.adapter, now), today, adjustment };
}

function collectTranslationStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    out.push(value);
    return out;
  }

  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value as Record<string, unknown>)) {
      collectTranslationStrings(child, out);
    }
  }

  return out;
}

const TRANSLATION_STRINGS = collectTranslationStrings(UI_TRANSLATION_EN);

function translationOwns(label: string): boolean {
  return TRANSLATION_STRINGS.some(
    (entry) =>
      entry === label ||
      (entry.length >= 5 && label.includes(entry)) ||
      (entry.length >= 5 && entry.includes(label)),
  );
}

function expectViewportHygiene(container: HTMLElement): void {
  const widths = Array.from(container.innerHTML.matchAll(/\b(?:min-|max-)?w-\[(\d{3,})px\]/g));
  for (const match of widths) {
    const pixels = Number(match[1]);
    expect(pixels, `fixed width ${pixels}px does not fit 375px`).toBeLessThanOrEqual(375);
  }
  expect(container.innerHTML).not.toMatch(/\bw-screen\b|\bmin-w-screen\b/);
  expect(container.querySelector('[style*="width"]')).toBeNull();

  const targets = Array.from(
    container.querySelectorAll<HTMLElement>('button, a, select, textarea'),
  );
  expect(targets.length).toBeGreaterThan(0);
  for (const target of targets) {
    if (target.closest('[hidden]') !== null) continue;
    const className = [
      target.className,
      target.parentElement?.className ?? '',
      target.closest('label')?.className ?? '',
    ].join(' ');
    expect(
      /(?:^|\s)(?:min-h-11|h-11)(?:\s|$)/.test(className),
      `target below 44 px: <${target.tagName.toLowerCase()} class="${target.className}">`,
    ).toBe(true);
  }
}

afterEach(() => {
  cleanup();
  fetchDouble?.restore();
  fetchDouble = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F03-8 — no AI, no gateway, no AI surface', () => {
  it('keeps ai_coach false, shows no AI surface and writes no source:"ai" record', async () => {
    installFetch();
    expect(FLAGS.ai_coach).toBe(false);

    const { adapter, services } = seedScreens();
    renderAppAt('/', services);
    await waitForMainText(/API: ok/, 'Home did not load');

    const surface = `${mainText()} ${Array.from(mainEl().querySelectorAll<HTMLElement>('a, button'))
      .map((element) => accessibleLabel(element))
      .join(' ')}`;

    expect(surface).not.toMatch(
      /\bai coach\b|\bcoach tab\b|\bask ai\b|gateway|openai|api[ _-]?key/i,
    );
    expect(mainEl().querySelectorAll('[data-ai], [data-coach]')).toHaveLength(0);
    expect(
      Array.from(mainEl().querySelectorAll<HTMLAnchorElement>('a')).map((anchor) =>
        anchor.getAttribute('href'),
      ),
    ).toEqual(expect.not.arrayContaining(['/coach', '/ai']));

    const adviceSources = (adapter.rows('advice') as { source: string }[]).map((row) => row.source);
    const adjustmentSources = (adapter.rows('adjustments') as { source: string }[]).map(
      (row) => row.source,
    );
    expect(adviceSources.every((source) => source === 'engine')).toBe(true);
    expect(adjustmentSources.every((source) => source === 'engine')).toBe(true);
    expect(adapter.rows('advice').length).toBeGreaterThan(0);
    cleanup();

    renderAppAt('/advice', services);
    await waitForMainText('QA screen advice line', 'the Advice tab did not load');
    expect(mainText()).not.toMatch(/\bai coach\b|\bcoach tab\b|gateway|openai|api[ _-]?key/i);
    expect(mainEl().querySelectorAll('[data-ai], [data-coach]')).toHaveLength(0);
    expect(h1s()).toHaveLength(1);
  });
});

describe('AC-F03-8 — offline: only the /api/health probe, nothing logged', () => {
  it('calls no network endpoint except /api/health and logs nothing on Home and the Advice tab', async () => {
    const double = installFetch();
    const { services } = seedScreens();
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    renderAppAt('/', services);
    await waitForMainText(/API: ok/, 'Home did not load');
    expect(double.nonHealthUrls(), 'a forbidden network call escaped from Home').toEqual([]);
    const homeCalls = double.calls.length;
    expect(homeCalls).toBeLessThanOrEqual(1);
    cleanup();

    renderAppAt('/advice', services);
    await waitForMainText('QA screen advice line', 'the Advice tab did not load');
    expect(double.nonHealthUrls(), 'a forbidden network call escaped from /advice').toEqual([]);
    expect(double.calls.length, 'the Advice tab must not probe the network').toBe(homeCalls);

    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});

describe('AC-F03-9 — 375 px, ≥ 44 px targets, keyboard and text-only meaning', () => {
  it('keeps Home and the Advice tab inside 375 px with ≥ 44 px targets', async () => {
    installFetch();
    const { services } = seedScreens();

    const home = renderAppAt('/', services);
    await waitForMainText('QA screen advice line', 'Home did not render its data');
    await waitForMainText(/API: ok/, 'Home health probe did not settle');
    expectViewportHygiene(home.container);
    cleanup();

    const advice = renderAppAt('/advice', services);
    await waitForMainText('QA screen advice line', 'the Advice tab did not render its data');
    expectViewportHygiene(advice.container);
  });

  it('keeps every control keyboard reachable and renders severity and diff meaning as text', async () => {
    installFetch();
    const { adapter, services, today, adjustment } = seedScreens();
    const oracle = oracleApply(readStored(adapter), nowOn(today), adjustment, []);

    renderAppAt('/', services);
    await waitForMainText('QA screen advice line', 'Home did not render its data');

    const buttons = buttonsIn();
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) {
      expect(buttonName(button).length, 'a button has no accessible name').toBeGreaterThan(0);
      expect(button.tabIndex).toBeGreaterThanOrEqual(0);
    }
    for (const element of Array.from(
      mainEl().querySelectorAll<HTMLElement>('button, a, input, select, textarea'),
    )) {
      expect(element.getAttribute('tabindex'), 'tabindex=-1 removes keyboard access').not.toBe(
        '-1',
      );
    }
    expect(mainEl().querySelectorAll('[role="button"]:not(button)')).toHaveLength(0);

    const accept = buttons.find((button) => /accept/i.test(buttonName(button)));
    expect(accept, 'no Accept button to focus').toBeDefined();
    if (accept !== undefined) {
      accept.focus();
      expect(document.activeElement).toBe(accept);
    }

    const text = mainText();
    expect(text).toMatch(/\b(?:info|warn|alert)/i);
    const tokens = oracle.diff.weeks.flatMap((week) => [
      String(week.beforePlannedKm),
      String(week.afterPlannedKm),
    ]);
    expect(tokens.length, 'QA fixture problem: the diff is empty').toBeGreaterThan(0);
    for (const token of tokens) {
      expect(numberPattern(Number(token)).test(text), `diff text ${token}`).toBe(true);
    }
  });

  it('takes the F03 button labels from the one translation file', async () => {
    installFetch();
    const { services } = seedScreens();
    renderAppAt('/', services);
    await waitForMainText('QA screen advice line', 'Home did not render its data');

    for (const pattern of [/accept/i, /reject/i]) {
      const button = buttonsIn().find((candidate) => pattern.test(buttonName(candidate)));
      expect(button, `no button matching ${String(pattern)}`).toBeDefined();
      if (button !== undefined) {
        expect(
          translationOwns(buttonName(button)),
          `"${buttonName(button)}" is not a translation string`,
        ).toBe(true);
      }
    }

    const retryLabel = UI_TRANSLATION_EN.states.retry;
    expect(TRANSLATION_STRINGS).toContain(retryLabel);
  });
});

describe('AC-F03-9 — free text is rendered as text', () => {
  it('shows markup in an advice message and an adjustment reason as plain text, never as markup', async () => {
    installFetch();
    const plan = ownerPlan();
    const today = pickToday(plan).date;
    const adapter = createMemoryAdapter();
    adapter.seed('profile', makeGoalRecord());
    adapter.seed('profile', makeProfileRecord({}));
    adapter.seed('plans', plan);
    const weekNo = mutableWeekNo(plan, today);
    adapter.seed(
      'adjustments',
      makeProposedAdjustment(weekNo, { reason: `QA reason ${XSS_PAYLOAD}` }),
    );
    adapter.seed(
      'advice',
      makeAdviceRecord(0, { ruleId: 'R14', date: today, message: `QA advice ${XSS_IMG}` }),
    );
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
    const services = makeTestServices(adapter.adapter, nowOn(today));

    const home = renderAppAt('/', services);
    await waitForMainText(`QA advice ${XSS_IMG}`, 'the markup advice text did not appear');

    const homeText = mainText();
    expect(homeText).toContain(`QA advice ${XSS_IMG}`);
    expect(homeText).toContain(`QA reason ${XSS_PAYLOAD}`);
    expect(document.querySelectorAll('script')).toHaveLength(0);
    expect(home.container.querySelector('img[src="x"]')).toBeNull();
    expect(home.container.querySelector('[onerror]')).toBeNull();
    cleanup();

    const advice = renderAppAt('/advice', services);
    await waitForMainText(`QA advice ${XSS_IMG}`, 'the markup advice text did not appear');
    expect(mainText()).toContain(`QA advice ${XSS_IMG}`);
    expect(advice.container.querySelector('img[src="x"]')).toBeNull();
    expect(advice.container.querySelector('[onerror]')).toBeNull();
    expect(alertSpy).not.toHaveBeenCalled();
  });
});
