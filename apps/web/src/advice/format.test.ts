import { RULES } from '@coach/coach-engine';
import type { AdjustmentType } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { makeAdjustment } from '../dashboard/fixtures';
import {
  adjustmentParamRows,
  adjustmentSummary,
  adjustmentTypeLabel,
  diffFieldLabel,
  formatDiffValue,
  formatPlanLabel,
  ruleWhy,
  severityIcon,
  severityWord,
} from './format';

describe('advice formatting (REQ-F03-9)', () => {
  it('renders severity as a word plus an icon', () => {
    expect([severityWord('info'), severityWord('warn'), severityWord('alert')]).toStrictEqual([
      'Info',
      'Warning',
      'Alert',
    ]);
    expect([severityIcon('info'), severityIcon('warn'), severityIcon('alert')]).toStrictEqual([
      'ℹ',
      '!',
      '✕',
    ]);
  });

  it('reads the plain-English why from the engine RULES registry and returns null for an unknown id', () => {
    expect(ruleWhy('R01')).toBe(RULES.find((rule) => rule.id === 'R01')?.why);
    expect(ruleWhy('R01') ?? '').toContain('Weekly distance jumped');
    expect(ruleWhy('R99')).toBeNull();
    expect(ruleWhy(null)).toBeNull();
  });

  it('labels all twelve adjustment types and falls back to the raw type', () => {
    const types: AdjustmentType[] = [
      'repeat_week',
      'adjust_pace',
      'swap_days',
      'reduce_volume',
      'swap_quality_for_easy',
      'add_rest_day',
      'extend_recovery',
      'strength_increase_weight',
      'strength_add_set',
      'strength_hold',
      'strength_reduce',
      'strength_move_earlier',
    ];

    for (const type of types) {
      expect(adjustmentTypeLabel(type)).not.toBe(type);
    }
    expect(adjustmentTypeLabel('unknown_type')).toBe('unknown_type');
  });

  it('summarises an adjustment from its type and params, falling back to the label', () => {
    const reduce = makeAdjustment('reduce_volume');
    expect(adjustmentSummary(reduce)).toBe('Reduce the planned volume by 10%');

    expect(adjustmentSummary(makeAdjustment('repeat_week'))).toBe('Repeat week 6');
    expect(adjustmentSummary(makeAdjustment('repeat_week', { targetWeekNo: null }))).toBe(
      'Repeat the missed week',
    );
    expect(
      adjustmentSummary(makeAdjustment('adjust_pace', { params: { slowBySecondsPerKm: 10 } })),
    ).toBe('Slow the target paces by 10 s/km');
    expect(
      adjustmentSummary(
        makeAdjustment('adjust_pace', { params: { slowBySecondsPerKm: 10, weeks: 2 } }),
      ),
    ).toBe('Slow the target paces by 10 s/km for 2 weeks');
    expect(adjustmentSummary(makeAdjustment('adjust_pace', { params: {} }))).toBe('Adjust paces');
    expect(adjustmentSummary(makeAdjustment('swap_days'))).toBe('Swap two session days');
    expect(adjustmentSummary(makeAdjustment('swap_quality_for_easy'))).toBe(
      'Swap a quality session for an easy run',
    );
    expect(adjustmentSummary(makeAdjustment('add_rest_day'))).toBe(
      'Turn a session into a rest day',
    );
    expect(adjustmentSummary(makeAdjustment('extend_recovery'))).toBe(
      'Make week 6 a recovery week',
    );
    expect(adjustmentSummary(makeAdjustment('extend_recovery', { targetWeekNo: null }))).toBe(
      'Make the next week a recovery week',
    );
    expect(
      adjustmentSummary(
        makeAdjustment('strength_increase_weight', {
          params: { exerciseId: 'squat', weightKg: 60 },
        }),
      ),
    ).toBe('Increase the weight for squat to 60 kg');
    expect(adjustmentSummary(makeAdjustment('strength_increase_weight', { params: {} }))).toBe(
      'Increase the weight for this exercise',
    );
    expect(
      adjustmentSummary(
        makeAdjustment('strength_add_set', { params: { exerciseId: 'squat', sets: 1 } }),
      ),
    ).toBe('Add one set to squat');
    expect(adjustmentSummary(makeAdjustment('strength_hold', { params: {} }))).toBe(
      'Hold the load for this exercise',
    );
    expect(
      adjustmentSummary(
        makeAdjustment('strength_reduce', { params: { exerciseId: 'squat', reducePct: 5 } }),
      ),
    ).toBe('Reduce the load for squat by 5%');
    expect(
      adjustmentSummary(makeAdjustment('strength_move_earlier', { params: { daysEarlier: 2 } })),
    ).toBe('Move the strength session 2 day(s) earlier');
    expect(adjustmentSummary(makeAdjustment('strength_move_earlier', { params: {} }))).toBe(
      'Move the strength session 1 day(s) earlier',
    );
  });

  it('lists the flat params as sorted key/value rows with readable booleans and nulls', () => {
    const adjustment = makeAdjustment('strength_increase_weight', {
      params: { weightKg: 60, exerciseId: 'squat', deload: false, note: null },
    });

    expect(adjustmentParamRows(adjustment)).toStrictEqual([
      { key: 'deload', value: 'No' },
      { key: 'exerciseId', value: 'squat' },
      { key: 'note', value: '—' },
      { key: 'weightKg', value: '60' },
    ]);
  });

  it('formats diff values by field: distances, paces, booleans and missing values', () => {
    expect(formatDiffValue('plannedDistanceM', 10800)).toBe('10.8 km');
    expect(formatDiffValue('plannedKm', 18)).toBe('18 km');
    expect(formatDiffValue('isRecovery', true)).toBe('Yes');
    expect(formatDiffValue('isRecovery', false)).toBe('No');
    expect(formatDiffValue('title', 'Long run')).toBe('Long run');
    expect(formatDiffValue('title', '')).toBe('—');
    expect(formatDiffValue('strengthTemplate', null)).toBe('—');
    expect(
      formatDiffValue('targets', [
        { label: 'easy', paceSecPerKm: 360 },
        { label: 'interval', paceSecPerKm: 300 },
      ]),
    ).toBe('easy 6:00, interval 5:00');
    expect(
      formatDiffValue('targets', [
        { label: 'easy', paceSecPerKm: 360 },
        { label: 'no pace', paceSecPerKm: null },
      ]),
    ).toBe('easy 6:00, no pace');
    expect(formatDiffValue('targets', [])).toBe('—');
  });

  it('renders a token plan label with spaces for the separators', () => {
    expect(formatPlanLabel('current_race')).toBe('current race');
    expect(formatPlanLabel('easy_slow')).toBe('easy slow');
    expect(formatPlanLabel('easy')).toBe('easy');
    expect(formatPlanLabel('__')).toBe('__');
  });

  it('labels diff fields and leaves an unknown field raw', () => {
    expect(diffFieldLabel('plannedKm')).toBe('Planned km');
    expect(diffFieldLabel('targets')).toBe('Target paces');
    expect(diffFieldLabel('mystery')).toBe('mystery');
  });
});
