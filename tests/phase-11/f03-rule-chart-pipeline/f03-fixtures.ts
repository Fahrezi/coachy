/**
 * Phase 11 F03 — fixtures, loaders and oracles for the M1 acceptance suites
 * (F03 card REQ-F03-3..REQ-F03-8; DR-133, DR-135, DR-136).
 *
 * Every demo record comes from `generateDemoData({ seed: DEMO_SEED, startDate, weeks: 12 })`
 * through the `@coach/shared` barrel; default seeding uses the app's own
 * `apps/web/src/demoData/loadDemoData.ts` path. There is no parallel hand-written demo fixture.
 * The in-memory `StorageAdapter` double is deterministic (no Dexie, no IndexedDB, no network,
 * no host clock) and every injected clock/timezone is fixed per call.
 */
import { selectBaselineVdot, trainingPaces } from '@coach/fitness';
import {
  DEMO_SEED,
  demoDatasetCounts,
  generateDemoData,
  mondayOfWeek,
  toLocalDate,
  type Activity,
  type Adjustment,
  type DemoData,
  type DemoDataCounts,
  type Plan,
  type PlannedSession,
} from '@coach/shared';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type ExportBlob,
  type ImportResult,
  type ListQuery,
  type StorageAdapter,
  type StorageChange,
  type SyncableRecord,
} from '@coach/storage';
import {
  evaluate,
  RULES,
  type AdjustmentDraft,
  type EngineAdvice,
  type EvaluateContext,
  type RuleSeverity,
} from '@coach/coach-engine';

import { buildEvaluateContext, loadEngineRecords } from '../../../apps/web/src/advice/context';
import type { AppServices } from '../../../apps/web/src/app/services';
import { loadDemoData } from '../../../apps/web/src/demoData/loadDemoData';

/** Fixed injected clock instant: Monday 2026-11-30 12:00 in Asia/Jakarta. */
export const DEMO_NOW = '2026-11-30T05:00:00.000Z';
export const DEMO_TODAY = '2026-11-30';
export const TIME_ZONE = 'Asia/Jakarta';
export const WEEKS = 12;

/** Loader start for `DEMO_NOW`: Monday 12 weeks before the current week's Monday. */
export const START_DATE = '2026-09-07';

/** In-plan action instant: Sunday 2026-11-22 (week 11), with future plan weeks still mutable. */
export const ACTION_NOW = '2026-11-22T05:00:00.000Z';
export const ACTION_TODAY = '2026-11-22';

/** Earlier in-plan instant (8 days before ACTION_NOW) for the two-accepted undo case. */
export const EARLIER_ACCEPT_NOW = '2026-11-08T05:00:00.000Z';
export const EARLIER_ACCEPT_TODAY = '2026-11-08';

/** End of the clean normal block (week 2 Sunday): the clean-window negative context. */
export const CLEAN_NOW = '2026-09-20T05:00:00.000Z';
export const CLEAN_TODAY = '2026-09-20';

/** Monday week 1 (plan start): no past activity or review yet; the empty-history negative. */
export const EMPTY_NOW = '2026-09-07T05:00:00.000Z';
export const EMPTY_TODAY = '2026-09-07';

export const XSS_IMG = '<img src=x onerror=alert(1)>';
export const XSS_PAYLOAD = '<script>alert(1)</script>';

export const RULE_IDS = [
  'R01',
  'R02',
  'R03',
  'R04',
  'R05',
  'R06',
  'R07',
  'R08',
  'R09',
  'R10',
  'R11',
  'R12',
  'R13',
  'R14',
  'R15',
  'R16',
  'R17',
  'R18',
  'R19',
  'R20',
  'R21',
  'R22',
] as const;

/** The alert-type rules asserted absent in the clean normal-block window (REQ-F03-5). */
export const CLEAN_WINDOW_ABSENT_RULES = [
  'R01',
  'R02',
  'R04',
  'R05',
  'R06',
  'R07',
  'R08',
  'R11',
  'R12',
  'R13',
  'R15',
  'R17',
  'R20',
  'R21',
  'R22',
] as const;

export interface RuleFireMeta {
  /** The rule's own severity values (empty for draft-only rules). */
  readonly severities: readonly RuleSeverity[];
  /** Present when the rule fires through adjustment drafts (no advice line). */
  readonly draftType?: string;
  /** True when the rule emits advice as its firing surface. */
  readonly advice: boolean;
}

