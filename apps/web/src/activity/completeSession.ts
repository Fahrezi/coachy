import {
  activitySchema,
  computeLateByHours,
  createUlid,
  feltStrengthSchema,
  localDateSchema,
  planSchema,
  RECORD_SCHEMA_VERSION,
  rpeSchema,
  runReviewSchema,
  stripControlChars,
  type Activity,
  type Plan,
  type PlannedSession,
  type RunReview,
} from '@coach/shared';
import { z } from 'zod';

import type { AppServices } from '../app/services';
import { findDuplicate } from '../import/duplicates';
import { zonedInstantFromLocalDate } from '../reviews/pending';

/**
 * The Home inline-completion service (Phase 13 Tasks 6-7).
 *
 * One call saves the actual activity and its quick run review together, after validating every
 * field with the shared schemas and refusing duplicates. Reads happen before any write, so a
 * refusal (invalid input, duplicate, missing session, read failure) writes nothing. Adapter
 * failures are mapped to a typed error; nothing is logged or sent anywhere.
 */
export interface CompleteSessionInput {
  readonly planId: string;
  readonly plannedSessionId: string;
  readonly weekNo: number;
  readonly localDate: string;
  readonly distanceKm: number;
  readonly durationS: number;
  readonly avgHr?: number | null;
  readonly rpe: number;
  readonly feltStrength: number;
  readonly note?: string;
}

export type SessionCompletionErrorCode = 'invalid' | 'duplicate' | 'not-found' | 'store';

const INVALID_MESSAGE = 'Check the session fields before saving.';
const DUPLICATE_MESSAGE = 'This session is already logged on this device.';
const NOT_FOUND_MESSAGE = 'That session could not be found. Nothing was changed.';
const STORE_MESSAGE = 'The session could not be saved on this device. Nothing was changed.';

/** A typed completion failure; the UI maps each code to one translated sentence. */
export class SessionCompletionError extends Error {
  readonly code: SessionCompletionErrorCode;

  constructor(code: SessionCompletionErrorCode, message: string) {
    super(message);
    this.name = 'SessionCompletionError';
    this.code = code;
  }
}

const completeSessionInputSchema = z.object({
  planId: z.string().min(1),
  plannedSessionId: z.string().min(1),
  weekNo: z.number().int().gte(1),
  localDate: localDateSchema,
  distanceKm: z.number().finite().gt(0),
  durationS: z.number().finite().gte(0),
  avgHr: z.number().int().gte(25).lte(250).nullable().optional(),
  rpe: rpeSchema,
  feltStrength: feltStrengthSchema,
  note: z.string().optional(),
});

const MAX_NOTE_LENGTH = 200;
const METERS_PER_KM = 1000;
const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

function parseRows<T>(
  rows: readonly unknown[],
  schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false } },
): T[] {
  const parsed: T[] = [];

  for (const row of rows) {
    const result = schema.safeParse(row);

    if (result.success) {
      parsed.push(result.data);
    }
  }

  return parsed;
}

function sanitizeNote(note: string | undefined): string | null {
  if (note === undefined) {
    return null;
  }

  const cleaned = stripControlChars(note).slice(0, MAX_NOTE_LENGTH);

  return cleaned.trim() === '' ? null : cleaned;
}

function stableRecordId(seed: string, nowIso: string): string {
  const nowMs = Date.parse(nowIso);

  if (!Number.isFinite(nowMs)) {
    throw new SessionCompletionError('invalid', INVALID_MESSAGE);
  }

  return createUlid(nowMs, seededBytes(seed));
}

function seededBytes(seed: string): (count: number) => Uint8Array {
  return (count: number): Uint8Array => {
    const bytes = new Uint8Array(count);
    const length = seed.length === 0 ? 1 : seed.length;
    let hash = FNV_OFFSET_BASIS;

    for (let index = 0; index < count; index += 1) {
      hash = Math.imul(hash ^ seed.charCodeAt(index % length), FNV_PRIME) >>> 0;
      bytes[index] = hash & 0xff;
    }

    return bytes;
  };
}

