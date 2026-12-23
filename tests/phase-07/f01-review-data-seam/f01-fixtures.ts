/**
 * F01 — synthetic fixtures and doubles for the Phase 07 review data seam.
 *
 * Sources, never the F01 implementation: the feature card
 * (`docs/reports/phase-07/features/F01-review-data-seam.md`: REQ-F01-1..8,
 * AC-F01-1..8), the Phase 07 plan §Interface Contracts, DR-83..DR-88, and the
 * delivered read-only contracts (`packages/shared/src/review/**`,
 * `packages/shared/src/domain/plan.ts`, `packages/storage/src/types.ts`).
 *
 * Determinism (card §Required Test Coverage): every instant, timezone, id and
 * adapter is injected here; there is no network, no IndexedDB, no real health
 * data and no unseeded randomness (AGENTS).
 *
 * Anchor arithmetic (DR-87, `Asia/Jakarta` = UTC+7 all year):
 * - a session dated `2026-12-07` opens its window at local `00:00`
 *   = `2026-12-06T17:00:00.000Z` and anchors its `late` clock at local `12:00`
 *   = `2026-12-07T05:00:00.000Z`;
 * - `FIXED_NOW` is `2026-12-07T06:00:00.000Z`, i.e. local 13:00 / 1 h past the
 *   noon anchor, so "today" is pending and not late.
 */
import type {
  Activity,
  NextDayFollowUp,
  Plan,
  PlannedSession,
  RunReview,
  StrengthReview,
} from '@coach/shared';
import { stripControlChars } from '@coach/shared';
import type {
  CollectionName,
  ExportBlob,
  ImportResult,
  ListQuery,
  StorageAdapter,
  SyncableRecord,
} from '@coach/storage';

import type { ReviewDraft } from '../../../apps/web/src/reviews/draft';
import type { ReviewServices } from '../../../apps/web/src/reviews/services';
import type { ReviewStore } from '../../../apps/web/src/reviews/store';

/* -------------------------------------------------------------------------- */
/* Fixed clock, timezone and ids                                             */
/* -------------------------------------------------------------------------- */

/** The injected `now()` instant (REQ-F01-1, REQ-F01-5). */
export const FIXED_NOW = '2026-12-07T06:00:00.000Z';

/** The injected IANA zone (DR-87: an explicit zone, never the process `TZ`). */
export const FIXED_TIME_ZONE = 'Asia/Jakarta';

/** Local midnight of the "today" session in `Asia/Jakarta` (window opens here). */
export const TODAY_WINDOW_START = '2026-12-06T17:00:00.000Z';

/** Local noon of the "today" session in `Asia/Jakarta` (DR-87 `late` anchor). */
export const TODAY_ANCHOR = '2026-12-07T05:00:00.000Z';

/** Milliseconds in one local day of a zone without DST. */
export const DAY_MS = 86_400_000;

/** Milliseconds in one hour. */
export const HOUR_MS = 3_600_000;

/** Canonical ULIDs used as planned-session, plan and record ids (Crockford base32). */
export const PLAN_ID = '01ARZ3NDEKTSV4RRFFQ69G5FA1';
export const RUN_TODAY_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAV';
export const STRENGTH_YESTERDAY_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAW';
export const RUN_7D_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAX';
export const RUN_8D_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAY';
export const FUTURE_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAZ';
export const REVIEWED_ID = '01ARZ3NDEKTSV4RRFFQ69G5FB0';
export const TOMBSTONE_ID = '01ARZ3NDEKTSV4RRFFQ69G5FB1';
export const SECOND_TODAY_ID = '01ARZ3NDEKTSV4RRFFQ69G5FB2';
export const DRAFT_ID = '01ARZ3NDEKTSV4RRFFQ69G5FC0';
export const REVIEW_ID = '01ARZ3NDEKTSV4RRFFQ69G5FC1';

/** A ULID's shape (26 Crockford base-32 characters). */
export const ULID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/;

/** A session title carrying a script payload: it must render as text (REQ-F01-8). */
export const XSS_TITLE = '<script>alert(1)</script>';

/** Control characters the shared text schema strips (tab and newline survive). */
export const CONTROL_CHAR_NOTE = 'a\u0000b\u0001c\u001b\u007fd';

/** Untrusted note payloads that must stay inert data. */
export const XSS_NOTES = [
  '<script>alert(1)</script>',
  '</script><img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
] as const;

/* -------------------------------------------------------------------------- */
/* Planned sessions and plans (Phase 1 `planSchema`, consumed read-only)      */
/* -------------------------------------------------------------------------- */

