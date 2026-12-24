/**
 * Phase 10 F01 — stable UID acceptance (AC-F01-3; REQ-F01-3; DR-122 item 1).
 *
 * `UID:${session.id}@coach-app.local` is derived from the session ULID and
 * nothing else — never date, title, week or index — so re-exporting after a
 * plan change keeps every surviving session's UID byte-identical and gives a
 * new session a new one.
 */
import { describe, expect, it } from 'vitest';

import { buildPlanIcs } from '@coach/planner';
import type { Plan } from '@coach/shared';

import {
  UID_DOMAIN,
  allSessions,
  clone,
  inputFor,
  makeMainPlan,
  makeWeek,
  planFromWeeks,
  session,
  sid,
} from './f01-fixtures';
import { eventsOf, parseCalendar, textValue } from './f01-ical';

const UID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}@coach-app\.local$/;

const basePlan = makeMainPlan();
const base = buildPlanIcs(inputFor(basePlan));
const baseSessions = allSessions(basePlan);

function uidsOf(plan: Plan): readonly string[] {
  return buildPlanIcs(inputFor(plan)).uids;
}

describe('REQ-F01-3 — UID is the session ULID plus the fixed host domain', () => {
  it('derives every UID from the session id alone', () => {
    expect(base.uids).toHaveLength(baseSessions.length);
    base.uids.forEach((uid, index) => {
      expect(uid).toMatch(UID_PATTERN);
      expect(uid).toBe(`${baseSessions[index].id}${UID_DOMAIN}`);
      expect(uid.startsWith(baseSessions[index].id)).toBe(true);
    });

    // The same session id on another week, date, slot and title keeps the same UID.
    const moved = planFromWeeks([
      makeWeek(1, 'base', '2027-01-04', 10, [
        session(60, {
          weekNo: 1,
          date: '2027-01-05',
          slot: 'quality',
          kind: 'quality',
          title: 'Something else',
          plannedDistanceM: 5000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
      ]),
      makeWeek(2, 'build', '2027-01-11', 18, [
        session(0, {
          weekNo: 2,
          date: '2027-01-12',
          day: 'tue',
          slot: 'long',
          kind: 'long',
          title: 'Moved session',
          plannedDistanceM: 16000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
      ]),
    ]);
    const movedUids = uidsOf(moved);
    expect(movedUids).toEqual([`${sid(60)}${UID_DOMAIN}`, `${sid(0)}${UID_DOMAIN}`]);
  });

  it('keeps every UID unique inside one file', () => {
    expect(new Set(base.uids).size).toBe(base.uids.length);

    const parsing = parseCalendar(base.content);
    const parsedUids = eventsOf(parsing).map((event) => textValue(event, 'uid'));
    expect(parsedUids).toEqual(base.uids);
    expect(new Set(parsedUids).size).toBe(parsedUids.length);

    // Sessions that differ only by id still get distinct UIDs.
    const twins = planFromWeeks([
      makeWeek(1, 'base', '2027-01-04', 10, [
        session(61, { weekNo: 1, date: '2027-01-05', slot: 'quality', kind: 'quality' }),
        session(62, { weekNo: 1, date: '2027-01-05', slot: 'quality', kind: 'quality' }),
      ]),
    ]);
    const twinUids = uidsOf(twins);
    expect(new Set(twinUids).size).toBe(2);
    expect(twinUids).toEqual([`${sid(61)}${UID_DOMAIN}`, `${sid(62)}${UID_DOMAIN}`]);
  });
});

describe('AC-F01-3 — re-export after a plan change keeps UIDs stable', () => {
  it('returns identical UIDs and identical bytes for a second export of the same plan', () => {
    const again = buildPlanIcs(inputFor(makeMainPlan()));
    expect(again.content).toBe(base.content);
    expect(again.uids).toEqual(base.uids);
    expect(again.eventCount).toBe(base.eventCount);
  });

  it('keeps every surviving UID after a title edit and a distance edit', () => {
    const edited = clone(basePlan);
    edited.weeks[0].sessions[0].title = 'Threshold 5x1k (renamed)';
    edited.weeks[1].sessions[1].plannedDistanceM = 18_000;

    const result = buildPlanIcs(inputFor(edited));
    expect(result.uids).toEqual(base.uids);
    expect(result.content).not.toBe(base.content);
  });

  it('keeps every surviving UID when a session is added, removed or a week is dropped', () => {
    const added = clone(basePlan);
    added.weeks[1].sessions.push(
      session(50, {
        weekNo: 2,
        date: '2026-12-18',
        slot: 'quality',
        kind: 'quality',
        title: 'Extra easy',
        plannedDistanceM: 6000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
    );
    const addedUids = uidsOf(added);
    expect(addedUids).toHaveLength(base.uids.length + 1);
    expect(addedUids.slice(0, base.uids.length)).toEqual(base.uids);
    expect(addedUids[base.uids.length]).toBe(`${sid(50)}${UID_DOMAIN}`);
    expect(new Set(addedUids).size).toBe(addedUids.length);

    const removed = clone(basePlan);
    removed.weeks[1].sessions.splice(0, 1);
    const removedUids = uidsOf(removed);
    expect(removedUids).toEqual(base.uids.filter((uid) => uid !== `${sid(3)}${UID_DOMAIN}`));
    expect(removedUids).toHaveLength(5);

    const dropped = clone(basePlan);
    dropped.weeks.splice(1, 1);
    const droppedUids = uidsOf(dropped);
    expect(droppedUids).toEqual(base.uids.slice(0, 3));
    for (const uid of droppedUids) {
      expect(base.uids).toContain(uid);
    }
  });

  it('keeps the same UID when a session moves date, slot, title or week', () => {
    const moved = clone(basePlan);
    const target = moved.weeks[0].sessions.splice(0, 1)[0];
    if (target === undefined) {
      throw new Error('fixture week 1 has no sessions');
    }
    target.weekNo = 2;
    target.date = '2027-01-05';
    target.slot = 'long';
    target.title = 'Moved long run';
    target.plannedDistanceM = 16_000;
    moved.weeks[1].sessions.push(target);

    const movedUids = uidsOf(moved);
    expect(movedUids).toHaveLength(base.uids.length);
    expect([...movedUids].sort()).toEqual([...base.uids].sort());
    expect(movedUids).toContain(`${sid(0)}${UID_DOMAIN}`);

    // Weeks reordered: every UID survives, and the file follows the new plan order.
    const reordered = clone(basePlan);
    reordered.weeks.reverse();
    const reorderedUids = uidsOf(reordered);
    expect([...reorderedUids].sort()).toEqual([...base.uids].sort());
    expect(reorderedUids.slice(0, 3)).toEqual(base.uids.slice(3));
    expect(reorderedUids.slice(3)).toEqual(base.uids.slice(0, 3));
  });
});
