/**
 * Phase 11 F04 — fixtures, harnesses and oracles for the M1 acceptance B suites
 * (export/import, 2-year render budget, AI-readiness checklist; DR-133, DR-135, DR-136).
 *
 * Every demo record comes from `generateDemoData({ seed: DEMO_SEED, startDate, weeks })` through
 * the `@coach/shared` barrel: the 12-week review dataset for export/import and the AI-readiness
 * checks, the 104-week dataset for the render budget. There is no parallel hand-written demo
 * fixture. Storage runs on a real `LocalAdapter` over a fresh `fake-indexeddb` `IDBFactory` (the
 * same dependencies `packages/storage` owns, DR-65) and `exportAll`/`importAll` are driven on a
 * plain Dexie handle through `applySchema`, exactly as the app's export/import path does.
 *
 * Determinism: fixed seed, fixed Monday start dates, injected `now`, no network, no host clock and
 * one fresh database per test.
 */
// pnpm's isolated layout keeps `dexie`/`fake-indexeddb` in `packages/storage/node_modules` only
// (DR-65), and the Phase 11 runner adds no aliases for them (DR-133 A reuses it untouched).
// These relative imports load the one workspace copy the storage package itself resolves.
import Dexie from '../../../packages/storage/node_modules/dexie/import-wrapper.mjs';
import {
  IDBFactory,
  IDBKeyRange,
} from '../../../packages/storage/node_modules/fake-indexeddb/build/esm/index.js';

import {
  DEMO_SEED,
  createUlid,
  generateDemoData,
  nextDayFollowUpSchema,
  runReviewSchema,
  strengthReviewSchema,
  weeklyReviewSchema,
  type Activity,
  type DemoData,
  type NextDayFollowUp,
  type RunReview,
  type StrengthReview,
  type WeeklyReview,
} from '@coach/shared';
import {
  COLLECTION_NAMES,
  applySchema,
  canonicalExportJson,
  checksumOf,
  createLocalAdapter,
  exportAll,
  importAll,
  type CollectionName,
  type ExportBlob,
  type ImportResult,
  type ListQuery,
  type StorageAdapter,
  type StorageChange,
  type SyncableRecord,
} from '@coach/storage';

import {
  draftTargetKey,
  reviewDraftSchema,
  type ReviewDraft,
} from '../../../apps/web/src/reviews/draft';

/** Fixed injected clock instant: Monday 2026-11-30 12:00 in Asia/Jakarta. */
export const DEMO_NOW = '2026-11-30T05:00:00.000Z';
export const DEMO_TODAY = '2026-11-30';
export const TIME_ZONE = 'Asia/Jakarta';
export const DEMO_WEEKS = 12;

/** Monday 12 weeks before DEMO_TODAY's Monday (the F02 loader start for DEMO_NOW). */
export const DEMO_START_DATE = '2026-09-07';

/** In-plan action instant: Sunday 2026-11-22 (week 11), as the F03 pipeline uses. */
export const ACTION_NOW = '2026-11-22T05:00:00.000Z';
export const ACTION_TODAY = '2026-11-22';

/** A later fixed instant, so re-export equality cannot come from an identical `exportedAt`. */
export const LATER_NOW = '2026-11-30T06:00:00.000Z';

export const PERF_WEEKS = 104;
/** Monday of week 1 so week 104 starts on Monday 2026-11-30 (DEMO_TODAY is in the last week). */
export const PERF_START_DATE = '2024-12-09';

export const XSS_IMG = '<img src=x onerror=alert(1)>';
export const XSS_PAYLOAD = '<script>alert(1)</script>';
export const HOSTILE_NOTE = `${XSS_IMG} ${XSS_PAYLOAD}`;

/* -------------------------------------------------------------------------- */
/* Generator fixtures                                                         */
/* -------------------------------------------------------------------------- */

let cachedData12: DemoData | undefined;
let cachedData104: DemoData | undefined;

/** The deterministic 12-week demo dataset for the fixture seed and fixed Monday start. */
export function demoData12(): DemoData {
  cachedData12 ??= generateDemoData({
    seed: DEMO_SEED,
    startDate: DEMO_START_DATE,
    weeks: 12,
  });
  return cachedData12;
}