/**
 * Severity/trigger table read from `packages/coach-engine/src/rules/r*.ts` (never guessed).
 * R18/R19/R20 return adjustment drafts only (`finalizeResult([], adjustments)`), so their
 * firing surface is the draft with the rule's own type and reason (registry `why` asserted).
 */
export const RULE_FIRE_META: Readonly<Record<string, RuleFireMeta>> = Object.freeze({
  R01: { severities: ['warn'], advice: true },
  R02: { severities: ['warn'], advice: true },
  R03: { severities: ['warn'], advice: true },
  R04: { severities: ['info', 'warn'], advice: true },
  R05: { severities: ['warn'], advice: true },
  R06: { severities: ['warn'], advice: true },
  R07: { severities: ['warn'], advice: true },
  R08: { severities: ['alert'], advice: true },
  R09: { severities: ['info'], advice: true },
  R10: { severities: ['warn'], advice: true },
  R11: { severities: ['info'], advice: true },
  R12: { severities: ['info'], advice: true },
  R13: { severities: ['warn'], advice: true },
  R14: { severities: ['info'], advice: true },
  R15: { severities: ['alert', 'warn'], advice: true },
  R16: { severities: ['info'], advice: true },
  R17: { severities: ['info'], advice: true },
  R18: { severities: [], draftType: 'strength_increase_weight', advice: false },
  R19: { severities: [], draftType: 'strength_add_set', advice: false },
  R20: { severities: [], draftType: 'strength_reduce', advice: false },
  R21: { severities: ['warn'], advice: true },
  R22: { severities: ['warn'], advice: true },
});

const DAY_MS = 86_400_000;

/** Civil-calendar add (UTC arithmetic only, never the host timezone). */
export function addDays(localDate: string, days: number): string {
  const [year, month, day] = localDate.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day) + days * DAY_MS).toISOString().slice(0, 10);
}

/** ISO instant whose written date and Jakarta local date are both `localDate`. */
export function nowOn(localDate: string): string {
  return `${localDate}T05:00:00.000Z`;
}

let cachedDemoData: DemoData | undefined;

/** The deterministic 12-week demo dataset for the fixture seed and fixed Monday start. */
export function demoData(): DemoData {
  cachedDemoData ??= generateDemoData({ seed: DEMO_SEED, startDate: START_DATE, weeks: WEEKS });
  return cachedDemoData;
}

/** Fresh generator call with the same seed and start (never a shared mutable object). */
export function freshDemoData(): DemoData {
  return generateDemoData({ seed: DEMO_SEED, startDate: START_DATE, weeks: WEEKS });
}

export function demoCounts(data: DemoData = demoData()): DemoDataCounts {
  return demoDatasetCounts(data);
}

/** The loader's expected start date for a fixed instant and zone (contract oracle). */
export function expectedLoaderStart(nowIso: string, timeZone = TIME_ZONE, weeks = WEEKS): string {
  return addDays(mondayOfWeek(toLocalDate(nowIso, timeZone)), -7 * weeks);
}

/** Every local date covered by the plan (week 1 Monday through the last Sunday). */
export function planDates(plan: Plan): string[] {
  const starts = plan.weeks.map((week) => week.startDate).sort();
  const first = starts[0];
  const last = addDays(starts[starts.length - 1], 6);
  const total = Math.round(
    (Date.parse(`${last}T00:00:00.000Z`) - Date.parse(`${first}T00:00:00.000Z`)) / DAY_MS,
  );
  return Array.from({ length: total + 1 }, (_, index) => addDays(first, index));
}

/** Plan week number containing a local date, or `null`. */
export function weekNoOf(plan: Plan, localDate: string): number | null {
  const found = plan.weeks.find(
    (week) => week.startDate <= localDate && localDate <= addDays(week.startDate, 6),
  );
  return found === undefined ? null : found.weekNo;
}

/** The ownership sets of one demo dataset (dates, sessions, activities, weeks). */
export interface DemoOwnership {
  readonly dates: ReadonlySet<string>;
  readonly sessionIds: ReadonlySet<string>;
  readonly activityIds: ReadonlySet<string>;
  readonly weekNos: ReadonlySet<number>;
  readonly exerciseIds: ReadonlySet<string>;
}

let cachedOwnership: DemoOwnership | undefined;

