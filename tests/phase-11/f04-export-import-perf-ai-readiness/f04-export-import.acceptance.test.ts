/**
 * Phase 11 F04 — export/import keeps every review field (AC-F04-1; REQ-F04-2; DR-133 B6).
 *
 * Over a real `LocalAdapter` on `fake-indexeddb` seeded with the F01 12-week demo dataset plus
 * one `drafts` record and one `weeklyReview` per week: `exportAll(db, now)` → `importAll` into a
 * fresh empty database. Every one of the fourteen collections must be deep-equal field by field
 * (no key dropped, no value coerced), the checksum must recompute identically on the re-export,
 * the collection counts must follow `COLLECTION_NAMES` order, corrupt imports must leave the
 * database unchanged, and the merge semantics on id conflicts must be unchanged.
 */
import { createHash } from 'node:crypto';

import { afterEach, describe, expect, it } from 'vitest';

import { demoDatasetCounts, type DemoData } from '@coach/shared';
import {
  COLLECTION_NAMES,
  ImportValidationError,
  canonicalExportJson,
  checksumOf,
  exportAll,
  importAll,
  type CollectionName,
  type ExportBlob,
  type SyncableRecord,
} from '@coach/storage';

import { draftTargetKey, reviewDraftSchema } from '../../../apps/web/src/reviews/draft';

import {
  DEMO_NOW,
  DEMO_WEEKS,
  HOSTILE_NOTE,
  LATER_NOW,
  REVIEW_FIELD_MATRIX,
  XSS_IMG,
  XSS_PAYLOAD,
  createLocalHarness,
  deepEqualMismatches,
  demoCollectionRecords,
  demoData104,
  demoData12,
  demoJsonBytes,
  fixtureUlid,
  fullFieldReviewRecords,
  makeDemoDraft,
  openDexie,
  presentFieldPaths,
  readDexie,
  roundTrip,
  seedAdapter,
  sortById,
  totalRecords,
  valuesAtPath,
  type LocalHarness,
} from './f04-fixtures';

const cleanups: (() => Promise<void>)[] = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) {
    await cleanup();
  }
});

function defer(cleanup: () => Promise<void>): void {
  cleanups.push(cleanup);
}

/** Recursively sort object keys (arrays keep order) — the independent canonical form. */
function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => canonicalize(entry));
  }
  if (value !== null && typeof value === 'object') {
    const source = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(source).sort()) {
      sorted[key] = canonicalize(source[key]);
    }
    return sorted;
  }
  return value;
}

/** Independent `sha256:` checksum over the canonical `{ schemaVersion, collections }` JSON. */
function independentChecksum(blob: Pick<ExportBlob, 'schemaVersion' | 'collections'>): string {
  const json = JSON.stringify(
    canonicalize({ schemaVersion: blob.schemaVersion, collections: blob.collections }),
  );
  return `sha256:${createHash('sha256').update(json, 'utf8').digest('hex')}`;
}

/** Seed a fresh LocalAdapter, close it, export via `exportAll` on a Dexie handle. */
async function exportFrom(
  collections: Record<CollectionName, SyncableRecord[]>,
  mutate?: (adapter: NonNullable<LocalHarness['adapter']>) => Promise<void>,
): Promise<ExportBlob> {
  const harness = createLocalHarness('f04-export-src');
  defer(harness.close);
  await seedAdapter(harness.adapter, collections);
  if (mutate !== undefined) {
    await mutate(harness.adapter);
  }
  await harness.adapter.close();
  const db = openDexie(harness.name, harness.factory);
  const blob = await exportAll(db as unknown as Parameters<typeof exportAll>[0], DEMO_NOW);
  db.close();
  return blob;
}

/** Every object key path of a JSON value. */
function allKeys(value: unknown, out: Set<string>): void {
  if (Array.isArray(value)) {
    for (const entry of value) allKeys(entry, out);
    return;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      out.add(key);
      allKeys(nested, out);
    }
  }
}

/* -------------------------------------------------------------------------- */
/* AC-F04-1 — the round trip                                                  */
/* -------------------------------------------------------------------------- */

