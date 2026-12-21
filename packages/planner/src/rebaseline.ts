/**
 * Plan re-baseline (F06, `COACH_APP_BUILD_PLAN_V2.md` §4.3, DR-50 A9/A10).
 *
 * §4.3: when a new race, time trial or qualifying hard effort is logged, the current VDOT is
 * recomputed, **only the future weeks** are regenerated ("past weeks are frozen history") and the
 * caller shows a diff before applying it. `rebaselinePlan(plan, newVdot, now)` is that one step: it
 * keeps every week whose `startDate <= now` byte-identical, re-resolves the paces of every future
 * week from `newVdot`, bumps `version`, and returns the new plan together with the
 * `diffPlans(plan, newPlan)` comparison the UI renders.
 *
 * Only paces move (REQ-F06-5): distances, kinds, titles, dates, days, slots, template session ids,
 * `plannedKm`, `phase` and `isRecovery` are untouched, because re-deriving a distance needs the
 * template — a distance change is a Phase 8 adjustment, not a re-baseline. The three-argument
 * signature therefore carries no hidden state (REQ-F06-3).
 *
 * Which target moves is decided by the target's own `label` (REQ-F06-7): the label is the template
 * pace token **including its `±N s` offset** (`easy_slow`, `threshold+5s`, `marathon-10s`), so the
 * six VDOT-derived tokens re-resolve from `trainingPaces(newVdot)` plus the offset, while `goal` and
 * `current_race` are left exactly as they are — they depend on the goal time and on the template's
 * target distance, neither of which this signature can see. A label that does not parse is a
 * `RangeError` naming it (fail closed, never a guess).
 *
 * The VDOT rule (REQ-F06-6, DR-50 A9): `effectiveVdot = newVdot` for **every** future week, with no
 * per-week blend and no reconstructed trend — the F04 blend needs the goal VDOT and the total week
 * count, and reconstructing either from a stored plan would be hidden state. Past weeks keep their
 * blended paces, so the visible effect is "paces before `now` stay as they were, paces after `now`
 * move to the new fitness".
 *
 * Purity (AGENTS.md, DR-49): the clock is the `now` argument, every pace comes from
 * `@coach/fitness` (`trainingPaces`) and a model `RangeError` propagates untouched — the planner
 * never clamps on the model's behalf (`B-03-03`). No I/O, no logging, no randomness, no dynamic
 * evaluation, no ambient timezone read. Neither the plan nor the paces are mutated.
 */
import { trainingPaces } from '@coach/fitness';
import type { TrainingPaces } from '@coach/fitness';
import { isValidLocalDate, planSchema } from '@coach/shared';
import type { Plan, PlannedSession, PlannedTarget, PlanWeek } from '@coach/shared';

import { diffPlans } from './diff';
import type { PlanDiff } from './diff';
import { parsePaceToken } from './pace-token';
import type { PaceBase } from './pace-token';

/** The `updatedAt` form of a local calendar date (`isoDateTimeSchema`, as in `generatePlan`). */
const PLAN_INSTANT_SUFFIX = 'T00:00:00.000Z';

/** The `PlannedTarget.paceSecPerKm` bounds of the shared schema (DR-18), never clamped. */
const MIN_PACE_SEC_PER_KM = 1;
const MAX_PACE_SEC_PER_KM = 3_600;

/** Truncation limit for an echoed label or argument value (never echo unbounded user text). */
const MAX_DESCRIBED_LENGTH = 120;

/** The six VDOT-derived tokens and the `trainingPaces` field each one reads (DR-50 A6). */
const PACE_FIELD_BY_BASE: Readonly<Partial<Record<PaceBase, keyof TrainingPaces>>> = Object.freeze({
  easy_slow: 'easySlow',
  easy_fast: 'easyFast',
  marathon: 'marathon',
  threshold: 'threshold',
  interval: 'interval',
  rep: 'repetition',
});

/** One `trainingPaces(newVdot)` field lookup, resolved at most once per call. */
type PaceLookup = (field: keyof TrainingPaces) => number;

