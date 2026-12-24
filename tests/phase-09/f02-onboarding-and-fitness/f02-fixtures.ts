/**
 * Phase 09 F02 acceptance fixtures, deterministic adapter, oracles and a
 * filename-agnostic loader for the contracted F02 module exports.
 *
 * Written from `docs/reports/phase-09/features/F02-onboarding-and-fitness.md`,
 * the phase-09 plan and DR-107..DR-114. The expected values come from the
 * `@coach/fitness` / `@coach/planner` public barrels and the Appendix A values,
 * never from the F02 UI under test.
 */
import builtinTemplateRaw from '../../../templates/marathon-2day-v1.json?raw';

import {
  equivalentTime,
  feasibility,
  selectBaselineVdot,
  trainingPaces,
  type TrainingPaces,
} from '@coach/fitness';
import {
  diffPlans,
  generatePlan,
  parseTemplate,
  rebaselinePlan,
  TemplateValidationError,
  type GeneratePlanResult,
  type PlanDiff,
  type TemplateIssue,
} from '@coach/planner';
import {
  toLocalDate,
  type FitnessProfile,
  type Goal,
  type Plan,
  type Template,
} from '@coach/shared';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type ExportBlob,
  type ImportResult,
  type ListQuery,
  type StorageAdapter,
  type SyncableRecord,
} from '@coach/storage';

import type { AppServices } from '../../../apps/web/src/app/services';

export const TIME_ZONE = 'Asia/Jakarta';
/** Wednesday 2026-11-25 local: the next Monday is unambiguous (2026-11-30). */
export const WIZARD_NOW = '2026-11-25T05:00:00.000Z';
/** Sunday 2026-12-06 local: freezes the first plan week and leaves future weeks. */
export const FITNESS_NOW = '2026-12-06T05:00:00.000Z';
export const SEED_TIME = '2026-11-20T05:00:00.000Z';
export const GOAL_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAV';
export const PROFILE_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAW';
export const XSS_PAYLOAD = '<script>alert(1)</script>';
export const XSS_IMG = '<img src=x onerror=alert(1)>';

export type GoalInput = Omit<
  Goal,
  'id' | 'schemaVersion' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;
export type FitnessProfileInput = Omit<
  FitnessProfile,
  'id' | 'schemaVersion' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;

/** Appendix A goal: marathon in 4:00:00 on 2027-06-20. */
export const APPENDIX_A_GOAL: GoalInput = {
  distance_m: 42_195,
  time_s: 14_400,
  raceDate: '2027-06-20',
};

/** Appendix A result: half marathon 2:22:22 on 2026-08-23, all-out. */
export const APPENDIX_A_RESULT = {
  distance_m: 21_097.5,
  time_s: 8_542,
  date: '2026-08-23',
  allOut: true,
};

/** Appendix A synthetic demo profile. */
export const APPENDIX_A_PROFILE: FitnessProfileInput = {
  results: [APPENDIX_A_RESULT],
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 20,
  runsPerWeek: 2,
  runDays: ['sat', 'sun'],
  strengthDays: ['mon', 'wed', 'thu'],
  experienceMonths: 7,
  injuryHistory: 'none',
};

export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

export function builtinTemplateText(): string {
  return builtinTemplateRaw;
}

export function builtinTemplate(): Template {
  return parseTemplate(builtinTemplateText());
}

export function templateDoc(): Record<string, unknown> {
  return JSON.parse(builtinTemplateText()) as Record<string, unknown>;
}

export function templateWith(mutator: (doc: Record<string, unknown>) => void): string {
  const doc = templateDoc();
  mutator(doc);
  return JSON.stringify(doc);
}

export function templateIssuesFor(text: string): readonly TemplateIssue[] {
  try {
    parseTemplate(text);
  } catch (error) {
    if (error instanceof TemplateValidationError) {
      return error.issues;
    }
    throw error;
  }
  throw new Error('QA fixture problem: the template unexpectedly parsed');
}

export function makeTemplateFile(
  text: string,
  name = 'template.json',
  type = 'application/json',
): File {
  return new File([text], name, { type });
}

