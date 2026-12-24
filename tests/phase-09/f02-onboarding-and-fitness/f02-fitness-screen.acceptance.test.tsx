/**
 * F02 — Fitness screen: current results/profile, edit + save, validation,
 * re-baseline preview + diff, Apply/Cancel, empty and malformed-record states
 * (AC-F02-9/13; REQ-F02-10/12; DR-110 B).
 *
 * Seeded records are schema-valid Appendix A records plus a generated
 * `generatePlan` plan. The rebaseline expectation is computed with
 * `selectBaselineVdot`, `rebaselinePlan` and `diffPlans`, never with UI values.
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { fitnessProfileSchema, goalSchema, planSchema } from '@coach/shared';
import type { SyncableRecord } from '@coach/storage';

import { formatPace } from '../../../apps/web/src/ui/formatters';
import { UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';
import {
  FITNESS_NOW,
  createMemoryAdapter,
  expectedRebaseline,
  fasterProfile,
  makeTestServices,
  seedOwnerState,
  type MemoryAdapter,
} from './f02-fixtures';
import {
  alertTexts,
  chooseOption,
  controlValue,
  fillText,
  fillTime,
  findButton,
  hasControl,
  mainText,
  queryButton,
  queryControl,
  renderAppAt,
} from './f02-dom';

interface OpenedFitness {
  readonly adapter: MemoryAdapter;
  readonly services: ReturnType<typeof makeTestServices>;
  readonly seededPlan: ReturnType<typeof seedOwnerState>;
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

function savedGoals(adapter: MemoryAdapter) {
  return adapter
    .rows('profile')
    .map((record) => goalSchema.safeParse(record))
    .filter((result) => result.success)
    .map((result) => (result as { success: true; data: ReturnType<typeof goalSchema.parse> }).data);
}

async function renderFitness(options: { seed?: boolean } = {}): Promise<{
  adapter: MemoryAdapter;
  services: ReturnType<typeof makeTestServices>;
  seededPlan: ReturnType<typeof seedOwnerState> | null;
}> {
  const adapter = createMemoryAdapter();
  const seededPlan = options.seed === false ? null : seedOwnerState(adapter);
  const services = makeTestServices(adapter.adapter, FITNESS_NOW);
  renderAppAt('/fitness', services);
  return { adapter, services, seededPlan };
}

async function waitForFitnessForm(): Promise<void> {
  await waitFor(() => {
    if (!hasControl(/longest.*run/i)) {
      throw new Error(`Fitness form did not load; text: ${mainText().slice(0, 300)}`);
    }
  });
}

async function openPreviewAfterFasterResult(): Promise<OpenedFitness> {
  const adapter = createMemoryAdapter();
  const seededPlan = seedOwnerState(adapter);
  const services = makeTestServices(adapter.adapter, FITNESS_NOW);
  renderAppAt('/fitness', services);
  await waitForFitnessForm();

  const time = queryControl(/result.*time|race.*time|\btime\b/i);
  if (time === null) throw new Error('No result time control on the Fitness screen');
  fillTime(/result.*time|race.*time|\btime\b/i, 6_900);

  const previewButton =
    queryButton(/preview.*re-?baseline|show.*re-?baseline|re-?baseline preview/i) ??
    queryButton(/^(?!.*(?:apply|cancel)).*re-?baseline/i);
  if (previewButton !== null) fireEvent.click(previewButton);

  await waitFor(() => {
    if (queryButton(/apply.*re-?baseline/i) === null) {
      throw new Error(`Re-baseline preview did not open; text: ${mainText().slice(0, 300)}`);
    }
  });

  return { adapter, services, seededPlan };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F02-9/13 — empty and malformed-record states', () => {
  it('renders its empty state with no profile/plan and ignores unparseable stored records without crashing or logging', async () => {
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    const empty = await renderFitness({ seed: false });
    await waitFor(() => {
      if (mainText().includes(UI_TRANSLATION_EN.states.loading)) throw new Error('still loading');
      if (hasControl(/longest.*run/i)) throw new Error('empty Fitness screen rendered a form');
      if (mainText().trim().length === 0) throw new Error('empty Fitness screen rendered nothing');
    });
    expect(alertTexts()).toHaveLength(0);
    expect(empty.adapter.rows('profile')).toHaveLength(0);
    cleanup();

    const broken = createMemoryAdapter();
    broken.seed('profile', {
      id: 'not-a-ulid',
      schemaVersion: 1,
      createdAt: FITNESS_NOW,
      updatedAt: FITNESS_NOW,
      deletedAt: null,
      corrupt: true,
    } as unknown as SyncableRecord);
    broken.seed('plans', {
      id: 'also-broken',
      weeks: [],
    } as unknown as SyncableRecord);
    const services = makeTestServices(broken.adapter, FITNESS_NOW);
    renderAppAt('/fitness', services);

    await waitFor(() => {
      if (mainText().includes(UI_TRANSLATION_EN.states.loading)) throw new Error('still loading');
      if (hasControl(/longest.*run/i)) throw new Error('malformed records rendered a form');
      if (mainText().trim().length === 0) throw new Error('malformed screen rendered nothing');
    });
    expect(alertTexts()).toHaveLength(0);
    expect(mainText()).not.toContain('not-a-ulid');
    expect(mainText()).not.toContain('corrupt');
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});

describe('REQ-F02-10 — current results and profile summary', () => {
  it('shows the saved result and profile fields', async () => {
    await renderFitness();
    await waitForFitnessForm();

    expect(controlValue(/longest.*run/i)).toBe('12');
    expect(controlValue(/average weekly|avg.*weekly|weekly.*(?:distance|km|volume)/i)).toBe('20');

    const timeValue = controlValue(/result.*time|race.*time|\btime\b/i);
    expect(timeValue === '02:22:22' || timeValue === '2:22:22').toBe(true);

    const distanceValue = controlValue(/result.*distance|race.*distance|distance/i).replace(
      ',',
      '.',
    );
    const distance = Number(distanceValue);
    expect(
      distance === 21_097.5 ||
        Math.abs(distance - 21.0975) < 0.01 ||
        Math.abs(distance - 21.1) < 0.02,
      `unexpected result distance value: ${distanceValue}`,
    ).toBe(true);

    const allOut = Array.from(
      document.querySelectorAll<HTMLInputElement>('main input[type="checkbox"]'),
    ).find((box) => /all[ -]?out/i.test(`${box.labels?.[0]?.textContent ?? ''}`));
    expect(allOut?.checked).toBe(true);

    const injury = queryControl(/injur/i);
    if (injury instanceof HTMLSelectElement) {
      expect(injury.value).toBe('none');
    } else {
      const noneRadio = Array.from(
        document.querySelectorAll<HTMLInputElement>('main input[type="radio"]'),
      ).find((radio) => /none/i.test(`${radio.labels?.[0]?.textContent ?? ''} ${radio.value}`));
      if (noneRadio !== undefined) expect(noneRadio.checked).toBe(true);
      else expect(mainText()).toMatch(/none/i);
    }
  });
});

describe('REQ-F02-10 — edit and save the profile', () => {
  it('saves edited results/profile values to the profile collection as a schema-valid record', async () => {
    const { adapter } = await renderFitness();
    await waitForFitnessForm();

    fillTime(/result.*time|race.*time|\btime\b/i, 8_300);
    fillText(/longest.*run/i, '14');
    fillText(/average weekly|avg.*weekly|weekly.*(?:distance|km|volume)/i, '25');
    chooseOption(/injur/i, /minor/i);
    const resting = queryControl(/resting.*(?:hr|heart)/i);
    if (resting !== null) fillText(/resting.*(?:hr|heart)/i, '52');

    const writesBefore = adapter.writes.filter((write) => write.collection === 'profile').length;
    fireEvent.click(findButton(/save/i));

    await waitFor(() => {
      const matches = savedProfiles(adapter).filter((profile) => profile.longestRecentRunKm === 14);
      if (matches.length === 0) throw new Error('edited profile was not saved');
    });

    const updated = savedProfiles(adapter).find((profile) => profile.longestRecentRunKm === 14);
    expect(updated).toBeDefined();
    expect(updated?.avgWeeklyKm4w).toBe(25);
    expect(updated?.injuryHistory).toBe('minor');
    expect(updated?.results[0]?.time_s).toBe(8_300);
    expect(updated?.results[0]?.distance_m).toBe(21_097.5);
    if (resting !== null) expect(updated?.restingHr).toBe(52);
    expect(adapter.writes.filter((write) => write.collection === 'plans')).toHaveLength(0);
    expect(adapter.writes.filter((write) => write.collection === 'profile').length).toBeGreaterThan(
      writesBefore,
    );
  });

  it('blocks an invalid resting heart rate with a clear message and writes nothing', async () => {
    const { adapter } = await renderFitness();
    await waitForFitnessForm();

    const resting = queryControl(/resting.*(?:hr|heart)/i);
    expect(resting).not.toBeNull();
    if (resting !== null) fillText(/resting.*(?:hr|heart)/i, '300');

    const writesBefore = adapter.writes.length;
    fireEvent.click(findButton(/save/i));

    await waitFor(() => {
      if (alertTexts().length === 0) throw new Error('expected a validation error for resting HR');
    });
    expect(adapter.writes.length).toBe(writesBefore);
    expect(savedProfiles(adapter).some((profile) => profile.restingHr === 300)).toBe(false);
    expect(adapter.writes.filter((write) => write.collection === 'plans')).toHaveLength(0);
  });
});

describe('AC-F02-9 — re-baseline preview, diff, Apply and Cancel', () => {
  it('shows the oracle re-baseline diff as a before → after list without writing a plan', async () => {
    const { adapter, seededPlan } = await openPreviewAfterFasterResult();
    const expected = expectedRebaseline(seededPlan, fasterProfile(), FITNESS_NOW);
    const previewText = mainText();

    expect(previewText).toMatch(/re-?baseline/i);
    expect(previewText).toMatch(/→|->/);

    const changedWeek = expected.diff.changedWeeks.find((week) =>
      week.sessions.some(
        (session) =>
          session.change === 'changed' &&
          session.changedFields.includes('targets') &&
          session.before !== null &&
          session.after !== null,
      ),
    );
    expect(changedWeek, 'the edited result must change at least one future session').toBeDefined();
    if (changedWeek === undefined) return;

    const changedSession = changedWeek.sessions.find(
      (session) =>
        session.change === 'changed' &&
        session.changedFields.includes('targets') &&
        session.before !== null &&
        session.after !== null,
    );
    const beforePace = changedSession?.before?.targets.find(
      (target) => target.paceSecPerKm !== null,
    )?.paceSecPerKm;
    const afterPace = changedSession?.after?.targets.find(
      (target) => target.paceSecPerKm !== null,
    )?.paceSecPerKm;
    expect(beforePace).toBeDefined();
    expect(afterPace).toBeDefined();
    if (beforePace !== undefined && beforePace !== null) {
      expect(previewText).toContain(formatPace(beforePace));
    }
    if (afterPace !== undefined && afterPace !== null) {
      expect(previewText).toContain(formatPace(afterPace));
    }
    expect(previewText).toMatch(new RegExp(`week\\s*${changedWeek.weekNo}\\b`, 'i'));

    // The race date never moves in the next plan (dates stay week-for-week).
    expect(expected.next.weeks.map((week) => week.startDate)).toEqual(
      seededPlan.weeks.map((week) => week.startDate),
    );
    expect(adapter.rows('plans')).toHaveLength(1);
    expect(adapter.writes.filter((write) => write.collection === 'plans')).toHaveLength(0);
  });

  it('Cancel writes nothing and leaves the existing plan intact', async () => {
    const { adapter } = await openPreviewAfterFasterResult();
    const writesBefore = adapter.writes.length;

    fireEvent.click(findButton(/cancel/i));

    await waitFor(() => {
      if (queryButton(/apply.*re-?baseline/i) !== null) {
        throw new Error('Cancel did not close the re-baseline preview');
      }
    });
    expect(adapter.writes.length).toBe(writesBefore);
    expect(adapter.writes.filter((write) => write.collection === 'plans')).toHaveLength(0);
    expect(adapter.rows('plans')).toHaveLength(1);
  });

  it('Apply re-baseline writes one new plan version and never moves the race date', async () => {
    const { adapter, seededPlan } = await openPreviewAfterFasterResult();
    const expected = expectedRebaseline(seededPlan, fasterProfile(), FITNESS_NOW);
    const goalBefore = savedGoals(adapter)[0];

    fireEvent.click(findButton(/apply.*re-?baseline/i));

    await waitFor(() => {
      if (adapter.writes.filter((write) => write.collection === 'plans').length === 0) {
        throw new Error('Apply re-baseline did not write a plan');
      }
    });

    const planWrites = adapter.writes.filter((write) => write.collection === 'plans');
    expect(planWrites).toHaveLength(1);
    const write = planWrites[0];
    expect(write).toBeDefined();
    if (write === undefined) return;
    const parsed = planSchema.safeParse(write.record);
    expect(parsed.success, JSON.stringify(parsed.success ? [] : parsed.error.issues)).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.version).toBe(seededPlan.version + 1);
    expect(parsed.data.weeks).toHaveLength(expected.next.weeks.length);
    expect(parsed.data.weeks.map((week) => week.startDate)).toEqual(
      expected.next.weeks.map((week) => week.startDate),
    );
    expect(parsed.data.weeks.at(-1)?.startDate).toBe(seededPlan.weeks.at(-1)?.startDate);

    const goalAfter = savedGoals(adapter)[0];
    expect(goalAfter?.raceDate).toBe('2027-06-20');
    expect(goalAfter?.raceDate).toBe(goalBefore?.raceDate);
    expect(savedProfiles(adapter).length).toBeGreaterThan(0);
  });
});