/** One synthetic planned session; every call returns a fresh object. */
export function makeSession(
  input: Partial<PlannedSession> & { id: string; date: string },
): PlannedSession {
  const { id, date, ...rest } = input;

  return {
    id,
    date,
    weekNo: 1,
    day: 'mon',
    slot: 'quality',
    kind: 'easy',
    title: 'Synthetic easy run',
    plannedDistanceM: 8_000,
    targets: [],
    strengthTemplate: null,
    templateSessionId: null,
    ...rest,
  };
}

/** A strength-slot session (kind `strength` comes from `slot`, REQ-F01-5). */
export function makeStrengthSession(
  input: Partial<PlannedSession> & { id: string; date: string },
): PlannedSession {
  return makeSession({
    slot: 'strength',
    kind: 'strength',
    title: 'Synthetic strength session',
    plannedDistanceM: 0,
    strengthTemplate: 'A',
    templateSessionId: 'synthetic-strength-a',
    ...input,
  });
}

/** A run session dated today (pending, 1 h past the noon anchor at `FIXED_NOW`). */
export function runToday(): PlannedSession {
  return makeSession({ id: RUN_TODAY_ID, date: '2026-12-07', title: 'Synthetic easy run' });
}

/** A second run session with the same date (ordering tie-break fixture). */
export function secondToday(): PlannedSession {
  return makeSession({ id: SECOND_TODAY_ID, date: '2026-12-07', title: 'Synthetic tempo run' });
}

/** A strength session dated yesterday (pending and late: 25 h past the anchor). */
export function strengthYesterday(): PlannedSession {
  return makeStrengthSession({ id: STRENGTH_YESTERDAY_ID, date: '2026-12-06' });
}

/** A run session 6 days old (still inside the 7-day window, late). */
export function run7d(): PlannedSession {
  return makeSession({ id: RUN_7D_ID, date: '2026-12-01', title: 'Synthetic long run' });
}

/** A run session 7 days old (start + 7 days is already past at `FIXED_NOW`). */
export function run8d(): PlannedSession {
  return makeSession({ id: RUN_8D_ID, date: '2026-11-30', title: 'Synthetic recovery run' });
}

/** A future run session: never pending (REQ-F01-5). */
export function futureSession(): PlannedSession {
  return makeSession({ id: FUTURE_ID, date: '2026-12-08', title: 'Synthetic future run' });
}

/** A session that a run review already covers (excluded). */
export function reviewedSession(): PlannedSession {
  return makeSession({ id: REVIEWED_ID, date: '2026-12-07', title: 'Synthetic reviewed run' });
}

/** A session whose only review is a tombstone (still pending, REQ-F01-5). */
export function tombstonedSession(): PlannedSession {
  return makeSession({ id: TOMBSTONE_ID, date: '2026-12-07', title: 'Synthetic tombstoned run' });
}

/** A one-week `Plan` holding the given sessions (read back, never written). */
export function makePlan(sessions: readonly PlannedSession[], overrides: Partial<Plan> = {}): Plan {
  return {
    id: PLAN_ID,
    schemaVersion: 1,
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    deletedAt: null,
    templateId: 'synthetic-phase-07-template',
    version: 1,
    inputHash: 'synthetic-input-hash',
    weeks: [
      {
        weekNo: 1,
        phase: 'base',
        startDate: sessions[0]?.date ?? '2026-12-07',
        plannedKm: 30,
        isRecovery: false,
        sessions: sessions.map((session) => ({ ...session })),
      },
    ],
    ...overrides,
  };
}

/* -------------------------------------------------------------------------- */
/* Review records (Review §5 schemas, consumed read-only)                     */
/* -------------------------------------------------------------------------- */

/** A valid run review; every call returns a fresh object. */
export function makeRunReview(overrides: Partial<RunReview> & { id?: string } = {}): RunReview {
  return {
    id: REVIEW_ID,
    schemaVersion: 1,
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    deletedAt: null,
    plannedSessionId: RUN_TODAY_ID,
    activityId: null,
    sessionDate: '2026-12-07',
    reviewedAt: FIXED_NOW,
    lateByHours: 1,
    feltStrength: 3,
    rpe: 6,
    completion: 'as_planned',
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
    ...overrides,
  } as RunReview;
}