/**
 * Re-resolves the future weeks of `plan` from `newVdot` and returns the new plan plus its diff.
 *
 * A week is **past** when `PlanWeek.startDate <= now` (the in-progress week is history) and
 * **future** otherwise (REQ-F06-4). The envelope is kept verbatim except `version` (`+ 1`) and
 * `updatedAt` (`${now}T00:00:00.000Z`); `id`, `schemaVersion`, `createdAt`, `deletedAt`,
 * `templateId` and `inputHash` never move, so a re-baseline of the same plan records the same
 * provenance and the old version stays available for undo (REQ-F06-8).
 *
 * Repeating the call with the same `newVdot` and `now` is idempotent in paces (the weeks no longer
 * differ in any target); `version` and `updatedAt` still move, which is the recorded consequence of
 * REQ-F06-8.
 *
 * @throws {RangeError} naming the argument and the received value for an invalid `plan`, `newVdot`
 * or `now`, for a `plan.version` that has no room for one increment (`B-02-10`), for a future-week
 * target label outside the pace grammar, and for a re-resolved pace outside `[1, 3600]` s/km (no
 * clamp — `B-03-03`); a `RangeError` raised by `trainingPaces` propagates untouched, and a plan that
 * fails `planSchema` fails closed.
 */
export function rebaselinePlan(
  plan: Plan,
  newVdot: number,
  now: string,
): { newPlan: Plan; diff: PlanDiff } {
  const validPlan = validatePlan(plan);
  assertPositiveFinite('newVdot', newVdot);
  validateNow(now);

  const nextVersion = validPlan.version + 1;
  if (!Number.isSafeInteger(nextVersion)) {
    throw new RangeError(
      `Expected plan.version to be a safe integer that leaves room for one increment, ` +
        `received the number ${String(validPlan.version)}`,
    );
  }

  const paceLookup = createPaceLookup(newVdot);
  const weeks = validPlan.weeks.map((week) =>
    week.startDate <= now ? week : repaceWeek(week, paceLookup),
  );

  const newPlan = planSchema.parse({
    ...validPlan,
    updatedAt: `${now}${PLAN_INSTANT_SUFFIX}`,
    version: nextVersion,
    weeks,
  });

  return { newPlan, diff: diffPlans(validPlan, newPlan) };
}

/* ---------------------------------------------------------------------------------------------
 * The future-week pace re-resolution (REQ-F06-5, REQ-F06-6)
 * ------------------------------------------------------------------------------------------- */

/** A `trainingPaces(newVdot)` lookup, called lazily and at most once (`DR-50 A9`). */
function createPaceLookup(vdot: number): PaceLookup {
  let paces: TrainingPaces | null = null;

  return (field) => {
    const resolved = paces ?? (paces = trainingPaces(vdot));
    return resolved[field];
  };
}

/** One future week, re-priced: every field copied verbatim except the target paces. */
function repaceWeek(week: PlanWeek, lookup: PaceLookup): PlanWeek {
  return {
    weekNo: week.weekNo,
    phase: week.phase,
    startDate: week.startDate,
    plannedKm: week.plannedKm,
    isRecovery: week.isRecovery,
    sessions: week.sessions.map((session) => repaceSession(session, lookup)),
  };
}

function repaceSession(session: PlannedSession, lookup: PaceLookup): PlannedSession {
  return {
    id: session.id,
    weekNo: session.weekNo,
    day: session.day,
    date: session.date,
    slot: session.slot,
    kind: session.kind,
    title: session.title,
    plannedDistanceM: session.plannedDistanceM,
    targets: repaceTargets(session.targets, lookup),
    strengthTemplate: session.strengthTemplate,
    templateSessionId: session.templateSessionId,
  };
}

/**
 * The re-resolved targets of one session, in declaration order.
 *
 * The six VDOT-derived tokens become `trainingPaces(newVdot)` plus the label's own offset, rounded
 * as the model already rounds (whole seconds per kilometre); a result outside `[1, 3600]` is a
 * `RangeError`, never a clamp. `goal` and `current_race` targets keep both their label and their
 * pace (REQ-F06-5), so a session that carries only those is reported `unchanged`.
 */
