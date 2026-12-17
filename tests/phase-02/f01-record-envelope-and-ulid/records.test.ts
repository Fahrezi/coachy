/**
 * F01 — Record envelope acceptance tests (REQ-F01-2, AC-F01-9, AC-F01-12, DR-23).
 *
 * `recordBaseShape` is exercised the way every later record schema will use
 * it: inside `z.strictObject(...)`. Covers the accept path, every rejection
 * vector in AC-F01-9, the readable-error contract (issue.path names the field
 * and the message is non-empty) and the DR-23 export surface.
 *
 * `zod` is imported through the single workspace copy (`packages/shared`) via
 * the QA vitest alias — no new dependency (DR-14).
 */
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import * as recordsModule from '../../../packages/shared/src/records';
import { RECORD_SCHEMA_VERSION, recordBaseShape } from '../../../packages/shared/src/records';

import { canonicalUlid } from './helpers';

const recordSchema = z.strictObject(recordBaseShape);

const VALID_RECORD = {
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
  schemaVersion: 1,
  createdAt: '2026-12-06T05:30:00.000Z',
  updatedAt: '2026-12-06T05:31:00.000Z',
  deletedAt: null,
};

function rejectWithPath(input: unknown, field: string): void {
  const result = recordSchema.safeParse(input);
  expect(result.success, `expected rejection for ${JSON.stringify(input)}`).toBe(false);
  if (result.success) return;
  expect(result.error.issues.length).toBeGreaterThan(0);
  const paths = result.error.issues.map((issue) => issue.path.map(String));
  expect(
    paths.some((path) => path.includes(field)),
    `issue.path ${JSON.stringify(paths)} must name "${field}"`,
  ).toBe(true);
  for (const issue of result.error.issues) {
    expect(issue.message.trim().length, `message for ${field}`).toBeGreaterThan(0);
  }
}

describe('REQ-F01-2 / DR-23 — module surface', () => {
  it('exports RECORD_SCHEMA_VERSION = 1', () => {
    expect(RECORD_SCHEMA_VERSION).toBe(1);
  });

  it('exports only RECORD_SCHEMA_VERSION and recordBaseShape (DR-23: no recordBaseFields)', () => {
    expect(Object.keys(recordsModule).sort()).toEqual(['RECORD_SCHEMA_VERSION', 'recordBaseShape']);
    expect('recordBaseFields' in recordsModule).toBe(false);
  });

  it('recordBaseShape carries exactly the five envelope fields', () => {
    expect(Object.keys(recordBaseShape).sort()).toEqual([
      'createdAt',
      'deletedAt',
      'id',
      'schemaVersion',
      'updatedAt',
    ]);
  });

  it('builds a strict object that rejects unknown keys', () => {
    const result = recordSchema.safeParse({ ...VALID_RECORD, unexpected: true });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.length).toBeGreaterThan(0);
      expect(result.error.issues[0]?.message.trim().length ?? 0).toBeGreaterThan(0);
    }
  });
});

describe('AC-F01-9 — valid envelope records are accepted', () => {
  it('accepts a live record with deletedAt: null', () => {
    const parsed = recordSchema.safeParse(VALID_RECORD);
    expect(parsed.success).toBe(true);
    expect(parsed.data).toEqual(VALID_RECORD);
  });

  it('accepts a tombstone with a UTC ISO deletedAt', () => {
    const tombstone = { ...VALID_RECORD, deletedAt: '2026-12-07T00:00:00Z' };
    const parsed = recordSchema.safeParse(tombstone);
    expect(parsed.success).toBe(true);
    expect(parsed.data).toEqual(tombstone);
  });

  it('accepts every generated ULID and ISO instant shape in the envelope (200 seeded cases)', () => {
    for (let index = 0; index < 200; index += 1) {
      const record = {
        id: canonicalUlid(1_700_000_000_000 + index, index + 1),
        schemaVersion: 1,
        createdAt: new Date(Date.UTC(2026, 0, 1) + index * 1000).toISOString(),
        updatedAt: new Date(Date.UTC(2026, 0, 2) + index * 1000).toISOString(),
        deletedAt: index % 3 === 0 ? null : new Date(Date.UTC(2026, 0, 3) + index).toISOString(),
      };
      const parsed = recordSchema.safeParse(record);
      expect(parsed.success, JSON.stringify(record)).toBe(true);
    }
  });
});

