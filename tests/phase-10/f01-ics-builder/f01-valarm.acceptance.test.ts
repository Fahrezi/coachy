/**
 * Phase 10 F01 — VALARM acceptance (AC-F01-6; REQ-F01-7; DR-122 item 6).
 *
 * Only `slot === 'long'` sessions carry alarms, and they carry exactly two
 * `VALARM` sub-components: `ACTION:DISPLAY`, a `DESCRIPTION` reminder and
 * `TRIGGER:-PT12H` / `TRIGGER:-PT1H`. No other session has a `VALARM`.
 */
import { describe, expect, it } from 'vitest';

import { buildPlanIcs } from '@coach/planner';
import type { Plan } from '@coach/shared';

import { BERLIN, JAKARTA, allSessions, inputFor, makeDstPlan, makeMainPlan } from './f01-fixtures';
import {
  alarmsOf,
  countLogicalLines,
  eventsOf,
  parseCalendar,
  textValue,
  triggerRaw,
  triggerSeconds,
} from './f01-ical';

const plans: readonly (readonly [name: string, plan: Plan, zone: string])[] = [
  ['main', makeMainPlan(), JAKARTA],
  ['dst', makeDstPlan(), BERLIN],
];

describe('AC-F01-6 — two VALARMs on every long run and none anywhere else', () => {
  it('attaches exactly two VALARMs to each long session and zero to every other slot', () => {
    for (const [name, plan, zone] of plans) {
      const root = parseCalendar(buildPlanIcs(inputFor(plan, { timeZone: zone })).content);
      const sessions = allSessions(plan);
      const events = eventsOf(root);
      expect(events, name).toHaveLength(sessions.length);

      let longCount = 0;
      sessions.forEach((entry, index) => {
        const expected = entry.slot === 'long' ? 2 : 0;
        if (entry.slot === 'long') {
          longCount += 1;
        }
        expect(alarmsOf(events[index]), `${name} session ${entry.id}`).toHaveLength(expected);
      });
      expect(longCount, `${name} needs at least one long run`).toBeGreaterThan(0);
    }
  });

  it('uses TRIGGER -PT12H and -PT1H with ACTION:DISPLAY and a reminder DESCRIPTION', () => {
    for (const [name, plan, zone] of plans) {
      const root = parseCalendar(buildPlanIcs(inputFor(plan, { timeZone: zone })).content);
      const sessions = allSessions(plan);
      const events = eventsOf(root);

      sessions.forEach((entry, index) => {
        if (entry.slot !== 'long') {
          return;
        }
        const alarms = alarmsOf(events[index]);
        expect(alarms.map(triggerRaw).sort(), `${name} ${entry.id}`).toEqual(['-PT12H', '-PT1H']);
        expect(alarms.map(triggerSeconds).sort((left, right) => left - right)).toEqual([
          -43_200, -3_600,
        ]);

        for (const alarm of alarms) {
          expect(textValue(alarm, 'action')).toBe('DISPLAY');
          expect(textValue(alarm, 'description').trim().length).toBeGreaterThan(0);
        }
      });
    }
  });

  it('nests every VALARM inside a long VEVENT with no root-level or extra alarm', () => {
    const plan = makeMainPlan();
    const built = buildPlanIcs(inputFor(plan));
    const root = parseCalendar(built.content);
    const sessions = allSessions(plan);
    const longCount = sessions.filter((entry) => entry.slot === 'long').length;

    expect(longCount).toBe(2);
    expect(root.getAllSubcomponents('valarm')).toEqual([]);

    const nested = eventsOf(root).reduce((count, event) => count + alarmsOf(event).length, 0);
    expect(nested).toBe(longCount * 2);
    expect(countLogicalLines(built.content, 'BEGIN:VALARM')).toBe(longCount * 2);
    expect(countLogicalLines(built.content, 'END:VALARM')).toBe(longCount * 2);
    expect(countLogicalLines(built.content, 'BEGIN:VEVENT')).toBe(sessions.length);
  });
});