function repaceTargets(targets: readonly PlannedTarget[], lookup: PaceLookup): PlannedTarget[] {
  return targets.map((target) => {
    const token = parsePaceToken(target.label);
    if (token === null) {
      throw new RangeError(
        `Expected a future week's plan target label to parse as <token>[+-<N>s], ` +
          `received ${describeValue(target.label)}`,
      );
    }

    const field = PACE_FIELD_BY_BASE[token.base];
    if (field === undefined) {
      return { label: target.label, paceSecPerKm: target.paceSecPerKm };
    }

    const pace = lookup(field) + token.offsetSeconds;
    if (!Number.isInteger(pace) || pace < MIN_PACE_SEC_PER_KM || pace > MAX_PACE_SEC_PER_KM) {
      throw new RangeError(
        `Expected the re-resolved pace for label ${describeValue(target.label)} to be an integer ` +
          `from ${MIN_PACE_SEC_PER_KM} to ${MAX_PACE_SEC_PER_KM} s/km, ` +
          `received the number ${String(pace)}`,
      );
    }

    return { label: target.label, paceSecPerKm: pace };
  });
}

/* ---------------------------------------------------------------------------------------------
 * Input validation (REQ-F06-9): fail closed, name the argument, `typeof` first.
 * ------------------------------------------------------------------------------------------- */

function validatePlan(value: Plan): Plan {
  assertRecord('plan', value);

  const parsed = planSchema.safeParse(value);
  if (!parsed.success) {
    throw new RangeError(
      `Expected plan to be a valid Plan record, received ${describeSchemaIssues(parsed.error)}`,
    );
  }
  return parsed.data;
}

function validateNow(value: string): string {
  if (!isValidLocalDate(value)) {
    throw new RangeError(
      `Expected now to be a local calendar date as YYYY-MM-DD, received ${describeValue(value)}`,
    );
  }
  return value;
}

function assertRecord(name: string, value: unknown): void {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new RangeError(`Expected ${name} to be an object, received ${describeValue(value)}`);
  }
}

function assertPositiveFinite(name: string, value: number): void {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(
      `Expected ${name} to be a finite number greater than 0, received ${describeValue(value)}`,
    );
  }
}

/** The runtime value of a hostile cast, rendered without echoing unbounded user text. */
function describeValue(value: unknown): string {
  if (value === null) {
    return 'null';
  }
  const type = typeof value;
  if (type === 'symbol') {
    return 'a symbol';
  }
  if (type === 'string') {
    return `a string "${truncateText(value as string)}"`;
  }
  if (type === 'number') {
    return `the number ${String(value)}`;
  }
  if (type === 'boolean') {
    return `the boolean ${String(value)}`;
  }
  if (type === 'undefined') {
    return 'undefined';
  }
  if (type === 'function') {
    return 'a function';
  }
  if (type === 'bigint') {
    return 'a bigint';
  }
  return Array.isArray(value) ? 'an array' : 'an object';
}

/** The first schema issue of a failed `safeParse`, bounded and control-character free. */
function describeSchemaIssues(error: {
  readonly issues: readonly { readonly path: readonly unknown[]; readonly message: string }[];
}): string {
  const first = error.issues[0];
  if (first === undefined) {
    return 'an invalid record';
  }
  const path = first.path.length === 0 ? '$' : first.path.map((part) => String(part)).join('.');
  return `${path} (${truncateText(first.message)})`;
}

/** Truncate to `MAX_DESCRIBED_LENGTH` characters, control characters masked. */
function truncateText(text: string): string {
  let cleaned = '';
  for (const character of text) {
    const code = character.codePointAt(0);
    cleaned += code === undefined || code < 0x20 || code === 0x7f ? '?' : character;
    if (cleaned.length >= MAX_DESCRIBED_LENGTH) {
      break;
    }
  }
  return cleaned;
}
