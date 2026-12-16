import { describe, expect, it } from 'vitest';

import { isValidLocalDate, toLocalDate } from '../date/local-date';
import { mondayOfWeek, weeksBetween } from '../date/week';
import * as barrel from '../index';
import { formatDuration, parseDuration } from './duration';
import { formatPace, paceSecPerKm, parsePace } from './pace';

describe('@coach/shared barrel — F02 unit and date helpers', () => {
  it('re-exports the pace helpers as the exact module bindings', () => {
    expect(barrel.paceSecPerKm).toBe(paceSecPerKm);
    expect(barrel.formatPace).toBe(formatPace);
    expect(barrel.parsePace).toBe(parsePace);
  });

  it('re-exports the duration helpers as the exact module bindings', () => {
    expect(barrel.formatDuration).toBe(formatDuration);
    expect(barrel.parseDuration).toBe(parseDuration);
  });

  it('re-exports the local-date helpers as the exact module bindings', () => {
    expect(barrel.isValidLocalDate).toBe(isValidLocalDate);
    expect(barrel.toLocalDate).toBe(toLocalDate);
  });

  it('re-exports the week helpers as the exact module bindings', () => {
    expect(barrel.mondayOfWeek).toBe(mondayOfWeek);
    expect(barrel.weeksBetween).toBe(weeksBetween);
  });

  it('keeps the F01 exports usable through the barrel', () => {
    expect(typeof barrel.stripControlChars).toBe('function');
    expect(typeof barrel.createUlid).toBe('function');
    expect(barrel.isValidLocalDate('2026-12-06')).toBe(true);
    expect(barrel.parseDuration('2:22:22')).toBe(8542);
    expect(barrel.parsePace('7:23')).toBe(443);
    expect(barrel.formatPace(barrel.paceSecPerKm(21_097.5, 8542))).toBe('6:45');
  });
});