/** The deterministic 104-week (2-year) demo dataset for the render-budget fixture. */
export function demoData104(): DemoData {
  cachedData104 ??= generateDemoData({
    seed: DEMO_SEED,
    startDate: PERF_START_DATE,
    weeks: PERF_WEEKS,
  });
  return cachedData104;
}

/** UTF-8 byte size of the generator's JSON (the dataset size reported in the QA report). */
export function demoJsonBytes(data: DemoData = demoData12()): number {
  return Buffer.byteLength(JSON.stringify(data), 'utf8');
}

/** A deterministic ULID from an injected instant and fixed byte value. */
export function fixtureUlid(instantIso: string, fill = 7): string {
  return createUlid(Date.parse(instantIso), () => new Uint8Array(10).fill(fill));
}

/** The deterministic lap rows the F02 loader writes (same lift as `apps/web/src/demoData`). */
export function lapRecords(data: DemoData): SyncableRecord[] {
  const records: SyncableRecord[] = [];

  for (const activity of data.activities) {
    for (const lap of activity.laps) {
      records.push({
        id: `${activity.id}-lap-${String(lap.index)}`,
        schemaVersion: activity.schemaVersion,
        createdAt: activity.createdAt,
        updatedAt: activity.updatedAt,
        deletedAt: null,
        activityId: activity.id,
        index: lap.index,
        distanceM: lap.distanceM,
        durationS: lap.durationS,
        avgHr: lap.avgHr,
      });
    }
  }

  return records;
}

/**
 * One valid `drafts` record on the demo plan: a half-filled run review draft for the first
 * planned quality session, carrying every optional draft form field the schema supports.
 */
export function makeDemoDraft(data: DemoData = demoData12()): ReviewDraft {
  const firstRunSession = data.plan.weeks
    .flatMap((week) => week.sessions)
    .find((session) => session.slot === 'quality' || session.slot === 'long');

  return reviewDraftSchema.parse({
    id: fixtureUlid(DEMO_NOW),
    schemaVersion: 1,
    createdAt: DEMO_NOW,
    updatedAt: DEMO_NOW,
    deletedAt: null,
    targetKey: draftTargetKey('run', firstRunSession?.id ?? null),
    kind: 'run',
    form: {
      feltStrength: 3,
      rpe: 6,
      completion: 'shortened',
      completionReason: 'time',
      painLabel: 'niggle',
      pain: [
        {
          area: 'calf',
          side: 'left',
          severity: 3,
          character: 'tightness',
          when: 'during',
          effect: 'changed_form',
        },
      ],
      legSoreness: 1,
      challenges: ['heat_humidity', 'stomach'],
      tank: 'little',
      sleepQuality: 2,
      note: 'Half-filled draft.',
    },
  });
}

/**
 * Every record of one demo dataset grouped by `COLLECTION_NAMES` order: the ten collections the
 * F02 loader writes (`profile` holds both the fitness profile and the goal, laps are lifted with
 * their activity link), plus an optional `drafts` record. `advice`, `adjustments` and
 * `syncQueue` stay empty — the app's own engine produces them.
 */
export function demoCollectionRecords(
  data: DemoData = demoData12(),
  draft: ReviewDraft | null = null,
): Record<CollectionName, SyncableRecord[]> {
  const byName: Partial<Record<CollectionName, SyncableRecord[]>> = {
    profile: [data.profile as SyncableRecord, data.goal as SyncableRecord],
    plans: [data.plan as SyncableRecord],
    activities: data.activities as SyncableRecord[],
    laps: lapRecords(data),
    strength: data.strengthSessions as SyncableRecord[],
    settings: [data.settings as SyncableRecord],
    runReviews: data.runReviews as SyncableRecord[],
    strengthReviews: data.strengthReviews as SyncableRecord[],
    followUps: data.followUps as SyncableRecord[],
    weeklyReviews: data.weeklyReviews as SyncableRecord[],
    drafts: draft === null ? [] : [draft as unknown as SyncableRecord],
  };

  const out = {} as Record<CollectionName, SyncableRecord[]>;
  for (const name of COLLECTION_NAMES) {
    out[name] = [...(byName[name] ?? [])];
  }
  return out;
}