describe('AC-F04-1 — export → fresh DB → import keeps every collection deep-equal', () => {
  it('round-trips the 12-week demo dataset plus one draft across all 14 collections', async () => {
    const data = demoData12();
    const draft = makeDemoDraft(data);
    const records = demoCollectionRecords(data, draft);
    const expectedTotal = totalRecords(records);
    expect(expectedTotal).toBe(229);

    const rt = await roundTrip(records);
    defer(rt.dispose);

    expect(Object.keys(rt.exported.collections)).toStrictEqual([...COLLECTION_NAMES]);
    expect(rt.exported.schemaVersion).toBe(2);
    expect(rt.exported.exportedAt).toBe(DEMO_NOW);
    expect(rt.reExported.exportedAt).toBe(LATER_NOW);
    expect(rt.imported).toStrictEqual({
      added: expectedTotal,
      updated: 0,
      deleted: 0,
      skipped: 0,
    });

    // Every collection — the five review collections and every base collection — strictly equal,
    // with key sets, types and values checked (no key dropped, no value coerced).
    expect(deepEqualMismatches(rt.exported.collections, rt.reExported.collections)).toStrictEqual(
      [],
    );
    for (const name of COLLECTION_NAMES) {
      expect(
        deepEqualMismatches(rt.exported.collections[name], rt.reExported.collections[name]),
        name,
      ).toStrictEqual([]);
      expect(
        deepEqualMismatches(rt.exported.collections[name], rt.targetRows[name]),
        `db ${name}`,
      ).toStrictEqual([]);
      expect(
        deepEqualMismatches(rt.sourceRows[name], rt.exported.collections[name]),
        `src ${name}`,
      ).toStrictEqual([]);
    }
    expect(canonicalExportJson(rt.reExported)).toBe(canonicalExportJson(rt.exported));
  });

  it('preserves every review field the card names on the demo records', async () => {
    const data = demoData12();
    const records = demoCollectionRecords(data, makeDemoDraft(data));
    const rt = await roundTrip(records);
    defer(rt.dispose);

    // Fields the 12-week generator carries: runReviews (all 18), followUps (4), weeklyReviews
    // (7), strengthReviews (18 of 26 — the generator emits no strength pain/note/skip/joint
    // discomfort) and drafts (16 of 27 for a half-filled run draft).
    const expectedDemoCoverage: Record<string, readonly string[]> = {
      runReviews: REVIEW_FIELD_MATRIX.runReviews ?? [],
      followUps: REVIEW_FIELD_MATRIX.followUps ?? [],
      weeklyReviews: REVIEW_FIELD_MATRIX.weeklyReviews ?? [],
    };

    for (const [collection, paths] of Object.entries(REVIEW_FIELD_MATRIX)) {
      const exportedRows = rt.exported.collections[collection as CollectionName] ?? [];
      const reExportedRows = rt.reExported.collections[collection as CollectionName] ?? [];
      const coverage = presentFieldPaths(exportedRows, paths);
      const mustBePresent = expectedDemoCoverage[collection];
      if (mustBePresent !== undefined) {
        expect(coverage.absent, `${collection} demo coverage`).toStrictEqual([]);
      }
      expect(
        coverage.present.length,
        `${collection} has review fields on the demo data`,
      ).toBeGreaterThan(0);
      for (const path of coverage.present) {
        const exportedValues = valuesAtPath(exportedRows, path);
        const importedValues = valuesAtPath(reExportedRows, path);
        expect(exportedValues.length, `${collection}.${path} exported count`).toBeGreaterThan(0);
        expect(
          deepEqualMismatches(exportedValues, importedValues),
          `${collection}.${path}`,
        ).toStrictEqual([]);
      }
    }

    // The review-spec named values are present in the demo dataset on the exported side.
    const runRows = rt.exported.collections.runReviews ?? [];
    for (const path of [
      'feltStrength',
      'rpe',
      'legSoreness',
      'tank',
      'note',
      'lateByHours',
      'pain[].area',
      'pain[].side',
      'pain[].severity',
      'pain[].effect',
      'challenges',
    ]) {
      expect(valuesAtPath(runRows, path).length, `runReviews.${path}`).toBeGreaterThan(0);
    }
    const strengthRows = rt.exported.collections.strengthReviews ?? [];
    for (const path of [
      'exercises[].sets[].weightKg',
      'exercises[].sets[].reps',
      'exercises[].repsInReserve',
      'exercises[].extraSetsPossible',
      'exercises[].form',
    ]) {
      expect(valuesAtPath(strengthRows, path).length, `strengthReviews.${path}`).toBeGreaterThan(0);
    }
    expect(
      valuesAtPath(rt.exported.collections.followUps ?? [], 'legSoreness').length,
    ).toBeGreaterThan(0);
    expect(valuesAtPath(rt.exported.collections.weeklyReviews ?? [], 'energy').length).toBe(12);
    expect(valuesAtPath(rt.exported.collections.drafts ?? [], 'form.rpe').length).toBe(1);
  });

  it('recomputes the same checksum on the re-export and matches an independent recomputation', async () => {
    const data = demoData12();
    const rt = await roundTrip(demoCollectionRecords(data, makeDemoDraft(data)));
    defer(rt.dispose);

    expect(rt.exported.checksum).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(rt.exported.checksum).toBe(independentChecksum(rt.exported));
    expect(rt.exported.checksum).toBe(await checksumOf(rt.exported));
    expect(rt.reExported.checksum).toBe(rt.exported.checksum);
    expect(rt.reExported.checksum).toBe(independentChecksum(rt.reExported));
    expect(rt.exported.exportedAt).not.toBe(rt.reExported.exportedAt);
    expect(canonicalExportJson(rt.reExported)).toBe(canonicalExportJson(rt.exported));
  });

  it('reports collection counts in COLLECTION_NAMES order with one weekly review per week', async () => {
    const data = demoData12();
    const draft = makeDemoDraft(data);
    const records = demoCollectionRecords(data, draft);
    const exportedCounts = Object.fromEntries(
      COLLECTION_NAMES.map((name) => [name, records[name]?.length ?? 0]),
    );
    const generatorCounts = demoDatasetCounts(data);

    expect(exportedCounts).toStrictEqual({
      profile: 2,
      plans: 1,
      activities: generatorCounts.activities,
      laps: generatorCounts.laps,
      strength: generatorCounts.strengthSessions,
      advice: 0,
      adjustments: 0,
      settings: 1,
      syncQueue: 0,
      runReviews: generatorCounts.runReviews,
      strengthReviews: generatorCounts.strengthReviews,
      followUps: generatorCounts.followUps,
      weeklyReviews: generatorCounts.weeklyReviews,
      drafts: 1,
    });
    // One weeklyReview per week of the 12-week dataset, week numbers 1..12, no duplicates.
    const weekNos = records.weeklyReviews.map(
      (row) => (row as unknown as { weekNo: number }).weekNo,
    );
    expect(weekNos).toStrictEqual(Array.from({ length: DEMO_WEEKS }, (_, i) => i + 1));
    expect(exportedCounts.weeklyReviews).toBe(DEMO_WEEKS);
    expect(exportedCounts.drafts).toBe(1);
    expect(exportedCounts.profile).toBe(2);
    expect(exportedCounts.plans).toBe(1);
    expect(exportedCounts.settings).toBe(1);
    expect(exportedCounts.advice).toBe(0);
    expect(exportedCounts.adjustments).toBe(0);
    expect(exportedCounts.syncQueue).toBe(0);

    const rt = await roundTrip(records);
    defer(rt.dispose);
    expect(Object.keys(rt.reExported.collections)).toStrictEqual([...COLLECTION_NAMES]);
    expect(
      COLLECTION_NAMES.map((name) => rt.reExported.collections[name]?.length ?? 0),
    ).toStrictEqual(COLLECTION_NAMES.map((name) => exportedCounts[name]));
  });
});

