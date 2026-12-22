/**
 * F03 — import validation is fail-closed (AC-F03-5, REQ-F03-5, DR-68).
 *
 * Written from the card before reading the implementation. Every rejected blob
 * must raise `ImportValidationError` with `.name === 'ImportValidationError'` and
 * `.issues: readonly string[]` carrying **field paths only** — never record
 * values and never user data — and validation must complete **before any write**.
 *
 * Each case stamps a checksum that matches its own (malformed) body, so the
 * structural rule under test is what rejects, and every case is also checked for
 * "existing data byte-identical afterwards".
 */
import { afterEach, describe, expect, it } from 'vitest';

import {
  ImportValidationError,
  exportAll,
  importAll,
} from '../../../packages/storage/src/file-export';
import {
  ALL_COLLECTIONS,
  asTestRecord,
  captureError,
  createDexieHarnessRegistry,
  EXPORT_SCHEMA_VERSION,
  FIXED_NOW,
  independentCanonicalJson,
  issuesOf,
  makeBlob,
  makeRecord,
  messageOf,
  nameOf,
  SENTINEL,
  seedDb,
  stampBody,
  XSS_PAYLOADS,
} from './f03-fixtures';

const registry = createDexieHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

const SEEDED_ID = 'REC-seeded';
const VALID_COLLECTIONS = makeBlob({ activities: [makeRecord('REC-valid')] }).collections;

function withoutCollection(drop: string): Record<string, unknown> {
  const collections = { ...VALID_COLLECTIONS } as Record<string, unknown>;
  delete collections[drop];

  return collections;
}

function withCollection(name: string, value: unknown): Record<string, unknown> {
  return { ...(VALID_COLLECTIONS as unknown as Record<string, unknown>), [name]: value };
}

function withRecordInActivities(...records: unknown[]): Record<string, unknown> {
  return withCollection('activities', records);
}

interface ValidationCase {
  label: string;
  blob: unknown;
  /** A token `.issues` must mention when the rejection rule is unambiguous. */
  mentions?: string;
}

