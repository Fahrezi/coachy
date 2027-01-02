import { describe, expect, it } from 'vitest';

import { durationPartsToText, emptyDurationParts } from '../components/form/duration';
import { profileFormFromInput } from '../fitness/profileForm';
import { goalFormFromInput } from '../onboarding/goalForm';
import { goalInputFromRecord, profileInputFromRecord } from '../onboarding/store';
import { TEST_TODAY, makeGoal, makePlan, makeProfile } from '../dashboard/fixtures';
import {
  initialGoalForm,
  initialProfileForm,
  validatePlanUpdateCondition,
  validatePlanUpdateGoal,
} from './formState';

const records = {
  goal: makeGoal(),
  profile: makeProfile(),
  plan: makePlan(),
};

describe('plan update form initialization', () => {
  it('prefills goal and condition forms from saved records', () => {
    const goalForm = initialGoalForm(records);

    expect(goalForm.distancePreset).toBe('42195');
    expect(durationPartsToText(goalForm.time)).toBe('04:00:00');
    expect(goalForm.raceDate).toBe('2027-04-01');

    const profileForm = initialProfileForm(records);
    expect(profileForm.avgWeeklyKm4w).toBe('25');
    expect(profileForm.longestRecentRunKm).toBe('12');
    expect(profileForm.results[0]?.distance).toBe('5000');
    expect(profileForm.results[0]?.allOut).toBe(true);
    expect(profileForm.runDays).toStrictEqual(['tue', 'thu', 'sun']);
  });

  it('starts empty when there is no saved goal or profile', () => {
    const empty = { goal: null, profile: null, plan: null } as const;

    expect(initialGoalForm(empty).distancePreset).toBe('');
    expect(initialProfileForm(empty).results).toHaveLength(1);
    expect(initialProfileForm(empty).results[0]?.distance).toBe('');
  });
});

describe('validatePlanUpdateGoal', () => {
  it('accepts a valid goal on or after the first future plan week', () => {
    const today = '2026-12-06';
    const values = goalFormFromInput({
      distance_m: 10_000,
      time_s: 3_000,
      raceDate: '2027-03-01',
    });

    const result = validatePlanUpdateGoal(values, today);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.input).toStrictEqual({
        distance_m: 10_000,
        time_s: 3_000,
        raceDate: '2027-03-01',
      });
    }
  });

  it('rejects a race date before the next plan week or in the past', () => {
    const today = '2026-12-06';
    const past = goalFormFromInput({
      distance_m: 5_000,
      time_s: 1_500,
      raceDate: '2026-12-06',
    });
    const tooSoon = goalFormFromInput({
      distance_m: 5_000,
      time_s: 1_500,
      raceDate: '2026-12-07',
    });
    const mondayToday = '2026-12-07';
    const currentWeekRace = goalFormFromInput({
      distance_m: 5_000,
      time_s: 1_500,
      raceDate: '2026-12-13',
    });

    for (const [values, todayValue] of [
      [past, today],
      [tooSoon, mondayToday],
      [currentWeekRace, mondayToday],
    ] as const) {
      const result = validatePlanUpdateGoal(values, todayValue);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors).toContain('raceBeforeNextWeek');
      }
    }
  });

  it('reports the shared goal errors for missing or invalid fields', () => {
    const result = validatePlanUpdateGoal(
      goalFormFromInput({ distance_m: 5_000, time_s: 1_500, raceDate: '2027-03-01' }),
      TEST_TODAY,
    );
    expect(result.ok).toBe(true);

    const invalid = validatePlanUpdateGoal(
      {
        distancePreset: '',
        customDistance: '',
        time: emptyDurationParts(),
        raceDate: '',
        bGoalTime: emptyDurationParts(),
      },
      TEST_TODAY,
    );
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.errors).toEqual(expect.arrayContaining(['distance', 'time', 'raceDate']));
    }
  });
});

describe('validatePlanUpdateCondition', () => {
  it('accepts a complete profile and rejects missing results', () => {
    const valid = validatePlanUpdateCondition(
      profileFormFromInput(profileInputFromRecord(makeProfile())),
    );
    expect(valid.ok).toBe(true);

    const invalid = validatePlanUpdateCondition({
      ...profileFormFromInput(profileInputFromRecord(makeProfile())),
      results: [],
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.errors.map((error) => error.code)).toContain('resultsRequired');
    }
  });

  it('round-trips the saved goal/profile inputs through the forms', () => {
    const goalInput = goalInputFromRecord(makeGoal());
    const profileInput = profileInputFromRecord(makeProfile());

    expect(validatePlanUpdateGoal(goalFormFromInput(goalInput), TEST_TODAY).ok).toBe(true);
    expect(validatePlanUpdateCondition(profileFormFromInput(profileInput)).ok).toBe(true);
  });
});
