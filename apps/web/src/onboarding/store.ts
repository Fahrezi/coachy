import {
  createUlid,
  fitnessProfileSchema,
  goalSchema,
  planSchema,
  RECORD_SCHEMA_VERSION,
  type FitnessProfile,
  type Goal,
  type Plan,
} from '@coach/shared';
import type { StorageAdapter, SyncableRecord } from '@coach/storage';

import type { AppServices } from '../app/services';
import type { FitnessProfileInput, GoalInput } from './types';

/**
 * The onboarding / Fitness persistence helpers (REQ-F02-2, REQ-F02-3, REQ-F02-7, DR-110 B).
 *
 * No new collection exists: the goal and the fitness profile both live in the generic `profile`
 * collection (each read validates with its own zod schema) and the plan lives in `plans`. Every
 * write is round-tripped through the shared zod schema; every read ignores a record that does not
 * validate and reports it as missing, so a malformed stored row never crashes a screen.
 * Selection rule: newest `updatedAt` wins, ties broken by `id` ascending (DR-110 B).
 */
export const PROFILE_COLLECTION = 'profile' as const;
export const PLANS_COLLECTION = 'plans' as const;

/** The three newest records the wizard and Fitness screen read. */
export interface WizardRecords {
  readonly goal: Goal | null;
  readonly profile: FitnessProfile | null;
  readonly plan: Plan | null;
}

/** Read and validate every stored profile-collection record; invalid rows are ignored. */
async function listParsed<T>(
  adapter: StorageAdapter,
  collection: typeof PROFILE_COLLECTION | typeof PLANS_COLLECTION,
  parse: (record: SyncableRecord) => T | null,
): Promise<T[]> {
  const records = await adapter.list(collection);
  const parsed: T[] = [];

  for (const record of records) {
    const value = parse(record);

    if (value !== null) {
      parsed.push(value);
    }
  }

  return parsed;
}

function parseWith<T>(schema: {
  safeParse: (value: unknown) => { success: true; data: T } | { success: false };
}): (record: SyncableRecord) => T | null {
  return (record) => {
    const result = schema.safeParse(record);

    return result.success ? result.data : null;
  };
}

/** Newest `updatedAt`; a tie keeps the smaller id (DR-110 B). */
export function pickNewest<T extends { updatedAt: string; id: string }>(
  records: readonly T[],
): T | null {
  let newest: T | null = null;

  for (const candidate of records) {
    if (newest === null) {
      newest = candidate;
      continue;
    }

    const candidateMs = Date.parse(candidate.updatedAt);
    const currentMs = Date.parse(newest.updatedAt);

    if (candidateMs > currentMs) {
      newest = candidate;
      continue;
    }

    if (candidateMs === currentMs && candidate.id.localeCompare(newest.id) < 0) {
      newest = candidate;
    }
  }

  return newest;
}

/** The newest valid goal, fitness profile and plan (DR-110 B). */
export async function loadWizardRecords(services: AppServices): Promise<WizardRecords> {
  const [goals, profiles, plans] = await Promise.all([
    listParsed(services.adapter, PROFILE_COLLECTION, parseWith(goalSchema)),
    listParsed(services.adapter, PROFILE_COLLECTION, parseWith(fitnessProfileSchema)),
    listParsed(services.adapter, PLANS_COLLECTION, parseWith(planSchema)),
  ]);

  return {
    goal: pickNewest(goals),
    profile: pickNewest(profiles),
    plan: pickNewest(plans),
  };
}

export function goalInputFromRecord(goal: Goal): GoalInput {
  return {
    distance_m: goal.distance_m,
    time_s: goal.time_s,
    raceDate: goal.raceDate,
    ...(goal.bGoalTimeS === undefined ? {} : { bGoalTimeS: goal.bGoalTimeS }),
  };
}

