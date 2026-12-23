/**
 * Phase 08 F03 — R17 `skip_pattern` acceptance (REQ-F03-5; AC-F03-5; Review §6.2 R17).
 *
 * Fire condition: the same `completionReason` on 3 skipped or shortened sessions within
 * 4 weeks (28 days from `now` = 2026-12-07, inclusive: 2026-11-09 … 2026-12-07) → `info`
 * advice suggesting to move the session or shorten the plan. A `repeat_week` draft is
 * proposed only when 2 key sessions (quality or long) were missed.
 */
import type { CompletionReason, PlannedSession } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { R17 } from '../../../packages/coach-engine/src/rules/r17-skip-pattern';
import { assertAdvice, assertSilent, draftOfType, expectNoDraftsOfType } from './f03-assertions';
import {
  fid,
  makeContext,
  schedulePlan,
  shortenedRunReview,
  skippedRunReview,
} from './f03-fixtures';

interface SkipSpec {
  readonly id: number;
  readonly date: string;
  readonly kind: 'quality' | 'long' | 'easy';
  readonly completion: 'skipped' | 'shortened';
  readonly reason: CompletionReason;
}

/**
 * A context of planned sessions (plus two future weeks so a `repeat_week` draft has a
 * target) reviewed as skipped or shortened. The review names its planned session id, so
 * the link to a key session is explicit.
 */
function skipContext(specs: readonly SkipSpec[]): EvaluateContext {
  const ordered = [...specs].sort(
    (left, right) => left.date.localeCompare(right.date) || left.id - right.id,
  );
  const planRecord = schedulePlan([
    ...ordered.map((spec) => ({
      id: spec.id,
      date: spec.date,
      slot: (spec.kind === 'long' ? 'long' : 'quality') as PlannedSession['slot'],
      kind: spec.kind,
      phase: 'build' as const,
      plannedDistanceM: 8000,
      targets: [{ label: 'target', paceSecPerKm: 300 }],
    })),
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
      date: '2026-12-20',
      slot: 'long' as const,
      kind: 'long',
      phase: 'build' as const,
      plannedDistanceM: 16000,
      targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
    },
  ]);

  const runReviews = ordered.map((spec, position) =>
    spec.completion === 'skipped'
      ? skippedRunReview(81 + position, spec.date, spec.reason, {
          plannedSessionId: fid(spec.id),
        })
      : shortenedRunReview(81 + position, spec.date, spec.reason, {
          plannedSessionId: fid(spec.id),
        }),
  );

  return makeContext({ plan: planRecord, runReviews });
}

describe('R17 skip_pattern', () => {
  it('triggers: the same completion reason on 3 sessions in 4 weeks with 2 key sessions missed gives info and a repeat_week draft', () => {
    const context = skipContext([
      {
        id: 11,
        date: '2026-11-19',
        kind: 'easy',
        completion: 'shortened',
        reason: 'schedule_conflict',
      },
      {
        id: 12,
        date: '2026-11-26',
        kind: 'quality',
        completion: 'skipped',
        reason: 'schedule_conflict',
      },
      {
        id: 13,
        date: '2026-12-03',
        kind: 'quality',
        completion: 'skipped',
        reason: 'schedule_conflict',
      },
    ]);

    const result = R17.evaluate(context, null);

    assertAdvice(R17, result, { severity: 'info' });
    const draft = draftOfType(result, 'repeat_week');
    expect(draft.source).toBe('engine');
  });

  it('edge: 3 sessions with the same reason but only 1 key session missed gives info without a repeat_week draft', () => {
    const context = skipContext([
      { id: 11, date: '2026-11-19', kind: 'easy', completion: 'skipped', reason: 'time' },
      { id: 12, date: '2026-11-26', kind: 'easy', completion: 'skipped', reason: 'time' },
      { id: 13, date: '2026-12-03', kind: 'quality', completion: 'skipped', reason: 'time' },
    ]);

    const result = R17.evaluate(context, null);

    assertAdvice(R17, result, { severity: 'info' });
    expectNoDraftsOfType(R17, result, ['repeat_week']);
  });

  it('stays silent: 2 sessions with the same reason, and 3 sessions with three different reasons', () => {
    const twoSameReason = skipContext([
      { id: 11, date: '2026-11-26', kind: 'quality', completion: 'skipped', reason: 'time' },
      { id: 12, date: '2026-12-03', kind: 'quality', completion: 'skipped', reason: 'time' },
    ]);
    assertSilent(R17, R17.evaluate(twoSameReason, null));

    const threeReasons = skipContext([
      { id: 13, date: '2026-11-19', kind: 'quality', completion: 'skipped', reason: 'time' },
      { id: 14, date: '2026-11-26', kind: 'quality', completion: 'skipped', reason: 'travel' },
      { id: 15, date: '2026-12-03', kind: 'quality', completion: 'skipped', reason: 'sick' },
    ]);
    assertSilent(R17, R17.evaluate(threeReasons, null));
  });

  it('edge: the 4-week window is inclusive at 28 days and excludes a session 29 days back', () => {
    const inclusive = skipContext([
      {
        id: 11,
        date: '2026-11-09',
        kind: 'quality',
        completion: 'skipped',
        reason: 'schedule_conflict',
      },
      {
        id: 12,
        date: '2026-11-26',
        kind: 'quality',
        completion: 'skipped',
        reason: 'schedule_conflict',
      },
      {
        id: 13,
        date: '2026-12-03',
        kind: 'quality',
        completion: 'skipped',
        reason: 'schedule_conflict',
      },
    ]);
    assertAdvice(R17, R17.evaluate(inclusive, null), { severity: 'info' });

    // 2026-11-08 is 29 days before `now`, so only 2 of the 3 sessions remain in the window.
    const outside = skipContext([
      {
        id: 14,
        date: '2026-11-08',
        kind: 'quality',
        completion: 'skipped',
        reason: 'schedule_conflict',
      },
      {
        id: 15,
        date: '2026-11-26',
        kind: 'quality',
        completion: 'skipped',
        reason: 'schedule_conflict',
      },
      {
        id: 16,
        date: '2026-12-03',
        kind: 'quality',
        completion: 'skipped',
        reason: 'schedule_conflict',
      },
    ]);
    assertSilent(R17, R17.evaluate(outside, null));
  });
});
