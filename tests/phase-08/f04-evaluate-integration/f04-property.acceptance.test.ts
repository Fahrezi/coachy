/**
 * Phase 08 F04 — seeded 10,000-case property acceptance (REQ-F04-6, REQ-F04-7;
 * AC-F04-3, AC-F04-4, AC-F04-5, AC-F04-6, AC-F04-7; DR-97, DR-98, DR-100 A).
 *
 * One fixed mulberry32 seed set drives every case; all loops are bounded in a small
 * number of `it` blocks (no per-case tests). The suite proves:
 * 1. generator validity (schema-valid contexts/records/adjustments, explicit assertions);
 * 2. `evaluate` determinism, input non-mutation and `computeReadiness` determinism;
 * 3. no accepted adjustment breaks a guardrail (weekly cap, race date, past freeze,
 *    pace allowance, week-window limit, undo restoration);
 * 4. no strength increase is accepted in `peak`/`taper`, while red or after a pain alert,
 *    and no strength increase is proposed unless readiness is green (readiness floor);
 * 5. sequences of up to 12 valid adjustments keep the guardrails and undo each step;
 * 6. `repeat_week` copies keep every guardrail with the DR-100 A pace exemption.
 */
import type { Adjustment } from '@coach/shared';
import {
  activitySchema,
  adjustmentSchema,
  fitnessProfileSchema,
  goalSchema,
  nextDayFollowUpSchema,
  planSchema,
  runReviewSchema,
  strengthReviewSchema,
  strengthSessionSchema,
} from '@coach/shared';
import { describe, expect, it } from 'vitest';

import {
  ENGINE_CONFIG,
  applyAdjustment,
  computeReadiness,
  evaluate,
  validateAdjustment,
} from '../../../packages/coach-engine/src/index';
import type { AdjustmentContext, AdjustmentDraft } from '../../../packages/coach-engine/src/index';
import {
  checkAcceptedAdjustment,
  checkApplyRejects,
  draftTargetWeek,
  hasRaceParam,
  recordForDraft,
  referencePainAlert,
} from './f04-guardrails';
import {
  HORIZON,
  NOW,
  TODAY,
  check,
  daysBetweenDates,
  deepEqual,
  deepFreeze,
  generateCase,
  mulberry32,
  randomAdjustmentDraft,
  randomStrengthIncreaseDraft,
  repeatWeekDraft,
  simpleAdjustPaceDraft,
  simpleReduceDraft,
  snapshotJson,
  sortedWeeks,
  swapQualityDraft,
  toAdjustmentContext,
} from './f04-fixtures';
import type { GeneratedCase } from './f04-fixtures';

const CASE_COUNT = 10_000;
const VALIDITY_SALT = 0x11;
const DETERMINISM_SALT = 0x22;
const GUARDRAILS_SALT = 0x33;
const STRENGTH_SALT = 0x44;
const SEQUENCE_SALT = 0x55;

interface SchemaLikeResult {
  readonly success: boolean;
  readonly error?: {
    readonly issues: ReadonlyArray<{
      readonly path: ReadonlyArray<PropertyKey>;
      readonly message: string;
    }>;
  };
}

function assertSchema(label: string, result: SchemaLikeResult): void {
  if (result.success) {
    return;
  }
  const issue = result.error?.issues[0];
  throw new Error(
    `${label}: ${issue === undefined ? 'invalid schema shape' : `${issue.path.map(String).join('.')} ${issue.message}`}`,
  );
}

function assertGeneratedCase(c: GeneratedCase): void {
  const context = c.context;
  assertSchema(`case ${c.index} plan`, planSchema.safeParse(context.plan));
  assertSchema(`case ${c.index} profile`, fitnessProfileSchema.safeParse(context.profile));
  assertSchema(`case ${c.index} goal`, goalSchema.safeParse(context.goal));
  for (const [index, activity] of context.activities.entries()) {
    assertSchema(`case ${c.index} activity ${index}`, activitySchema.safeParse(activity));
  }
  for (const [index, review] of context.runReviews.entries()) {
    assertSchema(`case ${c.index} runReview ${index}`, runReviewSchema.safeParse(review));
  }
  for (const [index, session] of context.strength.sessions.entries()) {
    assertSchema(
      `case ${c.index} strengthSession ${index}`,
      strengthSessionSchema.safeParse(session),
    );
  }
  for (const [index, review] of context.strength.reviews.entries()) {
    assertSchema(`case ${c.index} strengthReview ${index}`, strengthReviewSchema.safeParse(review));
  }
  for (const [index, followUp] of context.strength.followUps.entries()) {
    assertSchema(`case ${c.index} followUp ${index}`, nextDayFollowUpSchema.safeParse(followUp));
  }
  for (const [index, adjustment] of c.existingAdjustments.entries()) {
    assertSchema(
      `case ${c.index} existingAdjustment ${index}`,
      adjustmentSchema.safeParse(adjustment),
    );
  }
  if (c.newActivity !== null) {
    assertSchema(`case ${c.index} newActivity`, activitySchema.safeParse(c.newActivity));
  }
}