/**
 * One record per review collection carrying **every** review field the schemas allow — including
 * the optional fields the 12-week demo data never emits (strength pain entries, strength note,
 * run sleep quality, follow-up areas, weekly top challenge/note, a full draft form).
 */
export function fullFieldReviewRecords(): Record<CollectionName, SyncableRecord[]> {
  const envelope = (id: string, at = '2026-12-05T10:00:00.000Z'): SyncableRecord => ({
    id,
    schemaVersion: 1,
    createdAt: at,
    updatedAt: at,
    deletedAt: null,
  });

  const runReview: RunReview = runReviewSchema.parse({
    ...envelope('01J00000000000000000000A01'),
    plannedSessionId: null,
    activityId: null,
    sessionDate: '2026-12-05',
    reviewedAt: '2026-12-05T19:30:00.000Z',
    lateByHours: 26.5,
    feltStrength: 2,
    rpe: 8,
    completion: 'stopped_early',
    completionReason: 'pain',
    painLabel: 'pain',
    pain: [
      {
        area: 'calf',
        side: 'left',
        severity: 5,
        character: 'sharp',
        when: 'during',
        effect: 'stopped',
      },
      { area: 'knee', side: 'right', severity: 2, effect: 'none' },
    ],
    painLevel: 'pain',
    legSoreness: 2,
    challenges: ['legs_heavy', 'mental'],
    tank: 'empty',
    sleepQuality: 2,
    note: `Hostile ${HOSTILE_NOTE}`,
  });

  const strengthReview: StrengthReview = strengthReviewSchema.parse({
    ...envelope('01J00000000000000000000A02'),
    plannedSessionId: null,
    date: '2026-12-05',
    template: 'B',
    exercises: [
      {
        exerciseId: 'back_squat',
        sets: [
          {
            setNo: 1,
            plannedReps: 8,
            plannedWeightKg: 40,
            reps: 8,
            weightKg: 42.5,
            done: true,
          },
          {
            setNo: 2,
            plannedReps: 8,
            plannedWeightKg: 40,
            reps: 0,
            weightKg: 0,
            done: false,
          },
        ],
        repsInReserve: 2,
        extraSetsPossible: 1,
        form: 'ok',
        difficulty: 'harder',
        jointDiscomfort: { area: 'knee', severity: 4 },
      },
      { exerciseId: 'plank', skipped: true, skipReason: 'time', sets: [] },
    ],
    strengthFeel: 3,
    rpe: 7,
    energyBefore: 2,
    challenges: ['low_energy', 'grip'],
    painLabel: 'pain',
    pain: [
      {
        area: 'quad',
        side: 'left',
        severity: 4,
        character: 'tightness',
        when: 'after',
        effect: 'changed_form',
      },
    ],
    painLevel: 'pain',
    note: 'Solid session, slight quad tightness.',
    reviewedAt: '2026-12-05T19:30:00.000Z',
    lateByHours: 1.5,
  });

  const followUp: NextDayFollowUp = nextDayFollowUpSchema.parse({
    ...envelope('01J00000000000000000000A03'),
    strengthReviewId: strengthReview.id,
    date: '2026-12-06',
    legSoreness: 2,
    areas: ['quads', 'calves'],
  });

  const weeklyReview: WeeklyReview = weeklyReviewSchema.parse({
    ...envelope('01J00000000000000000000A04'),
    weekNo: 12,
    energy: 3,
    motivation: 4,
    sleepAvg: 4,
    stress: 2,
    topChallenge: 'legs_heavy',
    note: 'Week felt manageable.',
  });

  const fullDraft = reviewDraftSchema.parse({
    ...envelope('01J00000000000000000000A05'),
    targetKey: draftTargetKey('strength', null),
    kind: 'strength',
    form: {
      feltStrength: 3,
      strengthFeel: 3,
      rpe: 7,
      completion: 'shortened',
      completionReason: 'time',
      legSoreness: 1,
      energyBefore: 2,
      template: 'B',
      exercises: [
        {
          exerciseId: 'back_squat',
          sets: [
            { setNo: 1, plannedReps: 8, plannedWeightKg: 40, reps: 8, weightKg: 40, done: true },
          ],
          repsInReserve: 2,
          extraSetsPossible: 1,
          form: 'clean',
          difficulty: 'as_expected',
        },
      ],
      painLabel: 'niggle',
      pain: [{ area: 'knee', side: 'left', severity: 2, effect: 'none' }],
      challenges: ['low_energy'],
      tank: 'little',
      sleepQuality: 3,
      note: 'Half-filled strength draft.',
    },
  });

  const out = {} as Record<CollectionName, SyncableRecord[]>;
  for (const name of COLLECTION_NAMES) {
    out[name] = [];
  }
  out.runReviews = [runReview as unknown as SyncableRecord];
  out.strengthReviews = [strengthReview as unknown as SyncableRecord];
  out.followUps = [followUp as unknown as SyncableRecord];
  out.weeklyReviews = [weeklyReview as unknown as SyncableRecord];
  out.drafts = [fullDraft as unknown as SyncableRecord];
  return out;
}

