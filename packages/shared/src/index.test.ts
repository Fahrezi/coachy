import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import * as barrel from './index';
import {
  createUlid as createUlidModule,
  isUlid as isUlidModule,
  ulidSchema as ulidModule,
} from './ulid';

describe('@coach/shared public barrel', () => {
  it('re-exports the record envelope', () => {
    expect(barrel.RECORD_SCHEMA_VERSION).toBe(1);
    expect(Object.keys(barrel.recordBaseShape).sort()).toEqual([
      'createdAt',
      'deletedAt',
      'id',
      'schemaVersion',
      'updatedAt',
    ]);
  });

  it('re-exports the ULID primitives', () => {
    expect(barrel.ulidSchema).toBe(ulidModule);
    expect(barrel.isUlid).toBe(isUlidModule);
    expect(barrel.createUlid).toBe(createUlidModule);
    expect(barrel.ULID_LENGTH).toBe(26);
    expect(barrel.isUlid(barrel.createUlid(0, () => new Uint8Array(10)))).toBe(true);
  });

  it('re-exports the date, time and weekday primitives', () => {
    expect(barrel.isoDateTimeSchema.safeParse('2026-12-06T05:30:00Z').success).toBe(true);
    expect(barrel.localDateSchema.safeParse('2026-12-06').success).toBe(true);
    expect(barrel.weekdaySchema.safeParse('mon').success).toBe(true);
    expect(barrel.hhmmSchema.safeParse('05:30').success).toBe(true);
  });

  it('re-exports the untrusted-text helpers', () => {
    expect(barrel.stripControlChars('a\u0000b')).toBe('ab');
    expect(barrel.safeTextSchema(10).safeParse('a\u0007b').success).toBe(true);
  });

  it('builds a strict record schema from the exported envelope shape', () => {
    const schema = z.strictObject(barrel.recordBaseShape);
    expect(
      schema.safeParse({
        id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
        schemaVersion: 1,
        createdAt: '2026-12-06T05:30:00.000Z',
        updatedAt: '2026-12-06T05:30:00.000Z',
        deletedAt: null,
      }).success,
    ).toBe(true);
    expect(schema.safeParse({ id: '01ARZ3NDEKTSV4RRFFQ69G5FAV' }).success).toBe(false);
  });

  it('no longer exports the Phase 1 placeholder PACKAGE_NAME', () => {
    expect('PACKAGE_NAME' in barrel).toBe(false);
  });

  it('re-exports the Phase 11 demo generator surface (additive)', () => {
    expect(Number.isInteger(barrel.DEMO_SEED)).toBe(true);
    expect(barrel.DEMO_PROFILE.longestRecentRunKm).toBe(12);
    expect(Object.isFrozen(barrel.DEMO_PROFILE)).toBe(true);
    expect(typeof barrel.generateDemoData).toBe('function');
    expect(typeof barrel.demoDatasetCounts).toBe('function');

    const dataset = barrel.generateDemoData({
      seed: barrel.DEMO_SEED,
      startDate: '2026-12-07',
      weeks: 12,
    });
    expect(dataset.plan.weeks).toHaveLength(12);
    expect(barrel.demoDatasetCounts(dataset)).toEqual({
      activities: dataset.activities.length,
      laps: dataset.laps.length,
      strengthSessions: dataset.strengthSessions.length,
      runReviews: dataset.runReviews.length,
      strengthReviews: dataset.strengthReviews.length,
      followUps: dataset.followUps.length,
      weeklyReviews: dataset.weeklyReviews.length,
      planWeeks: dataset.plan.weeks.length,
    });
  });
});
