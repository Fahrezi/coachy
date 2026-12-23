/**
 * Phase 08 F03 — R21 `strength_to_run_conflict` acceptance (REQ-F03-8, REQ-F03-9;
 * AC-F03-6; Review §6.2 R21; DR-97 items 2 and 8).
 *
 * Fire condition: next-day `legSoreness >= 2` after lower-body strength, and a quality or
 * long run within 48 hours. Output: `warn`; after 2 occurrences a `strength_move_earlier`
 * draft (move heavy lower-body work to the earliest weekday) or a lighter version.
 *
 * Link chain (DR-101 R-02): follow-up → strength review (`strengthReviewId`) → logged
 * strength session (equal non-null `plannedSessionId`, same date and template). Each
 * occurrence also plans the run session and logs the matching running activity, so either
 * reading of "a quality or long run within 48 hours" is satisfied. Dates are local dates
 * (midnight-to-midnight epoch-ms per DR-97 item 2), so 12-05 → 12-07 is exactly 48 h.
 */
import { describe, expect, it } from 'vitest';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { R21 } from '../../../packages/coach-engine/src/rules/r21-strength-to-run-conflict';
import {
  assertAdvice,
  assertSilent,
  expectNoDraftsOfType,
  expectWellFormed,
} from './f03-assertions';
import {
  addLocalDays,
  exerciseReview,
  fid,
  followUp,
  lowerBodyStrengthSession,
  makeContext,
  run,
  schedulePlan,
  strengthContext,
  strengthReview,
  upperBodyStrengthSession,
} from './f03-fixtures';

interface Occurrence {
  readonly strengthDate: string;
  /** `lower` (back squat) or `upper` (bench press) strength work. */
  readonly body: 'lower' | 'upper';
  readonly soreness: number;
  readonly runDate: string;
  readonly runKind: 'quality' | 'long' | 'easy';
}

const LOWER_EXERCISES = [
  exerciseReview('back_squat', {
    weightKg: 80,
    rir: 2,
    extraSetsPossible: 1,
    form: 'clean',
    difficulty: 'as_expected',
  }),
];

const UPPER_EXERCISES = [
  exerciseReview('bench_press', {
    weightKg: 60,
    rir: 2,
    extraSetsPossible: 1,
    form: 'clean',
    difficulty: 'as_expected',
  }),
];

/** A context covering the given strength/run occurrences, plus future weeks for targets. */
function conflictContext(occurrences: readonly Occurrence[]): EvaluateContext {
  const plannedSpecs = occurrences.flatMap((occurrence, position) => [
    {
      id: 11 + position,
      date: occurrence.strengthDate,
      slot: 'strength' as const,
      kind: 'strength',
      phase: 'build' as const,
    },
    {
      id: 21 + position,
      date: occurrence.runDate,
      slot: (occurrence.runKind === 'long' ? 'long' : 'quality') as 'quality' | 'long',
      kind: occurrence.runKind,
      phase: 'build' as const,
      plannedDistanceM: 8000,
      targets: [{ label: 'target', paceSecPerKm: 300 }],
    },
  ]);

  const planRecord = schedulePlan([
    ...plannedSpecs,
    {
      id: 41,
      date: '2026-12-15',
      slot: 'quality' as const,
      kind: 'quality',
      phase: 'build' as const,
      plannedDistanceM: 9000,
      targets: [{ label: 'threshold', paceSecPerKm: 300 }],
    },
    {
      id: 42,
      date: '2026-12-16',
      slot: 'strength' as const,
      kind: 'strength',
      phase: 'build' as const,
    },
  ]);

  const activities = occurrences.map((occurrence, position) =>
    run(81 + position, occurrence.runDate, 8000, 300, {
      plannedSessionId: fid(21 + position),
    }),
  );

  const sessions = occurrences.map((occurrence, position) =>
    occurrence.body === 'lower'
      ? lowerBodyStrengthSession(51 + position, occurrence.strengthDate, {
          plannedSessionId: fid(11 + position),
        })
      : upperBodyStrengthSession(51 + position, occurrence.strengthDate, {
          plannedSessionId: fid(11 + position),
        }),
  );

  const reviews = occurrences.map((occurrence, position) =>
    strengthReview(61 + position, {
      date: occurrence.strengthDate,
      plannedSessionId: fid(11 + position),
      template: occurrence.body === 'lower' ? 'A' : 'B',
      exercises: occurrence.body === 'lower' ? LOWER_EXERCISES : UPPER_EXERCISES,
      strengthFeel: 3,
      rpe: 6,
    }),
  );

  const followUps = occurrences.map((occurrence, position) =>
    followUp(
      71 + position,
      fid(61 + position),
      addLocalDays(occurrence.strengthDate, 1),
      occurrence.soreness,
    ),
  );

  return makeContext({
    plan: planRecord,
    activities,
    strength: strengthContext(sessions, reviews, followUps),
  });
}