/* -------------------------------------------------------------------------- */
/* Field matrix (the card's review-field names mapped to the frozen schema)   */
/* -------------------------------------------------------------------------- */

/**
 * Every review field the card names, at its real schema path. Card wording that predates the
 * frozen screen names maps as: `didWhat` → `pain[].effect`, `soreness` → `legSoreness`,
 * `couldKeepGoing` → `tank`, `extraSets` → `exercises[].extraSetsPossible`,
 * `nextMorningSoreness`/`nextDaySoreness` → `followUps[].legSoreness`.
 */
export const REVIEW_FIELD_MATRIX: Readonly<Record<string, readonly string[]>> = Object.freeze({
  runReviews: [
    'feltStrength',
    'rpe',
    'painLabel',
    'painLevel',
    'pain[].area',
    'pain[].side',
    'pain[].severity',
    'pain[].character',
    'pain[].when',
    'pain[].effect',
    'challenges',
    'legSoreness',
    'tank',
    'sleepQuality',
    'completion',
    'completionReason',
    'lateByHours',
    'note',
  ],
  strengthReviews: [
    'strengthFeel',
    'rpe',
    'energyBefore',
    'challenges',
    'painLabel',
    'painLevel',
    'pain[].area',
    'pain[].side',
    'pain[].severity',
    'pain[].effect',
    'exercises[].exerciseId',
    'exercises[].repsInReserve',
    'exercises[].extraSetsPossible',
    'exercises[].form',
    'exercises[].difficulty',
    'exercises[].jointDiscomfort',
    'exercises[].skipped',
    'exercises[].skipReason',
    'exercises[].sets[].setNo',
    'exercises[].sets[].plannedReps',
    'exercises[].sets[].plannedWeightKg',
    'exercises[].sets[].reps',
    'exercises[].sets[].weightKg',
    'exercises[].sets[].done',
    'lateByHours',
    'note',
  ],
  followUps: ['strengthReviewId', 'date', 'legSoreness', 'areas'],
  weeklyReviews: ['weekNo', 'energy', 'motivation', 'sleepAvg', 'stress', 'topChallenge', 'note'],
  drafts: [
    'targetKey',
    'kind',
    'form.feltStrength',
    'form.strengthFeel',
    'form.rpe',
    'form.completion',
    'form.completionReason',
    'form.painLabel',
    'form.pain[].area',
    'form.pain[].side',
    'form.pain[].severity',
    'form.pain[].effect',
    'form.legSoreness',
    'form.challenges',
    'form.tank',
    'form.sleepQuality',
    'form.energyBefore',
    'form.template',
    'form.exercises[].exerciseId',
    'form.exercises[].sets[].weightKg',
    'form.exercises[].repsInReserve',
    'form.exercises[].extraSetsPossible',
    'form.exercises[].form',
    'form.note',
  ],
});

/** Collect every defined value found at one `[]`-aware path (`pain[].effect`) in a row list. */
export function valuesAtPath(rows: readonly unknown[], path: string): unknown[] {
  const segments = path.replaceAll('[]', '.[]').split('.');
  const out: unknown[] = [];

  function visit(value: unknown, index: number): void {
    if (value === undefined) {
      return;
    }
    if (index === segments.length) {
      out.push(value);
      return;
    }
    const segment = segments[index] as string;
    if (segment === '[]') {
      if (!Array.isArray(value)) {
        return;
      }
      for (const item of value) {
        visit(item, index + 1);
      }
      return;
    }
    if (value === null || typeof value !== 'object') {
      return;
    }
    visit((value as Record<string, unknown>)[segment], index + 1);
  }

  for (const row of rows) {
    visit(row, 0);
  }
  return out;
}