/** A valid strength review; every call returns a fresh object. */
export function makeStrengthReview(
  overrides: Partial<StrengthReview> & { id?: string } = {},
): StrengthReview {
  return {
    id: '01ARZ3NDEKTSV4RRFFQ69G5FC2',
    schemaVersion: 1,
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    deletedAt: null,
    plannedSessionId: STRENGTH_YESTERDAY_ID,
    date: '2026-12-06',
    template: 'A',
    exercises: [],
    strengthFeel: 3,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: FIXED_NOW,
    lateByHours: 25,
    ...overrides,
  } as StrengthReview;
}

/** A next-morning follow-up (only listed/saved by the store this card). */
export function makeFollowUp(overrides: Partial<NextDayFollowUp> = {}): NextDayFollowUp {
  return {
    id: '01ARZ3NDEKTSV4RRFFQ69G5FC3',
    schemaVersion: 1,
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    deletedAt: null,
    strengthReviewId: '01ARZ3NDEKTSV4RRFFQ69G5FC2',
    date: '2026-12-07',
    legSoreness: 1,
    ...overrides,
  } as NextDayFollowUp;
}

/* -------------------------------------------------------------------------- */
/* Draft records (REQ-F01-3, DR-86)                                           */
/* -------------------------------------------------------------------------- */

/** The sanitized partial form of a run draft (enum ids and numeric ranges only). */
export function makeDraftForm(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { feltStrength: 3, rpe: 6, challenges: ['legs_heavy'], ...overrides };
}

/**
 * A draft row as it would sit in the `drafts` collection: the ULID envelope plus
 * `targetKey`, `kind` and the sanitized partial form (DR-86).
 */
export function makeDraftRow(
  overrides: Partial<ReviewDraft> & { targetKey?: string; kind?: string } = {},
): ReviewDraft {
  return {
    id: DRAFT_ID,
    schemaVersion: 1,
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    deletedAt: null,
    targetKey: `run:${RUN_TODAY_ID}`,
    kind: 'run',
    form: makeDraftForm() as ReviewDraft['form'],
    ...overrides,
  } as ReviewDraft;
}

/* -------------------------------------------------------------------------- */
/* Error helpers                                                              */
/* -------------------------------------------------------------------------- */

/** Run `run` and return whatever it threw; `undefined` when it did not throw. */
export function captureSyncThrow(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }

  return undefined;
}

/** Run `run` and return whatever it rejected with; `undefined` when it resolved. */
export async function captureRejection(run: () => Promise<unknown>): Promise<unknown> {
  try {
    await run();
  } catch (error) {
    return error;
  }

  return undefined;
}

/* -------------------------------------------------------------------------- */
/* Fake `StorageAdapter` double (DR-86: no Dexie, no IndexedDB in tests)      */
/* -------------------------------------------------------------------------- */

/** One recorded adapter call, in order. */
export interface AdapterCall {
  readonly method: 'read' | 'write' | 'list' | 'delete';
  readonly collection: CollectionName;
  readonly id?: string;
  readonly record?: SyncableRecord;
}

/** An in-memory `StorageAdapter` that records every call and can fail on demand. */
export interface FakeAdapter extends StorageAdapter {
  readonly calls: AdapterCall[];
  rows(collection: CollectionName): SyncableRecord[];
  seed(collection: CollectionName, records: readonly SyncableRecord[]): void;
  failOn(method: 'read' | 'write' | 'list' | 'delete', error: Error): void;
  /** Forget recorded calls and pending failures (not the seeded rows). */
  reset(): void;
}

export function createFakeAdapter(): FakeAdapter {
  const calls: AdapterCall[] = [];
  const data = new Map<CollectionName, SyncableRecord[]>();
  const failures = new Map<string, Error>();

  const rowsOf = (collection: CollectionName): SyncableRecord[] => data.get(collection) ?? [];

  const maybeFail = (method: 'read' | 'write' | 'list' | 'delete'): void => {
    const failure = failures.get(method);
    if (failure !== undefined) {
      throw failure;
    }
  };

  const read = (async (collection: CollectionName, id?: string) => {
    calls.push({ method: 'read', collection, id });
    maybeFail('read');

    return id === undefined
      ? [...rowsOf(collection)]
      : (rowsOf(collection).find((row) => row.id === id) ?? null);
  }) as StorageAdapter['read'];

  return {
    calls,
    rows: (collection: CollectionName): SyncableRecord[] => [...rowsOf(collection)],
    seed: (collection: CollectionName, records: readonly SyncableRecord[]): void => {
      data.set(
        collection,
        records.map((record) => ({ ...record })),
      );
    },
    failOn: (method: 'read' | 'write' | 'list' | 'delete', error: Error): void => {
      failures.set(method, error);
    },
    reset: (): void => {
      calls.length = 0;
      failures.clear();
    },
    read,
    write: async (collection: CollectionName, record: SyncableRecord): Promise<void> => {
      calls.push({ method: 'write', collection, record });
      maybeFail('write');
      data.set(collection, [...rowsOf(collection), record]);
    },
    list: async (collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]> => {
      calls.push({ method: 'list', collection });
      void query;
      maybeFail('list');

      return [...rowsOf(collection)];
    },
    delete: async (collection: CollectionName, id: string): Promise<void> => {
      calls.push({ method: 'delete', collection, id });
      maybeFail('delete');
      data.set(
        collection,
        rowsOf(collection).filter((row) => row.id !== id),
      );
    },
    export: async (): Promise<ExportBlob> => {
      throw new Error('the review store must not export');
    },
    import: async (): Promise<ImportResult> => {
      throw new Error('the review store must not import');
    },
    onChange: (): (() => void) => () => undefined,
  };
}

