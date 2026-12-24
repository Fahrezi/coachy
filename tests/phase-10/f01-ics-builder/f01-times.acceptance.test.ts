/**
 * Phase 10 F01 — DTSTART/DTEND acceptance (AC-F01-3, AC-F01-4; REQ-F01-5;
 * DR-122 items 3, 4).
 *
 * Wall time = `session.date` plus `defaultSessionTimes[session.slot]`, stamped
 * `TZID=<timeZone>`; DTEND = DTSTART plus the contract duration (run from the
 * slowest non-null target pace, fallback 420 s/km, clamped 60 s…28 800 s,
 * rounded to whole seconds; strength 3 600 s).
 */
import { describe, expect, it } from 'vitest';

import { buildPlanIcs } from '@coach/planner';
import type { PlanIcsSessionTimes } from '@coach/planner';

import {
  BOUNDARY_TIMES,
  CUSTOM_TIMES,
  DEFAULT_TIMES,
  JAKARTA,
  UID_DOMAIN,
  allSessions,
  expectedDurationSeconds,
  expectedEnd,
  expectedStart,
  inputFor,
  makeBoundaryPlan,
  makeMainPlan,
  wallToMs,
} from './f01-fixtures';
import type { IcalComponent } from './f01-ical';
import { dtend, dtstart, eventByUid, eventsOf, parseCalendar, rawValue } from './f01-ical';

const mainPlan = makeMainPlan();
const boundaryPlan = makeBoundaryPlan();

const mainSessions = allSessions(mainPlan);
const boundarySessions = allSessions(boundaryPlan);

function jcalOf(wall: { date: string; time: string }): string {
  return `${wall.date}T${wall.time}`;
}

function durationSecondsOf(event: IcalComponent): number {
  return (wallToMs(dtend(event).wall) - wallToMs(dtstart(event).wall)) / 1_000;
}

function boundaryRootFor(times: PlanIcsSessionTimes): IcalComponent {
  return parseCalendar(
    buildPlanIcs(inputFor(boundaryPlan, { defaultSessionTimes: times })).content,
  );
}

describe('AC-F01-4 — DTSTART is session.date plus the slot default time, with TZID', () => {
  it('places every main-plan session at its date and default slot time under TZID=<zone>', () => {
    const root = parseCalendar(buildPlanIcs(inputFor(mainPlan)).content);

    mainSessions.forEach((entry, index) => {
      const event = eventsOf(root)[index];
      const start = dtstart(event);
      const expected = expectedStart(entry, DEFAULT_TIMES);

      expect(start.tzid).toBe(JAKARTA);
      expect(start.wall).toEqual(expected);
      expect(rawValue(event, 'dtstart')).toBe(jcalOf(expected));
      expect(rawValue(event, 'dtend')).toBe(jcalOf(expectedEnd(entry, DEFAULT_TIMES)));

      // ical.js hydrates DTSTART as a date-time whose wall fields are the written ones.
      const hydrated = event.getFirstProperty('dtstart')?.getFirstValue() as {
        hour: number;
        minute: number;
        second: number;
      };
      expect([hydrated.hour, hydrated.minute, hydrated.second]).toEqual([
        Number(expected.time.slice(0, 2)),
        Number(expected.time.slice(3, 5)),
        0,
      ]);
    });
  });

  it('honours custom defaultSessionTimes per slot and the 00:00 / 23:59 boundary times', () => {
    const customRoot = parseCalendar(
      buildPlanIcs(inputFor(mainPlan, { defaultSessionTimes: CUSTOM_TIMES })).content,
    );
    mainSessions.forEach((entry, index) => {
      const start = dtstart(eventsOf(customRoot)[index]);
      expect(start.wall).toEqual({ date: entry.date, time: `${CUSTOM_TIMES[entry.slot]}:00` });
    });
    expect(new Set(mainSessions.map((entry) => entry.slot)).size).toBe(3);

    const boundaryRoot = boundaryRootFor(BOUNDARY_TIMES);
    boundarySessions.forEach((entry, index) => {
      const start = dtstart(eventsOf(boundaryRoot)[index]);
      expect(start.tzid).toBe(JAKARTA);
      expect(start.wall).toEqual(expectedStart(entry, BOUNDARY_TIMES));
      // Neither 00:00 nor 23:59 moves DTSTART to another date.
      expect(start.wall.date).toBe(entry.date);
    });
    const times = new Set(eventsOf(boundaryRoot).map((event) => dtstart(event).wall.time));
    expect(times).toEqual(new Set(['00:00:00', '23:59:00']));
  });
});