async function readPlanSession(
  services: AppServices,
  planId: string,
  weekNo: number,
  plannedSessionId: string,
): Promise<PlannedSession> {
  let raw: readonly unknown[];

  try {
    raw = await services.adapter.list('plans');
  } catch {
    throw new SessionCompletionError('store', STORE_MESSAGE);
  }

  const plans = parseRows<Plan>(raw, planSchema);
  const plan = plans.find((candidate) => candidate.id === planId);

  if (plan === undefined) {
    throw new SessionCompletionError('not-found', NOT_FOUND_MESSAGE);
  }

  const week = plan.weeks.find((candidate) => candidate.weekNo === weekNo);
  const session = week?.sessions.find((candidate) => candidate.id === plannedSessionId);

  if (session === undefined) {
    throw new SessionCompletionError('not-found', NOT_FOUND_MESSAGE);
  }

  return session;
}

async function readLiveActivitiesAndReviews(
  services: AppServices,
): Promise<{ readonly activities: readonly Activity[]; readonly reviews: readonly RunReview[] }> {
  try {
    const [activityRows, reviewRows] = await Promise.all([
      services.adapter.list('activities'),
      services.adapter.list('runReviews'),
    ]);

    return {
      activities: parseRows<Activity>(activityRows, activitySchema),
      reviews: parseRows<RunReview>(reviewRows, runReviewSchema),
    };
  } catch {
    throw new SessionCompletionError('store', STORE_MESSAGE);
  }
}

interface ValidatedInput {
  readonly input: CompleteSessionInput;
  readonly distanceM: number;
  readonly note: string | null;
}

function validateInput(input: CompleteSessionInput): ValidatedInput {
  const parsed = completeSessionInputSchema.safeParse(input);

  if (!parsed.success) {
    throw new SessionCompletionError('invalid', INVALID_MESSAGE);
  }

  const distanceM = Math.round(parsed.data.distanceKm * METERS_PER_KM);

  if (distanceM <= 0) {
    throw new SessionCompletionError('invalid', INVALID_MESSAGE);
  }

  return {
    input: parsed.data,
    distanceM,
    note: sanitizeNote(parsed.data.note),
  };
}

function startTimeFor(localDate: string, timeZone: string): string {
  try {
    return zonedInstantFromLocalDate(localDate, '12:00', timeZone);
  } catch {
    throw new SessionCompletionError('invalid', INVALID_MESSAGE);
  }
}

function buildActivity(
  validated: ValidatedInput,
  services: AppServices,
  startTime: string,
): Activity {
  const { input, distanceM, note } = validated;
  const now = services.now();
  const candidate = {
    id: stableRecordId(`session-completion-activity:${input.plannedSessionId}`, now),
    schemaVersion: RECORD_SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    source: 'manual',
    startTime,
    localDate: input.localDate,
    distanceM,
    movingTimeS: input.durationS,
    avgHr: input.avgHr ?? null,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    rpe: input.rpe,
    painFlag: false,
    note,
    plannedSessionId: input.plannedSessionId,
    fileSha256: null,
    laps: [],
  };
  const parsed = activitySchema.safeParse(candidate);

  if (!parsed.success) {
    throw new SessionCompletionError('invalid', INVALID_MESSAGE);
  }

  return parsed.data;
}

function buildReview(
  validated: ValidatedInput,
  services: AppServices,
  activity: Activity,
  startTime: string,
): RunReview {
  const { input, note } = validated;
  const now = services.now();
  let lateByHours: number;

  try {
    lateByHours = computeLateByHours(startTime, now);
  } catch {
    throw new SessionCompletionError('invalid', INVALID_MESSAGE);
  }

  const candidate = {
    id: stableRecordId(`session-completion-review:${input.plannedSessionId}`, now),
    schemaVersion: RECORD_SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    plannedSessionId: input.plannedSessionId,
    activityId: activity.id,
    sessionDate: input.localDate,
    reviewedAt: now,
    lateByHours,
    feltStrength: input.feltStrength,
    rpe: input.rpe,
    completion: 'as_planned',
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
    ...(note === null ? {} : { note }),
  };
  const parsed = runReviewSchema.safeParse(candidate);

  if (!parsed.success) {
    throw new SessionCompletionError('invalid', INVALID_MESSAGE);
  }

  return parsed.data;
}

