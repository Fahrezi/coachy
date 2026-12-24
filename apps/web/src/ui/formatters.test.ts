import { formatPace as sharedFormatPace, toLocalDate } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { formatDistanceKm, formatLocalDate, formatNumber, formatPace } from './formatters';

describe('Phase 9 formatters (REQ-F01-8)', () => {
  it('formatPace delegates to @coach/shared and keeps its exact output', () => {
    for (const seconds of [240, 270, 330, 480]) {
      expect(formatPace(seconds)).toBe(sharedFormatPace(seconds));
    }
  });

  it('formatLocalDate delegates to the shared date helper', () => {
    const instant = '2026-12-06T05:00:00.000Z';
    expect(formatLocalDate(instant, 'Asia/Jakarta')).toBe(toLocalDate(instant, 'Asia/Jakarta'));
  });

  it('formatNumber rounds to the requested fraction digits', () => {
    expect(formatNumber(5)).toBe('5');
    expect(formatNumber(5.26)).toBe('5.3');
    expect(formatNumber(5.26, 0)).toBe('5');
  });

  it('formatDistanceKm converts metres for metric and imperial', () => {
    expect(formatDistanceKm(5000)).toBe('5 km');
    expect(formatDistanceKm(5000, 'metric')).toBe('5 km');
    expect(formatDistanceKm(5000, 'imperial')).toBe('3.1 mi');
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'returns the text placeholder for non-finite numeric input %s',
    (value) => {
      expect(formatNumber(value)).toBe('—');
      expect(formatDistanceKm(value)).toBe('—');
      expect(formatPace(value)).toBe('—');
    },
  );

  it('returns the text placeholder for a negative distance or pace', () => {
    expect(formatNumber(-1)).toBe('-1');
    expect(formatDistanceKm(-1)).toBe('—');
    expect(formatPace(-1)).toBe('—');
  });

  it('returns the text placeholder for an invalid timezone instead of throwing', () => {
    expect(formatLocalDate('2026-12-06T05:00:00.000Z', 'Mars/Olympus')).toBe('—');
  });
});
