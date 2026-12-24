/**
 * Phase 10 F01 — VTIMEZONE acceptance (AC-F01-5; REQ-F01-8; DR-122 item 7).
 *
 * Exactly one `VTIMEZONE`, `TZID:<timeZone>`, emitted before the events, with a
 * `STANDARD` observance (and a `DAYLIGHT` observance when the zone transitions
 * inside the plan window); offsets come from `Intl` and are pinned as the
 * observable offset per event date, not as a transition instant. The fixed zone
 * set is DR-123 A's: `Asia/Jakarta`, `UTC`, `Europe/Berlin`.
 */
import { describe, expect, it } from 'vitest';

import { buildPlanIcs } from '@coach/planner';

import {
  BERLIN,
  JAKARTA,
  UTC_ZONE,
  UID_DOMAIN,
  allSessions,
  inputFor,
  makeDstPlan,
  makeMainPlan,
} from './f01-fixtures';
import {
  dtend,
  dtstart,
  eventByUid,
  eventsOf,
  observancesOf,
  parseCalendar,
  textValue,
  zonesOf,
} from './f01-ical';

const mainPlan = makeMainPlan();
const dstPlan = makeDstPlan();

const mainRoot = parseCalendar(buildPlanIcs(inputFor(mainPlan)).content);
const utcRoot = parseCalendar(buildPlanIcs(inputFor(mainPlan, { timeZone: UTC_ZONE })).content);
const dstRoot = parseCalendar(buildPlanIcs(inputFor(dstPlan, { timeZone: BERLIN })).content);

const OFFSET_PATTERN = /^[+-]\d{4}(\d{2})?$/;

/** The observable offset contract per event date for `Europe/Berlin` in 2027. */
const BERLIN_EVENT_OFFSETS: readonly (readonly [date: string, kind: string, offset: string])[] = [
  ['2027-01-05', 'standard', '+0100'],
  ['2027-01-09', 'standard', '+0100'],
  ['2027-01-10', 'standard', '+0100'],
  ['2027-03-27', 'standard', '+0100'],
  ['2027-03-28', 'daylight', '+0200'],
  ['2027-07-06', 'daylight', '+0200'],
  ['2027-07-11', 'daylight', '+0200'],
];

describe('REQ-F01-8 — one VTIMEZONE for the requested zone, before the events', () => {
  it('emits exactly one VTIMEZONE with TZID=<timeZone>, ahead of the first VEVENT', () => {
    for (const [root, timeZone] of [
      [mainRoot, JAKARTA],
      [utcRoot, UTC_ZONE],
      [dstRoot, BERLIN],
    ] as const) {
      const zones = zonesOf(root);
      expect(zones).toHaveLength(1);
      expect(textValue(zones[0], 'tzid')).toBe(timeZone);

      const names = root.getAllSubcomponents().map((component) => component.name);
      const zoneIndex = names.indexOf('vtimezone');
      const firstEventIndex = names.indexOf('vevent');
      expect(zoneIndex).toBe(0);
      expect(firstEventIndex).toBeGreaterThan(zoneIndex);
    }
  });

  it('gives every observance DTSTART, TZOFFSETFROM, TZOFFSETTO and TZNAME in ±HHMM(SS) form', () => {
    const zone = zonesOf(dstRoot)[0];
    const observances = observancesOf(zone);
    expect(observances.length).toBeGreaterThanOrEqual(2);

    for (const child of [
      ...zone.getAllSubcomponents('standard'),
      ...zone.getAllSubcomponents('daylight'),
    ]) {
      for (const name of ['dtstart', 'tzoffsetfrom', 'tzoffsetto', 'tzname']) {
        expect(child.hasProperty(name), `observance is missing ${name}`).toBe(true);
      }
    }

    for (const observance of observances) {
      expect(observance.dtstart.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(observance.dtstart.time).toMatch(/^\d{2}:\d{2}:\d{2}$/);
      expect(observance.offsetFrom).toMatch(OFFSET_PATTERN);
      expect(observance.offsetTo).toMatch(OFFSET_PATTERN);
      expect(observance.tzname.length).toBeGreaterThan(0);
    }
  });
});

describe('AC-F01-5 — fixed zones carry one STANDARD observance, DST zones add DAYLIGHT', () => {
  it('emits one STANDARD and no DAYLIGHT for Asia/Jakarta (+0700) and UTC (+0000)', () => {
    const jakarta = observancesOf(zonesOf(mainRoot)[0]);
    expect(jakarta).toHaveLength(1);
    expect(jakarta[0].kind).toBe('standard');
    expect(jakarta[0].offsetTo).toBe('+0700');

    const utc = observancesOf(zonesOf(utcRoot)[0]);
    expect(utc).toHaveLength(1);
    expect(utc[0].kind).toBe('standard');
    expect(utc[0].offsetTo).toBe('+0000');
  });

  it('emits STANDARD (+0100) and DAYLIGHT (+0200) for Europe/Berlin inside the plan window', () => {
    const observances = observancesOf(zonesOf(dstRoot)[0]);
    const standard = observances.filter((entry) => entry.kind === 'standard');
    const daylight = observances.filter((entry) => entry.kind === 'daylight');

    expect(standard.length).toBeGreaterThanOrEqual(1);
    expect(daylight.length).toBeGreaterThanOrEqual(1);
    for (const observance of standard) {
      expect(observance.offsetTo).toBe('+0100');
    }
    for (const observance of daylight) {
      expect(observance.offsetTo).toBe('+0200');
    }
  });
});

describe('AC-F01-5 — every event date carries its correct offset and TZID', () => {
  it('covers the expected offset for each event date and stamps TZID on every DTSTART/DTEND', () => {
    const observances = observancesOf(zonesOf(dstRoot)[0]);
    const dstSessions = allSessions(dstPlan);

    expect(new Set(dstSessions.map((entry) => entry.date))).toEqual(
      new Set(BERLIN_EVENT_OFFSETS.map(([date]) => date)),
    );

    for (const [date, kind, offset] of BERLIN_EVENT_OFFSETS) {
      expect(
        observances.some((entry) => entry.kind === kind && entry.offsetTo === offset),
        `expected a ${kind} observance with ${offset} for ${date}`,
      ).toBe(true);
    }

    for (const entry of dstSessions) {
      const event = eventByUid(dstRoot, `${entry.id}${UID_DOMAIN}`);
      expect(dtstart(event).tzid).toBe(BERLIN);
      expect(dtend(event).tzid).toBe(BERLIN);
      expect(dtstart(event).wall.date).toBe(entry.date);
    }

    // The transition-day sessions (2027-03-28) sit in the summer offset, and the
    // day before sits in the winter one.
    const dayBefore = eventByUid(dstRoot, `${dstPlan.weeks[1].sessions[0].id}${UID_DOMAIN}`);
    const transitionDay = eventByUid(dstRoot, `${dstPlan.weeks[1].sessions[1].id}${UID_DOMAIN}`);
    expect(dtstart(dayBefore).wall.date).toBe('2027-03-27');
    expect(dtstart(transitionDay).wall.date).toBe('2027-03-28');

    // The fixed zone: every event date expects the single +0700 offset, and every
    // event carries TZID=Asia/Jakarta on both ends.
    const jakarta = observancesOf(zonesOf(mainRoot)[0]);
    expect(jakarta.map((entry) => entry.offsetTo)).toEqual(['+0700']);
    for (const event of eventsOf(mainRoot)) {
      expect(dtstart(event).tzid).toBe(JAKARTA);
      expect(dtend(event).tzid).toBe(JAKARTA);
    }
  });
});
