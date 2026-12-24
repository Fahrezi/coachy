/**
 * F02 — labelled Appendix A demo profile on onboarding step 1 and the Fitness
 * screen (AC-F02-8; REQ-F02-9; DR-110 G).
 *
 * The label must visibly say "Demo", the values must be the synthetic Appendix
 * A goal/profile and they must be saved as ordinary schema-valid `profile`
 * records (no new collection, no seeded history, no Phase 11 generator).
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { fitnessProfileSchema, goalSchema } from '@coach/shared';

import {
  APPENDIX_A_GOAL,
  APPENDIX_A_PROFILE,
  WIZARD_NOW,
  createMemoryAdapter,
  makeTestServices,
  type MemoryAdapter,
} from './f02-fixtures';
import {
  controlValue,
  findButton,
  goNext,
  hasControl,
  mainText,
  queryControl,
  queryWeekdayCheckbox,
  renderAppAt,
  waitForStep,
} from './f02-dom';

function demoButton(): HTMLButtonElement {
  return findButton(/load example profile.*demo|demo.*example profile/i);
}

function expectDemoLabel(button: HTMLButtonElement): void {
  const label = `${button.textContent ?? ''} ${button.getAttribute('aria-label') ?? ''}`;
  expect(label).toMatch(/demo/i);
  expect(label).toMatch(/example profile/i);
}

function savedGoals(adapter: MemoryAdapter) {
  return adapter
    .rows('profile')
    .map((record) => goalSchema.safeParse(record))
    .filter((result) => result.success)
    .map((result) => (result as { success: true; data: ReturnType<typeof goalSchema.parse> }).data);
}

function savedProfiles(adapter: MemoryAdapter) {
  return adapter
    .rows('profile')
    .map((record) => fitnessProfileSchema.safeParse(record))
    .filter((result) => result.success)
    .map(
      (result) =>
        (result as { success: true; data: ReturnType<typeof fitnessProfileSchema.parse> }).data,
    );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F02-8 — labelled demo profile fills the wizard', () => {
  it('shows a visible Demo action on step 1 and fills the Appendix A goal', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, WIZARD_NOW);
    renderAppAt('/onboarding', services);
    await waitForStep(1);

    const button = demoButton();
    expectDemoLabel(button);
    fireEvent.click(button);

    expect(['04:00:00', '4:00:00']).toContain(controlValue(/target time|goal time|finish time/i));
    expect(controlValue(/race date/i)).toBe('2027-06-20');
    const distance = queryControl(/target distance|race distance|goal distance/i);
    expect(distance).not.toBeNull();
    if (distance !== null) {
      if (distance instanceof HTMLSelectElement) {
        const selected = distance.options[distance.selectedIndex]?.textContent ?? '';
        expect(`${selected} ${distance.value}`).toMatch(/marathon|42195|42[.,]195/i);
      } else {
        expect(Number(distance.value)).toBeGreaterThan(0);
      }
    }
  });

  it('prefills the Appendix A result, profile and availability on the following steps', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, WIZARD_NOW);
    renderAppAt('/onboarding', services);
    await waitForStep(1);

    fireEvent.click(demoButton());
    await goNext(services, 2);

    expect(controlValue(/longest.*run/i)).toBe('12');
    expect(controlValue(/average weekly|avg.*weekly|weekly.*(?:distance|km|volume)/i)).toBe('20');
    const timeValue = controlValue(/result.*time|race.*time|\btime\b/i);
    expect(timeValue === '02:22:22' || timeValue === '2:22:22').toBe(true);
    expect(controlValue(/result.*date|race.*date|\bdate\b/i)).toBe('2026-08-23');
    const distanceValue = controlValue(/result.*distance|race.*distance|distance/i).replace(
      ',',
      '.',
    );
    const distance = Number(distanceValue);
    expect(
      distance === 21_097.5 ||
        Math.abs(distance - 21.0975) < 0.01 ||
        Math.abs(distance - 21.1) < 0.02,
    ).toBe(true);

    const allOut = Array.from(
      document.querySelectorAll<HTMLInputElement>('main input[type="checkbox"]'),
    ).find((box) => /all[ -]?out/i.test(`${box.labels?.[0]?.textContent ?? ''}`));
    expect(allOut?.checked).toBe(true);

    const injury = queryControl(/injur/i);
    if (injury instanceof HTMLSelectElement) expect(injury.value).toBe('none');

    await goNext(services, 3);

    for (const day of ['sat', 'sun']) {
      expect(queryWeekdayCheckbox('run', day)?.checked, `run day ${day}`).toBe(true);
    }
    for (const day of ['mon', 'wed', 'thu']) {
      expect(queryWeekdayCheckbox('strength', day)?.checked, `strength day ${day}`).toBe(true);
    }
    expect(mainText()).toMatch(
      /2\s*(?:runs?|days?)\s*(?:per|\/)\s*week|runs?\s*(?:per|\/)\s*week\s*:?\s*2/i,
    );
  });

  it('saves the demo values as ordinary schema-valid profile records, with no extra collection', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, WIZARD_NOW);
    renderAppAt('/onboarding', services);
    await waitForStep(1);

    fireEvent.click(demoButton());
    await goNext(services, 2);
    await goNext(services, 3);
    await goNext(services, 4);

    const goals = savedGoals(adapter);
    expect(goals.length).toBeGreaterThanOrEqual(1);
    expect(goals[0]).toMatchObject(APPENDIX_A_GOAL);

    const profiles = savedProfiles(adapter);
    expect(profiles.length).toBeGreaterThanOrEqual(1);
    const latest = profiles[0];
    expect(latest).toBeDefined();
    expect(latest?.results).toEqual(APPENDIX_A_PROFILE.results);
    expect(latest?.longestRecentRunKm).toBe(12);
    expect(latest?.avgWeeklyKm4w).toBe(20);
    expect(latest?.experienceMonths).toBe(7);
    expect(latest?.injuryHistory).toBe('none');
    expect(latest?.runDays).toEqual(['sat', 'sun']);
    expect(latest?.strengthDays).toEqual(['mon', 'wed', 'thu']);
    expect(latest?.runsPerWeek).toBe(2);

    expect(adapter.writes.every((write) => write.collection === 'profile')).toBe(true);
    expect([...adapter.storage.keys()]).not.toContain('templates');
  });
});

describe('AC-F02-8 — demo profile is reachable from the Fitness screen', () => {
  it('shows the labelled Demo action on an empty Fitness screen and fills the Appendix A profile', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, WIZARD_NOW);
    renderAppAt('/fitness', services);

    const button = await waitFor(() => {
      try {
        return demoButton();
      } catch (error) {
        throw error instanceof Error ? error : new Error('Demo action not found');
      }
    });
    expectDemoLabel(button);
    fireEvent.click(button);

    await waitFor(() => {
      if (!hasControl(/longest.*run/i))
        throw new Error('demo profile did not fill the Fitness form');
      if (controlValue(/longest.*run/i) !== '12') {
        throw new Error('demo longest run is not prefilled');
      }
    });
    expect(controlValue(/average weekly|avg.*weekly|weekly.*(?:distance|km|volume)/i)).toBe('20');
    const timeValue = controlValue(/result.*time|race.*time|\btime\b/i);
    expect(timeValue === '02:22:22' || timeValue === '2:22:22').toBe(true);
  });
});