function assertBasePlan(c: GeneratedCase): void {
  const weeks = sortedWeeks(c.context.plan);
  for (const week of weeks) {
    check(
      /^\d{4}-\d{2}-\d{2}$/.test(week.startDate),
      `case ${c.index}: week ${week.weekNo} startDate invalid`,
    );
    const meters = week.sessions
      .filter((session) => session.slot !== 'strength')
      .reduce((sum, session) => sum + session.plannedDistanceM, 0);
    const computedKm = Math.floor(meters / 100 + 0.5) / 10;
    check(
      Math.abs(computedKm - week.plannedKm) < 1e-9,
      `case ${c.index}: week ${week.weekNo} plannedKm ${week.plannedKm} != sessions ${computedKm}`,
    );
    for (const session of week.sessions) {
      const offset = daysBetweenDates(week.startDate, session.date);
      check(
        offset >= 0 && offset <= 6,
        `case ${c.index}: session ${session.id} date ${session.date} outside week ${week.weekNo}`,
      );
    }
    const previousNonRecovery = weeks
      .filter((candidate) => candidate.weekNo < week.weekNo && !candidate.isRecovery)
      .at(-1);
    if (previousNonRecovery !== undefined) {
      const cap =
        previousNonRecovery.plannedKm * (1 + ENGINE_CONFIG.maxWeeklyIncreasePctDefault / 100) +
        ENGINE_CONFIG.weeklyIncreaseFloorKm;
      check(
        week.plannedKm <= cap + 1e-9,
        `case ${c.index}: baseline week ${week.weekNo} plannedKm ${week.plannedKm} above ${cap}`,
      );
    }
  }
}

describe('F04 property — generator validity (REQ-F04-6)', () => {
  it('generates only schema-valid contexts, records, activities and adjustments with coverage', () => {
    let red = 0;
    let amber = 0;
    let green = 0;
    let painAlerts = 0;
    let peakOrTaperWeeks = 0;
    let pastSessions = 0;
    let mutableSessions = 0;
    let withActivity = 0;
    let nullActivity = 0;
    const refinementCases = 300;

    for (let index = 0; index < refinementCases; index += 1) {
      const generated = generateCase(index, VALIDITY_SALT);
      assertGeneratedCase(generated);
      assertBasePlan(generated);

      const readiness = computeReadiness(generated.context);
      if (readiness.status === 'red') {
        red += 1;
      } else if (readiness.status === 'amber') {
        amber += 1;
      } else {
        green += 1;
      }
      if (referencePainAlert(generated.context)) {
        painAlerts += 1;
      }
      if (generated.newActivity === null) {
        nullActivity += 1;
      } else {
        withActivity += 1;
      }
      for (const week of generated.context.plan.weeks) {
        if (week.phase === 'peak' || week.phase === 'taper') {
          peakOrTaperWeeks += 1;
        }
        for (const session of week.sessions) {
          if (session.date <= TODAY) {
            pastSessions += 1;
          }
          if (session.date > TODAY && session.date <= HORIZON) {
            mutableSessions += 1;
          }
        }
      }

      const evaluation = evaluate(generated.newActivity, generated.context);
      check(
        Object.keys(evaluation).sort().join(',') === 'adjustments,advice',
        `case ${index}: evaluate keys`,
      );
    }

    expect(red).toBeGreaterThan(0);
    expect(green).toBeGreaterThan(0);
    expect(red + amber + green).toBe(refinementCases);
    expect(painAlerts).toBeGreaterThan(0);
    expect(peakOrTaperWeeks).toBeGreaterThan(0);
    expect(pastSessions).toBeGreaterThan(0);
    expect(mutableSessions).toBeGreaterThan(0);
    expect(withActivity).toBeGreaterThan(0);
    expect(nullActivity).toBeGreaterThan(0);
  });
});

