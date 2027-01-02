import { describe, expect, it } from 'vitest';

import {
  durationPartsFromSeconds,
  durationPartsFromText,
  emptyDurationParts,
  parseDurationParts,
} from '../components/form/duration';
import {
  emptyGoalForm,
  goalFormFromInput,
  validateGoalForm,
  type GoalFormValues,
} from './goalForm';

function validValues(overrides: Partial<GoalFormValues> = {}): GoalFormValues {
  return {
    distancePreset: '42195',
    customDistance: '',
    time: { hours: '04', minutes: '00', seconds: '00' },
    raceDate: '2027-06-20',
    bGoalTime: emptyDurationParts(),
    ...overrides,
  };
}

describe('duration parts', () => {
  it('round-trips seconds and text through separate fields', () => {
    const parts = durationPartsFromSeconds(14_400);

    expect(parts).toStrictEqual({ hours: '04', minutes: '00', seconds: '00' });
    expect(parseDurationParts(parts)).toBe(14_400);
    expect(durationPartsFromText('4:00:00')).toStrictEqual(parts);
    expect(durationPartsFromText('2:22')).toStrictEqual({
      hours: '02',
      minutes: '22',
      seconds: '00',
    });
  });

  it('treats blank fields as zero but rejects all-blank and out-of-range parts', () => {
    expect(parseDurationParts({ hours: '', minutes: '25', seconds: '30' })).toBe(1_530);
    expect(parseDurationParts(emptyDurationParts())).toBeNull();
    expect(parseDurationParts({ hours: '0', minutes: '60', seconds: '00' })).toBeNull();
    expect(parseDurationParts({ hours: '0', minutes: '00', seconds: '60' })).toBeNull();
    expect(parseDurationParts({ hours: '169', minutes: '00', seconds: '00' })).toBeNull();
    expect(parseDurationParts({ hours: 'x', minutes: '00', seconds: '00' })).toBeNull();
  });
});

describe('validateGoalForm', () => {
  it('builds the saved goal input from three-part target time fields', () => {
    const result = validateGoalForm(validValues());

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.input).toStrictEqual({
        distance_m: 42_195,
        time_s: 14_400,
        raceDate: '2027-06-20',
      });
    }
  });

  it('accepts a filled B goal only when it is slower than the target time', () => {
    const slower = validateGoalForm(
      validValues({ bGoalTime: { hours: '04', minutes: '10', seconds: '00' } }),
    );
    expect(slower.ok).toBe(true);
    if (slower.ok) {
      expect(slower.input.bGoalTimeS).toBe(15_000);
    }

    for (const bGoalTime of [
      { hours: '04', minutes: '00', seconds: '00' },
      { hours: '03', minutes: '59', seconds: '59' },
    ]) {
      const result = validateGoalForm(validValues({ bGoalTime }));
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors).toContain('bGoalSlower');
      }
    }
  });

  it('reports malformed B goal as bGoal and blank required fields as field errors', () => {
    const invalidB = validateGoalForm(
      validValues({ bGoalTime: { hours: '', minutes: '60', seconds: '00' } }),
    );
    expect(invalidB.ok).toBe(false);
    if (!invalidB.ok) {
      expect(invalidB.errors).toContain('bGoal');
    }

    const blank = validateGoalForm(emptyGoalForm());
    expect(blank.ok).toBe(false);
    if (!blank.ok) {
      expect(blank.errors).toEqual(expect.arrayContaining(['distance', 'time', 'raceDate']));
      expect(blank.errors).not.toContain('bGoal');
    }
  });

  it('round-trips a saved goal input, including optional B goal seconds', () => {
    const form = goalFormFromInput({
      distance_m: 42_195,
      time_s: 14_400,
      raceDate: '2027-06-20',
      bGoalTimeS: 15_000,
    });

    expect(form.time).toStrictEqual({ hours: '04', minutes: '00', seconds: '00' });
    expect(form.bGoalTime).toStrictEqual({ hours: '04', minutes: '10', seconds: '00' });
    const result = validateGoalForm(form);
    expect(result.ok).toBe(true);
  });
});
