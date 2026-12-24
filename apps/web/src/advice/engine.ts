import {
  AdjustmentValidationError,
  applyAdjustment,
  evaluate,
  undoAdjustment,
  validateAdjustment,
  type AdjustmentContext,
  type AdjustmentDiff,
  type AdjustmentDraft,
  type AppliedAdjustment,
  type ValidationResult,
  type ValidationViolation,
} from '@coach/coach-engine';
import {
  adjustmentSchema,
  adviceSchema,
  planSchema,
  toLocalDate,
  type Activity,
  type Adjustment,
  type Advice,
  type Plan,
} from '@coach/shared';

import type { AppServices } from '../app/services';
import { writePlanRecord } from '../onboarding/store';
import {
  buildAdjustmentContext,
  buildEvaluateContext,
  engineContextStatus,
  loadEngineRecords,
  loadPlanRows,
  type LoadedRecords,
} from './context';
import { adjustmentDiffFromPlanDiff, invertAdjustmentDiff } from './diff';
import { diffPlans } from '../../../../packages/planner/src/index';
import {
  newRecordEnvelope,
  writeAdjustmentRecord,
  writeAdviceRecord,
  mostRecentAccepted,
} from './store';

/**
 * The engine boundary of the app (REQ-F03-2 … REQ-F03-5, DR-110 C).
 *
 * `runEngine` runs `evaluate(newActivity, context)` once over the local records and persists the
 * result as `Advice` and `Adjustment` records — always `source: 'engine'` with the rule id — with
 * dedup by `(ruleId, date, plannedSessionId, activityId)` for advice and by
 * `(type, ruleId, targetWeekNo, targetSessionId, date)` for adjustments in any status, where the
 * adjustment's `date` is the local calendar date of its `createdAt` (the only date an adjustment
 * record carries). A throw or a malformed result writes nothing.
 *
 * `acceptAdjustment` is the one path that changes the plan: `applyAdjustment` → one new `plans`
 * row (`version + 1`, the previous row is kept) → adjustment `accepted` with `appliedAt`. A
 * validation failure leaves the plan untouched and returns every violation code.
 * `rejectAdjustment` writes the status only. `undoLastAccepted` restores the previous plan content
 * as a new version and returns the adjustment to `proposed` / `appliedAt: null`.
 */
export interface EngineRun {
  advice: Advice[];
  adjustments: Adjustment[];
  skipped: number;
}

export type AdjustResult =
  { ok: true; diff: AdjustmentDiff } | { ok: false; violations: ValidationViolation[] };

export type UndoResult =
  | { ok: true; diff: AdjustmentDiff; adjustment: Adjustment }
  | { ok: false; reason: 'no_accepted_adjustment' | 'no_previous_plan' };

/** One proposed adjustment's validation plus, when valid, its simulated diff. */
export interface AdjustmentPreview {
  readonly validation: ValidationResult;
  readonly diff: AdjustmentDiff | null;
}

/** Thrown when `evaluate` returns something that is not a well-formed engine result. */
export class EngineResultError extends Error {
  constructor() {
    super('The engine returned a malformed result');
    this.name = 'EngineResultError';
  }
}

const CONTEXT_MISSING_VIOLATION: ValidationViolation = {
  code: 'context_missing',
  message: 'The fitness profile, goal and plan are required before an adjustment can be applied.',
};

const VALIDATION_FAILED_VIOLATION: ValidationViolation = {
  code: 'validation_failed',
  message: 'The adjustment could not be validated against the current plan.',
};

/** The applied adjustments of this app session, keyed by the adjustment record id. */
const appliedInSession = new Map<string, AppliedAdjustment>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The advice dedup key: `(ruleId, date, plannedSessionId, activityId)`. */
export function adviceDedupKey(advice: {
  ruleId: string | null;
  date: string;
  plannedSessionId: string | null;
  activityId: string | null;
}): string {
  return [
    advice.ruleId ?? '',
    advice.date,
    advice.plannedSessionId ?? '',
    advice.activityId ?? '',
  ].join('|');
}

/** The adjustment dedup key: `(type, ruleId, targetWeekNo, targetSessionId, date)`. */
export function adjustmentDedupKey(
  adjustment: {
    type: string;
    ruleId: string | null;
    targetWeekNo: number | null;
    targetSessionId: string | null;
  },
  date: string,
): string {
  return [
    adjustment.type,
    adjustment.ruleId ?? '',
    adjustment.targetWeekNo === null ? '' : String(adjustment.targetWeekNo),
    adjustment.targetSessionId ?? '',
    date,
  ].join('|');
}

