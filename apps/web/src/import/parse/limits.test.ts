import { describe, expect, it } from 'vitest';

import {
  AUTO_SPLIT_DISTANCE_M,
  MAX_CADENCE,
  MAX_DISTANCE_M,
  MAX_DURATION_S,
  MAX_ELEVATION_GAIN_M,
  MAX_ERROR_MESSAGE_LENGTH,
  MAX_HR,
  MAX_IMPORT_BYTES,
  MAX_LAPS,
  MIN_HR,
} from './limits';

describe('import limits', () => {
  it('caps an upload at exactly 10 MiB', () => {
    expect(MAX_IMPORT_BYTES).toBe(10 * 1024 * 1024);
    expect(MAX_IMPORT_BYTES).toBe(10_485_760);
  });

  it('caps laps at 500 and fixes the auto-split width at 1 km', () => {
    expect(MAX_LAPS).toBe(500);
    expect(AUTO_SPLIT_DISTANCE_M).toBe(1_000);
  });

  it('keeps the measurement bounds aligned with the shared Activity bounds', () => {
    expect(MAX_DISTANCE_M).toBe(500_000);
    expect(MAX_DURATION_S).toBe(604_800);
    expect(MIN_HR).toBe(25);
    expect(MAX_HR).toBe(250);
    expect(MAX_CADENCE).toBe(300);
    expect(MAX_ELEVATION_GAIN_M).toBe(10_000);
  });

  it('bounds an error message at 200 characters', () => {
    expect(MAX_ERROR_MESSAGE_LENGTH).toBe(200);
  });
});