export function demoOwnership(data: DemoData = demoData()): DemoOwnership {
  if (data === cachedDemoData && cachedOwnership !== undefined) {
    return cachedOwnership;
  }
  const dates = new Set<string>(planDates(data.plan));
  for (const activity of data.activities) {
    dates.add(activity.localDate);
  }
  for (const review of data.runReviews) {
    dates.add(review.sessionDate);
  }
  for (const review of data.strengthReviews) {
    dates.add(review.date);
  }
  const sessions = data.plan.weeks.flatMap((week) => week.sessions);
  const ownership: DemoOwnership = {
    dates,
    sessionIds: new Set(sessions.map((session) => session.id)),
    activityIds: new Set(data.activities.map((activity) => activity.id)),
    weekNos: new Set(data.plan.weeks.map((week) => week.weekNo)),
    exerciseIds: new Set(
      data.strengthReviews.flatMap((review) => review.exercises.map((item) => item.exerciseId)),
    ),
  };
  if (data === cachedDemoData) {
    cachedOwnership = ownership;
  }
  return ownership;
}

/** True when an advice line names a date and any linked session/activity the dataset owns. */
export function adviceOwnedBy(advice: EngineAdvice, data: DemoData = demoData()): boolean {
  const ownership = demoOwnership(data);
  return (
    ownership.dates.has(advice.date) &&
    (advice.plannedSessionId === null || ownership.sessionIds.has(advice.plannedSessionId)) &&
    (advice.activityId === null || ownership.activityIds.has(advice.activityId))
  );
}

/** True when a draft targets a plan week/session and (for strength) an exercise the dataset owns. */
export function draftOwnedBy(draft: AdjustmentDraft, data: DemoData = demoData()): boolean {
  const ownership = demoOwnership(data);
  const weekOwned = draft.targetWeekNo !== null && ownership.weekNos.has(draft.targetWeekNo);
  const sessionOwned =
    draft.targetSessionId === null || ownership.sessionIds.has(draft.targetSessionId);
  const exercise = draft.params.exerciseId;
  const exerciseOwned = typeof exercise !== 'string' || ownership.exerciseIds.has(exercise);
  return weekOwned && sessionOwned && exerciseOwned;
}

/* -------------------------------------------------------------------------- */
/* In-memory StorageAdapter double                                            */
/* -------------------------------------------------------------------------- */

export interface AdapterHarness {
  readonly adapter: StorageAdapter;
  readonly writes: { readonly collection: CollectionName; readonly record: SyncableRecord }[];
  readonly deletes: { readonly collection: CollectionName; readonly id: string }[];
  readonly calls: {
    readonly read: number;
    readonly write: number;
    readonly list: number;
    readonly delete: number;
    readonly export: number;
    readonly import: number;
  };
  seed(collection: CollectionName, records: readonly SyncableRecord[]): void;
  records(collection: CollectionName): SyncableRecord[];
  recordCount(collection: CollectionName): number;
  totalRecords(): number;
  writeCollections(): readonly CollectionName[];
}

function cloneRecord<T>(record: T): T {
  return JSON.parse(JSON.stringify(record)) as T;
}

function emptyBlob(): ExportBlob {
  const collections = {} as Record<CollectionName, SyncableRecord[]>;
  for (const collection of COLLECTION_NAMES) {
    collections[collection] = [];
  }
  return {
    schemaVersion: 2,
    exportedAt: DEMO_NOW,
    checksum: `sha256:${'0'.repeat(64)}`,
    collections,
  };
}

