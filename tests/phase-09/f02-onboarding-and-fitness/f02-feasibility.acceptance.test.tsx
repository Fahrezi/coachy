/**
 * F02 — step 4 feasibility display against the `@coach/fitness` oracle
 * (AC-F02-4; REQ-F02-5; §3.3/§3.3b).
 *
 * The expected VDOT, predicted goal-distance time, easy pace range, goal VDOT,
 * needed rate, label and five B-goal rows are computed at test time by calling
 * `selectBaselineVdot`, `trainingPaces`, `equivalentTime` and `feasibility` —
 * never copied from the UI.
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { formatDuration } from '@coach/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { formatNumber, formatPace } from '../../../apps/web/src/ui/formatters';
import {
  APPENDIX_A_GOAL,
  APPENDIX_A_PROFILE,
  ownerFeasibility,
  ownerPaces,
  predictedGoalTime,
  WIZARD_NOW,
  baselineFor,
  createMemoryAdapter,
  makeTestServices,
} from './f02-fixtures';
import {
  advanceToStep,
  alertTexts,
  findButton,
  hasControl,
  mainText,
  queryButton,
  renderAppAt,
  waitForStep,
} from './f02-dom';

async function goToValidFeasibility(): Promise<void> {
  const adapter = createMemoryAdapter();
  const services = makeTestServices(adapter.adapter, WIZARD_NOW);
  renderAppAt('/onboarding', services);
  await waitForStep(1);
  await advanceToStep(4, services);
  await waitForStep(4);
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F02-4 — feasibility values come from the package oracle', () => {
  it('shows current VDOT, predicted goal time, easy pace range, goal VDOT, needed rate and the text label', async () => {
    await goToValidFeasibility();
    const text = mainText();
    const baseline = baselineFor(APPENDIX_A_PROFILE, WIZARD_NOW);
    const feasibility = ownerFeasibility(WIZARD_NOW, APPENDIX_A_GOAL, APPENDIX_A_PROFILE);
    const paces = ownerPaces(APPENDIX_A_PROFILE, WIZARD_NOW);
    const predicted = predictedGoalTime(APPENDIX_A_PROFILE, APPENDIX_A_GOAL, WIZARD_NOW);

    expect(text).toContain(formatNumber(baseline.currentVdot, 1));
    expect(text).toContain(formatNumber(feasibility.goalVdot, 1));
    expect(text).toContain(formatDuration(predicted));
    expect(text).toContain(formatPace(paces.easySlow));
    expect(text).toContain(formatPace(paces.easyFast));

    const rateStrings = [
      formatNumber(feasibility.neededRate, 1),
      formatNumber(feasibility.neededRate, 2),
      formatNumber(feasibility.neededRate, 3),
    ];
    expect(rateStrings.some((value) => text.includes(value))).toBe(true);

    // Owner goal is `ambitious` → the visible text label "borderline" (never colour only).
    expect(feasibility.label).toBe('ambitious');
    expect(text).toMatch(/borderline/i);
    expect(hasControl(/target time/i)).toBe(false);
  });

  it('renders the complete five-row B-goal table with the oracle times', async () => {
    await goToValidFeasibility();
    const feasibility = ownerFeasibility(WIZARD_NOW, APPENDIX_A_GOAL, APPENDIX_A_PROFILE);
    const tables = screen.getAllByRole('table');
    expect(tables.length).toBeGreaterThanOrEqual(1);
    const table = tables.find((node) => within(node).queryAllByRole('columnheader').length === 6);
    expect(table).toBeDefined();
    const rows = within(table as HTMLElement).getAllByRole('row');
    expect(rows.length).toBeGreaterThanOrEqual(1 + feasibility.bGoalTable.length);

    const tableText = table.textContent ?? '';
    expect(feasibility.bGoalTable).toHaveLength(5);
    for (const row of feasibility.bGoalTable) {
      expect(tableText).toContain(formatDuration(row.marathonTime_s));
      expect(tableText).toContain(formatDuration(row.halfTime_s));
      expect(tableText).toContain(formatDuration(row.tenKTime_s));
      expect(tableText).toContain(formatDuration(row.fiveKTime_s));
    }
  });
});

describe('REQ-F02-5 — invalid feasibility input is a clear, blocking message with a working Back', () => {
  it('does not crash, keeps Next blocked and lets Back return to an editable earlier step', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, WIZARD_NOW);
    renderAppAt('/onboarding', services);
    await waitForStep(1);

    // Race date before the next plan Monday → weeksAvailable is not positive.
    const tooSoon = { ...APPENDIX_A_GOAL, raceDate: '2026-11-26' };
    await advanceToStep(3, services, { goal: tooSoon });
    const next = queryButton(/next/i);
    if (next !== null) fireEvent.click(next);

    await waitFor(() => {
      const alerts = alertTexts();
      const message = mainText();
      const visible =
        alerts.length > 0 ||
        /invalid|too soon|no weeks|must be|race date.*(?:future|after)|start date/i.test(message);
      if (!visible) throw new Error('expected a clear invalid-feasibility message');
    });
    expect(mainText()).not.toContain('RangeError');

    const nextAgain = queryButton(/next/i);
    if (nextAgain !== null && !nextAgain.disabled) fireEvent.click(nextAgain);
    expect(hasControl(/start date/i)).toBe(false);
    expect(screen.getByRole('main').querySelector('input[type="file"]')).toBeNull();

    const back = findButton(/back/i, document.body);
    fireEvent.click(back);
    await waitFor(() => {
      const message = mainText();
      const editable =
        hasControl(/target time|goal time|target distance/i) ||
        hasControl(/longest.*run/i) ||
        /run days|running days/i.test(message);
      if (!editable) throw new Error('Back did not leave the invalid feasibility step');
    });
  }, 20_000);
});
