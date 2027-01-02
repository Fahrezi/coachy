/**
 * F02 — step 6 plan preview: calendar view, week list, warnings, Save plan,
 * editable start date, deterministic regeneration and generatePlan refusal
 * (AC-F02-6; REQ-F02-7; §4.2; DR-110 B).
 *
 * The expected calendar and week values are the `generatePlan()` result for
 * the same built-in template / Appendix A inputs; the default start date is the
 * next Monday after the injected local date (2026-11-25 → 2026-11-30).
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { planSchema } from '@coach/shared';

import { formatNumber } from '../../../apps/web/src/ui/formatters';
import {
  WIZARD_NOW,
  createMemoryAdapter,
  defaultPlanStartDate,
  makeTestServices,
  ownerPreviewResult,
  type MemoryAdapter,
} from './f02-fixtures';
import {
  advanceToStep,
  alertTexts,
  chooseBuiltinTemplate,
  controlValue,
  fileInput,
  fillDate,
  findButton,
  goBack,
  goNext,
  hasBuiltinPreview,
  mainEl,
  mainText,
  maybeRefreshPlanPreview,
  queryButton,
  renderAppAt,
  waitForStep,
} from './f02-dom';

interface RenderedStep6 {
  readonly adapter: MemoryAdapter;
  readonly services: ReturnType<typeof makeTestServices>;
  readonly expected: ReturnType<typeof ownerPreviewResult>;
}

async function goToPlanPreview(): Promise<RenderedStep6> {
  const adapter = createMemoryAdapter();
  const services = makeTestServices(adapter.adapter, WIZARD_NOW);
  renderAppAt('/onboarding', services);
  await waitForStep(1);
  // advanceToStep(6) fills steps 1-3, passes step 4, selects the built-in
  // template at step 5 and clicks Next into step 6.
  await advanceToStep(6, services);
  await waitForStep(6);
  const expected = ownerPreviewResult(defaultPlanStartDate(WIZARD_NOW), WIZARD_NOW);
  return { adapter, services, expected };
}

function savedPlanRecords(adapter: MemoryAdapter) {
  return adapter
    .rows('plans')
    .map((record) => planSchema.safeParse(record))
    .filter((result) => result.success)
    .map((result) => (result as { success: true; data: ReturnType<typeof planSchema.parse> }).data);
}

function expectTextContainsPlan(
  text: string,
  plan: ReturnType<typeof ownerPreviewResult>['plan'],
): void {
  for (const week of plan.weeks) {
    expect(text).toMatch(new RegExp(`week\\s*${week.weekNo}\\b`, 'i'));
    expect(text).toContain(formatNumber(week.plannedKm, 1));
    expect(text).toMatch(new RegExp(`\\b${week.phase}\\b`, 'i'));
  }
  const titles = [
    ...new Set(plan.weeks.flatMap((week) => week.sessions.map((session) => session.title))),
  ];
  for (const title of titles) {
    expect(text).toContain(title);
  }
}

function calendarRootFor(heading: Element | null): HTMLElement {
  const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  let node: HTMLElement | null = heading instanceof HTMLElement ? heading.parentElement : null;
  for (let depth = 0; depth < 5 && node !== null && node !== mainEl(); depth += 1) {
    const text = node.textContent ?? '';
    if (weekdays.every((day) => new RegExp(`\\b${day}\\b`, 'i').test(text))) {
      return node;
    }
    node = node.parentElement;
  }
  return mainEl();
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F02-6 — plan preview equals the generatePlan oracle', () => {
  it('renders a calendar view (weeks × weekdays) with the oracle session titles', async () => {
    const { expected } = await goToPlanPreview();
    const plan = expected.plan;

    const calendarHeading = screen.queryByRole('heading', { name: /calendar/i });
    expect(calendarHeading).not.toBeNull();
    const calendarText = calendarRootFor(calendarHeading).textContent ?? mainText();

    const weekdays: Array<[string, string]> = [
      ['mon', 'monday'],
      ['tue', 'tuesday'],
      ['wed', 'wednesday'],
      ['thu', 'thursday'],
      ['fri', 'friday'],
      ['sat', 'saturday'],
      ['sun', 'sunday'],
    ];
    for (const [short, long] of weekdays) {
      expect(calendarText).toMatch(new RegExp(`\\b(?:${short}|${long})\\b`, 'i'));
    }

    const firstWeek = plan.weeks[0];
    expect(firstWeek).toBeDefined();
    for (const session of firstWeek?.sessions ?? []) {
      expect(calendarText).toContain(session.title);
    }
    const allTitles = [
      ...new Set(plan.weeks.flatMap((week) => week.sessions.map((session) => session.title))),
    ];
    for (const title of allTitles) {
      expect(mainText()).toContain(title);
    }
  });

  it('renders the week list with week number, phase, planned km, recovery marker and sessions for every week', async () => {
    const { expected } = await goToPlanPreview();
    const plan = expected.plan;

    const weekListHeading = screen.queryByRole('heading', { name: /week/i });
    expect(weekListHeading).not.toBeNull();
    const weekListText = weekListHeading?.closest('section')?.textContent ?? mainText();

    expectTextContainsPlan(weekListText, plan);

    const recoveryWeeks = plan.weeks.filter((week) => week.isRecovery);
    expect(recoveryWeeks.length).toBeGreaterThan(0);
    expect((weekListText.match(/recovery/gi) ?? []).length).toBeGreaterThanOrEqual(
      recoveryWeeks.length,
    );
    expect(plan.weeks).toHaveLength(expected.plan.weeks.length);
  });

  it('shows every planner warning returned by generatePlan', async () => {
    const { expected } = await goToPlanPreview();
    expect(expected.warnings.length).toBeGreaterThan(0);
    const text = mainText();
    for (const warning of expected.warnings) {
      expect(text).toContain(warning.message);
    }
  });
});

describe('AC-F02-6 — Save plan, deterministic regeneration and the editable start date', () => {
  it('writes exactly one schema-valid Plan equal to the oracle, even after Back and Next regenerate the preview', async () => {
    const { adapter, services, expected } = await goToPlanPreview();
    const writesBefore = adapter.writes.length;

    await goBack(services, 5);
    if (!hasBuiltinPreview()) await chooseBuiltinTemplate();
    await goNext(services, 6);

    fireEvent.click(findButton(/save plan/i));
    await waitFor(() => {
      expect(savedPlanRecords(adapter)).toHaveLength(1);
    });

    expect(adapter.writes.length).toBe(writesBefore + 1);
    const lastWrite = adapter.writes.at(-1);
    expect(lastWrite?.collection).toBe('plans');
    const saved = savedPlanRecords(adapter)[0];
    expect(saved).toBeDefined();
    expect(saved).toEqual(expected.plan);
    expect(JSON.stringify(saved)).toBe(JSON.stringify(expected.plan));
  });

  it('defaults the start date to the next Monday, edits it, and saves the regenerated plan equal to a new oracle run', async () => {
    const { adapter, expected } = await goToPlanPreview();
    expect(screen.getByRole('main').querySelector('input[type="date"]')).not.toBeNull();
    expect(controlValue(/start date/i)).toBe(defaultPlanStartDate(WIZARD_NOW));
    expect(defaultPlanStartDate(WIZARD_NOW)).toBe('2026-11-30');

    const nextStart = '2026-12-07';
    fillDate(/start date/i, nextStart);
    maybeRefreshPlanPreview();

    const nextExpected = ownerPreviewResult(nextStart, WIZARD_NOW);
    expect(nextExpected.plan.weeks).toHaveLength(expected.plan.weeks.length - 1);
    expect(nextExpected.plan.weeks[0]?.startDate).toBe(nextStart);

    await waitFor(() => {
      const text = mainText();
      if (new RegExp(`week\\s*${expected.plan.weeks.length}\\b`, 'i').test(text)) {
        throw new Error('the old week count is still rendered after the start-date edit');
      }
    });

    fireEvent.click(findButton(/save plan/i));
    await waitFor(() => {
      expect(savedPlanRecords(adapter)).toHaveLength(1);
    });

    const saved = savedPlanRecords(adapter)[0];
    expect(saved).toEqual(nextExpected.plan);
    expect(saved?.weeks[0]?.startDate).toBe(nextStart);
    expect(saved?.weeks).toHaveLength(nextExpected.plan.weeks.length);
  });

  it('shows a clear error and writes no plan when generatePlan refuses a start date after the race', async () => {
    const { adapter } = await goToPlanPreview();

    fillDate(/start date/i, '2027-07-05');
    maybeRefreshPlanPreview();

    await waitFor(() => {
      const alerts = alertTexts();
      const text = mainText();
      const visible =
        alerts.length > 0 ||
        /too late|after the race|must.*(?:before|after)|invalid|cannot|no weeks|positive integer/i.test(
          text,
        );
      if (!visible) throw new Error('expected a clear plan generation refusal message');
    });

    expect(mainText()).not.toContain('RangeError');
    expect(adapter.rows('plans')).toHaveLength(0);
    expect(adapter.writes.filter((write) => write.collection === 'plans')).toHaveLength(0);

    const back = queryButton(/back/i, document.body);
    expect(back).not.toBeNull();
    if (back !== null) fireEvent.click(back);
    await waitFor(() => {
      if (mainEl().querySelector('input[type="file"]') === null) {
        throw new Error('Back did not return to step 5 after a generation refusal');
      }
    });
    expect(fileInput()).toBeTruthy();
  });
});