function localDateOf(instant: string, timeZone: string): string {
  try {
    return toLocalDate(instant, timeZone);
  } catch {
    return '';
  }
}

/** The engine draft shape of a stored adjustment (exactly the seven draft keys). */
export function draftFromAdjustment(adjustment: Adjustment): AdjustmentDraft {
  return {
    type: adjustment.type,
    params: { ...adjustment.params },
    reason: adjustment.reason,
    ruleId: adjustment.ruleId,
    source: 'engine',
    targetWeekNo: adjustment.targetWeekNo,
    targetSessionId: adjustment.targetSessionId,
  };
}

/** The `AppliedAdjustment.diff` of this session for an adjustment id, or `null` after a reload. */
export function appliedDiffFor(adjustmentId: string): AdjustmentDiff | null {
  return appliedInSession.get(adjustmentId)?.diff ?? null;
}

/** Drop the in-memory applied adjustments (tests only; the app keeps them for the session). */
export function clearAppliedInSession(): void {
  appliedInSession.clear();
}

interface EngineResultLists {
  readonly advice: readonly unknown[];
  readonly adjustments: readonly unknown[];
}

function readEngineResult(result: unknown): EngineResultLists {
  if (!isRecord(result) || !Array.isArray(result.advice) || !Array.isArray(result.adjustments)) {
    throw new EngineResultError();
  }

  return { advice: result.advice, adjustments: result.adjustments };
}

function readEngineAdvice(entry: unknown): {
  ruleId: string;
  severity: Advice['severity'];
  message: string;
  date: string;
  plannedSessionId: string | null;
  activityId: string | null;
} {
  if (!isRecord(entry)) {
    throw new EngineResultError();
  }

  const { ruleId, severity, message, date, plannedSessionId, activityId } = entry;
  if (
    typeof ruleId !== 'string' ||
    (severity !== 'info' && severity !== 'warn' && severity !== 'alert') ||
    typeof message !== 'string' ||
    typeof date !== 'string'
  ) {
    throw new EngineResultError();
  }
  if (
    (plannedSessionId !== null && typeof plannedSessionId !== 'string') ||
    (activityId !== null && typeof activityId !== 'string')
  ) {
    throw new EngineResultError();
  }

  return { ruleId, severity, message, date, plannedSessionId, activityId };
}

function readEngineDraft(entry: unknown): AdjustmentDraft {
  if (!isRecord(entry) || !isRecord(entry.params)) {
    throw new EngineResultError();
  }
  if (typeof entry.type !== 'string' || typeof entry.reason !== 'string') {
    throw new EngineResultError();
  }

  const params: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(entry.params)) {
    if (
      typeof value !== 'string' &&
      typeof value !== 'number' &&
      typeof value !== 'boolean' &&
      value !== null
    ) {
      throw new EngineResultError();
    }
    params[key] = value;
  }

  const ruleId = entry.ruleId;
  const targetWeekNo = entry.targetWeekNo;
  const targetSessionId = entry.targetSessionId;

  return {
    type: entry.type as AdjustmentDraft['type'],
    params,
    reason: entry.reason,
    ruleId: typeof ruleId === 'string' ? ruleId : null,
    source: 'engine',
    targetWeekNo: typeof targetWeekNo === 'number' ? targetWeekNo : null,
    targetSessionId: typeof targetSessionId === 'string' ? targetSessionId : null,
  };
}

function buildAdviceRecord(nowIso: string, entry: ReturnType<typeof readEngineAdvice>): Advice {
  return adviceSchema.parse({
    ...newRecordEnvelope(nowIso),
    source: 'engine',
    ruleId: entry.ruleId,
    severity: entry.severity,
    message: entry.message,
    date: entry.date,
    plannedSessionId: entry.plannedSessionId,
    activityId: entry.activityId,
  });
}

function buildAdjustmentRecord(nowIso: string, draft: AdjustmentDraft): Adjustment {
  return adjustmentSchema.parse({
    ...newRecordEnvelope(nowIso),
    type: draft.type,
    params: draft.params,
    reason: draft.reason,
    source: 'engine',
    ruleId: draft.ruleId,
    status: 'proposed',
    targetWeekNo: draft.targetWeekNo,
    targetSessionId: draft.targetSessionId,
    appliedAt: null,
  });
}

