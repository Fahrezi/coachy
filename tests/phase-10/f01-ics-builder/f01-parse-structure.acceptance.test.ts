/**
 * Phase 10 F01 — RFC 5545 parse and container acceptance (AC-F01-1, AC-F01-2,
 * AC-F01-3, AC-F01-4, AC-F01-7; REQ-F01-1, REQ-F01-2, REQ-F01-4; DR-121,
 * DR-122 items 1, 2).
 *
 * The `.ics` text is parsed by ical.js — the independent parser the build plan
 * requires — and every assertion reads the parsed component tree. The happy
 * path fixture is the card's two-week, three-slot plan (six sessions, two of
 * them long runs).
 */
import { describe, expect, it } from 'vitest';

import { buildPlanIcs } from '@coach/planner';

import {
  FILENAME,
  JAKARTA,
  NOW,
  NOW_BASIC_UTC,
  NOW_JCAL_UTC,
  UID_DOMAIN,
  allSessions,
  expectedDtstamp,
  inputFor,
  makeMainPlan,
  totalSessions,
} from './f01-fixtures';
import { eventsOf, parseCalendar, rawValue, textValue, zonesOf } from './f01-ical';

const plan = makeMainPlan();
const result = buildPlanIcs(inputFor(plan));
const root = parseCalendar(result.content);

describe('AC-F01-1/AC-F01-2 — the export parses with ical.js as one VCALENDAR', () => {
  it('returns { content, filename, eventCount, uids } and parses into one VCALENDAR', () => {
    expect(Object.keys(result).sort()).toEqual(['content', 'eventCount', 'filename', 'uids']);
    expect(result.filename).toBe(FILENAME);
    expect(result.eventCount).toBe(totalSessions(plan));
    expect(result.eventCount).toBe(allSessions(plan).length);

    expect(root.name).toBe('vcalendar');
    expect(eventsOf(root)).toHaveLength(totalSessions(plan));
    expect(zonesOf(root)).toHaveLength(1);
  });

  it('carries the contracted PRODID, VERSION, CALSCALE, METHOD and X-WR-TIMEZONE', () => {
    expect(textValue(root, 'prodid')).toBe('-//Running Coach//Plan Export 1.0//EN');
    expect(textValue(root, 'version')).toBe('2.0');
    expect(textValue(root, 'calscale')).toBe('GREGORIAN');
    expect(textValue(root, 'method')).toBe('PUBLISH');
    expect(textValue(root, 'x-wr-timezone')).toBe(JAKARTA);
    expect(root.hasProperty('x-wr-calname')).toBe(true);
  });

  it('defaults X-WR-CALNAME to Running Coach and honours the calendarName input', () => {
    expect(textValue(root, 'x-wr-calname')).toBe('Running Coach');

    const named = buildPlanIcs(inputFor(plan, { calendarName: 'Marathon Block' }));
    const namedRoot = parseCalendar(named.content);
    expect(textValue(namedRoot, 'x-wr-calname')).toBe('Marathon Block');
    expect(eventsOf(namedRoot)).toHaveLength(totalSessions(plan));
  });
});

describe('REQ-F01-2 — exactly one VEVENT per planned session, in plan order', () => {
  it('emits one VEVENT per session across every week and slot with matching uids', () => {
    const sessions = allSessions(plan);
    const events = eventsOf(root);

    expect(events).toHaveLength(sessions.length);
    expect(result.eventCount).toBe(events.length);
    expect(result.uids).toHaveLength(events.length);
    expect(result.uids).toEqual(sessions.map((entry) => `${entry.id}${UID_DOMAIN}`));
    expect(events.map((event) => textValue(event, 'uid'))).toEqual(result.uids);

    // The three slots of the card's happy path are all represented.
    const slots = new Set(sessions.map((entry) => entry.slot));
    expect([...slots].sort()).toEqual(['long', 'quality', 'strength']);
    // Two weeks, so the order assertion is not satisfied by a single-week plan.
    expect(new Set(sessions.map((entry) => entry.weekNo)).size).toBe(2);
  });
});

describe('REQ-F01-4 — DTSTAMP from the injected now and SEQUENCE from plan.version', () => {
  it('stamps every event with the injected instant and the plan version', () => {
    expect(expectedDtstamp(NOW)).toEqual({ basic: NOW_BASIC_UTC, jcal: NOW_JCAL_UTC });

    for (const event of eventsOf(root)) {
      expect(rawValue(event, 'dtstamp')).toBe(NOW_JCAL_UTC);
      expect(event.getFirstPropertyValue('sequence')).toBe(plan.version);
    }

    // A different instant moves DTSTAMP only; the UIDs and the count stay put.
    const later = buildPlanIcs(inputFor(plan, { now: '2027-01-02T03:04:05.000Z' }));
    const laterRoot = parseCalendar(later.content);
    for (const event of eventsOf(laterRoot)) {
      expect(rawValue(event, 'dtstamp')).toBe('2027-01-02T03:04:05Z');
      expect(event.getFirstPropertyValue('sequence')).toBe(plan.version);
    }
    expect(later.uids).toEqual(result.uids);

    // SEQUENCE follows plan.version, never the injected clock.
    const bumped = buildPlanIcs(inputFor({ ...plan, version: 7 }, { now: '2026-12-24T08:00:00Z' }));
    for (const event of eventsOf(parseCalendar(bumped.content))) {
      expect(event.getFirstPropertyValue('sequence')).toBe(7);
      expect(rawValue(event, 'dtstamp')).toBe('2026-12-24T08:00:00Z');
    }
    expect(bumped.uids).toEqual(result.uids);
  });
});

describe('REQ-F01-4 — SUMMARY is the session title', () => {
  it('carries each session title as the parsed SUMMARY text of its event', () => {
    const sessions = allSessions(plan);
    const events = eventsOf(root);

    expect(events).toHaveLength(sessions.length);
    sessions.forEach((entry, index) => {
      expect(textValue(events[index], 'summary')).toBe(entry.title);
    });
  });
});
