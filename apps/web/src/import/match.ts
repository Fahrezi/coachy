import type { Activity, Plan, PlannedSession } from '@coach/shared';

/**
 * Planned-session matching: the derived `done | partial | missed | pending` view of a plan
 * (build plan Phase 7 prompt; REQ-F04-4 … REQ-F04-6, DR-75 items 3-5).
 *
 * Session status is **derived, never stored** (Phase 2 `Plan`/`PlannedSession` schema comment,
 * DR-75 item 4): nothing here writes, no clock is read (`today` is passed in) and no input is
 * mutated, so the same plan, the same activities and the same `today` always produce the same
 * answer. `PlannedSession.date` and `Activity.localDate` are both local dates, so the
 * same-local-date match needs no timezone conversion; the caller derives `today` in the user's
 * zone.
 *
 * The bands are the recorded contract (DR-75 item 3):
 *  - `ratio >= 0.7` → `done`;
 *  - `0.3 <= ratio < 0.7` → `partial`;
 *  - below `0.3` the date decides — `missed` in the past, `pending` today or later.
 * Multiple activities on the same day **sum** their distance, strength sessions are always
 * `pending` (Phase 7 owns strength matching), and a `plannedDistanceM === 0` run session is
 * `pending` unless an activity is linked to it.
 */

/** Ratio of planned distance at or above which a run session counts as `done`. */
export const DONE_RATIO = 0.7;

/** Ratio of planned distance at or above which a run session counts as `partial`. */
export const PARTIAL_RATIO = 0.3;

/** The four statuses a planned session can be shown with. */
export type SessionStatus = 'done' | 'partial' | 'missed' | 'pending';

/** One planned session's derived status, its matched activities and its completion ratio. */
export interface SessionMatch {
  plannedSessionId: string;
  weekNo: number;
  date: string;
  title: string;
  plannedDistanceM: number;
  status: SessionStatus;
  /** Ids of every activity the status is derived from, earliest start first. */
  activityIds: readonly string[];
  /**
   * `matchedDistanceM / plannedDistanceM`; `null` when the session plans no distance or when no
   * activity matched at all (there is no ratio to report in either case).
   */
  ratio: number | null;
}

/** The one slot that is not matched here (Phase 7 owns strength matching, REQ-F04-6). */
const STRENGTH_SLOT = 'strength';

/**
 * Derive one `SessionMatch` per planned session of `plan` (REQ-F04-5).
 *
 * A session's activities are the ones linked to it by `plannedSessionId`; when none are linked,
 * the same-`localDate` activities that are not linked to any session are used, so an explicitly
 * linked activity always wins and can never be counted twice. The result is ordered by `weekNo`,
 * then `date`, then `plannedSessionId`. A missing plan has no sessions and yields `[]`.
 */
export function matchActivities(input: {
  plan: Plan | null;
  activities: readonly Activity[];
  today: string;
}): readonly SessionMatch[] {
  const { plan, activities, today } = input;

  if (plan === null) {
    return [];
  }

  const linked = groupLinked(activities);
  const unlinkedByDate = groupUnlinkedByDate(activities);

  const matches = plannedSessions(plan).map((session) =>
    matchSession(session, linked, unlinkedByDate, today),
  );

  return sortMatches(matches);
}

/**
 * The id of the run session a backfilled or imported activity belongs to (REQ-F04-4).
 *
 * Returns the run session on the activity's `localDate` whose `plannedDistanceM` is closest to
 * the activity's `distanceM`; an exact tie resolves to the lowest id, so the answer never depends
 * on plan order. `null` when there is no plan, when the plan covers no run session that day, or
 * when only strength sessions exist that day (strength matching is Phase 7).
 */
export function resolvePlannedSessionId(plan: Plan | null, activity: Activity): string | null {
  if (plan === null) {
    return null;
  }

  const candidates = plannedSessions(plan).filter(
    (session) => session.slot !== STRENGTH_SLOT && session.date === activity.localDate,
  );

  let best: PlannedSession | null = null;

  for (const candidate of candidates) {
    if (best === null) {
      best = candidate;
      continue;
    }

    const candidateGap = Math.abs(candidate.plannedDistanceM - activity.distanceM);
    const bestGap = Math.abs(best.plannedDistanceM - activity.distanceM);

    if (candidateGap < bestGap || (candidateGap === bestGap && candidate.id < best.id)) {
      best = candidate;
    }
  }

  return best === null ? null : best.id;
}

/**
 * One session's match. `linked` holds the activities explicitly pointing at a session;
 * `unlinkedByDate` the activities no session owns yet.
 */