/** Paths of one collection that actually carry a value in the given rows (evidence coverage). */
export function presentFieldPaths(
  rows: readonly unknown[],
  paths: readonly string[],
): { present: string[]; absent: string[] } {
  const present: string[] = [];
  const absent: string[] = [];
  for (const path of paths) {
    if (valuesAtPath(rows, path).length > 0) {
      present.push(path);
    } else {
      absent.push(path);
    }
  }
  return { present, absent };
}

/* -------------------------------------------------------------------------- */
/* Strict deep equality (no key dropped, no value coerced)                    */
/* -------------------------------------------------------------------------- */

/** Recursive deep equality returning every mismatch: key sets, types, array order and values. */
export function deepEqualMismatches(left: unknown, right: unknown, path = '$'): string[] {
  if (Object.is(left, right)) {
    return [];
  }
  if (typeof left !== typeof right) {
    return [`${path}: type ${typeof left} !== ${typeof right}`];
  }
  if (left === null || right === null) {
    return [`${path}: ${JSON.stringify(left)} !== ${JSON.stringify(right)}`];
  }
  if (typeof left === 'number' || typeof left === 'string' || typeof left === 'boolean') {
    return [`${path}: ${JSON.stringify(left)} !== ${JSON.stringify(right)}`];
  }
  if (typeof left !== 'object') {
    return [`${path}: unsupported ${typeof left}`];
  }

  const leftIsArray = Array.isArray(left);
  const rightIsArray = Array.isArray(right);
  if (leftIsArray || rightIsArray) {
    if (!leftIsArray || !rightIsArray) {
      return [`${path}: array vs object`];
    }
    const leftArray = left as unknown[];
    const rightArray = right as unknown[];
    if (leftArray.length !== rightArray.length) {
      return [`${path}: array length ${leftArray.length} !== ${rightArray.length}`];
    }
    const out: string[] = [];
    for (let index = 0; index < leftArray.length; index += 1) {
      out.push(...deepEqualMismatches(leftArray[index], rightArray[index], `${path}[${index}]`));
    }
    return out;
  }

  const leftObj = left as Record<string, unknown>;
  const rightObj = right as Record<string, unknown>;
  const leftKeys = Object.keys(leftObj).sort();
  const rightKeys = Object.keys(rightObj).sort();
  const dropped = leftKeys.filter((key) => !rightKeys.includes(key));
  const added = rightKeys.filter((key) => !leftKeys.includes(key));
  const out: string[] = [];
  if (dropped.length > 0 || added.length > 0) {
    out.push(`${path}: keys differ dropped=[${dropped.join(', ')}] added=[${added.join(', ')}]`);
  }
  for (const key of leftKeys) {
    if (rightKeys.includes(key)) {
      out.push(...deepEqualMismatches(leftObj[key], rightObj[key], `${path}.${key}`));
    }
  }
  return out;
}

/** Assert strictly equal; a mismatch message names the exact path and both values. */
export function assertStrictEqual(left: unknown, right: unknown, label: string): void {
  const mismatches = deepEqualMismatches(left, right);
  if (mismatches.length > 0) {
    throw new Error(`${label}: ${mismatches.slice(0, 12).join('; ')}`);
  }
}

export function sortById<T extends { id: string }>(rows: readonly T[]): T[] {
  return [...rows].sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
}

/* -------------------------------------------------------------------------- */
/* Storage harnesses                                                          */
/* -------------------------------------------------------------------------- */

let databaseCounter = 0;

export function nextDbName(prefix = 'coach-qa-f04'): string {
  databaseCounter += 1;
  return `${prefix}-${databaseCounter}`;
}

export function freshFactory(): unknown {
  return new IDBFactory();
}