describe('R21 strength_to_run_conflict', () => {
  it('triggers: leg soreness 2 after lower-body strength with a quality run 24 h later warns', () => {
    const context = conflictContext([
      {
        strengthDate: '2026-12-05',
        body: 'lower',
        soreness: 2,
        runDate: '2026-12-06',
        runKind: 'quality',
      },
    ]);

    const result = R21.evaluate(context, null);

    assertAdvice(R21, result, { severity: 'warn' });
    // The move proposal comes only after 2 occurrences.
    expectNoDraftsOfType(R21, result, ['strength_move_earlier']);
  });

  it('stays silent: soreness 1, upper-body strength, an easy run, or a run 72 h later; exactly 48 h and a long run still warn', () => {
    const mildSoreness = conflictContext([
      {
        strengthDate: '2026-12-05',
        body: 'lower',
        soreness: 1,
        runDate: '2026-12-06',
        runKind: 'quality',
      },
    ]);
    assertSilent(R21, R21.evaluate(mildSoreness, null));

    const upperBody = conflictContext([
      {
        strengthDate: '2026-12-05',
        body: 'upper',
        soreness: 3,
        runDate: '2026-12-06',
        runKind: 'quality',
      },
    ]);
    assertSilent(R21, R21.evaluate(upperBody, null));

    const easyRunOnly = conflictContext([
      {
        strengthDate: '2026-12-05',
        body: 'lower',
        soreness: 2,
        runDate: '2026-12-06',
        runKind: 'easy',
      },
    ]);
    assertSilent(R21, R21.evaluate(easyRunOnly, null));

    // 2026-12-05 → 2026-12-08 is 72 h, outside the 48 h window.
    const tooFar = conflictContext([
      {
        strengthDate: '2026-12-05',
        body: 'lower',
        soreness: 2,
        runDate: '2026-12-08',
        runKind: 'quality',
      },
    ]);
    assertSilent(R21, R21.evaluate(tooFar, null));

    // Boundary: 2026-12-05 → 2026-12-07 is exactly 48 h → still inside the window.
    const exactlyFortyEight = conflictContext([
      {
        strengthDate: '2026-12-05',
        body: 'lower',
        soreness: 2,
        runDate: '2026-12-07',
        runKind: 'quality',
      },
    ]);
    assertAdvice(R21, R21.evaluate(exactlyFortyEight, null), { severity: 'warn' });

    // A long run counts as the key run too.
    const longRun = conflictContext([
      {
        strengthDate: '2026-12-05',
        body: 'lower',
        soreness: 3,
        runDate: '2026-12-06',
        runKind: 'long',
      },
    ]);
    assertAdvice(R21, R21.evaluate(longRun, null), { severity: 'warn' });
  });

  it('edge: 2 occurrences propose strength_move_earlier or a lighter version', () => {
    const context = conflictContext([
      {
        strengthDate: '2026-11-28',
        body: 'lower',
        soreness: 2,
        runDate: '2026-11-29',
        runKind: 'quality',
      },
      {
        strengthDate: '2026-12-05',
        body: 'lower',
        soreness: 2,
        runDate: '2026-12-06',
        runKind: 'quality',
      },
    ]);

    const result = R21.evaluate(context, null);

    assertAdvice(R21, result, { severity: 'warn' });
    expectWellFormed(R21, result);
    const allowed = ['strength_move_earlier', 'strength_hold', 'strength_reduce'];
    const drafts = result.adjustments.filter((draft) => allowed.includes(draft.type));
    if (drafts.length === 0) {
      throw new Error(
        `R21 must propose strength_move_earlier or a lighter version after 2 occurrences, received: ${result.adjustments
          .map((draft) => draft.type)
          .join(', ')}`,
      );
    }
    for (const draft of drafts) {
      if (draft.type === 'strength_move_earlier') {
        expect(draft.targetSessionId, 'strength_move_earlier names a session').not.toBeNull();
      }
    }
  });
});