function assertNotDuplicate(
  input: CompleteSessionInput,
  startTime: string,
  distanceM: number,
  existing: { readonly activities: readonly Activity[]; readonly reviews: readonly RunReview[] },
  excludeActivityId: string | null = null,
  excludeReviewId: string | null = null,
): void {
  const liveActivities = existing.activities.filter(
    (activity) => activity.deletedAt === null && activity.id !== excludeActivityId,
  );
  const liveReviews = existing.reviews.filter(
    (review) => review.deletedAt === null && review.id !== excludeReviewId,
  );

  const linkedActivity = liveActivities.some(
    (activity) => activity.plannedSessionId === input.plannedSessionId,
  );
  const linkedReview = liveReviews.some(
    (review) => review.plannedSessionId === input.plannedSessionId,
  );
  const similar = findDuplicate(
    { fileSha256: null, startTime, distanceM },
    liveActivities,
  ).duplicate;

  if (linkedActivity || linkedReview || similar) {
    throw new SessionCompletionError('duplicate', DUPLICATE_MESSAGE);
  }
}

function lateByHoursFor(startTime: string, now: string): number {
  try {
    return computeLateByHours(startTime, now);
  } catch {
    throw new SessionCompletionError('invalid', INVALID_MESSAGE);
  }
}

function buildUpdatedActivity(
  validated: ValidatedInput,
  services: AppServices,
  startTime: string,
  existing: Activity,
): Activity {
  const now = services.now();
  const candidate = {
    ...existing,
    schemaVersion: RECORD_SCHEMA_VERSION,
    createdAt: existing.createdAt,
    updatedAt: now,
    deletedAt: null,
    startTime,
    localDate: validated.input.localDate,
    distanceM: validated.distanceM,
    movingTimeS: validated.input.durationS,
    avgHr: validated.input.avgHr ?? null,
    rpe: validated.input.rpe,
    note: validated.note,
    plannedSessionId: validated.input.plannedSessionId,
  };
  const parsed = activitySchema.safeParse(candidate);

  if (!parsed.success) {
    throw new SessionCompletionError('invalid', INVALID_MESSAGE);
  }

  return parsed.data;
}

function buildUpdatedReview(
  validated: ValidatedInput,
  services: AppServices,
  activity: Activity,
  startTime: string,
  existing: RunReview | null,
): RunReview {
  if (existing === null) {
    return buildReview(validated, services, activity, startTime);
  }

  const now = services.now();
  const lateByHours = lateByHoursFor(startTime, now);
  const base: Record<string, unknown> = { ...existing };
  delete base.note;

  const candidate = {
    ...base,
    schemaVersion: RECORD_SCHEMA_VERSION,
    createdAt: existing.createdAt,
    updatedAt: now,
    deletedAt: null,
    plannedSessionId: validated.input.plannedSessionId,
    activityId: activity.id,
    sessionDate: validated.input.localDate,
    reviewedAt: now,
    lateByHours,
    feltStrength: validated.input.feltStrength,
    rpe: validated.input.rpe,
    ...(validated.note === null ? {} : { note: validated.note }),
  };
  const parsed = runReviewSchema.safeParse(candidate);

  if (!parsed.success) {
    throw new SessionCompletionError('invalid', INVALID_MESSAGE);
  }

  return parsed.data;
}

async function writeRecords(
  services: AppServices,
  activity: Activity,
  review: RunReview,
): Promise<void> {
  try {
    await services.adapter.write('activities', activity);
  } catch {
    throw new SessionCompletionError('store', STORE_MESSAGE);
  }

  try {
    await services.adapter.write('runReviews', review);
  } catch {
    try {
      await services.adapter.delete('activities', activity.id);
    } catch {
      // Cleanup is best effort: the original failure is still reported.
    }
    throw new SessionCompletionError('store', STORE_MESSAGE);
  }
}

/**
 * Save the actual activity and its quick run review for a planned session.
 *
 * @throws {SessionCompletionError} invalid input, duplicate, missing plan/session, or storage failure.
 */