describe('AC-F01-4 — DTEND is DTSTART plus the contract duration', () => {
  it('takes the slowest non-null target pace, not the fastest', () => {
    const root = parseCalendar(buildPlanIcs(inputFor(mainPlan)).content);

    mainSessions.forEach((entry, index) => {
      const event = eventsOf(root)[index];
      expect(dtend(event).tzid).toBe(JAKARTA);
      expect(dtend(event).wall).toEqual(expectedEnd(entry, DEFAULT_TIMES));
      expect(durationSecondsOf(event)).toBe(expectedDurationSeconds(entry));
    });

    // Week 1 quality: 8 000 m with paces 280 and 360 → the slowest (360) wins: 2 880 s.
    const quality = eventByUid(root, `${mainSessions[0].id}${UID_DOMAIN}`);
    expect(durationSecondsOf(quality)).toBe(2_880);
    expect(dtend(quality).wall).toEqual({ date: '2026-12-08', time: '06:18:00' });
    expect(dtend(quality).wall).not.toEqual({ date: '2026-12-08', time: '06:07:20' });
  });

  it('falls back to 420 s/km with no target pace and ignores null-pace targets', () => {
    const root = boundaryRootFor(DEFAULT_TIMES);
    const noTargets = boundarySessions[5];
    const nullPace = boundarySessions[7];

    expect(noTargets.targets).toEqual([]);
    expect(noTargets.plannedDistanceM).toBe(10_000);
    expect(durationSecondsOf(eventByUid(root, `${noTargets.id}${UID_DOMAIN}`))).toBe(4_200);

    expect(nullPace.targets.map((target) => target.paceSecPerKm)).toEqual([null, 360]);
    expect(durationSecondsOf(eventByUid(root, `${nullPace.id}${UID_DOMAIN}`))).toBe(3_600);
  });

  it('clamps run durations to 60 s…28 800 s and rounds to whole seconds', () => {
    const root = boundaryRootFor(DEFAULT_TIMES);
    const [zero, maximum, below, exactly, , , rounding] = boundarySessions;

    // 0 m → 0 s → the 60 s floor; 500 m × 60 s/km = 30 s → the floor; 1 000 m × 60 = 60 s exact.
    expect(durationSecondsOf(eventByUid(root, `${zero.id}${UID_DOMAIN}`))).toBe(60);
    expect(durationSecondsOf(eventByUid(root, `${below.id}${UID_DOMAIN}`))).toBe(60);
    expect(durationSecondsOf(eventByUid(root, `${exactly.id}${UID_DOMAIN}`))).toBe(60);
    // 200 000 m × 3 600 s/km = 720 000 s → the 28 800 s ceiling.
    expect(durationSecondsOf(eventByUid(root, `${maximum.id}${UID_DOMAIN}`))).toBe(28_800);
    // 2 750 m × 333 s/km = 915.75 s → 916 s (rounded, not truncated).
    expect(durationSecondsOf(eventByUid(root, `${rounding.id}${UID_DOMAIN}`))).toBe(916);

    for (const entry of boundarySessions) {
      const event = eventByUid(root, `${entry.id}${UID_DOMAIN}`);
      expect(durationSecondsOf(event)).toBe(expectedDurationSeconds(entry));
    }
  });

  it('uses 3 600 s for strength sessions and rolls DTEND across midnight', () => {
    const mainRoot = parseCalendar(buildPlanIcs(inputFor(mainPlan)).content);
    const strengthSessions = mainSessions.filter((entry) => entry.slot === 'strength');
    expect(strengthSessions).toHaveLength(2);
    for (const entry of strengthSessions) {
      const event = eventByUid(mainRoot, `${entry.id}${UID_DOMAIN}`);
      expect(durationSecondsOf(event)).toBe(3_600);
      expect(dtend(event).wall).toEqual(expectedEnd(entry, DEFAULT_TIMES));
    }

    const boundaryRoot = boundaryRootFor(BOUNDARY_TIMES);
    const strength = boundarySessions[4];
    expect(dtend(eventByUid(boundaryRoot, `${strength.id}${UID_DOMAIN}`)).wall).toEqual({
      date: '2027-02-07',
      time: '00:59:00',
    });

    const longRun = boundarySessions[1];
    expect(dtend(eventByUid(boundaryRoot, `${longRun.id}${UID_DOMAIN}`)).wall).toEqual({
      date: '2027-02-08',
      time: '07:59:00',
    });
  });
});