/** Recording in-memory adapter: write upserts by id, list honours query, no network. */
export function createFakeAdapter(): AdapterHarness {
  const store = {} as Record<CollectionName, Map<string, SyncableRecord>>;
  for (const collection of COLLECTION_NAMES) {
    store[collection] = new Map();
  }
  const writes: AdapterHarness['writes'] = [];
  const deletes: AdapterHarness['deletes'] = [];
  const calls = { read: 0, write: 0, list: 0, delete: 0, export: 0, import: 0 };
  const subscribers = new Set<(change: StorageChange) => void>();

  const adapter: StorageAdapter = {
    async read(collection: CollectionName, id: string): Promise<SyncableRecord | null> {
      calls.read += 1;
      const record = store[collection].get(id);
      return record === undefined ? null : cloneRecord(record);
    },
    async write(collection: CollectionName, record: SyncableRecord): Promise<void> {
      calls.write += 1;
      store[collection].set(record.id, cloneRecord(record));
      writes.push({ collection, record: cloneRecord(record) });
      for (const callback of [...subscribers]) {
        callback({ collection, id: record.id, type: 'write' });
      }
    },
    async list(collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]> {
      calls.list += 1;
      let rows = [...store[collection].values()];
      if (query?.includeDeleted !== true) {
        rows = rows.filter((record) => record.deletedAt === null);
      }
      if (query?.ids !== undefined) {
        const allowed = new Set(query.ids);
        rows = rows.filter((record) => allowed.has(record.id));
      }
      rows = rows.slice(query?.offset ?? 0);
      if (query?.limit !== undefined) {
        rows = rows.slice(0, query.limit);
      }
      return rows.map(cloneRecord);
    },
    async delete(collection: CollectionName, id: string): Promise<void> {
      calls.delete += 1;
      deletes.push({ collection, id });
      store[collection].delete(id);
    },
    async export(): Promise<ExportBlob> {
      calls.export += 1;
      return emptyBlob();
    },
    async import(): Promise<ImportResult> {
      calls.import += 1;
      return { added: 0, updated: 0, deleted: 0, skipped: 0 };
    },
    onChange: (callback: (change: StorageChange) => void) => {
      subscribers.add(callback);
      return () => {
        subscribers.delete(callback);
      };
    },
  };

  return {
    adapter,
    writes,
    deletes,
    calls,
    seed(collection: CollectionName, records: readonly SyncableRecord[]): void {
      for (const record of records) {
        store[collection].set(record.id, cloneRecord(record));
      }
    },
    records(collection: CollectionName): SyncableRecord[] {
      return [...store[collection].values()].map(cloneRecord);
    },
    recordCount(collection: CollectionName): number {
      return store[collection].size;
    },
    totalRecords(): number {
      return COLLECTION_NAMES.reduce((sum, collection) => sum + store[collection].size, 0);
    },
    writeCollections(): readonly CollectionName[] {
      return writes.map((call) => call.collection);
    },
  };
}

/** Injected `AppServices` with a fixed clock instant and zone (no host clock). */
export function makeServices(
  input: AdapterHarness | StorageAdapter,
  nowIso: string = DEMO_NOW,
  timeZone: string = TIME_ZONE,
): AppServices {
  const adapter = 'adapter' in input ? input.adapter : input;
  return {
    adapter,
    now: () => nowIso,
    timeZone,
  };
}

export interface SeededDemo {
  readonly harness: AdapterHarness;
  readonly services: AppServices;
}

/** Seed the in-memory adapter through the button's own loader path at `nowIso`. */
export async function seededDemo(nowIso: string = DEMO_NOW): Promise<SeededDemo> {
  const harness = createFakeAdapter();
  const services = makeServices(harness, nowIso);
  await loadDemoData(services);
  return { harness, services };
}

const asRecord = (record: unknown): SyncableRecord => record as SyncableRecord;

/** Adapter write loop equivalent to the loader for a generated/trimmed dataset (REQ-F03-3). */
export function writeDemoDataToAdapter(harness: AdapterHarness, data: DemoData): void {
  harness.seed('profile', [asRecord(data.profile), asRecord(data.goal)]);
  harness.seed('plans', [asRecord(data.plan)]);
  harness.seed('activities', data.activities.map(asRecord));
  const laps = data.activities.flatMap((activity) =>
    activity.laps.map((lap) =>
      asRecord({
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
      }),
    ),
  );
  harness.seed('laps', laps);
  harness.seed('strength', data.strengthSessions.map(asRecord));
  harness.seed('settings', [asRecord(data.settings)]);
  harness.seed('runReviews', data.runReviews.map(asRecord));
  harness.seed('strengthReviews', data.strengthReviews.map(asRecord));
  harness.seed('followUps', data.followUps.map(asRecord));
  harness.seed('weeklyReviews', data.weeklyReviews.map(asRecord));
}

/* -------------------------------------------------------------------------- */
/* Trimmed datasets (same generator and seed)                                 */
/* -------------------------------------------------------------------------- */