/**
 * Run `evaluate` once and persist what is new (REQ-F03-2).
 *
 * Nothing is written when there is no complete context, when `evaluate` throws, or when its
 * result is malformed (`EngineResultError`); the caller shows the error line. Records that
 * already exist with the same dedup key are skipped and counted in `skipped`.
 */
export async function runEngine(
  services: AppServices,
  newActivity: Activity | null,
): Promise<EngineRun> {
  const loaded = await loadEngineRecords(services);

  if (engineContextStatus(services, loaded) !== 'ready') {
    return { advice: [], adjustments: [], skipped: 0 };
  }

  const context = buildEvaluateContext(services, loaded);
  const raw: unknown = evaluate(newActivity, context);
  const result = readEngineResult(raw);

  const now = services.now();
  const timeZone = services.timeZone;
  const today = localDateOf(now, timeZone);

  // Build and validate every record first: a malformed result writes nothing.
  const adviceCandidates: Advice[] = [];
  for (const entry of result.advice) {
    adviceCandidates.push(buildAdviceRecord(now, readEngineAdvice(entry)));
  }
  const adjustmentCandidates: Adjustment[] = [];
  for (const entry of result.adjustments) {
    adjustmentCandidates.push(buildAdjustmentRecord(now, readEngineDraft(entry)));
  }

  const adviceKeys = new Set(loaded.advice.map(adviceDedupKey));
  const adjustmentKeys = new Set(
    loaded.adjustments.map((adjustment) =>
      adjustmentDedupKey(adjustment, localDateOf(adjustment.createdAt, timeZone)),
    ),
  );

  const advice: Advice[] = [];
  const adjustments: Adjustment[] = [];
  let skipped = 0;

  for (const candidate of adviceCandidates) {
    const key = adviceDedupKey(candidate);

    if (adviceKeys.has(key)) {
      skipped += 1;
      continue;
    }

    adviceKeys.add(key);
    advice.push(await writeAdviceRecord(services, candidate));
  }

  for (const candidate of adjustmentCandidates) {
    const key = adjustmentDedupKey(candidate, today);

    if (adjustmentKeys.has(key)) {
      skipped += 1;
      continue;
    }

    adjustmentKeys.add(key);
    adjustments.push(await writeAdjustmentRecord(services, candidate));
  }

  return { advice, adjustments, skipped };
}

function contextViolation(): ValidationViolation {
  return { ...CONTEXT_MISSING_VIOLATION };
}

/**
 * Validate (and, when valid, simulate) one stored adjustment against the current plan
 * (REQ-F03-10). Pure: nothing is written; the result drives the Accept button's enabled state,
 * its text reason and the diff preview.
 */
export function previewAdjustment(
  services: AppServices,
  loaded: LoadedRecords,
  adjustment: Adjustment,
): AdjustmentPreview {
  if (loaded.plan === null || engineContextStatus(services, loaded) !== 'ready') {
    return { validation: { ok: false, violations: [contextViolation()] }, diff: null };
  }

  const plan = loaded.plan;
  let context: AdjustmentContext;
  try {
    context = buildAdjustmentContext(services, loaded, adjustment.id);
  } catch {
    return { validation: { ok: false, violations: [contextViolation()] }, diff: null };
  }

  const draft = draftFromAdjustment(adjustment);
  const validation = validateAdjustment(draft, context);
  if (!validation.ok) {
    return { validation, diff: null };
  }

  try {
    const applied = applyAdjustment(plan, draft, context);

    return { validation, diff: applied.diff };
  } catch (caught) {
    if (caught instanceof AdjustmentValidationError) {
      return { validation: { ok: false, violations: caught.violations }, diff: null };
    }

    return {
      validation: { ok: false, violations: [{ ...VALIDATION_FAILED_VIOLATION }] },
      diff: null,
    };
  }
}

/**
 * Accept an adjustment (REQ-F03-4): `applyAdjustment(plan, adjustment, context)` with the
 * `readiness` of `computeReadiness`, the stored adjustments (excluding this one) and the template
 * of the plan; then one new `plans` row (`version + 1`, the previous row kept) and the adjustment
 * marked `accepted` with `appliedAt`. A violation leaves the plan untouched and returns every
 * violation code. An adapter rejection propagates: the caller reloads and sees the plan unchanged.
 */