function matchSession(
  session: PlannedSession,
  linked: ReadonlyMap<string, readonly Activity[]>,
  unlinkedByDate: ReadonlyMap<string, readonly Activity[]>,
  today: string,
): SessionMatch {
  const identity = {
    plannedSessionId: session.id,
    weekNo: session.weekNo,
    date: session.date,
    title: session.title,
    plannedDistanceM: session.plannedDistanceM,
  };

  // Strength matching belongs to Phase 7; a strength session is never done/partial here.
  if (session.slot === STRENGTH_SLOT) {
    return { ...identity, status: 'pending', activityIds: [], ratio: null };
  }

  const direct = linked.get(session.id) ?? [];
  const matched = direct.length > 0 ? direct : (unlinkedByDate.get(session.date) ?? []);

  // Integer meters in, integer meters summed: the ratio is the only division (DR-75 item 3).
  let matchedDistanceM = 0;
  for (const activity of matched) {
    matchedDistanceM += activity.distanceM;
  }

  const activityIds = inStartOrder(matched).map((activity) => activity.id);

  // No planned distance: the ratio would be undefined, so only an explicit link decides.
  if (session.plannedDistanceM === 0) {
    return {
      ...identity,
      status: matched.length > 0 ? 'done' : 'pending',
      activityIds,
      ratio: null,
    };
  }

  // Nothing matched at all: there is no ratio to report, and the date decides.
  if (matched.length === 0) {
    return {
      ...identity,
      status: session.date < today ? 'missed' : 'pending',
      activityIds,
      ratio: null,
    };
  }

  const ratio = matchedDistanceM / session.plannedDistanceM;

  if (ratio >= DONE_RATIO) {
    return { ...identity, status: 'done', activityIds, ratio };
  }

  if (ratio >= PARTIAL_RATIO) {
    return { ...identity, status: 'partial', activityIds, ratio };
  }

  // Under 30 %: the date decides.
  return {
    ...identity,
    status: session.date < today ? 'missed' : 'pending',
    activityIds,
    ratio,
  };
}

/** Every session of the plan, flattened out of its weeks (`[]` for `null`). */
function plannedSessions(plan: Plan): readonly PlannedSession[] {
  const sessions: PlannedSession[] = [];

  for (const week of plan.weeks) {
    for (const session of week.sessions) {
      sessions.push(session);
    }
  }

  return sessions;
}

/** Activities grouped by the session they are explicitly linked to. */
function groupLinked(activities: readonly Activity[]): ReadonlyMap<string, readonly Activity[]> {
  const grouped = new Map<string, Activity[]>();

  for (const activity of activities) {
    const plannedSessionId = activity.plannedSessionId;

    if (plannedSessionId === null) {
      continue;
    }

    const bucket = grouped.get(plannedSessionId);
    if (bucket === undefined) {
      grouped.set(plannedSessionId, [activity]);
    } else {
      bucket.push(activity);
    }
  }

  return grouped;
}

/** Activities grouped by local date, restricted to the ones no session points at. */
function groupUnlinkedByDate(
  activities: readonly Activity[],
): ReadonlyMap<string, readonly Activity[]> {
  const grouped = new Map<string, Activity[]>();

  for (const activity of activities) {
    if (activity.plannedSessionId !== null) {
      continue;
    }

    const bucket = grouped.get(activity.localDate);
    if (bucket === undefined) {
      grouped.set(activity.localDate, [activity]);
    } else {
      bucket.push(activity);
    }
  }

  return grouped;
}

/** A copy in `startTime`, then `id` order, so the reported ids never depend on input order. */
function inStartOrder(activities: readonly Activity[]): readonly Activity[] {
  return [...activities].sort((left, right) => {
    if (left.startTime !== right.startTime) {
      return left.startTime < right.startTime ? -1 : 1;
    }

    return compareText(left.id, right.id);
  });
}

/** `weekNo`, then `date`, then `id` order (REQ-F04-5). */
function sortMatches(matches: readonly SessionMatch[]): readonly SessionMatch[] {
  return [...matches].sort((left, right) => {
    if (left.weekNo !== right.weekNo) {
      return left.weekNo - right.weekNo;
    }

    if (left.date !== right.date) {
      return compareText(left.date, right.date);
    }

    return compareText(left.plannedSessionId, right.plannedSessionId);
  });
}

/** Code-unit order: locale independent, so the ordering is identical on every machine. */
function compareText(left: string, right: string): number {
  if (left === right) {
    return 0;
  }

  return left < right ? -1 : 1;
}