/** The minimal Dexie surface the export/import functions and table reads use. */
export interface DexieTableLike {
  toArray(): Promise<Record<string, unknown>[]>;
  put(row: Record<string, unknown>): Promise<unknown>;
  bulkPut(rows: Record<string, unknown>[]): Promise<unknown>;
}

export interface DexieLike {
  table(name: string): DexieTableLike;
  close(): void;
  delete(): Promise<void>;
  open(): Promise<void>;
  backendDB(): unknown;
  transaction(...args: unknown[]): Promise<unknown>;
}

/** A plain Dexie handle over the injected factory with the storage schema applied. */
export function openDexie(name: string, factory: unknown): DexieLike {
  const db = new Dexie(name, { indexedDB: factory, IDBKeyRange }) as unknown as DexieLike;
  applySchema(db as unknown as Parameters<typeof applySchema>[0]);
  return db;
}

export interface LocalHarness {
  readonly adapter: StorageAdapter;
  readonly factory: unknown;
  readonly name: string;
  close(): Promise<void>;
}

/** A `LocalAdapter` over a fresh fake-indexeddb factory with an injected fixed clock. */
export function createLocalHarness(
  prefix = 'coach-qa-f04-local',
  nowIso: string = DEMO_NOW,
): LocalHarness {
  const factory = freshFactory();
  const name = nextDbName(prefix);
  const adapter = createLocalAdapter({
    name,
    indexedDB: factory as IDBFactory,
    now: () => nowIso,
  });

  return {
    adapter,
    factory,
    name,
    close: async (): Promise<void> => {
      try {
        await adapter.close();
      } catch {
        // teardown only
      }
      try {
        await adapter.deleteDatabase();
      } catch {
        // teardown only
      }
    },
  };
}

/** Seed a `StorageAdapter` by its own `write` path (upsert by id, envelope-checked). */
export async function seedAdapter(
  adapter: StorageAdapter,
  collections: Record<CollectionName, SyncableRecord[]>,
): Promise<number> {
  let writes = 0;
  for (const name of COLLECTION_NAMES) {
    for (const record of collections[name] ?? []) {
      await adapter.write(name, record);
      writes += 1;
    }
  }
  return writes;
}

/** Every row of every collection read straight off a Dexie handle, id-sorted. */
export async function readDexie(db: DexieLike): Promise<Record<CollectionName, SyncableRecord[]>> {
  const out = {} as Record<CollectionName, SyncableRecord[]>;
  for (const name of COLLECTION_NAMES) {
    const rows = (await db.table(name).toArray()) as unknown as SyncableRecord[];
    out[name] = sortById(rows);
  }
  return out;
}

/** Every row of every collection read through the app adapter (tombstones included). */
export async function readAdapterAll(
  adapter: StorageAdapter,
): Promise<Record<CollectionName, SyncableRecord[]>> {
  const out = {} as Record<CollectionName, SyncableRecord[]>;
  for (const name of COLLECTION_NAMES) {
    out[name] = sortById(await adapter.list(name, { includeDeleted: true }));
  }
  return out;
}

/** Total record count of a collections map. */
export function totalRecords(
  collections: Partial<Record<CollectionName, SyncableRecord[]>>,
): number {
  return COLLECTION_NAMES.reduce((sum, name) => sum + (collections[name]?.length ?? 0), 0);
}

export interface RoundTripResult {
  readonly exported: ExportBlob;
  readonly reExported: ExportBlob;
  readonly imported: ImportResult;
  readonly sourceRows: Record<CollectionName, SyncableRecord[]>;
  readonly targetRows: Record<CollectionName, SyncableRecord[]>;
  readonly sourceDb: DexieLike;
  readonly targetDb: DexieLike;
  readonly targetHarness: LocalHarness;
  dispose(): Promise<void>;
}

/**
 * Seed a fresh `LocalAdapter` with the given collections, close it, export through
 * `exportAll(db, now)` on a plain Dexie handle, import through `importAll` into a fresh empty
 * database, then re-export with a later instant and read both sides through the app adapter.
 */
