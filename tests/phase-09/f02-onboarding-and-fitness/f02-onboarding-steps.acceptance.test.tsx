/**
 * F02 — onboarding steps 1-6: order, local saves, validation, per-step resume
 * and failure handling (AC-F02-1/2/3/10; REQ-F02-1/2/3/4/7/13; DR-110 B/E).
 *
 * Every screen is the real `/onboarding` route with a stateful in-memory
 * adapter and an advancing injected clock; the goal and fitness records are
 * round-tripped through the shared zod schemas on every save.
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { fitnessProfileSchema, goalSchema, planSchema } from '@coach/shared';

import { UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';
import {
  APPENDIX_A_GOAL,
  APPENDIX_A_PROFILE,
  WIZARD_NOW,
  createMemoryAdapter,
  makeTestServices,
  type MemoryAdapter,
} from './f02-fixtures';
import {
  accessibleLabel,
  advanceToStep,
  alertTexts,
  controlValue,
  fillAvailabilityStep,
  fillGoalStep,
  fillProfileStep,
  fillTime,
  findButton,
  goBack,
  goNext,
  hasControl,
  mainText,
  queryControl,
  renderAppAt,
  waitForAlert,
  waitForStep,
} from './f02-dom';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function savedGoals(adapter: MemoryAdapter) {
  return adapter
    .rows('profile')
    .map((record) => goalSchema.safeParse(record))
    .filter((result) => result.success)
    .map((result) => (result as { success: true; data: ReturnType<typeof goalSchema.parse> }).data)
    .sort(
      (left, right) =>
        right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id),
    );
}

function savedProfiles(adapter: MemoryAdapter) {
  return adapter
    .rows('profile')
    .map((record) => fitnessProfileSchema.safeParse(record))
    .filter((result) => result.success)
    .map(
      (result) =>
        (result as { success: true; data: ReturnType<typeof fitnessProfileSchema.parse> }).data,
    )
    .sort(
      (left, right) =>
        right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id),
    );
}

function savedPlans(adapter: MemoryAdapter) {
  return adapter
    .rows('plans')
    .map((record) => planSchema.safeParse(record))
    .filter((result) => result.success)
    .map((result) => (result as { success: true; data: ReturnType<typeof planSchema.parse> }).data);
}

describe('AC-F02-1 — the six steps run in order with text labels and Back/Next', () => {
  it('renders Goal → Current fitness → Availability → Feasibility result → Template → Plan preview in order and never steps 7-9', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter);
    renderAppAt('/onboarding', services);

    await waitForStep(1);
    const text = mainText();
    const steps = [
      /\bgoal\b/i,
      /current\s*fitness/i,
      /\bavailability\b/i,
      /feasibility\s*result/i,
      /\btemplate\b/i,
      /plan\s*preview/i,
    ];
    let cursor = 0;
    for (const pattern of steps) {
      const match = pattern.exec(text.slice(cursor));
      expect(match, `step label ${pattern} must appear after the previous step`).not.toBeNull();
      cursor += (match?.index ?? 0) + (match?.[0].length ?? 0);
    }

    expect(text).not.toMatch(/step\s*[7-9]\b/i);
    expect(text).not.toMatch(/google\s+drive|google\s+calendar/i);
    expect(findButton(/^\s*next\b/i).disabled).toBe(false);
    expect(hasControl(/target time|goal time/i)).toBe(true);
  });
});

describe('AC-F02-1/2 — step 1 validation and local save', () => {
  it('starts with blank required goal fields, blocks Next with a clear message and writes nothing', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter);
    renderAppAt('/onboarding', services);

    await waitForStep(1);
    expect(controlValue(/target time|goal time|finish time/i)).toBe('');
    expect(controlValue(/race date/i)).toBe('');

    fireEvent.click(findButton(/^\s*next\b/i));
    const alert = await waitForAlert();
    expect(alert.length).toBeGreaterThan(0);
    expect(hasControl(/target time|goal time|finish time/i)).toBe(true);
    expect(adapter.rows('profile')).toHaveLength(0);
    expect(adapter.rows('plans')).toHaveLength(0);
    expect(adapter.writes).toHaveLength(0);
  });

  it('rejects an out-of-range target time with a clear message and writes nothing', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter);
    renderAppAt('/onboarding', services);

    await waitForStep(1);
    fillGoalStep(APPENDIX_A_GOAL);
    fillTime(/target time|goal time|finish time/i, 0);

    fireEvent.click(findButton(/^\s*next\b/i));
    const alert = await waitForAlert();
    expect(alert.length).toBeGreaterThan(0);
    expect(hasControl(/target time|goal time|finish time/i)).toBe(true);
    expect(adapter.rows('profile')).toHaveLength(0);
    expect(adapter.writes).toHaveLength(0);
  });
});

describe('AC-F02-2/3 — steps 1-3 save locally and availability derives runsPerWeek', () => {
  it('saves the goal, the fitness profile and the availability to the profile collection', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, WIZARD_NOW);
    renderAppAt('/onboarding', services);

    await waitForStep(1);
    fillGoalStep(APPENDIX_A_GOAL);
    await goNext(services, 2);

    const goals = savedGoals(adapter);
    expect(goals).toHaveLength(1);
    expect(goals[0]?.distance_m).toBe(42_195);
    expect(goals[0]?.time_s).toBe(14_400);
    expect(goals[0]?.raceDate).toBe('2027-06-20');

    fillProfileStep(APPENDIX_A_PROFILE);
    await goNext(services, 3);

    let profiles = savedProfiles(adapter);
    expect(profiles.length).toBeGreaterThanOrEqual(1);
    const afterFitness = profiles[0];
    expect(afterFitness).toBeDefined();
    expect(afterFitness?.results).toEqual([
      { distance_m: 21_097.5, time_s: 8_542, date: '2026-08-23', allOut: true },
    ]);
    expect(afterFitness?.longestRecentRunKm).toBe(12);
    expect(afterFitness?.avgWeeklyKm4w).toBe(20);
    expect(afterFitness?.experienceMonths).toBe(7);
    expect(afterFitness?.injuryHistory).toBe('none');

    fillAvailabilityStep(['sat', 'sun'], ['mon', 'wed', 'thu']);
    await goNext(services, 4);

    profiles = savedProfiles(adapter);
    const afterAvailability = profiles[0];
    expect(afterAvailability?.runDays).toEqual(['sat', 'sun']);
    expect(afterAvailability?.strengthDays).toEqual(['mon', 'wed', 'thu']);
    expect(afterAvailability?.runsPerWeek).toBe(2);
    expect(afterAvailability?.results).toHaveLength(1);
    expect(afterAvailability?.longestRecentRunKm).toBe(12);

    expect(adapter.writes.every((write) => write.collection === 'profile')).toBe(true);
    expect(adapter.rows('plans')).toHaveLength(0);
  });
});

describe('AC-F02-3 — step 2 required fields start empty and invalid input blocks Next', () => {
  it('leaves the required step 2 fields blank and blocks Next with a clear message', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter);
    renderAppAt('/onboarding', services);

    await waitForStep(1);
    fillGoalStep(APPENDIX_A_GOAL);
    await goNext(services, 2);

    expect(controlValue(/longest.*run/i)).toBe('');
    expect(controlValue(/average weekly|avg.*weekly|weekly.*(?:distance|km|volume)/i)).toBe('');
    expect(controlValue(/result.*distance|race.*distance|distance/i)).toBe('');
    expect(controlValue(/result.*time|race.*time|\btime\b/i)).toBe('');

    const writesBefore = adapter.writes.length;
    fireEvent.click(findButton(/^\s*next\b/i));
    const alert = await waitForAlert();

    expect(alert.length).toBeGreaterThan(0);
    expect(hasControl(/longest.*run/i)).toBe(true);
    expect(savedProfiles(adapter)).toHaveLength(0);
    expect(adapter.writes.length).toBe(writesBefore);
  });

  it('rejects an out-of-range resting heart rate and writes no profile record', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter);
    renderAppAt('/onboarding', services);

    await waitForStep(1);
    fillGoalStep(APPENDIX_A_GOAL);
    await goNext(services, 2);

    fillProfileStep(APPENDIX_A_PROFILE, { restingHr: 300 });
    const writesBefore = adapter.writes.length;
    fireEvent.click(findButton(/^\s*next\b/i));
    const alert = await waitForAlert();

    expect(alert.length).toBeGreaterThan(0);
    expect(hasControl(/longest.*run/i)).toBe(true);
    expect(savedProfiles(adapter)).toHaveLength(0);
    expect(adapter.writes.length).toBe(writesBefore);
  });
});

describe('AC-F02-1 — progress survives remount and Back preserves earlier edits', () => {
  it('resumes at step 2 from saved records after a remount and Back shows the saved goal', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter);
    const first = renderAppAt('/onboarding', services);

    await waitForStep(1);
    fillGoalStep(APPENDIX_A_GOAL);
    await goNext(services, 2);
    first.unmount();
    cleanup();

    renderAppAt('/onboarding', services);
    await waitForStep(2);
    await goBack(services, 1);

    expect(['04:00:00', '4:00:00']).toContain(controlValue(/target time|goal time|finish time/i));
    expect(controlValue(/race date/i)).toBe('2027-06-20');
    const distance = queryControl(/target distance|race distance|goal distance/i);
    expect(distance).not.toBeNull();
    if (distance !== null) {
      if (distance instanceof HTMLSelectElement) {
        const selected = distance.options[distance.selectedIndex]?.textContent ?? '';
        expect(`${selected} ${distance.value}`).toMatch(/marathon|42195|42[.,]195/i);
      } else {
        expect(accessibleLabel(distance)).toMatch(/distance/i);
        expect(Number(distance.value)).toBeGreaterThan(0);
      }
    }
  });
});

describe('AC-F02-10 — the pinned interaction budget', () => {
  it('completes steps 1-6 within ≤ 60 interactions from a blank start and saves one plan', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, WIZARD_NOW);
    renderAppAt('/onboarding', services);

    let interactions = 0;
    const countClick = () => {
      interactions += 1;
    };
    const countChange = () => {
      interactions += 1;
    };
    document.addEventListener('click', countClick, true);
    document.addEventListener('change', countChange, true);

    try {
      await waitForStep(1);
      await advanceToStep(6, services);
      fireEvent.click(findButton(/save plan/i));
      await waitFor(() => {
        expect(savedPlans(adapter).length).toBeGreaterThan(0);
      });
    } finally {
      document.removeEventListener('click', countClick, true);
      document.removeEventListener('change', countChange, true);
    }

    expect(interactions).toBeLessThanOrEqual(60);
    const plans = savedPlans(adapter);
    expect(plans).toHaveLength(1);
    expect(plans[0]?.weeks.length).toBeGreaterThan(0);
  });
});

describe('REQ-F02-12 — adapter write failure mid-wizard is clear and leaves no partial plan', () => {
  it('shows an error, stays on step 1 and writes no profile or plan record', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter);
    renderAppAt('/onboarding', services);

    await waitForStep(1);
    fillGoalStep(APPENDIX_A_GOAL);
    adapter.setFailWrite((collection) => collection === 'profile');

    fireEvent.click(findButton(/^\s*next\b/i));

    await waitFor(() => {
      const alerts = alertTexts();
      const errorVisible = alerts.length > 0 || mainText().includes(UI_TRANSLATION_EN.states.error);
      if (!errorVisible) throw new Error('expected a visible save error');
    });

    expect(hasControl(/target time|goal time|finish time/i)).toBe(true);
    expect(mainText()).not.toContain('storage offline');
    expect(adapter.rows('profile')).toHaveLength(0);
    expect(adapter.rows('plans')).toHaveLength(0);
    expect(adapter.writes).toHaveLength(0);
  });
});