describe('AC-F01-9 — envelope rejection vectors', () => {
  it('rejects a missing deletedAt (path: deletedAt)', () => {
    const { deletedAt: _omitted, ...withoutDeletedAt } = VALID_RECORD;
    void _omitted;
    rejectWithPath(withoutDeletedAt, 'deletedAt');
  });

  it('rejects deletedAt: undefined (required and nullable, not optional)', () => {
    rejectWithPath({ ...VALID_RECORD, deletedAt: undefined }, 'deletedAt');
    expect(recordBaseShape.deletedAt.safeParse(undefined).success).toBe(false);
    expect(recordBaseShape.deletedAt.safeParse(null).success).toBe(true);
  });

  it('rejects deletedAt: "" and deletedAt: 0', () => {
    rejectWithPath({ ...VALID_RECORD, deletedAt: '' }, 'deletedAt');
    rejectWithPath({ ...VALID_RECORD, deletedAt: 0 }, 'deletedAt');
  });

  it('rejects a non-ULID id (lowercase, 25 chars, empty, UUID)', () => {
    for (const id of [
      '01arz3ndektsv4rrffq69g5fav',
      '01ARZ3NDEKTSV4RRFFQ69G5FA',
      '01ARZ3NDEKTSV4RRFFQ69G5FAVA',
      '',
      '018f5b4c-8f8f-7b3a-9c3e-6a1b2c3d4e5f',
      '8ZZZZZZZZZZZZZZZZZZZZZZZZZ',
    ]) {
      rejectWithPath({ ...VALID_RECORD, id }, 'id');
    }
  });

  it('rejects schemaVersion 0, 2 and the string "1"', () => {
    for (const schemaVersion of [0, 2, '1', null]) {
      rejectWithPath({ ...VALID_RECORD, schemaVersion }, 'schemaVersion');
    }
  });

  it('rejects a local-offset createdAt and a date-only updatedAt', () => {
    rejectWithPath({ ...VALID_RECORD, createdAt: '2026-12-06T05:30:00+07:00' }, 'createdAt');
    rejectWithPath({ ...VALID_RECORD, createdAt: '2026-12-06T05:30:00' }, 'createdAt');
    rejectWithPath({ ...VALID_RECORD, createdAt: '2026-12-06' }, 'createdAt');
    rejectWithPath({ ...VALID_RECORD, updatedAt: '2026-12-06' }, 'updatedAt');
    rejectWithPath({ ...VALID_RECORD, updatedAt: 'not-a-date' }, 'updatedAt');
  });

  it('rejects a missing id, createdAt or updatedAt', () => {
    for (const field of ['id', 'createdAt', 'updatedAt', 'schemaVersion'] as const) {
      const copy: Record<string, unknown> = { ...VALID_RECORD };
      delete copy[field];
      rejectWithPath(copy, field);
    }
  });

  it('rejects any extra key at the top level (strict object)', () => {
    // zod reports `unrecognized_keys` on the object itself (empty path at the
    // top level), so this vector pins the rejection plus a readable message;
    // the nested path form is pinned in the AC-F01-12 block below.
    const result = recordSchema.safeParse({ ...VALID_RECORD, extra: 'nope' });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues.length).toBeGreaterThan(0);
    expect(result.error.issues[0]?.message.trim().length ?? 0).toBeGreaterThan(0);

    const nested = z.strictObject({ record: recordSchema }).safeParse({
      record: { ...VALID_RECORD, extra: 'nope' },
    });
    expect(nested.success).toBe(false);
    if (nested.success) return;
    expect(nested.error.issues[0]?.path.map(String)).toEqual(['record']);
    expect(nested.error.issues[0]?.message.trim().length ?? 0).toBeGreaterThan(0);
  });

  it('rejects non-object inputs', () => {
    for (const input of [null, undefined, 'record', 42, [], [{ ...VALID_RECORD }], true]) {
      const result = recordSchema.safeParse(input);
      expect(result.success, JSON.stringify(input)).toBe(false);
    }
  });

  it('rejects an empty object with a readable issue for every missing field', () => {
    const result = recordSchema.safeParse({});
    expect(result.success).toBe(false);
    if (result.success) return;
    const paths = result.error.issues.map((issue) => issue.path.map(String)).flat();
    for (const field of ['id', 'schemaVersion', 'createdAt', 'updatedAt', 'deletedAt']) {
      expect(paths, `missing-field path ${field}`).toContain(field);
    }
    for (const issue of result.error.issues) {
      expect(issue.message.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('AC-F01-12 — readable error paths for a nested envelope field', () => {
  it('reports the field path when the envelope is nested inside a larger strict object', () => {
    const wrapped = z.strictObject({ record: z.strictObject(recordBaseShape), label: z.string() });
    const result = wrapped.safeParse({
      record: { ...VALID_RECORD, id: 'not-a-ulid' },
      label: 'x',
    });
    expect(result.success).toBe(false);
    if (result.success) return;
    const issue = result.error.issues[0];
    expect(issue?.path.map(String)).toEqual(['record', 'id']);
    expect(issue?.message.trim().length ?? 0).toBeGreaterThan(0);
  });
});