/* -------------------------------------------------------------------------- */
/* Invalid input — corrupt import leaves the database unchanged               */
/* -------------------------------------------------------------------------- */

describe('AC-F04-1 — corrupt imports are rejected before any write', () => {
  it('leaves the imported demo database unchanged for every malformed blob', async () => {
    const data = demoData12();
    const records = demoCollectionRecords(data, makeDemoDraft(data));
    const rt = await roundTrip(records);
    defer(rt.dispose);

    const before = await readDexie(rt.targetDb);
    expect(deepEqualMismatches(before, rt.exported.collections)).toStrictEqual([]);

    const missingCollection = { ...rt.exported.collections };
    delete (missingCollection as Record<string, unknown>).drafts;

    const cases: readonly { label: string; blob: unknown; issue: string }[] = [
      {
        label: 'wrong checksum',
        blob: { ...rt.exported, checksum: `sha256:${'0'.repeat(64)}` },
        issue: 'checksum',
      },
      {
        label: 'unknown collection',
        blob: {
          ...rt.exported,
          collections: { ...rt.exported.collections, unknownCollection: [] },
        },
        issue: 'collections.unknownCollection',
      },
      {
        label: 'non-array collection rows',
        blob: {
          ...rt.exported,
          collections: { ...rt.exported.collections, plans: 'not-an-array' },
        },
        issue: 'collections.plans',
      },
      {
        label: 'missing collection key',
        blob: { ...rt.exported, collections: missingCollection },
        issue: 'collections.drafts',
      },
      { label: 'not an object (null)', blob: null, issue: 'blob' },
      { label: 'not an object (string)', blob: 'corrupt export', issue: 'blob' },
      {
        label: 'exportedAt not an instant',
        blob: { ...rt.exported, exportedAt: 'not-a-date' },
        issue: 'exportedAt',
      },
    ];

    for (const testCase of cases) {
      const error = await importAll(
        rt.targetDb as unknown as Parameters<typeof importAll>[0],
        testCase.blob,
      ).then(
        () => null,
        (caught: unknown) => caught,
      );
      expect(error, `${testCase.label} must be rejected`).toBeInstanceOf(ImportValidationError);
      const validation = error as ImportValidationError;
      expect(validation.name).toBe('ImportValidationError');
      expect(validation.issues, testCase.label).toContain(testCase.issue);
      expect(
        await readDexie(rt.targetDb),
        `${testCase.label} leaves the DB unchanged`,
      ).toStrictEqual(before);
      expect(
        deepEqualMismatches(await readDexie(rt.targetDb), before),
        `${testCase.label} deep-equal snapshot`,
      ).toStrictEqual([]);
    }
  });
});