/** The demo dataset with every challenge subset removed (no R16 trigger by construction). */
export function withoutChallenges(data: DemoData): DemoData {
  return {
    ...data,
    runReviews: data.runReviews.map((review) => ({ ...review, challenges: [] })),
    strengthReviews: data.strengthReviews.map((review) => ({ ...review, challenges: [] })),
  };
}

/** The demo dataset with the skipped/shortened session subset removed (no R17 trigger). */
export function withoutSkippedSessions(data: DemoData): DemoData {
  return {
    ...data,
    runReviews: data.runReviews.filter(
      (review) => review.completion !== 'skipped' && review.completion !== 'shortened',
    ),
  };
}

/** The demo dataset with the strength subset removed (no R18/R19/R20/R21 trigger). */
export function withoutStrengthSubset(data: DemoData): DemoData {
  return {
    ...data,
    strengthSessions: [],
    strengthReviews: [],
    followUps: [],
  };
}

/** The demo dataset with no activity and no review (no history at all). */
export function withoutActivityOrReview(data: DemoData): DemoData {
  return {
    ...data,
    activities: [],
    laps: [],
    runReviews: [],
    strengthSessions: [],
    strengthReviews: [],
    followUps: [],
  };
}

/* -------------------------------------------------------------------------- */
/* Engine evidence (app path: loadEngineRecords -> buildEvaluateContext -> evaluate) */
/* -------------------------------------------------------------------------- */

export interface EvidenceAdvice {
  readonly nowDate: string;
  readonly advice: EngineAdvice;
}

export interface EvidenceDraft {
  readonly nowDate: string;
  readonly draft: AdjustmentDraft;
}

export interface RuleEvidenceEntry {
  readonly ruleId: string;
  readonly advice: readonly EvidenceAdvice[];
  readonly drafts: readonly EvidenceDraft[];
}

export interface RuleEvidence {
  readonly byRule: ReadonlyMap<string, RuleEvidenceEntry>;
  readonly adviceRuleIds: ReadonlySet<string>;
  readonly draftRuleIds: ReadonlySet<string>;
  readonly firedRuleIds: ReadonlySet<string>;
}

export interface ReadOnlyDemo {
  readonly harness: AdapterHarness;
  readonly loaded: Awaited<ReturnType<typeof loadEngineRecords>>;
  readonly data: DemoData;
}

let cachedReadOnly: Promise<ReadOnlyDemo> | undefined;

async function readOnlyDemo(): Promise<ReadOnlyDemo> {
  cachedReadOnly ??= (async () => {
    const { harness, services } = await seededDemo(DEMO_NOW);
    const loaded = await loadEngineRecords(services);
    const data = demoData();
    if (loaded.plan === null) {
      throw new Error('fixture: the demo loader wrote no plan');
    }
    if (loaded.plan.weeks[0]?.startDate !== START_DATE) {
      throw new Error(
        `fixture: loader start ${loaded.plan.weeks[0]?.startDate ?? '(none)'} !== ${START_DATE}`,
      );
    }
    return { harness, loaded, data };
  })();
  return cachedReadOnly;
}

/** Evaluate one app-path context at `localDate` over the read-only demo records. */
export async function evaluateDemoAt(
  localDate: string,
): Promise<{ advice: EngineAdvice[]; adjustments: AdjustmentDraft[] }> {
  const { harness, loaded } = await readOnlyDemo();
  const services = makeServices(harness, nowOn(localDate));
  const context = buildEvaluateContext(services, loaded);
  return evaluate(null, context);
}

/** Evaluate over every plan date of a seeded adapter and return the rule evidence map. */
export function collectEvidence(
  loaded: Awaited<ReturnType<typeof loadEngineRecords>>,
  harness: AdapterHarness,
  dates: readonly string[],
): RuleEvidence {
  const byRule = new Map<
    string,
    { ruleId: string; advice: EvidenceAdvice[]; drafts: EvidenceDraft[] }
  >();
  const adviceRuleIds = new Set<string>();
  const draftRuleIds = new Set<string>();

  for (const date of dates) {
    const services = makeServices(harness, nowOn(date));
    const context: EvaluateContext = buildEvaluateContext(services, loaded);
    const result = evaluate(null, context);
    for (const advice of result.advice) {
      const ruleId = advice.ruleId;
      adviceRuleIds.add(ruleId);
      const existing = byRule.get(ruleId) ?? { ruleId, advice: [], drafts: [] };
      existing.advice.push({ nowDate: date, advice });
      byRule.set(ruleId, existing);
    }
    for (const draft of result.adjustments) {
      const ruleId = draft.ruleId;
      if (ruleId === null) {
        continue;
      }
      draftRuleIds.add(ruleId);
      const existing = byRule.get(ruleId) ?? { ruleId, advice: [], drafts: [] };
      existing.drafts.push({ nowDate: date, draft });
      byRule.set(ruleId, existing);
    }
  }

  return {
    byRule,
    adviceRuleIds,
    draftRuleIds,
    firedRuleIds: new Set([...adviceRuleIds, ...draftRuleIds]),
  };
}