export async function roundTrip(
  collections: Record<CollectionName, SyncableRecord[]>,
  options: { exportedAt?: string; reExportedAt?: string } = {},
): Promise<RoundTripResult> {
  const sourceHarness = createLocalHarness('f04-src');
  await seedAdapter(sourceHarness.adapter, collections);
  const sourceRows = await readAdapterAll(sourceHarness.adapter);
  await sourceHarness.adapter.close();
  const sourceDb = openDexie(sourceHarness.name, sourceHarness.factory);
  const exported = await exportAll(
    sourceDb as unknown as Parameters<typeof exportAll>[0],
    options.exportedAt ?? DEMO_NOW,
  );

  const targetHarness = createLocalHarness('f04-dst');
  const targetDb = openDexie(targetHarness.name, targetHarness.factory);
  const imported = await importAll(
    targetDb as unknown as Parameters<typeof importAll>[0],
    exported,
  );
  const reExported = await exportAll(
    targetDb as unknown as Parameters<typeof exportAll>[0],
    options.reExportedAt ?? LATER_NOW,
  );
  const targetRows = await readDexie(targetDb);

  return {
    exported,
    reExported,
    imported,
    sourceRows,
    targetRows,
    sourceDb,
    targetDb,
    targetHarness,
    dispose: async (): Promise<void> => {
      try {
        sourceDb.close();
      } catch {
        // teardown only
      }
      try {
        targetDb.close();
      } catch {
        // teardown only
      }
      await sourceHarness.close();
      await targetHarness.close();
    },
  };
}

/* -------------------------------------------------------------------------- */
/* In-memory StorageAdapter double (jsdom screens; no IndexedDB needed)       */
/* -------------------------------------------------------------------------- */

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createMemoryAdapter(
  collections: Record<CollectionName, SyncableRecord[]>,
): StorageAdapter {
  const store = {} as Record<CollectionName, Map<string, SyncableRecord>>;
  for (const name of COLLECTION_NAMES) {
    store[name] = new Map();
    for (const record of collections[name] ?? []) {
      store[name].set(record.id, cloneJson(record));
    }
  }
  const subscribers = new Set<(change: StorageChange) => void>();

  const emptyBlob: ExportBlob = {
    schemaVersion: 2,
    exportedAt: DEMO_NOW,
    checksum: `sha256:${'0'.repeat(64)}`,
    collections: Object.fromEntries(COLLECTION_NAMES.map((name) => [name, []])) as Record<
      CollectionName,
      SyncableRecord[]
    >,
  };

  return {
    async read(collection: CollectionName, id: string): Promise<SyncableRecord | null> {
      const record = store[collection].get(id);
      return record === undefined ? null : cloneJson(record);
    },
    async write(collection: CollectionName, record: SyncableRecord): Promise<void> {
      store[collection].set(record.id, cloneJson(record));
      for (const callback of [...subscribers]) {
        callback({ collection, id: record.id, type: 'write' });
      }
    },
    async list(collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]> {
      let rows = [...store[collection].values()];
      if (query?.includeDeleted !== true) {
        rows = rows.filter((record) => record.deletedAt === null);
      }
      if (query?.ids !== undefined) {
        const allowed = new Set(query.ids);
        rows = rows.filter((record) => allowed.has(record.id));
      }
      rows.sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
      rows = rows.slice(query?.offset ?? 0);
      if (query?.limit !== undefined) {
        rows = rows.slice(0, query.limit);
      }
      return rows.map(cloneJson);
    },
    async delete(collection: CollectionName, id: string): Promise<void> {
      store[collection].delete(id);
      for (const callback of [...subscribers]) {
        callback({ collection, id, type: 'delete' });
      }
    },
    async export(): Promise<ExportBlob> {
      return emptyBlob;
    },
    async import(): Promise<ImportResult> {
      return { added: 0, updated: 0, deleted: 0, skipped: 0 };
    },
    onChange(callback: (change: StorageChange) => void): () => void {
      subscribers.add(callback);
      return () => {
        subscribers.delete(callback);
      };
    },
  } as StorageAdapter;
}

/** Minimised `exportAll`/`importAll` handles for the checksum oracle. */
export async function checksumOfBlob(
  blob: Pick<ExportBlob, 'schemaVersion' | 'collections'>,
): Promise<string> {
  return checksumOf(blob);
}

export { canonicalExportJson, checksumOf };
export type { Activity, DemoData };