const VALIDATION_CASES: ValidationCase[] = [
  // --- not an object at all -------------------------------------------------
  { label: 'null input', blob: null },
  { label: 'a plain string (truncated JSON text)', blob: '{"schemaVersion":2,"coll' },
  { label: 'a number', blob: 42 },
  { label: 'a boolean', blob: true },
  { label: 'an array at the top level', blob: [] },

  // --- schemaVersion -------------------------------------------------------
  // `stampBody` recomputes the checksum over the malformed body, so the
  // schemaVersion rule (not an incidental checksum mismatch) is what rejects.
  { label: 'missing schemaVersion', blob: stampBody({ collections: VALID_COLLECTIONS }) },
  {
    label: 'schemaVersion 2.5 (not an integer)',
    blob: stampBody({ schemaVersion: 2.5, collections: VALID_COLLECTIONS }),
    mentions: 'schemaversion',
  },
  {
    label: 'schemaVersion "2" (a string)',
    blob: stampBody({ schemaVersion: '2', collections: VALID_COLLECTIONS }),
    mentions: 'schemaversion',
  },
  {
    label: 'schemaVersion 0',
    blob: stampBody({ schemaVersion: 0, collections: VALID_COLLECTIONS }),
    mentions: 'schemaversion',
  },
  {
    label: 'schemaVersion -1',
    blob: stampBody({ schemaVersion: -1, collections: VALID_COLLECTIONS }),
    mentions: 'schemaversion',
  },
  {
    label: `schemaVersion ${EXPORT_SCHEMA_VERSION + 1} (no forward migration)`,
    blob: stampBody({ schemaVersion: EXPORT_SCHEMA_VERSION + 1, collections: VALID_COLLECTIONS }),
    mentions: 'schemaversion',
  },
  {
    label: 'schemaVersion null',
    blob: stampBody({ schemaVersion: null, collections: VALID_COLLECTIONS }),
    mentions: 'schemaversion',
  },

  // --- checksum ------------------------------------------------------------
  { label: 'missing checksum', blob: { ...makeBlob(), checksum: undefined }, mentions: 'checksum' },
  {
    label: 'checksum without the sha256: prefix',
    blob: { ...makeBlob(), checksum: 'deadbeef' },
    mentions: 'checksum',
  },
  {
    label: 'checksum with non-hex characters',
    blob: { ...makeBlob(), checksum: `sha256:${'z'.repeat(64)}` },
    mentions: 'checksum',
  },
  {
    label: 'checksum with 63 hex characters',
    blob: { ...makeBlob(), checksum: `sha256:${'a'.repeat(63)}` },
    mentions: 'checksum',
  },
  {
    label: 'checksum with 65 hex characters',
    blob: { ...makeBlob(), checksum: `sha256:${'a'.repeat(65)}` },
    mentions: 'checksum',
  },
  {
    label: 'checksum with uppercase hex',
    blob: { ...makeBlob(), checksum: `sha256:${'A'.repeat(64)}` },
    mentions: 'checksum',
  },
  {
    label: 'checksum that does not match the body',
    blob: { ...makeBlob(), checksum: `sha256:${'0'.repeat(64)}` },
    mentions: 'checksum',
  },
  {
    label: 'checksum valid for a body that was tampered with afterwards',
    blob: (() => {
      const blob = makeBlob({ activities: [makeRecord('REC-valid', { note: 'original' })] });
      asTestRecord(blob.collections.activities[0]).note = 'tampered';

      return blob;
    })(),
    mentions: 'checksum',
  },
  { label: 'checksum null', blob: { ...makeBlob(), checksum: null }, mentions: 'checksum' },

  // --- exportedAt ----------------------------------------------------------
  { label: 'missing exportedAt', blob: { ...makeBlob(), exportedAt: undefined } },
  {
    label: 'exportedAt is not an instant',
    blob: { ...makeBlob(), exportedAt: 'not-an-instant' },
    mentions: 'exportedat',
  },
  {
    label: 'exportedAt is a date only',
    blob: { ...makeBlob(), exportedAt: '2026-12-06' },
    mentions: 'exportedat',
  },
  {
    label: 'exportedAt names an impossible calendar day',
    blob: { ...makeBlob(), exportedAt: '2026-02-31T10:00:00Z' },
    mentions: 'exportedat',
  },
  {
    label: 'exportedAt is a number',
    blob: { ...makeBlob(), exportedAt: 1_766_000_000 },
    mentions: 'exportedat',
  },

  // --- collections ---------------------------------------------------------
  {
    label: 'missing collections',
    blob: stampBody({ schemaVersion: 2 }),
    mentions: 'collections',
  },
  {
    label: 'collections is an array',
    blob: stampBody({ schemaVersion: 2, collections: [] }),
    mentions: 'collections',
  },
  {
    label: 'collections is a string',
    blob: stampBody({ schemaVersion: 2, collections: 'collections' }),
    mentions: 'collections',
  },
  {
    label: 'collections is missing the drafts key',
    blob: stampBody({ schemaVersion: 2, collections: withoutCollection('drafts') }),
    mentions: 'drafts',
  },
  {
    label: 'collections carries an unknown extra key',
    blob: stampBody({ schemaVersion: 2, collections: withCollection('unknownTable', []) }),
    mentions: 'unknowntable',
  },
  {
    label: 'a collection value is an object instead of an array',
    blob: stampBody({ schemaVersion: 2, collections: withCollection('activities', {}) }),
    mentions: 'activities',
  },
  {
    label: 'a collection value is null',
    blob: stampBody({ schemaVersion: 2, collections: withCollection('laps', null) }),
    mentions: 'laps',
  },
  {
    label: 'a collection value is a string',
    blob: stampBody({ schemaVersion: 2, collections: withCollection('settings', 'rows') }),
    mentions: 'settings',
  },

  // --- records and the envelope -------------------------------------------
  {
    label: 'a record is null',
    blob: stampBody({ schemaVersion: 2, collections: withRecordInActivities(null) }),
    mentions: 'activities',
  },
  {
    label: 'a record is a string',
    blob: stampBody({ schemaVersion: 2, collections: withRecordInActivities('REC-valid') }),
    mentions: 'activities',
  },
  {
    label: 'a record is an array',
    blob: stampBody({ schemaVersion: 2, collections: withRecordInActivities([]) }),
    mentions: 'activities',
  },
  {
    label: 'a record has an empty id',
    blob: stampBody({ schemaVersion: 2, collections: withRecordInActivities(makeRecord('', {})) }),
    mentions: 'id',
  },
  {
    label: 'a record has no id',
    blob: stampBody({
      schemaVersion: 2,
      collections: withRecordInActivities({ ...makeRecord('REC-valid'), id: undefined }),
    }),
    mentions: 'id',
  },
  {
    label: 'a record has a fractional schemaVersion',
    blob: stampBody({
      schemaVersion: 2,
      collections: withRecordInActivities({ ...makeRecord('REC-valid'), schemaVersion: 1.5 }),
    }),
    mentions: 'schemaversion',
  },
  {
    label: 'a record has schemaVersion 0',
    blob: stampBody({
      schemaVersion: 2,
      collections: withRecordInActivities({ ...makeRecord('REC-valid'), schemaVersion: 0 }),
    }),
    mentions: 'schemaversion',
  },
  {
    label: 'a record has an unparseable createdAt',
    blob: stampBody({
      schemaVersion: 2,
      collections: withRecordInActivities({ ...makeRecord('REC-valid'), createdAt: 'yesterday' }),
    }),
    mentions: 'createdat',
  },
  {
    label: 'a record has no updatedAt',
    blob: stampBody({
      schemaVersion: 2,
      collections: withRecordInActivities({ ...makeRecord('REC-valid'), updatedAt: undefined }),
    }),
    mentions: 'updatedat',
  },
  {
    label: 'a record has an unparseable deletedAt',
    blob: stampBody({
      schemaVersion: 2,
      collections: withRecordInActivities({ ...makeRecord('REC-valid'), deletedAt: 'gone' }),
    }),
    mentions: 'deletedat',
  },
  {
    label: 'a record has deletedAt as a number',
    blob: stampBody({
      schemaVersion: 2,
      collections: withRecordInActivities({ ...makeRecord('REC-valid'), deletedAt: 0 }),
    }),
    mentions: 'deletedat',
  },
  {
    label: 'the same id appears twice in one collection',
    blob: stampBody({
      schemaVersion: 2,
      collections: withRecordInActivities(
        makeRecord(`${SENTINEL}`),
        makeRecord(`${SENTINEL}`, { updatedAt: '2026-12-06T11:00:00Z' }),
      ),
    }),
    mentions: 'id',
  },

  // --- the schemaVersion 1 boundary from the card ---------------------------
  {
    label: 'schemaVersion 1 carrying only the nine base collections',
    blob: stampBody({
      schemaVersion: 1,
      collections: Object.fromEntries(ALL_COLLECTIONS.slice(0, 9).map((name) => [name, []])),
    }),
    mentions: 'drafts',
  },
];