export async function saveSessionCompletion(
  services: AppServices,
  input: CompleteSessionInput,
): Promise<{ readonly activity: Activity; readonly review: RunReview }> {
  const validated = validateInput(input);
  await readPlanSession(services, input.planId, input.weekNo, input.plannedSessionId);
  const startTime = startTimeFor(validated.input.localDate, services.timeZone);
  const existing = await readLiveActivitiesAndReviews(services);

  assertNotDuplicate(input, startTime, validated.distanceM, existing);

  const activity = buildActivity(validated, services, startTime);
  const review = buildReview(validated, services, activity, startTime);
  await writeRecords(services, activity, review);

  return { activity, review };
}

/**
 * Update an existing completion in place: the stored activity and review keep their ids and
 * creation times, their content is replaced, and updatedAt is bumped to the injected clock.
 *
 * @throws {SessionCompletionError} invalid input, duplicate, no completion to update, or storage failure.
 */
export async function updateSessionCompletion(
  services: AppServices,
  input: CompleteSessionInput,
): Promise<{ readonly activity: Activity; readonly review: RunReview }> {
  const validated = validateInput(input);
  await readPlanSession(services, input.planId, input.weekNo, input.plannedSessionId);
  const startTime = startTimeFor(validated.input.localDate, services.timeZone);
  const existing = await readLiveActivitiesAndReviews(services);

  const targetActivity = existing.activities.find(
    (activity) =>
      activity.deletedAt === null && activity.plannedSessionId === input.plannedSessionId,
  );

  if (targetActivity === undefined) {
    throw new SessionCompletionError('not-found', NOT_FOUND_MESSAGE);
  }

  const targetReview =
    existing.reviews.find(
      (review) =>
        review.deletedAt === null &&
        (review.activityId === targetActivity.id ||
          review.plannedSessionId === input.plannedSessionId),
    ) ?? null;

  assertNotDuplicate(
    input,
    startTime,
    validated.distanceM,
    existing,
    targetActivity.id,
    targetReview?.id ?? null,
  );

  const activity = buildUpdatedActivity(validated, services, startTime, targetActivity);
  const review = buildUpdatedReview(validated, services, activity, startTime, targetReview);

  try {
    await services.adapter.write('activities', activity);
  } catch {
    throw new SessionCompletionError('store', STORE_MESSAGE);
  }

  try {
    await services.adapter.write('runReviews', review);
  } catch {
    try {
      await services.adapter.write('activities', targetActivity);
    } catch {
      // Best-effort restore: the original failure is still reported.
    }
    throw new SessionCompletionError('store', STORE_MESSAGE);
  }

  return { activity, review };
}

/**
 * Undo a completion: tombstone the activity and its linked quick run review. An unknown or already
 * tombstoned activity is a no-op so a repeated Undo never fails.
 *
 * @throws {SessionCompletionError} when the adapter cannot be read or written.
 */
export async function undoSessionCompletion(
  services: AppServices,
  activityId: string,
): Promise<void> {
  let activityRow: unknown;

  try {
    activityRow = await services.adapter.read('activities', activityId);
  } catch {
    throw new SessionCompletionError('store', STORE_MESSAGE);
  }

  if (activityRow === null) {
    return;
  }

  const parsedActivity = activitySchema.safeParse(activityRow);

  if (parsedActivity.success && parsedActivity.data.deletedAt !== null) {
    return;
  }

  const plannedSessionId = parsedActivity.success ? parsedActivity.data.plannedSessionId : null;
  const localDate = parsedActivity.success ? parsedActivity.data.localDate : null;
  let reviewRows: readonly unknown[];

  try {
    reviewRows = await services.adapter.list('runReviews');
  } catch {
    throw new SessionCompletionError('store', STORE_MESSAGE);
  }

  const reviews = parseRows<RunReview>(reviewRows, runReviewSchema).filter(
    (review) =>
      review.deletedAt === null &&
      (review.activityId === activityId ||
        (plannedSessionId !== null &&
          review.plannedSessionId === plannedSessionId &&
          (localDate === null || review.sessionDate === localDate))),
  );

  try {
    await services.adapter.delete('activities', activityId);

    for (const review of reviews) {
      await services.adapter.delete('runReviews', review.id);
    }
  } catch {
    throw new SessionCompletionError('store', STORE_MESSAGE);
  }
}
