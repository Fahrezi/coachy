import type {
  AdjustmentDiff,
  AdjustmentDiffValue,
  SessionFieldDiff,
  WeekDiffEntry,
} from '@coach/coach-engine';
import type { PlannedSession } from '@coach/shared';

import type { PlanDiff, SessionDiff } from '../../../../packages/planner/src/index';

/**
 * The one normal form for the "before → after" diff view (REQ-F03-6, REQ-F03-7).
 *
 * Two sources produce a plan change: the engine's `AppliedAdjustment.diff` (`AdjustmentDiff`)
 * and the planner's `diffPlans(previousPlan, currentPlan)` (`PlanDiff`, needed after a reload
 * when the in-memory `AppliedAdjustment` is gone). Both are converted to `AdjustmentDiff` and
 * then to `DiffRow` rows here, so the UI renders one shape and never recomputes a plan.
 *
 * Pure: no clock, no I/O, no mutation of the inputs.
 */
export type DiffValue = AdjustmentDiffValue;

/** One rendered "before → after" row: a week field (`sessionId: null`) or a session field. */
export interface DiffRow {
  readonly key: string;
  readonly weekNo: number;
  readonly sessionId: string | null;
  readonly field: string;
  readonly before: DiffValue;
  readonly after: DiffValue;
}

/** True when the change touches no week and no session (a weights/sets-only strength change). */
export function isDiffEmpty(diff: AdjustmentDiff): boolean {
  return diff.weeks.length === 0 && diff.sessions.length === 0;
}

/** Read one session field by its engine field name; an unknown field yields `undefined`. */
export function sessionFieldValue(session: PlannedSession, field: string): DiffValue | undefined {
  switch (field) {
    case 'weekNo':
      return session.weekNo;
    case 'date':
      return session.date;
    case 'day':
      return session.day;
    case 'slot':
      return session.slot;
    case 'kind':
      return session.kind;
    case 'title':
      return session.title;
    case 'plannedDistanceM':
      return session.plannedDistanceM;
    case 'targets':
      return session.targets.map((target) => ({
        label: target.label,
        paceSecPerKm: target.paceSecPerKm,
      }));
    case 'strengthTemplate':
      return session.strengthTemplate;
    case 'templateSessionId':
      return session.templateSessionId;
    default:
      return undefined;
  }
}

function sessionDiffEntry(weekNo: number, session: SessionDiff): SessionFieldDiff[] {
  if (session.change === 'added') {
    return [
      {
        weekNo,
        sessionId: session.sessionId,
        field: 'session',
        before: null,
        after: session.sessionId,
      },
    ];
  }

  if (session.change === 'removed') {
    return [
      {
        weekNo,
        sessionId: session.sessionId,
        field: 'session',
        before: session.sessionId,
        after: null,
      },
    ];
  }

  const { before, after } = session;
  if (before === null || after === null) {
    return [];
  }

  const entries: SessionFieldDiff[] = [];
  for (const field of session.changedFields) {
    const beforeValue = sessionFieldValue(before, field);
    const afterValue = sessionFieldValue(after, field);

    if (beforeValue === undefined || afterValue === undefined) {
      continue;
    }

    entries.push({
      weekNo: after.weekNo,
      sessionId: session.sessionId,
      field,
      before: beforeValue,
      after: afterValue,
    });
  }

  return entries;
}

/**
 * The planner's `diffPlans(previous, current)` in the engine's `AdjustmentDiff` shape, so an
 * accepted adjustment still has a diff view after a reload (REQ-F03-4, AC-F03-4).
 */
export function adjustmentDiffFromPlanDiff(planDiff: PlanDiff): AdjustmentDiff {
  const weeks: WeekDiffEntry[] = [];
  const sessions: SessionFieldDiff[] = [];

  for (const week of planDiff.changedWeeks) {
    const beforeKm = week.before?.plannedKm ?? 0;
    const afterKm = week.after?.plannedKm ?? 0;

    if (beforeKm !== afterKm || week.before === null || week.after === null) {
      weeks.push({ weekNo: week.weekNo, beforePlannedKm: beforeKm, afterPlannedKm: afterKm });
    }

    for (const session of week.sessions) {
      sessions.push(...sessionDiffEntry(week.weekNo, session));
    }
  }

  return { weeks, sessions };
}

/**
 * The same change seen from the other side: `before` and `after` swapped.
 *
 * Undo shows the plan change it just made (the applied plan → the restored plan), so the row's
 * `after` column is always the state the plan is in now.
 */
export function invertAdjustmentDiff(diff: AdjustmentDiff): AdjustmentDiff {
  return {
    weeks: diff.weeks.map((week) => ({
      weekNo: week.weekNo,
      beforePlannedKm: week.afterPlannedKm,
      afterPlannedKm: week.beforePlannedKm,
    })),
    sessions: diff.sessions.map((session) => ({
      weekNo: session.weekNo,
      sessionId: session.sessionId,
      field: session.field,
      before: session.after,
      after: session.before,
    })),
  };
}

/** Flatten an `AdjustmentDiff` into the ordered rows the diff view renders. */
export function diffRows(diff: AdjustmentDiff): DiffRow[] {
  const rows: DiffRow[] = [];

  for (const week of diff.weeks) {
    rows.push({
      key: `week:${week.weekNo}:${rows.length}`,
      weekNo: week.weekNo,
      sessionId: null,
      field: 'plannedKm',
      before: week.beforePlannedKm,
      after: week.afterPlannedKm,
    });
  }

  for (const session of diff.sessions) {
    rows.push({
      key: `session:${session.weekNo}:${session.sessionId}:${session.field}:${rows.length}`,
      weekNo: session.weekNo,
      sessionId: session.sessionId,
      field: session.field,
      before: session.before,
      after: session.after,
    });
  }

  return rows;
}