let cachedEvidence: Promise<RuleEvidence> | undefined;

/** Cached rule evidence over the 12-week demo dataset through the app's engine path. */
export async function ruleEvidence(): Promise<RuleEvidence> {
  cachedEvidence ??= (async () => {
    const { harness, loaded, data } = await readOnlyDemo();
    return collectEvidence(loaded, harness, planDates(data.plan));
  })();
  return cachedEvidence;
}

/** Rule id, code and plain-English `why` from the engine registry. */
export function ruleOf(ruleId: string): (typeof RULES)[number] {
  const rule = RULES.find((candidate) => candidate.id === ruleId);
  if (rule === undefined) {
    throw new Error(`fixture: rule ${ruleId} is not registered`);
  }
  return rule;
}

/** The trimmed-data rule ids across every plan date (same generator, fresh seed input). */
export async function trimmedRuleIds(
  trim: (data: DemoData) => DemoData,
): Promise<{ adviceRuleIds: string[]; draftRuleIds: string[]; firedRuleIds: string[] }> {
  const data = trim(freshDemoData());
  const harness = createFakeAdapter();
  writeDemoDataToAdapter(harness, data);
  const services = makeServices(harness, DEMO_NOW);
  const loaded = await loadEngineRecords(services);
  if (loaded.plan === null) {
    throw new Error('fixture: the trimmed dataset has no plan');
  }
  const evidence = collectEvidence(loaded, harness, planDates(loaded.plan));
  return {
    adviceRuleIds: [...evidence.adviceRuleIds].sort(),
    draftRuleIds: [...evidence.draftRuleIds].sort(),
    firedRuleIds: [...evidence.firedRuleIds].sort(),
  };
}

/** An `EvaluateContext` built by the app for the read-only demo records at `localDate`. */
export async function demoContextAt(localDate: string): Promise<EvaluateContext> {
  const { harness, loaded } = await readOnlyDemo();
  return buildEvaluateContext(makeServices(harness, nowOn(localDate)), loaded);
}

/** Baseline/paces oracle for the demo profile at a local date (from `@coach/fitness`). */
export function demoBaselineAt(
  localDate: string,
): NonNullable<ReturnType<typeof selectBaselineVdot>> {
  const baseline = selectBaselineVdot(demoData().profile.results, localDate);
  if (baseline === null) {
    throw new Error(`fixture: no baseline at ${localDate}`);
  }
  return baseline;
}

export function demoPacesAt(localDate: string): ReturnType<typeof trainingPaces> {
  return trainingPaces(demoBaselineAt(localDate).vdot);
}

/** Planned sessions of the plan whose date equals `localDate`. */
export function sessionsOn(plan: Plan, localDate: string): PlannedSession[] {
  return plan.weeks
    .flatMap((week) => week.sessions)
    .filter((session) => session.date === localDate);
}

/** The demo activity with the largest distance (a concrete activity link target). */
export function longestActivity(data: DemoData = demoData()): Activity {
  const sorted = [...data.activities].sort((left, right) => right.distanceM - left.distanceM);
  const first = sorted[0];
  if (first === undefined) {
    throw new Error('fixture: demo data has no activity');
  }
  return first;
}

/** An adjustment of the demo store with the given rule id and status, or throws. */
export function adjustmentOf(
  adjustments: readonly Adjustment[],
  ruleId: string,
  status?: Adjustment['status'],
): Adjustment {
  const found = adjustments.find(
    (adjustment) =>
      adjustment.ruleId === ruleId && (status === undefined || adjustment.status === status),
  );
  if (found === undefined) {
    throw new Error(`fixture: no adjustment ${ruleId}${status === undefined ? '' : `:${status}`}`);
  }
  return found;
}