/* -------------------------------------------------------------------------- */
/* The review store factory (card: `store.ts`; `createActivityStore` pattern) */
/* -------------------------------------------------------------------------- */

/** The eleven contracted store methods (plan §Interface Contracts, DR-86). */
export const STORE_METHODS = [
  'listRunReviews',
  'saveRunReview',
  'listStrengthReviews',
  'saveStrengthReview',
  'listFollowUps',
  'saveFollowUp',
  'listDrafts',
  'saveDraft',
  'deleteDraft',
  'listPlans',
  'listActivities',
] as const;

export type StoreMethod = (typeof STORE_METHODS)[number];

function isReviewStore(candidate: unknown): candidate is ReviewStore {
  if (candidate === null || typeof candidate !== 'object') {
    return false;
  }

  return STORE_METHODS.every(
    (method) => typeof (candidate as Record<string, unknown>)[method] === 'function',
  );
}

/**
 * Resolve the `ReviewStore` factory.
 *
 * The card fixes the module (`reviews/store.ts`) and the eleven methods, but not
 * the factory's name; `createActivityStore` is the delivered precedent, so that
 * name is tried first and any other exported factory that returns a value with the
 * eleven methods is accepted, so the suite tests the contract rather than a name.
 */
export async function loadReviewStoreFactory(): Promise<(adapter: StorageAdapter) => ReviewStore> {
  const module = (await import('../../../apps/web/src/reviews/store')) as Record<string, unknown>;

  const preferred = module.createReviewStore;
  if (typeof preferred === 'function') {
    return preferred as (adapter: StorageAdapter) => ReviewStore;
  }

  for (const value of Object.values(module)) {
    if (typeof value !== 'function') {
      continue;
    }

    try {
      const candidate = (value as (adapter: StorageAdapter) => unknown)(createFakeAdapter());
      if (isReviewStore(candidate)) {
        return value as (adapter: StorageAdapter) => ReviewStore;
      }
    } catch {
      // Not a store factory (or it needs different arguments); keep looking.
    }
  }

  throw new Error(
    'apps/web/src/reviews/store.ts exports no factory that returns the eleven contracted ' +
      `methods (${STORE_METHODS.join(', ')})`,
  );
}

/* -------------------------------------------------------------------------- */
/* The draft schema (card: strict zod schema in `reviews/draft.ts`)           */
/* -------------------------------------------------------------------------- */

/** The structural slice of the draft schema the acceptance suites use. */
export interface DraftSchema {
  safeParse(value: unknown): { success: boolean; data?: unknown; error?: unknown };
  parse(value: unknown): unknown;
}

/**
 * Resolve the web-local draft schema.
 *
 * The card names the record (`ReviewDraft`) and the module (`reviews/draft.ts`)
 * but not the schema constant; `reviewDraftSchema` follows the shared
 * `runReviewSchema`/`xSchema` convention and is tried first, then any exported
 * zod-like schema that accepts a valid draft row and refuses an empty object.
 */
