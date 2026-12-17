import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { RECORD_SCHEMA_VERSION, recordBaseShape } from './records';

const recordSchema = z.strictObject(recordBaseShape);

const VALID_RECORD = {
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
  schemaVersion: 1,
  createdAt: '2026-12-06T05:30:00.000Z',
  updatedAt: '2026-12-06T06:00:00.000Z',
  deletedAt: null,
};

function issuePaths(data: unknown): string[] {
  const result = recordSchema.safeParse(data);
  expect(result.success).toBe(false);
  if (result.success) {
    return [];
  }
  for (const issue of result.error.issues) {
    expect(issue.message.length).toBeGreaterThan(0);
  }
  return result.error.issues.flatMap((issue) => issue.path.map(String));
}

describe('record envelope', () => {
  it('exports schema version 1', () => {
    expect(RECORD_SCHEMA_VERSION).toBe(1);
  });

  it('exposes exactly the five envelope keys', () => {
    expect(Object.keys(recordBaseShape).sort()).toEqual([
      'createdAt',
      'deletedAt',
      'id',
      'schemaVersion',
      'updatedAt',
    ]);
  });

  it('accepts a complete record with a null tombstone marker', () => {
    expect(recordSchema.safeParse(VALID_RECORD).success).toBe(true);
    expect(recordSchema.parse(VALID_RECORD)).toEqual(VALID_RECORD);
  });

  it('accepts a non-null deletedAt instant', () => {
    const record = { ...VALID_RECORD, deletedAt: '2026-12-07T00:00:00Z' };
    expect(recordSchema.safeParse(record).success).toBe(true);
  });

  it('rejects a missing deletedAt', () => {
    const { deletedAt, ...withoutDeletedAt } = VALID_RECORD;
    expect(deletedAt).toBeNull();
    expect(issuePaths(withoutDeletedAt)).toContain('deletedAt');
  });

  it('rejects deletedAt: undefined', () => {
    expect(issuePaths({ ...VALID_RECORD, deletedAt: undefined })).toContain('deletedAt');
  });

  it('rejects a non-ULID id', () => {
    expect(issuePaths({ ...VALID_RECORD, id: 'not-a-ulid' })).toContain('id');
    expect(issuePaths({ ...VALID_RECORD, id: '01arz3ndektsv4rrffq69g5fav' })).toContain('id');
    expect(issuePaths({ ...VALID_RECORD, id: 42 })).toContain('id');
  });

  it('rejects a schemaVersion other than 1', () => {
    expect(issuePaths({ ...VALID_RECORD, schemaVersion: 2 })).toContain('schemaVersion');
    expect(issuePaths({ ...VALID_RECORD, schemaVersion: 0 })).toContain('schemaVersion');
    expect(issuePaths({ ...VALID_RECORD, schemaVersion: '1' })).toContain('schemaVersion');
  });

  it('rejects a local-offset or date-only timestamp', () => {
    expect(issuePaths({ ...VALID_RECORD, createdAt: '2026-12-06T05:30:00+07:00' })).toContain(
      'createdAt',
    );
    expect(issuePaths({ ...VALID_RECORD, updatedAt: '2026-12-06' })).toContain('updatedAt');
  });

  it('rejects a missing timestamp', () => {
    const { createdAt, ...withoutCreatedAt } = VALID_RECORD;
    expect(createdAt).toBe('2026-12-06T05:30:00.000Z');
    expect(issuePaths(withoutCreatedAt)).toContain('createdAt');
  });

  it('rejects an extra key because the object is strict', () => {
    const result = recordSchema.safeParse({ ...VALID_RECORD, extra: 'nope' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message.length ?? 0).toBeGreaterThan(0);
    }
  });

  it('rejects a non-object input', () => {
    for (const value of [null, undefined, 'record', 42, []]) {
      expect(recordSchema.safeParse(value).success).toBe(false);
    }
  });
});
