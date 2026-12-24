import type { AdjustmentDiff } from '@coach/coach-engine';
import { describe, expect, it } from 'vitest';

import { diffPlans } from '../../../../packages/planner/src/index';
import { makePlan, sid } from '../dashboard/fixtures';
import {
  adjustmentDiffFromPlanDiff,
  diffRows,
  invertAdjustmentDiff,
  isDiffEmpty,
  sessionFieldValue,
} from './diff';

const SAMPLE_DIFF: AdjustmentDiff = {
  weeks: [{ weekNo: 6, beforePlannedKm: 20, afterPlannedKm: 18 }],
  sessions: [
    {
      weekNo: 6,
      sessionId: sid(121),
      field: 'plannedDistanceM',
      before: 12000,
      after: 10800,
    },
    {
      weekNo: 6,
      sessionId: sid(120),
      field: 'targets',
      before: [],
      after: [{ label: 'easy', paceSecPerKm: 360 }],
    },
  ],
};

describe('diff helpers (REQ-F03-6)', () => {
  it('flattens an AdjustmentDiff into ordered rows', () => {
    const rows = diffRows(SAMPLE_DIFF);

    expect(
      rows.map((row) => ({ weekNo: row.weekNo, sessionId: row.sessionId, field: row.field })),
    ).toStrictEqual([
      { weekNo: 6, sessionId: null, field: 'plannedKm' },
      { weekNo: 6, sessionId: sid(121), field: 'plannedDistanceM' },
      { weekNo: 6, sessionId: sid(120), field: 'targets' },
    ]);
    expect(rows[0]?.before).toBe(20);
    expect(rows[0]?.after).toBe(18);
    expect(new Set(rows.map((row) => row.key)).size).toBe(rows.length);
  });

  it('treats an empty diff as no plan change', () => {
    expect(isDiffEmpty({ weeks: [], sessions: [] })).toBe(true);
    expect(isDiffEmpty(SAMPLE_DIFF)).toBe(false);
  });

  it('inverts a diff by swapping before and after on both week and session rows', () => {
    const inverted = invertAdjustmentDiff(SAMPLE_DIFF);

    expect(inverted.weeks).toStrictEqual([{ weekNo: 6, beforePlannedKm: 18, afterPlannedKm: 20 }]);
    expect(inverted.sessions[0]).toStrictEqual({
      weekNo: 6,
      sessionId: sid(121),
      field: 'plannedDistanceM',
      before: 10800,
      after: 12000,
    });
    expect(invertAdjustmentDiff(inverted)).toStrictEqual(SAMPLE_DIFF);
  });

  it('converts diffPlans(previous, current) into the AdjustmentDiff shape', () => {
    const previous = makePlan({ id: sid(3), version: 1 });
    const current = makePlan({ id: sid(4), version: 2 });
    // Shorten one future session distance in the current plan.
    const editedWeeks = current.weeks.map((week) =>
      week.weekNo !== 6
        ? week
        : {
            ...week,
            plannedKm: 18,
            sessions: week.sessions.map((session) =>
              session.id === sid(121) ? { ...session, plannedDistanceM: 10800 } : session,
            ),
          },
    );
    const edited = { ...current, weeks: editedWeeks };

    const converted = adjustmentDiffFromPlanDiff(diffPlans(previous, edited));

    expect(converted.weeks).toStrictEqual([{ weekNo: 6, beforePlannedKm: 20, afterPlannedKm: 18 }]);
    expect(converted.sessions).toStrictEqual([
      {
        weekNo: 6,
        sessionId: sid(121),
        field: 'plannedDistanceM',
        before: 12000,
        after: 10800,
      },
    ]);
    expect(diffRows(converted)).toHaveLength(2);
  });

  it('reports an identical pair as an empty diff', () => {
    const plan = makePlan();

    expect(adjustmentDiffFromPlanDiff(diffPlans(plan, plan))).toStrictEqual({
      weeks: [],
      sessions: [],
    });
    expect(isDiffEmpty(adjustmentDiffFromPlanDiff(diffPlans(plan, plan)))).toBe(true);
  });

  it('projects every session field name and ignores an unknown one', () => {
    const session = makePlan().weeks[5]?.sessions[1];
    expect(session).toBeDefined();
    if (session === undefined) {
      return;
    }

    expect(sessionFieldValue(session, 'title')).toBe('Long run');
    expect(sessionFieldValue(session, 'plannedDistanceM')).toBe(12000);
    expect(sessionFieldValue(session, 'targets')).toStrictEqual([
      { label: 'easy', paceSecPerKm: 360 },
    ]);
    expect(sessionFieldValue(session, 'strengthTemplate')).toBeNull();
    expect(sessionFieldValue(session, 'unknownField')).toBeUndefined();
  });

  it('converts an added session into a session row and a removed one back', () => {
    const previous = makePlan();
    const withoutWeek6 = {
      ...previous,
      weeks: previous.weeks.filter((week) => week.weekNo !== 6),
    };

    const added = adjustmentDiffFromPlanDiff(diffPlans(withoutWeek6, previous));
    expect(added.sessions.every((entry) => entry.field === 'session')).toBe(true);
    expect(added.sessions.every((entry) => entry.before === null)).toBe(true);

    const removed = adjustmentDiffFromPlanDiff(diffPlans(previous, withoutWeek6));
    expect(removed.sessions.every((entry) => entry.field === 'session')).toBe(true);
    expect(removed.sessions.every((entry) => entry.after === null)).toBe(true);
  });
});