export function profileInputFromRecord(profile: FitnessProfile): FitnessProfileInput {
  return {
    results: profile.results.map((result) => ({ ...result })),
    longestRecentRunKm: profile.longestRecentRunKm,
    avgWeeklyKm4w: profile.avgWeeklyKm4w,
    runsPerWeek: profile.runsPerWeek,
    runDays: [...profile.runDays],
    strengthDays: [...profile.strengthDays],
    experienceMonths: profile.experienceMonths,
    injuryHistory: profile.injuryHistory,
    ...(profile.restingHr === undefined ? {} : { restingHr: profile.restingHr }),
    ...(profile.maxHr === undefined ? {} : { maxHr: profile.maxHr }),
    ...(profile.age === undefined ? {} : { age: profile.age }),
  };
}

function newRecordId(nowIso: string): string {
  return createUlid(Date.parse(nowIso), (count) =>
    globalThis.crypto.getRandomValues(new Uint8Array(count)),
  );
}

function envelope(
  nowIso: string,
  existing: { id: string; createdAt: string } | null,
): {
  id: string;
  schemaVersion: typeof RECORD_SCHEMA_VERSION;
  createdAt: string;
  updatedAt: string;
  deletedAt: null;
} {
  return {
    id: existing === null ? newRecordId(nowIso) : existing.id,
    schemaVersion: RECORD_SCHEMA_VERSION,
    createdAt: existing === null ? nowIso : existing.createdAt,
    updatedAt: nowIso,
    deletedAt: null,
  };
}

/** Validate, round-trip and write the goal record. */
export async function writeGoalRecord(
  services: AppServices,
  input: GoalInput,
  existing: Goal | null = null,
): Promise<Goal> {
  const nowIso = services.now();
  const candidate = {
    ...envelope(nowIso, existing),
    distance_m: input.distance_m,
    time_s: input.time_s,
    raceDate: input.raceDate,
    ...(input.bGoalTimeS === undefined ? {} : { bGoalTimeS: input.bGoalTimeS }),
  };
  const parsed = goalSchema.parse(candidate);

  await services.adapter.write(PROFILE_COLLECTION, parsed);

  return parsed;
}

/** Validate, round-trip and write the fitness profile record. */
export async function writeProfileRecord(
  services: AppServices,
  input: FitnessProfileInput,
  existing: FitnessProfile | null = null,
): Promise<FitnessProfile> {
  const nowIso = services.now();
  const candidate = {
    ...envelope(nowIso, existing),
    results: input.results.map((result) => ({ ...result })),
    longestRecentRunKm: input.longestRecentRunKm,
    avgWeeklyKm4w: input.avgWeeklyKm4w,
    runsPerWeek: input.runsPerWeek,
    runDays: [...input.runDays],
    strengthDays: [...input.strengthDays],
    experienceMonths: input.experienceMonths,
    injuryHistory: input.injuryHistory,
    ...(input.restingHr === undefined ? {} : { restingHr: input.restingHr }),
    ...(input.maxHr === undefined ? {} : { maxHr: input.maxHr }),
    ...(input.age === undefined ? {} : { age: input.age }),
  };
  const parsed = fitnessProfileSchema.parse(candidate);

  await services.adapter.write(PROFILE_COLLECTION, parsed);

  return parsed;
}

/** Validate, round-trip and write the generated plan record. */
export async function writePlanRecord(services: AppServices, plan: Plan): Promise<Plan> {
  const parsed = planSchema.parse(plan);

  await services.adapter.write(PLANS_COLLECTION, parsed);

  return parsed;
}

/**
 * The wizard step a fresh mount starts on, derived only from the saved records (REQ-F02-1):
 * no goal -> step 1; goal only -> step 2; profile without availability -> step 3; a saved plan ->
 * step 6; otherwise step 4.
 */
export function deriveStepId(records: WizardRecords): 1 | 2 | 3 | 4 | 6 {
  if (records.goal === null) {
    return 1;
  }

  if (records.profile === null) {
    return 2;
  }

  if (records.plan !== null) {
    return 6;
  }

  if (records.profile.runDays.length === 0 && records.profile.strengthDays.length === 0) {
    return 3;
  }

  return 4;
}