describe('F04 property — determinism and non-mutation (AC-F04-3, AC-F04-7)', () => {
  it('is deterministic, non-mutating and keeps computeReadiness deterministic over 10,000 cases', () => {
    for (let index = 0; index < CASE_COUNT; index += 1) {
      const generated = generateCase(index, DETERMINISM_SALT);
      const context = generated.context;
      const contextBefore = snapshotJson(context);
      const activityBefore =
        generated.newActivity === null ? null : snapshotJson(generated.newActivity);
      if (index % 50 === 0) {
        deepFreeze(context);
        if (generated.newActivity !== null) {
          deepFreeze(generated.newActivity);
        }
      }

      const first = evaluate(generated.newActivity, context);
      const second = evaluate(generated.newActivity, context);
      check(deepEqual(first, second), `case ${index}: evaluate not deterministic`);
      const keys = Object.keys(first).sort();
      check(
        keys.length === 2 && keys[0] === 'adjustments' && keys[1] === 'advice',
        `case ${index}: evaluate keys ${keys.join(',')}`,
      );
      check(
        Array.isArray(first.advice) && Array.isArray(first.adjustments),
        `case ${index}: arrays`,
      );
      check(snapshotJson(context) === contextBefore, `case ${index}: evaluate mutated context`);
      if (generated.newActivity !== null && activityBefore !== null) {
        check(
          snapshotJson(generated.newActivity) === activityBefore,
          `case ${index}: evaluate mutated newActivity`,
        );
      }

      const readinessFirst = computeReadiness(context);
      const readinessSecond = computeReadiness(context);
      check(
        deepEqual(readinessFirst, readinessSecond),
        `case ${index}: computeReadiness not deterministic`,
      );
      check(
        ['green', 'amber', 'red'].includes(readinessFirst.status),
        `case ${index}: invalid readiness status ${readinessFirst.status}`,
      );
      if (readinessFirst.status === 'green') {
        check(readinessFirst.reasons.length === 0, `case ${index}: green readiness has reasons`);
      } else {
        check(
          readinessFirst.reasons.length > 0,
          `case ${index}: non-green readiness has no reason`,
        );
      }
      for (const reason of readinessFirst.reasons) {
        check(
          typeof reason.code === 'string' && reason.code.trim().length > 0,
          `case ${index}: empty readiness reason code`,
        );
        check(
          typeof reason.message === 'string' &&
            reason.message.trim().length > 0 &&
            reason.message.length <= 400,
          `case ${index}: malformed readiness reason message`,
        );
      }
      if (referencePainAlert(context)) {
        check(
          readinessFirst.status === 'red',
          `case ${index}: an active pain alert must make readiness red`,
        );
      }
    }
  });
});