/* -------------------------------------------------------------------------- */
/* Boundaries                                                                 */
/* -------------------------------------------------------------------------- */

describe('AC-F04-1 — boundary datasets round-trip', () => {
  it('imports an empty export into a fresh database with every collection empty', async () => {
    const empty = {} as Record<CollectionName, SyncableRecord[]>;
    for (const name of COLLECTION_NAMES) empty[name] = [];

    const rt = await roundTrip(empty);
    defer(rt.dispose);

    expect(totalRecords(rt.exported.collections)).toBe(0);
    expect(rt.imported).toStrictEqual({ added: 0, updated: 0, deleted: 0, skipped: 0 });
    expect(rt.reExported.checksum).toBe(rt.exported.checksum);
    for (const name of COLLECTION_NAMES) {
      expect(rt.reExported.collections[name], name).toStrictEqual([]);
    }
  });

  it('round-trips a single run review record with every review field deep-equal', async () => {
    const full = fullFieldReviewRecords();
    const records = {} as Record<CollectionName, SyncableRecord[]>;
    for (const name of COLLECTION_NAMES) records[name] = [];
    records.runReviews = full.runReviews ?? [];

    const rt = await roundTrip(records);
    defer(rt.dispose);

    expect(rt.imported).toStrictEqual({ added: 1, updated: 0, deleted: 0, skipped: 0 });
    expect(deepEqualMismatches(rt.exported.collections, rt.reExported.collections)).toStrictEqual(
      [],
    );
    const exportedReview = (rt.exported.collections.runReviews ?? [])[0] as Record<string, unknown>;
    const importedReview = (rt.reExported.collections.runReviews ?? [])[0] as Record<
      string,
      unknown
    >;
    expect(deepEqualMismatches(exportedReview, importedReview)).toStrictEqual([]);
    expect(importedReview['feltStrength']).toBe(2);
    expect(importedReview['rpe']).toBe(8);
    expect(importedReview['note']).toBe(`Hostile ${HOSTILE_NOTE}`);
    expect(importedReview['pain']).toStrictEqual(exportedReview['pain']);
  });

  it('round-trips every review field across all five review collections with no key dropped', async () => {
    const full = fullFieldReviewRecords();
    const rt = await roundTrip(full);
    defer(rt.dispose);

    expect(rt.imported.added).toBe(5);
    expect(deepEqualMismatches(rt.exported.collections, rt.reExported.collections)).toStrictEqual(
      [],
    );

    for (const [collection, paths] of Object.entries(REVIEW_FIELD_MATRIX)) {
      const exportedRows = rt.exported.collections[collection as CollectionName] ?? [];
      const importedRows = rt.reExported.collections[collection as CollectionName] ?? [];
      const coverage = presentFieldPaths(exportedRows, paths);
      expect(coverage.absent, `${collection} full-field coverage`).toStrictEqual([]);
      for (const path of paths) {
        expect(
          deepEqualMismatches(valuesAtPath(exportedRows, path), valuesAtPath(importedRows, path)),
          `${collection}.${path}`,
        ).toStrictEqual([]);
      }
    }
  });

  it('round-trips the largest dataset (104 weeks) deep-equal with checksum stable', async () => {
    const data = demoData104();
    const draft = makeDemoDraft(data);
    const records = demoCollectionRecords(data, draft);
    const expectedTotal =
      demoDatasetCounts(data).activities +
      demoDatasetCounts(data).laps +
      demoDatasetCounts(data).strengthSessions +
      demoDatasetCounts(data).runReviews +
      demoDatasetCounts(data).strengthReviews +
      demoDatasetCounts(data).followUps +
      demoDatasetCounts(data).weeklyReviews +
      2 +
      1 +
      1 +
      1;
    expect(expectedTotal).toBe(2078);
    expect(demoJsonBytes(data)).toBe(1_815_134);

    const rt = await roundTrip(records);
    defer(rt.dispose);

    expect(rt.imported).toStrictEqual({
      added: expectedTotal,
      updated: 0,
      deleted: 0,
      skipped: 0,
    });
    expect(rt.reExported.checksum).toBe(rt.exported.checksum);
    expect(deepEqualMismatches(rt.exported.collections, rt.reExported.collections)).toStrictEqual(
      [],
    );
    expect((rt.reExported.collections.weeklyReviews ?? []).length).toBe(104);
    expect((rt.reExported.collections.runReviews ?? []).length).toBe(206);
    expect((rt.reExported.collections.strengthReviews ?? []).length).toBe(312);
  }, 120_000);
});