describe('AC-F03-5 — the validation matrix rejects with ImportValidationError', () => {
  for (const testCase of VALIDATION_CASES) {
    it(`rejects ${testCase.label}`, async () => {
      const harness = registry.create();
      await seedDb(harness.db, { activities: [makeRecord(SEEDED_ID)] });
      const before = independentCanonicalJson(await exportAll(harness.db, FIXED_NOW));

      const error = await captureError(() => importAll(harness.db, testCase.blob));

      expect(error, 'the import must reject').toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(ImportValidationError);
      expect(nameOf(error)).toBe('ImportValidationError');

      const issues = issuesOf(error);
      expect(Array.isArray(issues)).toBe(true);
      expect(issues.length).toBeGreaterThan(0);
      for (const issue of issues) {
        expect(typeof issue).toBe('string');
        expect(issue.trim().length).toBeGreaterThan(0);
        expect(issue.length).toBeLessThan(200);
        // Field paths only: no newline, no markup, no record value.
        expect(issue).not.toContain('\n');
        expect(issue).not.toContain('<');
        expect(issue).not.toContain('>');
        expect(issue).not.toContain(SENTINEL);
        expect(issue).not.toContain(SEEDED_ID);
      }

      if (testCase.mentions !== undefined) {
        const joined = issues.join(' ').toLowerCase();
        expect(joined, `issues must name the offending field`).toContain(
          testCase.mentions.toLowerCase(),
        );
      }

      // No write, no partial write: the seeded database is byte-identical.
      expect(independentCanonicalJson(await exportAll(harness.db, FIXED_NOW))).toBe(before);
      expect(await harness.db.table('activities').count()).toBe(1);
      await expect(harness.db.table('activities').get(SEEDED_ID)).resolves.toEqual(
        makeRecord(SEEDED_ID),
      );
    });
  }
});