/* -------------------------------------------------------------------------- */
/* Pure date arithmetic (tests only, UTC)                                      */
/* -------------------------------------------------------------------------- */

function utcMs(localDate: string): number {
  const [year, month, day] = localDate.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function utcDate(ms: number): string {
  const value = new Date(ms);
  const month = String(value.getUTCMonth() + 1).padStart(2, '0');
  const day = String(value.getUTCDate()).padStart(2, '0');
  return `${value.getUTCFullYear()}-${month}-${day}`;
}

export function addDays(localDate: string, days: number): string {
  return utcDate(utcMs(localDate) + days * 86_400_000);
}

export function mondayOf(localDate: string): string {
  const ms = utcMs(localDate);
  const weekday = new Date(ms).getUTCDay();
  const offset = (weekday + 6) % 7;
  return utcDate(ms - offset * 86_400_000);
}

export function nextMonday(localDate: string): string {
  const monday = mondayOf(localDate);
  return monday === localDate ? monday : addDays(monday, 7);
}

export function weeksBetween(startMonday: string, endMonday: string): number {
  return Math.round((utcMs(endMonday) - utcMs(startMonday)) / (7 * 86_400_000));
}

export function localDateOf(nowIso: string, timeZone = TIME_ZONE): string {
  return toLocalDate(nowIso, timeZone);
}

export function defaultPlanStartDate(nowIso = WIZARD_NOW): string {
  return nextMonday(localDateOf(nowIso));
}

export function weeksAvailableFor(nowIso: string, raceDate: string): number {
  return weeksBetween(nextMonday(localDateOf(nowIso)), mondayOf(raceDate)) + 1;
}

export function formatTimeInput(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/* -------------------------------------------------------------------------- */
/* Oracles                                                                     */
/* -------------------------------------------------------------------------- */

export function baselineFor(
  profile: FitnessProfileInput = APPENDIX_A_PROFILE,
  nowIso = WIZARD_NOW,
): { currentVdot: number; confidence: 'measured' | 'stale' } {
  const selected = selectBaselineVdot(profile.results, localDateOf(nowIso));
  if (selected === null) {
    throw new Error('QA fixture problem: the profile has no selectable baseline');
  }
  return { currentVdot: selected.vdot, confidence: selected.confidence };
}

export function ownerFeasibility(
  nowIso = WIZARD_NOW,
  goal: GoalInput = APPENDIX_A_GOAL,
  profile: FitnessProfileInput = APPENDIX_A_PROFILE,
) {
  const baseline = baselineFor(profile, nowIso);
  return feasibility(
    baseline.currentVdot,
    goal.distance_m,
    goal.time_s,
    weeksAvailableFor(nowIso, goal.raceDate),
  );
}

export function ownerPaces(
  profile: FitnessProfileInput = APPENDIX_A_PROFILE,
  nowIso = WIZARD_NOW,
): TrainingPaces {
  return trainingPaces(baselineFor(profile, nowIso).currentVdot);
}

export function predictedGoalTime(
  profile: FitnessProfileInput = APPENDIX_A_PROFILE,
  goal: GoalInput = APPENDIX_A_GOAL,
  nowIso = WIZARD_NOW,
): number {
  return equivalentTime(baselineFor(profile, nowIso).currentVdot, goal.distance_m);
}

export function ownerPreviewResult(
  startDate = defaultPlanStartDate(WIZARD_NOW),
  nowIso = WIZARD_NOW,
  profile: FitnessProfileInput = APPENDIX_A_PROFILE,
  goal: GoalInput = APPENDIX_A_GOAL,
): GeneratePlanResult {
  return generatePlan(builtinTemplate(), profile, goal, baselineFor(profile, nowIso), startDate);
}

export function ownerPlanForFitness(startDate = '2026-11-30', nowIso = WIZARD_NOW): Plan {
  return ownerPreviewResult(startDate, nowIso).plan;
}

export function expectedRebaseline(
  plan: Plan,
  profile: FitnessProfileInput,
  nowIso = FITNESS_NOW,
): { next: Plan; diff: PlanDiff; currentVdot: number } {
  const baseline = baselineFor(profile, nowIso);
  const localNow = localDateOf(nowIso);
  const result = rebaselinePlan(plan, baseline.currentVdot, localNow);
  return {
    next: result.newPlan,
    diff: diffPlans(plan, result.newPlan),
    currentVdot: baseline.currentVdot,
  };
}

export function fasterProfile(timeS = 6_900): FitnessProfileInput {
  return {
    ...APPENDIX_A_PROFILE,
    results: [{ ...APPENDIX_A_RESULT, time_s: timeS }],
  };
}

/* -------------------------------------------------------------------------- */
/* Records and the in-memory adapter                                           */
/* -------------------------------------------------------------------------- */

export function makeGoalRecord(
  overrides: Partial<GoalInput> & Record<string, unknown> = {},
): SyncableRecord & Record<string, unknown> {
  return {
    id: GOAL_ID,
    schemaVersion: 1,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    deletedAt: null,
    ...APPENDIX_A_GOAL,
    ...overrides,
  };
}

export function makeProfileRecord(
  overrides: Partial<FitnessProfileInput> & Record<string, unknown> = {},
): SyncableRecord & Record<string, unknown> {
  return {
    id: PROFILE_ID,
    schemaVersion: 1,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    deletedAt: null,
    ...APPENDIX_A_PROFILE,
    ...overrides,
  };
}

export interface MemoryAdapter {
  readonly adapter: StorageAdapter;
  readonly storage: Map<CollectionName, SyncableRecord[]>;
  readonly writes: { collection: CollectionName; record: SyncableRecord }[];
  readonly deletes: { collection: CollectionName; id: string }[];
  readonly reads: { collection: CollectionName; id?: string }[];
  readonly lists: { collection: CollectionName; query?: ListQuery }[];
  seed(collection: CollectionName, record: SyncableRecord): void;
  rows(collection: CollectionName): readonly SyncableRecord[];
  setFailWrite(predicate: ((collection: CollectionName) => boolean) | null): void;
  setLoadGate(gate: Promise<void> | null, fail?: boolean): void;
}

/**
 * Stateful in-memory `StorageAdapter` double: writes are visible to a remount,
 * reads/lists can be gated/failed for loading/error/retry tests, and every
 * mutation/read is recorded.
 */
export function createMemoryAdapter(): MemoryAdapter {
  const storage = new Map<CollectionName, SyncableRecord[]>();
  for (const name of COLLECTION_NAMES) {
    storage.set(name, []);
  }
  const writes: MemoryAdapter['writes'] = [];
  const deletes: MemoryAdapter['deletes'] = [];
  const reads: MemoryAdapter['reads'] = [];
  const lists: MemoryAdapter['lists'] = [];
  let failWrite: ((collection: CollectionName) => boolean) | null = null;
  let loadGate: Promise<void> | null = null;
  let loadFail = false;

  const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
  const collection = (name: CollectionName): SyncableRecord[] => {
    const rows = storage.get(name);
    if (rows === undefined) throw new Error(`unknown collection ${name}`);
    return rows;
  };
  const waitGate = async (): Promise<void> => {
    if (loadGate !== null) await loadGate;
    if (loadFail) throw new Error('storage offline');
  };

  const adapter: StorageAdapter = {
    read: (async (name: CollectionName, id?: string) => {
      reads.push({ collection: name, id });
      await waitGate();
      const rows = collection(name);
      if (id === undefined) return clone(rows) as unknown as SyncableRecord;
      return clone(rows.find((row) => row.id === id) ?? null);
    }) as StorageAdapter['read'],
    write: async (name: CollectionName, record: SyncableRecord) => {
      if (failWrite?.(name) === true) throw new Error('storage offline');
      writes.push({ collection: name, record: clone(record) });
      const rows = collection(name);
      const at = rows.findIndex((row) => row.id === record.id);
      if (at === -1) rows.push(clone(record));
      else rows[at] = clone(record);
    },
    list: async (name: CollectionName, query?: ListQuery) => {
      lists.push({ collection: name, query });
      await waitGate();
      const rows = collection(name);
      const visible =
        query?.includeDeleted === true ? rows : rows.filter((row) => row.deletedAt === null);
      return clone(visible);
    },
    delete: async (name: CollectionName, id: string) => {
      deletes.push({ collection: name, id });
      const rows = collection(name);
      const at = rows.findIndex((row) => row.id === id);
      if (at !== -1) rows.splice(at, 1);
    },
    export: async (): Promise<ExportBlob> => ({
      schemaVersion: 2,
      exportedAt: WIZARD_NOW,
      checksum: `sha256:${'0'.repeat(64)}`,
      collections: Object.fromEntries(
        COLLECTION_NAMES.map((name) => [name, clone(collection(name))]),
      ) as ExportBlob['collections'],
    }),
    import: async (): Promise<ImportResult> => ({
      added: 0,
      updated: 0,
      deleted: 0,
      skipped: 0,
    }),
    onChange: () => () => undefined,
  };

  return {
    adapter,
    storage,
    writes,
    deletes,
    reads,
    lists,
    seed(name, record) {
      collection(name).push(clone(record));
    },
    rows(name) {
      return clone(collection(name));
    },
    setFailWrite(predicate) {
      failWrite = predicate;
    },
    setLoadGate(gate, fail = false) {
      loadGate = gate;
      loadFail = fail;
    },
  };
}

export interface TestServices extends AppServices {
  advanceMs(ms: number): void;
  setNow(iso: string): void;
}

export function makeTestServices(adapter: StorageAdapter, initialNow = WIZARD_NOW): TestServices {
  let current = initialNow;
  return {
    adapter,
    now: () => current,
    timeZone: TIME_ZONE,
    advanceMs(ms: number) {
      current = new Date(Date.parse(current) + ms).toISOString();
    },
    setNow(iso: string) {
      current = iso;
    },
  };
}

export function seedOwnerState(
  adapter: MemoryAdapter,
  options: { plan?: boolean; planStart?: string; planNow?: string } = {},
): Plan {
  adapter.seed('profile', makeGoalRecord());
  adapter.seed('profile', makeProfileRecord());
  const plan = ownerPlanForFitness(
    options.planStart ?? '2026-11-30',
    options.planNow ?? WIZARD_NOW,
  );
  if (options.plan !== false) adapter.seed('plans', plan);
  return plan;
}

/* -------------------------------------------------------------------------- */
/* Contract export loader (filename-agnostic)                                  */
/* -------------------------------------------------------------------------- */

const onboardingModuleMap = import.meta.glob(
  [
    '../../../apps/web/src/onboarding/**/*.{ts,tsx}',
    '!../../../apps/web/src/onboarding/**/*.test.{ts,tsx}',
  ],
  { eager: true },
) as Record<string, Record<string, unknown>>;

const fitnessModuleMap = import.meta.glob(
  [
    '../../../apps/web/src/fitness/**/*.{ts,tsx}',
    '!../../../apps/web/src/fitness/**/*.test.{ts,tsx}',
  ],
  { eager: true },
) as Record<string, Record<string, unknown>>;

function findExport(modules: Record<string, Record<string, unknown>>, name: string): unknown {
  for (const path of Object.keys(modules).sort()) {
    const module = modules[path];
    if (module !== undefined && Object.prototype.hasOwnProperty.call(module, name)) {
      return module[name];
    }
  }
  throw new Error(
    `F02 contract export "${name}" was not found in: ${Object.keys(modules).sort().join(', ') || '(no modules)'}`,
  );
}

export function onboardingExport<T = unknown>(name: string): T {
  return findExport(onboardingModuleMap, name) as T;
}

export function fitnessExport<T = unknown>(name: string): T {
  return findExport(fitnessModuleMap, name) as T;
}

export function loadedOnboardingModules(): readonly string[] {
  return Object.keys(onboardingModuleMap).sort();
}

export function loadedFitnessModules(): readonly string[] {
  return Object.keys(fitnessModuleMap).sort();
}