export async function loadDraftSchema(): Promise<DraftSchema> {
  const module = (await import('../../../apps/web/src/reviews/draft')) as Record<string, unknown>;

  for (const name of ['reviewDraftSchema', 'draftSchema', 'ReviewDraftSchema']) {
    const candidate = module[name];
    if (isSchema(candidate)) {
      return candidate;
    }
  }

  for (const value of Object.values(module)) {
    if (!isSchema(value)) {
      continue;
    }

    // A partial form may legitimately be empty, so the probe does not depend on any
    // single form field being named what this suite expects.
    const acceptsValid = value.safeParse({ ...makeDraftRow(), form: {} }).success;
    const refusesEmpty = value.safeParse({}).success === false;
    if (acceptsValid && refusesEmpty) {
      return value;
    }
  }

  throw new Error(
    'apps/web/src/reviews/draft.ts exports no schema that accepts a valid draft row and ' +
      'refuses a malformed one',
  );
}

function isSchema(candidate: unknown): candidate is DraftSchema {
  if (candidate === null || typeof candidate !== 'object') {
    return false;
  }

  const record = candidate as Record<string, unknown>;

  return typeof record.safeParse === 'function' && typeof record.parse === 'function';
}

/**
 * Resolve the restore-side draft parser: the function that turns a raw `drafts` row
 * into a `ReviewDraft`, or `null` when the row is unusable (REQ-F01-3 "fails
 * closed: `null`, no crash").
 *
 * The card fixes the behaviour, not the name; `parseReviewDraft` is tried first and
 * any exported one-argument function that returns a record for a valid row and
 * `null` for `{}` is accepted, so the suite pins behaviour rather than a spelling.
 */
export async function loadDraftParser(): Promise<(raw: unknown) => ReviewDraft | null> {
  const module = (await import('../../../apps/web/src/reviews/draft')) as Record<string, unknown>;

  for (const name of ['parseReviewDraft', 'toReviewDraft', 'readReviewDraft', 'restoreDraft']) {
    const candidate = module[name];
    if (typeof candidate === 'function' && parsesDraftRows(candidate)) {
      return candidate as (raw: unknown) => ReviewDraft | null;
    }
  }

  for (const value of Object.values(module)) {
    if (typeof value === 'function' && parsesDraftRows(value)) {
      return value as (raw: unknown) => ReviewDraft | null;
    }
  }

  throw new Error(
    'apps/web/src/reviews/draft.ts exports no parser that restores a valid draft row and ' +
      'returns null for a malformed one',
  );
}