describe('AC-F03-5 — .issues and the message carry no record values or user data', () => {
  it('reports field paths only for a structurally broken body', async () => {
    const harness = registry.create();
    const payload = 'PAYLOAD-ONLY-IN-DATA-1234';
    const blob = stampBody({
      schemaVersion: 2,
      collections: withRecordInActivities(
        makeRecord('REC-broken', { note: payload }),
        'not-a-record',
      ),
    });

    const error = await captureError(() => importAll(harness.db, blob));

    expect(nameOf(error)).toBe('ImportValidationError');
    expect(issuesOf(error).join(' ')).not.toContain(payload);
    expect(messageOf(error)).not.toContain(payload);
    expect(issuesOf(error).join(' ')).not.toContain('REC-broken');
  });

  it('never leaks an id, a script payload, a control character or a long note', async () => {
    const harness = registry.create();
    const blob = stampBody({
      schemaVersion: 2,
      collections: withRecordInActivities(
        makeRecord(SENTINEL, {
          note: XSS_PAYLOADS[0],
          control: 'note\u0000\u0001 end',
          long: 'x'.repeat(5000),
        }),
        makeRecord(SENTINEL, { note: 'duplicate' }),
      ),
    });

    const error = await captureError(() => importAll(harness.db, blob));
    const reported = `${issuesOf(error).join(' ')} ${messageOf(error)}`;

    expect(nameOf(error)).toBe('ImportValidationError');
    expect(reported).not.toContain(SENTINEL);
    expect(reported).not.toContain('SENTINEL');
    expect(reported).not.toContain('<script>');
    expect(reported).not.toContain('x'.repeat(64));
    expect(reported.includes('\u0000')).toBe(false);
  });

  it('does not leak the data of a valid body whose checksum was changed', async () => {
    const harness = registry.create();
    const blob = makeBlob({ runReviews: [makeRecord(SENTINEL, { note: XSS_PAYLOADS[1] })] });
    const tampered = { ...blob, checksum: `sha256:${'1'.repeat(64)}` };

    const error = await captureError(() => importAll(harness.db, tampered));
    const reported = `${issuesOf(error).join(' ')} ${messageOf(error)}`;

    expect(nameOf(error)).toBe('ImportValidationError');
    expect(reported).not.toContain(SENTINEL);
    expect(reported).not.toContain('<img');
  });
});

describe('AC-F03-5 — validation completes before any write', () => {
  it('writes nothing when only the last collection holds an invalid record', async () => {
    const harness = registry.create();
    const seeded = Object.fromEntries(
      ALL_COLLECTIONS.map((name) => [name, [makeRecord(`REC-${name}`)]]),
    ) as Parameters<typeof seedDb>[1];
    await seedDb(harness.db, seeded);
    const before = independentCanonicalJson(await exportAll(harness.db, FIXED_NOW));

    const collections = {
      ...(makeBlob().collections as unknown as Record<string, unknown>),
      activities: [makeRecord('REC-new-activity')],
      drafts: [{ ...makeRecord('REC-bad-draft'), createdAt: 'not-an-instant' }],
    };
    const error = await captureError(() =>
      importAll(harness.db, stampBody({ schemaVersion: 2, collections })),
    );

    expect(nameOf(error)).toBe('ImportValidationError');
    // The otherwise-valid `activities` record must not have been written.
    await expect(harness.db.table('activities').get('REC-new-activity')).resolves.toBeUndefined();
    expect(independentCanonicalJson(await exportAll(harness.db, FIXED_NOW))).toBe(before);
    for (const name of ALL_COLLECTIONS) {
      expect(await harness.db.table(name).count(), `${name} must keep one row`).toBe(1);
    }
  });

  it('accepts the equivalent valid body (the rejection above is the bad record only)', async () => {
    const harness = registry.create();
    const blob = makeBlob({
      activities: [makeRecord('REC-new-activity')],
      drafts: [makeRecord('REC-good-draft')],
    });

    await expect(importAll(harness.db, blob)).resolves.toEqual({
      added: 2,
      updated: 0,
      deleted: 0,
      skipped: 0,
    });
  });
});