/* -------------------------------------------------------------------------- */
/* Failure mode — merge semantics on id conflicts                             */
/* -------------------------------------------------------------------------- */

describe('AC-F04-1 — import into a non-empty database keeps the merge semantics', () => {
  it('counts added/updated/deleted/skipped and writes only the newer incoming records', async () => {
    const data = demoData12();
    const baseRecords = demoCollectionRecords(data, makeDemoDraft(data));
    const baseTotal = totalRecords(baseRecords);

    const firstBlob = await exportFrom(baseRecords);
    const target = createLocalHarness('f04-merge-dst');
    const targetDb = openDexie(target.name, target.factory);
    defer(async () => {
      try {
        targetDb.close();
      } catch {
        // teardown only
      }
      await target.close();
    });
    const firstImport = await importAll(
      targetDb as unknown as Parameters<typeof importAll>[0],
      firstBlob,
    );
    expect(firstImport.added).toBe(baseTotal);

    // Second source: older dataset with two id conflicts (one later updated live review, one
    // later tombstoned activity) plus one new draft id.
    const baseReview = baseRecords.runReviews[0] as Record<string, unknown>;
    const baseActivity = baseRecords.activities[0] as Record<string, unknown>;
    const updatedReview: SyncableRecord = {
      ...(baseReview as SyncableRecord),
      note: 'Updated note after conflict',
      updatedAt: LATER_NOW,
    } as SyncableRecord;
    const tombstonedActivity: SyncableRecord = {
      ...(baseActivity as SyncableRecord),
      deletedAt: LATER_NOW,
      updatedAt: LATER_NOW,
    } as SyncableRecord;
    const baseDraft = baseRecords.drafts[0] as Record<string, unknown>;
    const newDraft = reviewDraftSchema.parse({
      ...baseDraft,
      id: fixtureUlid(LATER_NOW, 9),
      createdAt: LATER_NOW,
      updatedAt: LATER_NOW,
      targetKey: draftTargetKey('run', null),
      form: { rpe: 5 },
    });

    const secondBlob = await exportFrom(baseRecords, async (adapter) => {
      await adapter.write('runReviews', updatedReview);
      await adapter.write('activities', tombstonedActivity);
      await adapter.write('drafts', newDraft as unknown as SyncableRecord);
    });
    const secondTotal = totalRecords(secondBlob.collections);
    expect(secondTotal).toBe(baseTotal + 1);

    const secondImport = await importAll(
      targetDb as unknown as Parameters<typeof importAll>[0],
      secondBlob,
    );
    expect(secondImport).toStrictEqual({
      added: 1,
      updated: 1,
      deleted: 1,
      skipped: baseTotal - 2,
    });
    expect(
      secondImport.added + secondImport.updated + secondImport.deleted + secondImport.skipped,
    ).toBe(secondTotal);

    const finalRows = await readDexie(targetDb);
    const reviewRow = (finalRows.runReviews ?? []).find((row) => row.id === updatedReview.id);
    expect((reviewRow as unknown as { note?: string }).note).toBe('Updated note after conflict');
    expect(reviewRow?.updatedAt).toBe(LATER_NOW);
    const activityRow = (finalRows.activities ?? []).find(
      (row) => row.id === tombstonedActivity.id,
    );
    expect(activityRow?.deletedAt).toBe(LATER_NOW);
    const draftRow = (finalRows.drafts ?? []).find((row) => row.id === newDraft.id);
    expect(draftRow).toBeDefined();
    expect((finalRows.drafts ?? []).length).toBe(2);
    // Unmodified rows keep their original values byte-equal.
    expect(
      deepEqualMismatches(
        sortById(finalRows.runReviews ?? []).filter((row) => row.id !== updatedReview.id),
        sortById(baseRecords.runReviews).filter((row) => row.id !== updatedReview.id),
      ),
    ).toStrictEqual([]);
  });
});