function parsesDraftRows(candidate: unknown): boolean {
  const parse = candidate as (raw: unknown) => unknown;

  try {
    const restored = parse(makeDraftRow());
    const refused = parse({});

    return restored !== null && typeof restored === 'object' && refused === null;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/* Fake `ReviewStore` (components receive it through the seam, DR-86)         */
/* -------------------------------------------------------------------------- */

export interface FakeReviewStoreSeed {
  readonly runReviews?: readonly RunReview[];
  readonly strengthReviews?: readonly StrengthReview[];
  readonly followUps?: readonly NextDayFollowUp[];
  readonly drafts?: readonly ReviewDraft[];
  readonly plans?: readonly Plan[];
  readonly activities?: readonly Activity[];
}

/** A recording, fail-on-demand `ReviewStore` (no adapter, no Dexie, DR-86). */
export interface FakeReviewStore extends ReviewStore {
  /** Every recorded method call, in order. */
  readonly calls: StoreMethod[];
  /** The rows that are actually stored (a rejected write stores nothing). */
  readonly rows: {
    runReviews: RunReview[];
    strengthReviews: StrengthReview[];
    followUps: NextDayFollowUp[];
    drafts: ReviewDraft[];
    plans: Plan[];
  };
  failNext(method: StoreMethod, error: Error): void;
}

export function createFakeReviewStore(seed: FakeReviewStoreSeed = {}): FakeReviewStore {
  const calls: StoreMethod[] = [];
  const failures = new Map<StoreMethod, Error[]>();
  const rows = {
    runReviews: [...(seed.runReviews ?? [])],
    strengthReviews: [...(seed.strengthReviews ?? [])],
    followUps: [...(seed.followUps ?? [])],
    drafts: [...(seed.drafts ?? [])],
    plans: [...(seed.plans ?? [])],
  };
  const activities = [...(seed.activities ?? [])];

  const begin = (method: StoreMethod): void => {
    calls.push(method);

    const failure = failures.get(method)?.shift();
    if (failure !== undefined) {
      throw failure;
    }
  };

  return {
    calls,
    rows,
    failNext: (method: StoreMethod, error: Error): void => {
      const queue = failures.get(method) ?? [];
      queue.push(error);
      failures.set(method, queue);
    },
    async listRunReviews(): Promise<RunReview[]> {
      begin('listRunReviews');
      return rows.runReviews.map((review) => ({ ...review }));
    },
    async saveRunReview(review: RunReview): Promise<void> {
      begin('saveRunReview');
      rows.runReviews.push({ ...review });
    },
    async listStrengthReviews(): Promise<StrengthReview[]> {
      begin('listStrengthReviews');
      return rows.strengthReviews.map((review) => ({ ...review }));
    },
    async saveStrengthReview(review: StrengthReview): Promise<void> {
      begin('saveStrengthReview');
      rows.strengthReviews.push({ ...review });
    },
    async listFollowUps(): Promise<NextDayFollowUp[]> {
      begin('listFollowUps');
      return rows.followUps.map((followUp) => ({ ...followUp }));
    },
    async saveFollowUp(followUp: NextDayFollowUp): Promise<void> {
      begin('saveFollowUp');
      rows.followUps.push({ ...followUp });
    },
    async listDrafts(): Promise<ReviewDraft[]> {
      begin('listDrafts');
      return rows.drafts.map((draft) => ({ ...draft }));
    },
    async saveDraft(draft: ReviewDraft): Promise<void> {
      begin('saveDraft');
      // The real adapter upserts by id, and DR-86 keeps one draft row per `targetKey`:
      // replace the existing row for this id/target instead of appending a duplicate.
      const index = rows.drafts.findIndex(
        (row) => row.id === draft.id || row.targetKey === draft.targetKey,
      );

      if (index === -1) {
        rows.drafts.push({ ...draft });
      } else {
        rows.drafts[index] = { ...draft };
      }
    },
    async deleteDraft(id: string): Promise<void> {
      begin('deleteDraft');
      rows.drafts = rows.drafts.filter((draft) => draft.id !== id);
    },
    async listPlans(): Promise<Plan[]> {
      begin('listPlans');
      return rows.plans.map((plan) => ({ ...plan }));
    },
    async listActivities(): Promise<Activity[]> {
      begin('listActivities');
      return activities.map((activity) => ({ ...activity }));
    },
  };
}

/** The injected service bundle a card is given (REQ-F01-1, DR-86). */
export function makeServices(
  store: ReviewStore,
  options: { now?: string; timeZone?: string } = {},
): ReviewServices {
  return {
    store,
    now: (): string => options.now ?? FIXED_NOW,
    timeZone: options.timeZone ?? FIXED_TIME_ZONE,
  };
}

/** Build a fake store plus its `ReviewServices` bundle. */
export function createHarness(seed: FakeReviewStoreSeed = {}): {
  store: FakeReviewStore;
  services: ReviewServices;
  rows: FakeReviewStore['rows'];
} {
  const store = createFakeReviewStore(seed);

  return { store, services: makeServices(store), rows: store.rows };
}

/* -------------------------------------------------------------------------- */
/* Translation helpers (REQ-F01-7)                                            */
/* -------------------------------------------------------------------------- */

/** Every string value of a (possibly nested) translation object, flattened. */
export function flattenStrings(value: unknown, found: string[] = []): string[] {
  if (typeof value === 'string') {
    found.push(value);
    return found;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      flattenStrings(item, found);
    }
    return found;
  }

  if (value !== null && typeof value === 'object') {
    for (const item of Object.values(value as Record<string, unknown>)) {
      flattenStrings(item, found);
    }
  }

  return found;
}

/**
 * Does `text` come from a translation value?
 *
 * A value may carry a placeholder (`Review: {title}`), so the static parts around
 * the placeholders must all appear in `text`, in order.
 */
export function matchesTranslationValue(text: string, value: string): boolean {
  const staticParts = value
    .split(/\{[^}]*\}/)
    .map((part) => part.trim())
    .filter((part) => part !== '');

  if (staticParts.length === 0) {
    return false;
  }

  let cursor = 0;
  for (const part of staticParts) {
    const found = text.indexOf(part, cursor);
    if (found < 0) {
      return false;
    }
    cursor = found + part.length;
  }

  return true;
}

/** The sanitized note the shared text schema produces (control characters stripped). */
export function sanitizedNote(note: string): string {
  return stripControlChars(note);
}

/* -------------------------------------------------------------------------- */
/* Deterministic pseudo-random source (seeded, never `Math.random`)           */
/* -------------------------------------------------------------------------- */

/** A seeded 32-bit LCG, so a sweep is reproducible across runs and machines. */
export function seededIntegers(seed: number, count: number, modulus: number): number[] {
  const values: number[] = [];
  let state = seed >>> 0;

  for (let index = 0; index < count; index += 1) {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    values.push(state % modulus);
  }

  return values;
}
