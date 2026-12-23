/**
 * Phase 08 F02 — R10 `strength_conflict` acceptance (REQ-F02-1, REQ-F02-8; AC-F02-4,
 * AC-F02-5; DR-97 item 2; Review §6.2 R10 update).
 *
 * Fire condition: heavy leg strength within 48 h before a quality session → `warn`.
 * When a next-day follow-up exists for that strength session, its `legSoreness` decides:
 * ≥ 2 warns (boundary: exactly 2), < 2 does not warn even inside the 48 h window. No
 * follow-up → the 48 h assumption applies.
 *
 * Dates (local-date, midnight-to-midnight epoch-ms per DR-97 item 2):
 * - quality session 2026-12-08 (Tue) throughout;
 * - strength 2026-12-07 → 24 h before; 2026-12-06 → exactly 48 h; 2026-12-05 → 72 h.
 * A follow-up links to the strength *review* (`strengthReviewId`), and the review links to
 * the strength session (same `plannedSessionId` and date) — the chain R10 resolves.
 */
import type { PlannedSession, PlanWeek } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';
import { R10 } from '../../../packages/coach-engine/src/rules/r10-strength-conflict';
import { assertAdvice, assertSilent } from './f02-assertions';
import {
  fid,
  followUp,
  lowerBodySession,
  makeContext,
  mondayOf,
  plan,
  planWeek,
  planned,
  strengthReview,
  upperBodySession,
} from './f02-fixtures';

const STRENGTH_PLANNED_ID = fid(11);
const STRENGTH_REVIEW_ID = fid(31);

interface ConflictOptions {
  /** Local date of the logged heavy (or upper-body) strength session. */
  readonly strengthDate: string;
  /** Local date of the planned quality session. */
  readonly qualityDate: string;
  readonly upperBody?: boolean;
  /** Include a strength review for the session (links the follow-up). */
  readonly review?: boolean;
  /** When defined, a next-day follow-up with this leg soreness exists. */
  readonly legSoreness?: number;
}

function nextDay(date: string): string {
  return new Date(Date.parse(`${date}T00:00:00.000Z`) + 86_400_000).toISOString().slice(0, 10);
}

function conflictContext(options: ConflictOptions): EvaluateContext {
  const starts = [
    ...new Set([mondayOf(options.strengthDate), mondayOf(options.qualityDate)]),
  ].sort();

  const weeks: PlanWeek[] = starts.map((startDate, index) => {
    const weekNo = index + 1;
    const sessions: PlannedSession[] = [];
    if (mondayOf(options.strengthDate) === startDate) {
      sessions.push(
        planned(11, {
          weekNo,
          date: options.strengthDate,
          slot: 'strength',
          kind: 'strength',
        }),
      );
    }
    if (mondayOf(options.qualityDate) === startDate) {
      sessions.push(
        planned(12, {
          weekNo,
          date: options.qualityDate,
          slot: 'quality',
          kind: 'quality',
          plannedDistanceM: 9000,
          targets: [{ label: 'threshold', paceSecPerKm: 280 }],
        }),
      );
    }
    return planWeek(weekNo, startDate, 30, sessions, { phase: 'build' });
  });

  const session = options.upperBody
    ? upperBodySession(21, options.strengthDate, { plannedSessionId: STRENGTH_PLANNED_ID })
    : lowerBodySession(21, options.strengthDate, { plannedSessionId: STRENGTH_PLANNED_ID });

  const reviews =
    options.review === true
      ? [
          strengthReview(31, {
            date: options.strengthDate,
            plannedSessionId: STRENGTH_PLANNED_ID,
            template: options.upperBody === true ? 'B' : 'A',
          }),
        ]
      : [];

  const followUps =
    options.legSoreness === undefined
      ? []
      : [followUp(41, STRENGTH_REVIEW_ID, nextDay(options.strengthDate), options.legSoreness)];

  return makeContext({
    plan: plan(weeks),
    strength: { sessions: [session], reviews, followUps },
  });
}

describe('R10 strength_conflict — 48 h assumption', () => {
  it('triggers: heavy leg strength 24 h before a quality session with no follow-up → warn', () => {
    const context = conflictContext({ strengthDate: '2026-12-07', qualityDate: '2026-12-08' });

    const result = R10.evaluate(context, null);

    assertAdvice(R10, result, { severity: 'warn' });
    expect(result.adjustments).toEqual([]);
  });

  it('stays silent: heavy leg strength 72 h before the quality session, or an upper-body-only session', () => {
    const tooFar = conflictContext({ strengthDate: '2026-12-05', qualityDate: '2026-12-08' });
    assertSilent(R10, R10.evaluate(tooFar, null));

    const upperBody = conflictContext({
      strengthDate: '2026-12-07',
      qualityDate: '2026-12-08',
      upperBody: true,
    });
    assertSilent(R10, R10.evaluate(upperBody, null));
  });

  it('edge: exactly 48 h before the quality session still warns', () => {
    const exactlyFortyEight = conflictContext({
      strengthDate: '2026-12-06',
      qualityDate: '2026-12-08',
    });

    assertAdvice(R10, R10.evaluate(exactlyFortyEight, null), { severity: 'warn' });
  });

  it('edge: a strength review without a follow-up falls back to the 48 h assumption', () => {
    const context = conflictContext({
      strengthDate: '2026-12-07',
      qualityDate: '2026-12-08',
      review: true,
    });

    assertAdvice(R10, R10.evaluate(context, null), { severity: 'warn' });
  });
});

describe('R10 strength_conflict — next-day soreness preference', () => {
  it('prefers the follow-up: leg soreness 2 (the boundary) warns', () => {
    const context = conflictContext({
      strengthDate: '2026-12-07',
      qualityDate: '2026-12-08',
      review: true,
      legSoreness: 2,
    });

    assertAdvice(R10, R10.evaluate(context, null), { severity: 'warn' });
  });

  it('prefers the follow-up: leg soreness 1 inside the 48 h window does not warn', () => {
    const context = conflictContext({
      strengthDate: '2026-12-07',
      qualityDate: '2026-12-08',
      review: true,
      legSoreness: 1,
    });

    assertSilent(R10, R10.evaluate(context, null));
  });
});