export async function acceptAdjustment(
  services: AppServices,
  adjustment: Adjustment,
): Promise<AdjustResult> {
  if (adjustment.status !== 'proposed') {
    return {
      ok: false,
      violations: [
        {
          code: 'not_proposed',
          message: 'Only a proposed adjustment can be accepted.',
        },
      ],
    };
  }

  const now = services.now();
  const loaded = await loadEngineRecords(services);
  const plan = loaded.plan;

  if (plan === null || engineContextStatus(services, loaded) !== 'ready') {
    return { ok: false, violations: [contextViolation()] };
  }

  let context: AdjustmentContext;
  try {
    context = buildAdjustmentContext(services, loaded, adjustment.id);
  } catch {
    return { ok: false, violations: [contextViolation()] };
  }

  let applied: AppliedAdjustment;
  try {
    applied = applyAdjustment(plan, draftFromAdjustment(adjustment), context);
  } catch (caught) {
    if (caught instanceof AdjustmentValidationError) {
      return { ok: false, violations: caught.violations };
    }

    throw caught;
  }

  const nextPlan = planSchema.parse({
    ...applied.plan,
    id: newRecordEnvelope(now).id,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    version: plan.version + 1,
  });

  // Plan first: if this write fails nothing claims the adjustment was applied.
  await writePlanRecord(services, nextPlan);

  const accepted = adjustmentSchema.parse({
    ...adjustment,
    status: 'accepted',
    appliedAt: now,
    updatedAt: now,
  });

  await writeAdjustmentRecord(services, accepted);
  appliedInSession.set(adjustment.id, applied);

  return { ok: true, diff: applied.diff };
}

/** Reject an adjustment (REQ-F03-5): status `rejected`, `appliedAt` untouched, no plan write. */
export async function rejectAdjustment(
  services: AppServices,
  adjustment: Adjustment,
): Promise<void> {
  const now = services.now();
  const rejected = adjustmentSchema.parse({
    ...adjustment,
    status: 'rejected',
    updatedAt: now,
  });

  await writeAdjustmentRecord(services, rejected);
}

/**
 * Undo the most recent accepted adjustment (REQ-F03-5).
 *
 * The restored plan content is the `AppliedAdjustment.previous` of this session when present and
 * the previous `plans` row otherwise; it is written as a new version (nothing is deleted), the
 * adjustment returns to `proposed` with `appliedAt: null`, and the returned diff is the change
 * the undo made (`before` = the applied plan, `after` = the restored plan).
 */
export async function undoLastAccepted(services: AppServices): Promise<UndoResult> {
  const now = services.now();
  const loaded = await loadEngineRecords(services);
  const accepted = mostRecentAccepted(loaded.adjustments);

  if (accepted === null) {
    return { ok: false, reason: 'no_accepted_adjustment' };
  }

  const plans = await loadPlanRows(services);
  const current = plans[0] ?? null;
  const inSession = appliedInSession.get(accepted.id) ?? null;

  let previousPlan: Plan | null = null;
  let forwardDiff: AdjustmentDiff | null = null;

  if (inSession !== null) {
    previousPlan = undoAdjustment(inSession);
    forwardDiff = inSession.diff;
  } else if (current !== null) {
    const previousRow =
      plans.find((plan) => plan.id !== current.id && plan.version < current.version) ?? null;
    if (previousRow !== null) {
      previousPlan = previousRow;
      forwardDiff = adjustmentDiffFromPlanDiff(diffPlans(previousRow, current));
    }
  }

  if (current === null || previousPlan === null || forwardDiff === null) {
    return { ok: false, reason: 'no_previous_plan' };
  }

  const restored = planSchema.parse({
    ...previousPlan,
    id: newRecordEnvelope(now).id,
    version: current.version + 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  });

  await writePlanRecord(services, restored);

  const reverted = adjustmentSchema.parse({
    ...accepted,
    status: 'proposed',
    appliedAt: null,
    updatedAt: now,
  });

  await writeAdjustmentRecord(services, reverted);
  appliedInSession.delete(accepted.id);

  return { ok: true, diff: invertAdjustmentDiff(forwardDiff), adjustment: reverted };
}