/* -------------------------------------------------------------------------- */
/* Security / XSS and privacy invariants                                      */
/* -------------------------------------------------------------------------- */

describe('AC-F04-1 — hostile notes survive as data; privacy invariants hold', () => {
  it('keeps a hostile note string verbatim through the round trip as inert data', async () => {
    const data = demoData12();
    const hostile: DemoData = {
      ...data,
      activities: data.activities.map((activity, index) =>
        index === 0 ? { ...activity, note: HOSTILE_NOTE } : activity,
      ),
      runReviews: data.runReviews.map((review, index) =>
        index === 0 ? { ...review, note: HOSTILE_NOTE } : review,
      ),
    };
    const records = demoCollectionRecords(hostile, makeDemoDraft(hostile));
    const hostileActivityId = (hostile.activities[0] as { id: string }).id;
    const hostileReviewId = (hostile.runReviews[0] as { id: string }).id;

    const rt = await roundTrip(records);
    defer(rt.dispose);

    const exportedActivity = (rt.exported.collections.activities ?? []).find(
      (row) => row.id === hostileActivityId,
    ) as unknown as { note?: string };
    const importedActivity = (rt.reExported.collections.activities ?? []).find(
      (row) => row.id === hostileActivityId,
    ) as unknown as { note?: string };
    expect(exportedActivity.note).toBe(HOSTILE_NOTE);
    expect(importedActivity.note).toBe(HOSTILE_NOTE);
    expect(importedActivity.note).toContain(XSS_IMG);
    expect(importedActivity.note).toContain(XSS_PAYLOAD);

    const importedReview = (rt.reExported.collections.runReviews ?? []).find(
      (row) => row.id === hostileReviewId,
    ) as unknown as { note?: string };
    expect(importedReview.note).toBe(HOSTILE_NOTE);
    expect(deepEqualMismatches(rt.exported.collections, rt.reExported.collections)).toStrictEqual(
      [],
    );
  });

  it('exports only local records: no identifier, token, external URL or extra collection', async () => {
    const data = demoData12();
    const rt = await roundTrip(demoCollectionRecords(data, makeDemoDraft(data)));
    defer(rt.dispose);

    expect(Object.keys(rt.exported.collections)).toStrictEqual([...COLLECTION_NAMES]);
    expect(rt.exported.collections.syncQueue).toStrictEqual([]);

    const json = JSON.stringify(rt.exported.collections);
    expect(json).not.toMatch(/https?:\/\/|www\.[a-z0-9-]+\./i);
    expect(json).not.toMatch(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    expect(json).not.toMatch(
      /\b(?:Bearer|Authorization|token|api[_-]?key|secret|password|gateway)\b/i,
    );

    const keys = new Set<string>();
    allKeys(rt.exported.collections, keys);
    const sensitive = [
      'accessToken',
      'refreshToken',
      'apiKey',
      'api_key',
      'token',
      'secret',
      'password',
      'email',
      'userId',
      'accountId',
      'deviceId',
      'driveFileId',
      'gatewayUrl',
    ];
    for (const key of sensitive) {
      expect(keys.has(key), `export must carry no ${key} field`).toBe(false);
    }

    // The demo settings carry the disabled AI placeholder only: no provider, no model, no
    // credential, no enabled AI path (AI-readiness "no AI settings in M1").
    const settingsRow = (rt.exported.collections.settings ?? [])[0] as unknown as {
      ai?: Record<string, unknown>;
      timezone?: string;
      units?: string;
    };
    expect(settingsRow.timezone).toBe('Asia/Jakarta');
    expect(settingsRow.units).toBe('metric');
    expect(settingsRow.ai).toStrictEqual({ enabled: false, monthlyCallBudget: 20 });
    expect(Object.keys(settingsRow.ai ?? {}).sort()).toStrictEqual([
      'enabled',
      'monthlyCallBudget',
    ]);
  });
});