describe('F04 property — guardrails (AC-F04-4)', () => {
  it('never lets an accepted adjustment break a guardrail over 10,000 seeded cases', () => {
    let accepted = 0;
    let rejected = 0;
    let repeatAccepted = 0;
    let raceRejected = 0;

    for (let index = 0; index < CASE_COUNT; index += 1) {
      const generated = generateCase(index, GUARDRAILS_SALT);
      const readiness = computeReadiness(generated.context);
      const context = toAdjustmentContext(
        generated.context,
        readiness,
        generated.existingAdjustments,
        generated.template,
      );
      const evaluation = evaluate(generated.newActivity, generated.context);
      const rng = mulberry32(generated.seed ^ 0x9a55);
      const plan = generated.context.plan;

      let candidate: AdjustmentDraft;
      if (index % 10 === 0) {
        candidate = repeatWeekDraft(rng, plan) ?? simpleReduceDraft(rng, plan);
      } else if (index % 10 === 1) {
        candidate = swapQualityDraft(rng, plan) ?? simpleReduceDraft(rng, plan);
      } else if (index % 10 === 2) {
        candidate = simpleAdjustPaceDraft(rng, plan);
      } else {
        candidate = randomAdjustmentDraft(rng, plan);
      }

      const planSnapshot = snapshotJson(plan);
      for (const draft of [...evaluation.adjustments, candidate]) {
        const validation = validateAdjustment(draft, context);
        const codes = validation.violations.map((violation) => violation.code);

        if (hasRaceParam(draft.params)) {
          raceRejected += 1;
          check(
            !validation.ok && codes.includes('race_date_moved'),
            `case ${index}: race-date param must be rejected, codes=${codes.join(',')}`,
          );
          checkApplyRejects(plan, draft, context);
          continue;
        }

        if (validation.ok) {
          accepted += 1;
          const applied = applyAdjustment(plan, draft, context);
          checkAcceptedAdjustment(plan, planSnapshot, applied, context, draft);
          if (draft.type === 'repeat_week') {
            repeatAccepted += 1;
          }
          if (readiness.status !== 'red') {
            const secondContext: AdjustmentContext = {
              ...context,
              existingAdjustments: [...generated.existingAdjustments, recordForDraft(draft, NOW)],
            };
            const second = validateAdjustment(draft, secondContext);
            const secondCodes = second.violations.map((violation) => violation.code);
            check(
              !second.ok && secondCodes.includes('weekly_limit'),
              `case ${index}: accepted non-red adjustment must block another in 7 days, codes=${secondCodes.join(',')}`,
            );
          }
        } else {
          rejected += 1;
          check(
            codes.length > 0 && codes.every((code) => typeof code === 'string' && code.length > 0),
            `case ${index}: invalid adjustment must carry violations`,
          );
          if (index % 25 === 0) {
            checkApplyRejects(plan, draft, context);
          }
        }
      }
    }

    expect(accepted).toBeGreaterThan(0);
    expect(rejected).toBeGreaterThan(0);
    expect(repeatAccepted).toBeGreaterThan(0);
    expect(raceRejected).toBeGreaterThan(0);
  });
});

describe('F04 property — strength increases and readiness floor (AC-F04-5)', () => {
  it('rejects strength increases in peak/taper, red readiness or after a pain alert over 10,000 cases', () => {
    let blockedPain = 0;
    let blockedPhase = 0;
    let proposed = 0;
    let accepted = 0;

    for (let index = 0; index < CASE_COUNT; index += 1) {
      const generated = generateCase(index, STRENGTH_SALT);
      const readiness = computeReadiness(generated.context);
      const painActive = referencePainAlert(generated.context);
      const context = toAdjustmentContext(
        generated.context,
        readiness,
        generated.existingAdjustments,
        generated.template,
      );
      const plan = generated.context.plan;
      const evaluation = evaluate(generated.newActivity, generated.context);
      const rng = mulberry32(generated.seed ^ 0x57e1);

      for (const type of ['strength_increase_weight', 'strength_add_set'] as const) {
        const draft = randomStrengthIncreaseDraft(rng, plan, type);
        const targetWeek = draftTargetWeek(plan, draft, TODAY);
        const validation = validateAdjustment(draft, context);
        const codes = validation.violations.map((violation) => violation.code);
        let mustReject = false;

        if (readiness.status === 'red' || painActive) {
          mustReject = true;
          blockedPain += 1;
          check(
            !validation.ok,
            `case ${index} ${type}: strength increase accepted while red or after pain`,
          );
          check(
            codes.includes('intensity_after_pain'),
            `case ${index} ${type}: expected intensity_after_pain, got ${codes.join(',')}`,
          );
        }
        if (targetWeek !== null && (targetWeek.phase === 'peak' || targetWeek.phase === 'taper')) {
          mustReject = true;
          blockedPhase += 1;
          check(
            !validation.ok,
            `case ${index} ${type}: strength increase accepted in ${targetWeek.phase}`,
          );
          check(
            codes.includes('strength_in_peak_or_taper'),
            `case ${index} ${type}: expected strength_in_peak_or_taper, got ${codes.join(',')}`,
          );
        }

        if (mustReject) {
          checkApplyRejects(plan, draft, context);
        } else if (validation.ok) {
          accepted += 1;
          const snapshot = snapshotJson(plan);
          const applied = applyAdjustment(plan, draft, context);
          checkAcceptedAdjustment(plan, snapshot, applied, context, draft);
        } else {
          check(codes.length > 0, `case ${index} ${type}: violations must be listed`);
          if (index % 50 === 0) {
            checkApplyRejects(plan, draft, context);
          }
        }
      }

      for (const draft of evaluation.adjustments) {
        if (draft.type !== 'strength_increase_weight' && draft.type !== 'strength_add_set') {
          continue;
        }
        proposed += 1;
        const targetWeek = draftTargetWeek(plan, draft, TODAY);
        check(
          readiness.status === 'green',
          `case ${index}: strength proposal requires green readiness (readiness floor)`,
        );
        check(!painActive, `case ${index}: strength proposal while a pain alert is active`);
        if (targetWeek !== null) {
          check(
            targetWeek.phase !== 'peak' && targetWeek.phase !== 'taper',
            `case ${index}: strength proposal in ${targetWeek.phase}`,
          );
        }
        const validation = validateAdjustment(draft, context);
        if (validation.ok) {
          const snapshot = snapshotJson(plan);
          const applied = applyAdjustment(plan, draft, context);
          checkAcceptedAdjustment(plan, snapshot, applied, context, draft);
        } else {
          checkApplyRejects(plan, draft, context);
        }
      }
    }

    expect(blockedPain).toBeGreaterThan(0);
    expect(blockedPhase).toBeGreaterThan(0);
    expect(proposed).toBeGreaterThan(0);
    expect(accepted).toBeGreaterThan(0);
  });
});

describe('F04 property — seeded sequences (AC-F04-6)', () => {
  it('keeps the weekly cap, race date, past freeze and one-per-week rule across 10,000 seeded sequences', () => {
    let redCases = 0;
    let nonRedCases = 0;
    let acceptedSteps = 0;

    for (let index = 0; index < CASE_COUNT; index += 1) {
      const generated = generateCase(index, SEQUENCE_SALT);
      const readiness = computeReadiness(generated.context);
      const red = readiness.status === 'red';
      const rng = mulberry32(generated.seed ^ 0x5e4);
      let currentPlan = generated.context.plan;
      let existing: Adjustment[] = [];

      if (!red) {
        nonRedCases += 1;
        const draft = simpleReduceDraft(rng, currentPlan);
        const stepContext = toAdjustmentContext(
          { ...generated.context, plan: currentPlan },
          readiness,
          existing,
          null,
        );
        const validation = validateAdjustment(draft, stepContext);
        const codes = validation.violations.map((violation) => violation.code);
        check(
          validation.ok,
          `case ${index}: single reduce_volume must validate, codes=${codes.join(',')}`,
        );
        const snapshot = snapshotJson(currentPlan);
        const applied = applyAdjustment(currentPlan, draft, stepContext);
        checkAcceptedAdjustment(currentPlan, snapshot, applied, stepContext, draft);
        acceptedSteps += 1;
        currentPlan = applied.plan;
        existing = [recordForDraft(draft, NOW)];

        // One adjustment per rolling 7-day window unless readiness is red.
        const secondDraft = simpleAdjustPaceDraft(rng, currentPlan);
        const secondContext = toAdjustmentContext(
          { ...generated.context, plan: currentPlan },
          readiness,
          existing,
          null,
        );
        const secondValidation = validateAdjustment(secondDraft, secondContext);
        const secondCodes = secondValidation.violations.map((violation) => violation.code);
        check(
          !secondValidation.ok && secondCodes.includes('weekly_limit'),
          `case ${index}: second non-red adjustment in the same 7 days must fail weekly_limit, codes=${secondCodes.join(',')}`,
        );
        checkApplyRejects(currentPlan, secondDraft, secondContext);
        continue;
      }

      redCases += 1;
      for (let step = 0; step < 12; step += 1) {
        const draft = simpleAdjustPaceDraft(rng, currentPlan);
        const stepContext = toAdjustmentContext(
          { ...generated.context, plan: currentPlan },
          readiness,
          existing,
          null,
        );
        const validation = validateAdjustment(draft, stepContext);
        const codes = validation.violations.map((violation) => violation.code);
        check(
          validation.ok && codes.length === 0,
          `case ${index} step ${step}: red sequence adjustment must validate, codes=${codes.join(',')}`,
        );
        const snapshot = snapshotJson(currentPlan);
        const applied = applyAdjustment(currentPlan, draft, stepContext);
        checkAcceptedAdjustment(currentPlan, snapshot, applied, stepContext, draft);
        currentPlan = applied.plan;
        existing = [...existing, recordForDraft(draft, NOW)];
        acceptedSteps += 1;
      }
    }

    expect(redCases).toBeGreaterThan(0);
    expect(nonRedCases).toBeGreaterThan(0);
    expect(acceptedSteps).toBeGreaterThanOrEqual(redCases * 12);
  });
});
