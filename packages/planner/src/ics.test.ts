import { describe, expect, it } from 'vitest';

import type {
  Plan,
  PlannedSession,
  PlannedTarget,
  PlanWeek,
  StrengthTemplate,
} from '@coach/shared';

import { buildPlanIcs } from './ics';
import type { PlanIcsInput, PlanIcsSessionTimes } from './ics';

/**
 * Colocated F01 `.ics` builder tests (REQ-F01-1 … REQ-F01-10).
 *
 * The QA acceptance suites parse the output with a real iCalendar parser (`ical.js`); these
 * developer tests use exact string and structure assertions so the package keeps its existing
 * relative/`@coach/shared`/`@coach/fitness`/`vitest` import allowlist.
 */

const DEFAULT_TIMES: PlanIcsSessionTimes = {
  quality: '05:30',
  long: '05:00',
  strength: '18:00',
};

const DEFAULT_NOW = '2026-12-24T07:00:00.000Z';

function ulid(index: number): string {
  return `01JGZ0R6T9${String(index).padStart(16, '0')}`;
}

function target(label: string, paceSecPerKm: number | null): PlannedTarget {
  return { label, paceSecPerKm };
}

function makeSession(overrides: Partial<PlannedSession> = {}): PlannedSession {
  return {
    id: ulid(1),
    weekNo: 1,
    day: 'sat',
    date: '2026-03-28',
    slot: 'quality',
    kind: 'quality',
    title: 'Run',
    plannedDistanceM: 5_000,
    targets: [],
    strengthTemplate: null,
    templateSessionId: null,
    ...overrides,
  };
}

function makeStrength(overrides: Partial<PlannedSession> = {}): PlannedSession {
  return makeSession({
    day: 'mon',
    date: '2026-03-30',
    slot: 'strength',
    kind: 'strength',
    title: 'Strength A',
    plannedDistanceM: 0,
    targets: [],
    strengthTemplate: 'A',
    templateSessionId: null,
    ...overrides,
  });
}

function makeWeek(overrides: Partial<PlanWeek> = {}): PlanWeek {
  return {
    weekNo: 1,
    phase: 'base',
    startDate: '2026-03-23',
    plannedKm: 23,
    isRecovery: false,
    sessions: [makeSession()],
    ...overrides,
  };
}

function makePlan(weeks: readonly PlanWeek[], version = 1): Plan {
  return {
    schemaVersion: 1,
    id: ulid(99),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    templateId: 'template',
    version,
    inputHash: 'hash',
    weeks: [...weeks],
  };
}

function fixturePlan(version = 1): Plan {
  const week1 = makeWeek({
    weekNo: 1,
    phase: 'base',
    startDate: '2026-03-23',
    sessions: [
      makeSession({
        id: ulid(1),
        weekNo: 1,
        date: '2026-03-28',
        title: 'Tempo 8 km',
        plannedDistanceM: 8_000,
        targets: [target('threshold', 300)],
      }),
      makeSession({
        id: ulid(2),
        weekNo: 1,
        day: 'sun',
        date: '2026-03-29',
        slot: 'long',
        kind: 'long',
        title: 'Long run 15 km',
        plannedDistanceM: 15_000,
        targets: [target('easy_slow', 360)],
      }),
      makeStrength({
        id: ulid(3),
        weekNo: 1,
        date: '2026-03-30',
        title: 'Strength A',
        strengthTemplate: 'A',
      }),
    ],
  });

  const week2 = makeWeek({
    weekNo: 2,
    phase: 'build',
    startDate: '2026-03-30',
    plannedKm: 30,
    sessions: [
      makeSession({
        id: ulid(4),
        weekNo: 2,
        date: '2026-04-04',
        title: 'Intervals 10 km',
        plannedDistanceM: 10_000,
        targets: [target('interval', 270)],
      }),
      makeSession({
        id: ulid(5),
        weekNo: 2,
        day: 'sun',
        date: '2026-04-05',
        slot: 'long',
        kind: 'long',
        title: 'Long run 20 km',
        plannedDistanceM: 20_000,
        targets: [target('easy_slow', 360), target('marathon', 330)],
      }),
      makeStrength({
        id: ulid(6),
        weekNo: 2,
        date: '2026-04-06',
        title: 'Strength B',
        strengthTemplate: 'B',
      }),
    ],
  });

  return makePlan([week1, week2], version);
}

function fixtureInput(overrides: Partial<PlanIcsInput> = {}): PlanIcsInput {
  return {
    plan: fixturePlan(),
    timeZone: 'Asia/Jakarta',
    defaultSessionTimes: DEFAULT_TIMES,
    now: DEFAULT_NOW,
    ...overrides,
  };
}

function singleSessionInput(
  sessionOverrides: Partial<PlannedSession>,
  inputOverrides: Partial<PlanIcsInput> = {},
): PlanIcsInput {
  const plan = makePlan([
    makeWeek({
      weekNo: 1,
      sessions: [makeSession({ id: ulid(1), weekNo: 1, ...sessionOverrides })],
    }),
  ]);

  return fixtureInput({ plan, ...inputOverrides });
}

function unfold(content: string): string {
  return content.replace(/\r\n /g, '');
}

function linesOf(content: string): string[] {
  const lines = content.split(/\r?\n/);
  if (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines;
}

function logicalLines(content: string): string[] {
  const lines = unfold(content).split('\r\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines;
}

function physicalLines(content: string): string[] {
  const parts = content.split('\r\n');
  if (parts.length > 0 && parts[parts.length - 1] === '') {
    parts.pop();
  }
  return parts;
}

function components(content: string, name: string): string[] {
  const lines = linesOf(unfold(content));
  const blocks: string[] = [];
  let current: string[] | null = null;

  for (const line of lines) {
    if (line === `BEGIN:${name}`) {
      current = [line];
      continue;
    }
    if (line === `END:${name}` && current !== null) {
      current.push(line);
      blocks.push(current.join('\n'));
      current = null;
      continue;
    }
    if (current !== null) {
      current.push(line);
    }
  }

  return blocks;
}

function propertyValue(block: string, name: string): string {
  for (const line of block.split('\n')) {
    if (line.startsWith(`${name}:`)) {
      return line.slice(name.length + 1);
    }
    const semicolon = line.indexOf(';');
    if (semicolon >= 0 && line.slice(0, semicolon) === name) {
      const colon = line.indexOf(':', semicolon);
      if (colon >= 0) {
        return line.slice(colon + 1);
      }
    }
  }
  return '';
}

function unescapeText(value: string): string {
  let result = '';
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (character === '\\' && index + 1 < value.length) {
      const next = value[index + 1];
      if (next === 'n') {
        result += '\n';
      } else {
        result += next;
      }
      index += 1;
      continue;
    }
    result += character;
  }
  return result;
}

function eventsByUid(content: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const block of components(content, 'VEVENT')) {
    map.set(propertyValue(block, 'UID'), block);
  }
  return map;
}

function utf8Length(value: string): number {
  let total = 0;
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (code <= 0x7f) {
      total += 1;
    } else if (code <= 0x7ff) {
      total += 2;
    } else if (code <= 0xffff) {
      total += 3;
    } else {
      total += 4;
    }
  }
  return total;
}

function expectRangeError(action: () => unknown, argument: string): void {
  let caught: unknown;
  try {
    action();
  } catch (error: unknown) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(RangeError);
  expect(caught).not.toBeInstanceOf(TypeError);
  expect((caught as Error).message).toContain(argument);
}

function shallowCopy(value: Plan): Plan {
  return {
    ...value,
    weeks: value.weeks.map((week) => ({ ...week, sessions: week.sessions.map((s) => ({ ...s })) })),
  };
}

describe('buildPlanIcs — result contract and determinism (REQ-F01-1, REQ-F01-13)', () => {
  it('returns content, the constant filename, eventCount and plan-order uids', () => {
    const result = buildPlanIcs(fixtureInput());

    expect(result.filename).toBe('running-coach-plan.ics');
    expect(result.eventCount).toBe(6);
    expect(result.uids).toEqual([1, 2, 3, 4, 5, 6].map((n) => `${ulid(n)}@coach-app.local`));
    expect(result.eventCount).toBe(result.uids.length);
    expect(new Set(result.uids).size).toBe(result.uids.length);
  });

  it('is byte-identical across repeated calls with the same input', () => {
    const first = buildPlanIcs(fixtureInput());
    const second = buildPlanIcs(fixtureInput());

    expect(second.content).toBe(first.content);
    expect(second.uids).toEqual(first.uids);
  });

  it('emits the contracted VCALENDAR container and CRLF framing', () => {
    const result = buildPlanIcs(fixtureInput());
    const lines = physicalLines(result.content);

    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines).toContain('PRODID:-//Running Coach//Plan Export 1.0//EN');
    expect(lines).toContain('VERSION:2.0');
    expect(lines).toContain('CALSCALE:GREGORIAN');
    expect(lines).toContain('METHOD:PUBLISH');
    expect(lines).toContain('X-WR-CALNAME:Running Coach');
    expect(lines).toContain('X-WR-TIMEZONE:Asia/Jakarta');
    expect(lines[lines.length - 1]).toBe('END:VCALENDAR');
    expect(result.content.endsWith('\r\n')).toBe(true);
    expect(result.content.replace(/\r\n/g, '').includes('\r')).toBe(false);
    expect(result.content.replace(/\r\n/g, '').includes('\n')).toBe(false);
  });

  it('uses calendarName when provided and escapes it', () => {
    const result = buildPlanIcs(
      fixtureInput({ calendarName: 'Training, plan; 2026\\Q1\r\nBEGIN:VEVENT' }),
    );
    const lines = logicalLines(result.content);
    const line = lines.find((candidate) => candidate.startsWith('X-WR-CALNAME:'));
    expect(line).toBe('X-WR-CALNAME:Training\\, plan\\; 2026\\\\Q1BEGIN:VEVENT');
  });
});

describe('buildPlanIcs — events, order and stable UIDs (REQ-F01-2, REQ-F01-3)', () => {
  it('emits exactly one VEVENT per session in plan order, strength included', () => {
    const result = buildPlanIcs(fixtureInput());
    const blocks = components(result.content, 'VEVENT');

    expect(blocks).toHaveLength(6);
    expect(blocks.map((block) => propertyValue(block, 'UID'))).toEqual(result.uids);
    expect(blocks.map((block) => propertyValue(block, 'SUMMARY'))).toEqual([
      'Tempo 8 km',
      'Long run 15 km',
      'Strength A',
      'Intervals 10 km',
      'Long run 20 km',
      'Strength B',
    ]);
  });

  it('keeps every surviving UID across title, distance, add, remove and week-drop changes', () => {
    const base = buildPlanIcs(fixtureInput());

    const edited = shallowCopy(fixturePlan());
    edited.weeks[0].sessions[0].title = 'Renamed tempo';
    edited.weeks[0].sessions[0].plannedDistanceM = 9_500;
    const editedResult = buildPlanIcs(fixtureInput({ plan: edited }));
    expect(editedResult.uids).toEqual(base.uids);

    const added = shallowCopy(fixturePlan());
    added.weeks[1].sessions.push(
      makeSession({
        id: ulid(7),
        weekNo: 2,
        date: '2026-04-07',
        title: 'Extra easy',
      }),
    );
    const addedResult = buildPlanIcs(fixtureInput({ plan: added }));
    expect(addedResult.uids.slice(0, 6)).toEqual(base.uids);
    expect(addedResult.uids[6]).toBe(`${ulid(7)}@coach-app.local`);

    const removed = shallowCopy(fixturePlan());
    removed.weeks[0].sessions.splice(1, 1);
    const removedResult = buildPlanIcs(fixtureInput({ plan: removed }));
    expect(removedResult.uids).toEqual([
      base.uids[0],
      base.uids[2],
      base.uids[3],
      base.uids[4],
      base.uids[5],
    ]);

    const dropped = shallowCopy(fixturePlan());
    dropped.weeks.splice(1, 1);
    const droppedResult = buildPlanIcs(fixtureInput({ plan: dropped }));
    expect(droppedResult.uids).toEqual(base.uids.slice(0, 3));
  });
});

describe('buildPlanIcs — DTSTAMP, SEQUENCE and SUMMARY (REQ-F01-4)', () => {
  it('formats DTSTAMP as a UTC instant from now and SEQUENCE from plan.version', () => {
    const result = buildPlanIcs(
      fixtureInput({ plan: fixturePlan(7), now: '2026-12-24T14:00:00.123+07:00' }),
    );
    const event = components(result.content, 'VEVENT')[0];

    expect(propertyValue(event, 'DTSTAMP')).toBe('20261224T070000Z');
    expect(propertyValue(event, 'SEQUENCE')).toBe('7');
  });

  it('escapes and truncates SUMMARY and keeps hostile titles as data', () => {
    const hostile =
      'Easy, tempo; \\ run\r\nBEGIN:VEVENT\u0000\t\u007f\u0085<script>alert(1)</script>';
    const result = buildPlanIcs(
      singleSessionInput({ title: hostile, targets: [target('threshold', 300)] }),
    );
    const blocks = components(result.content, 'VEVENT');
    const summary = unescapeText(propertyValue(blocks[0], 'SUMMARY'));

    expect(blocks).toHaveLength(1);
    expect(result.eventCount).toBe(1);
    expect(summary).toBe('Easy, tempo; \\ runBEGIN:VEVENT<script>alert(1)</script>');
    expect(result.content.includes('BEGIN:VEVENT\r\nBEGIN:VEVENT')).toBe(false);
  });

  it('truncates SUMMARY to 200 characters without splitting a surrogate pair', () => {
    const withEmoji = buildPlanIcs(singleSessionInput({ title: `${'A'.repeat(199)}😀tail` }));
    const withEmojiSummary = unescapeText(
      propertyValue(components(withEmoji.content, 'VEVENT')[0], 'SUMMARY'),
    );
    expect(withEmojiSummary).toBe(`${'A'.repeat(199)}😀`);
    expect(Array.from(withEmojiSummary)).toHaveLength(200);

    const cutBeforeEmoji = buildPlanIcs(singleSessionInput({ title: `${'A'.repeat(200)}😀tail` }));
    const cutSummary = unescapeText(
      propertyValue(components(cutBeforeEmoji.content, 'VEVENT')[0], 'SUMMARY'),
    );
    expect(cutSummary).toBe('A'.repeat(200));
  });
});

describe('buildPlanIcs — times and durations (REQ-F01-5)', () => {
  it('uses session.date plus defaultSessionTimes[slot] with TZID on DTSTART/DTEND', () => {
    const result = buildPlanIcs(fixtureInput());
    const blocks = components(result.content, 'VEVENT');

    expect(blocks[0]).toContain('DTSTART;TZID=Asia/Jakarta:20260328T053000');
    expect(blocks[0]).toContain('DTEND;TZID=Asia/Jakarta:20260328T061000');
    expect(blocks[1]).toContain('DTSTART;TZID=Asia/Jakarta:20260329T050000');
    expect(blocks[1]).toContain('DTEND;TZID=Asia/Jakarta:20260329T063000');
    expect(blocks[2]).toContain('DTSTART;TZID=Asia/Jakarta:20260330T180000');
    expect(blocks[2]).toContain('DTEND;TZID=Asia/Jakarta:20260330T190000');
    expect(blocks[3]).toContain('DTSTART;TZID=Asia/Jakarta:20260404T053000');
    expect(blocks[3]).toContain('DTEND;TZID=Asia/Jakarta:20260404T061500');
    expect(blocks[4]).toContain('DTSTART;TZID=Asia/Jakarta:20260405T050000');
    expect(blocks[4]).toContain('DTEND;TZID=Asia/Jakarta:20260405T070000');
    expect(blocks[5]).toContain('DTSTART;TZID=Asia/Jakarta:20260406T180000');
    expect(blocks[5]).toContain('DTEND;TZID=Asia/Jakarta:20260406T190000');
  });

  it('honours custom defaultSessionTimes and the 00:00 / 23:59 boundaries', () => {
    const times: PlanIcsSessionTimes = { quality: '00:00', long: '23:59', strength: '19:30' };
    const result = buildPlanIcs(
      singleSessionInput(
        {
          slot: 'long',
          kind: 'long',
          date: '2026-05-02',
          plannedDistanceM: 0,
          targets: [target('easy_slow', 360)],
        },
        { defaultSessionTimes: times },
      ),
    );
    const block = components(result.content, 'VEVENT')[0];

    expect(block).toContain('DTSTART;TZID=Asia/Jakarta:20260502T235900');
    expect(block).toContain('DTEND;TZID=Asia/Jakarta:20260503T000000');
  });

  it('derives run duration from the slowest non-null target pace, fallback 420 s/km and clamps', () => {
    const slowest = buildPlanIcs(
      singleSessionInput({
        date: '2026-05-01',
        plannedDistanceM: 10_000,
        targets: [target('fast', 300), target('slow', 360), target('open', null)],
      }),
    );
    expect(components(slowest.content, 'VEVENT')[0]).toContain(
      'DTEND;TZID=Asia/Jakarta:20260501T063000',
    );

    const fallback = buildPlanIcs(
      singleSessionInput({
        date: '2026-05-01',
        plannedDistanceM: 10_000,
        targets: [target('open', null)],
      }),
    );
    expect(components(fallback.content, 'VEVENT')[0]).toContain(
      'DTEND;TZID=Asia/Jakarta:20260501T064000',
    );

    const minClamp = buildPlanIcs(
      singleSessionInput({
        date: '2026-05-01',
        plannedDistanceM: 0,
        targets: [target('easy_slow', 360)],
      }),
    );
    expect(components(minClamp.content, 'VEVENT')[0]).toContain(
      'DTEND;TZID=Asia/Jakarta:20260501T053100',
    );

    const paceSixty = buildPlanIcs(
      singleSessionInput({
        date: '2026-05-01',
        plannedDistanceM: 1_000,
        targets: [target('fast', 60)],
      }),
    );
    expect(components(paceSixty.content, 'VEVENT')[0]).toContain(
      'DTEND;TZID=Asia/Jakarta:20260501T053100',
    );

    const maxClamp = buildPlanIcs(
      singleSessionInput({
        date: '2026-05-01',
        plannedDistanceM: 200_000,
        targets: [target('slow', 3_600)],
      }),
    );
    expect(components(maxClamp.content, 'VEVENT')[0]).toContain(
      'DTEND;TZID=Asia/Jakarta:20260501T133000',
    );
  });

  it('gives a strength session exactly 3 600 seconds regardless of distance or targets', () => {
    const plan = makePlan([
      makeWeek({
        sessions: [
          makeSession({
            id: ulid(1),
            weekNo: 1,
            slot: 'strength',
            kind: 'strength',
            title: 'Strength C',
            strengthTemplate: 'C',
            plannedDistanceM: 99_999,
            targets: [target('ignored', 120)],
            date: '2026-05-01',
          }),
        ],
      }),
    ]);
    const result = buildPlanIcs(fixtureInput({ plan }));
    const block = components(result.content, 'VEVENT')[0];

    expect(block).toContain('DTSTART;TZID=Asia/Jakarta:20260501T180000');
    expect(block).toContain('DTEND;TZID=Asia/Jakarta:20260501T190000');
  });
});

describe('buildPlanIcs — DESCRIPTION (REQ-F01-6)', () => {
  it('carries the week line and one label: m:ss/km line per target', () => {
    const result = buildPlanIcs(fixtureInput());
    const blocks = components(result.content, 'VEVENT');
    const qualityLines = unescapeText(propertyValue(blocks[0], 'DESCRIPTION')).split('\n');
    const longLines = unescapeText(propertyValue(blocks[4], 'DESCRIPTION')).split('\n');

    expect(qualityLines).toEqual(['Week 1 · base · 8.0 km', 'threshold: 5:00/km']);
    expect(longLines).toEqual([
      'Week 2 · build · 20.0 km',
      'easy_slow: 6:00/km',
      'marathon: 5:30/km',
    ]);
  });

  it('carries Strength letter plus every template exercise name for strength sessions', () => {
    const result = buildPlanIcs(fixtureInput());
    const blocks = components(result.content, 'VEVENT');
    const strengthA = unescapeText(propertyValue(blocks[2], 'DESCRIPTION')).split('\n');
    const strengthB = unescapeText(propertyValue(blocks[5], 'DESCRIPTION')).split('\n');

    expect(strengthA).toEqual([
      'Week 1 · base · 0.0 km',
      'Strength A',
      'Squat or leg press',
      'Romanian deadlift',
      'Bulgarian split squat',
      'Calf raise (straight and bent knee)',
      'Plank or side plank',
    ]);
    expect(strengthB).toEqual([
      'Week 2 · build · 0.0 km',
      'Strength B',
      'Step-up with knee drive',
      'Hip thrust or glute bridge',
      'Single-leg deadlift',
      'Push-up or dumbbell press',
      'Bent-over row or pull-up',
      'Dead bug or Pallof press',
    ]);
  });

  it('lists a null-pace target without inventing a pace and escapes hostile labels', () => {
    const result = buildPlanIcs(
      singleSessionInput({
        title: 'Easy, run; \\ <script>',
        targets: [target('goal, race; \\ <script>', null), target('easy, slow; \\', 360)],
      }),
    );
    const block = components(result.content, 'VEVENT')[0];
    const lines = unescapeText(propertyValue(block, 'DESCRIPTION')).split('\n');

    expect(lines).toEqual([
      'Week 1 · base · 5.0 km',
      'goal, race; \\ <script>: no target pace',
      'easy, slow; \\: 6:00/km',
    ]);
    expect(propertyValue(block, 'DESCRIPTION')).toContain('goal\\, race\\; \\\\ <script>');
  });

  it('truncates DESCRIPTION to 1 000 characters and strips control characters', () => {
    const label = `easy\u0000\t\u007f\u0085${'x'.repeat(2_000)}`;
    const result = buildPlanIcs(
      singleSessionInput({ targets: [target(label, 360)], title: 'Run' }),
    );
    const description = unescapeText(
      propertyValue(components(result.content, 'VEVENT')[0], 'DESCRIPTION'),
    );

    expect(Array.from(description).length).toBeLessThanOrEqual(1_000);
    expect(description.startsWith('Week 1 · base · 5.0 km\neasy')).toBe(true);
    expect(description.includes('\u0000')).toBe(false);
    expect(description.includes('\t')).toBe(false);
  });
});

describe('buildPlanIcs — VALARM (REQ-F01-7)', () => {
  it('places exactly two alarms on long runs and none on other slots', () => {
    const result = buildPlanIcs(fixtureInput());
    const events = eventsByUid(result.content);

    for (const index of [1, 2, 3, 4, 5, 6]) {
      const block = events.get(`${ulid(index)}@coach-app.local`);
      expect(block, `event ${index}`).toBeDefined();
      const alarms = components(block ?? '', 'VALARM');
      if (index === 2 || index === 5) {
        expect(alarms).toHaveLength(2);
        expect(alarms[0]).toContain('ACTION:DISPLAY');
        expect(alarms[0]).toContain('DESCRIPTION:Long run in 12 hours');
        expect(alarms[0]).toContain('TRIGGER:-PT12H');
        expect(alarms[1]).toContain('ACTION:DISPLAY');
        expect(alarms[1]).toContain('DESCRIPTION:Long run in 1 hour');
        expect(alarms[1]).toContain('TRIGGER:-PT1H');
      } else {
        expect(alarms).toHaveLength(0);
      }
    }
  });
});

describe('buildPlanIcs — VTIMEZONE (REQ-F01-8)', () => {
  it('emits one STANDARD observance for a fixed-offset zone before the events', () => {
    const result = buildPlanIcs(fixtureInput({ timeZone: 'Asia/Jakarta' }));
    const vtimezones = components(result.content, 'VTIMEZONE');
    const standards = components(vtimezones[0], 'STANDARD');
    const daylights = components(vtimezones[0], 'DAYLIGHT');

    expect(vtimezones).toHaveLength(1);
    expect(propertyValue(vtimezones[0], 'TZID')).toBe('Asia/Jakarta');
    expect(standards).toHaveLength(1);
    expect(daylights).toHaveLength(0);
    expect(standards[0]).toContain('TZOFFSETFROM:+0700');
    expect(standards[0]).toContain('TZOFFSETTO:+0700');
    expect(propertyValue(standards[0], 'TZNAME').length).toBeGreaterThan(0);
    expect(propertyValue(standards[0], 'DTSTART').length).toBeGreaterThan(0);

    expect(result.content.indexOf('BEGIN:VTIMEZONE')).toBeLessThan(
      result.content.indexOf('BEGIN:VEVENT'),
    );
    for (const block of components(result.content, 'VEVENT')) {
      expect(block).toContain('DTSTART;TZID=Asia/Jakarta:');
      expect(block).toContain('DTEND;TZID=Asia/Jakarta:');
    }
  });

  it('emits one STANDARD with +0000 for UTC', () => {
    const result = buildPlanIcs(fixtureInput({ timeZone: 'UTC' }));
    const vtimezone = components(result.content, 'VTIMEZONE')[0];
    const standards = components(vtimezone, 'STANDARD');

    expect(propertyValue(vtimezone, 'TZID')).toBe('UTC');
    expect(standards).toHaveLength(1);
    expect(standards[0]).toContain('TZOFFSETFROM:+0000');
    expect(standards[0]).toContain('TZOFFSETTO:+0000');
    expect(components(vtimezone, 'DAYLIGHT')).toHaveLength(0);
  });

  it('emits STANDARD and DAYLIGHT with correct offsets for a DST transition in the window', () => {
    const spring = buildPlanIcs(fixtureInput({ timeZone: 'Europe/Berlin' }));
    const springZone = components(spring.content, 'VTIMEZONE')[0];
    const springStandard = components(springZone, 'STANDARD');
    const springDaylight = components(springZone, 'DAYLIGHT');

    expect(propertyValue(springZone, 'TZID')).toBe('Europe/Berlin');
    expect(springStandard).toHaveLength(1);
    expect(springDaylight).toHaveLength(1);
    expect(springStandard[0]).toContain('TZOFFSETFROM:+0200');
    expect(springStandard[0]).toContain('TZOFFSETTO:+0100');
    expect(springDaylight[0]).toContain('TZOFFSETFROM:+0100');
    expect(springDaylight[0]).toContain('TZOFFSETTO:+0200');
    expect(springDaylight[0]).toContain('DTSTART:20260329T020000');
    expect(spring.content.includes('DTSTART;TZID=Europe/Berlin:20260328T053000')).toBe(true);
  });

  it('handles a fall-back transition window and a two-transition window', () => {
    const fallPlan = makePlan([
      makeWeek({
        weekNo: 1,
        sessions: [
          makeSession({
            id: ulid(1),
            weekNo: 1,
            date: '2026-10-24',
            title: 'Before fall back',
            targets: [target('easy_slow', 360)],
          }),
          makeSession({
            id: ulid(2),
            weekNo: 1,
            day: 'sun',
            date: '2026-10-25',
            slot: 'long',
            kind: 'long',
            title: 'On fall back',
            targets: [target('easy_slow', 360)],
          }),
        ],
      }),
    ]);
    const fall = buildPlanIcs(fixtureInput({ plan: fallPlan, timeZone: 'Europe/Berlin' }));
    const fallZone = components(fall.content, 'VTIMEZONE')[0];
    const fallStandard = components(fallZone, 'STANDARD');
    const fallDaylight = components(fallZone, 'DAYLIGHT');

    expect(fallStandard).toHaveLength(1);
    expect(fallDaylight).toHaveLength(1);
    expect(fallStandard[0]).toContain('TZOFFSETFROM:+0200');
    expect(fallStandard[0]).toContain('TZOFFSETTO:+0100');
    expect(fallStandard[0]).toContain('DTSTART:20261025T030000');
    expect(fallDaylight[0]).toContain('TZOFFSETFROM:+0100');
    expect(fallDaylight[0]).toContain('TZOFFSETTO:+0200');

    const widePlan = makePlan([
      makeWeek({
        weekNo: 1,
        sessions: [
          makeSession({ id: ulid(1), weekNo: 1, date: '2026-03-01', targets: [] }),
          makeSession({ id: ulid(2), weekNo: 1, date: '2026-11-29', targets: [] }),
        ],
      }),
    ]);
    const wide = buildPlanIcs(fixtureInput({ plan: widePlan, timeZone: 'Europe/Berlin' }));
    const wideZone = components(wide.content, 'VTIMEZONE')[0];

    expect(components(wideZone, 'STANDARD')).toHaveLength(1);
    expect(components(wideZone, 'DAYLIGHT')).toHaveLength(1);
    expect(wideZone).toContain('RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU');
    expect(wideZone).toContain('RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU');
  });
});

describe('buildPlanIcs — folding and framing (REQ-F01-9)', () => {
  it('keeps every physical line at or below 75 UTF-8 octets with space continuations', () => {
    const result = buildPlanIcs(
      fixtureInput({
        calendarName: `Plan ${'é'.repeat(40)} ${'x'.repeat(120)}`,
        plan: (() => {
          const plan = shallowCopy(fixturePlan());
          plan.weeks[0].sessions[0].title = `Tempo ${'a'.repeat(300)}`;
          plan.weeks[0].sessions[0].targets = [target(`threshold ${'b'.repeat(300)}`, 300)];
          return plan;
        })(),
      }),
    );
    const physical = physicalLines(result.content);

    expect(result.content.endsWith('\r\n')).toBe(true);
    expect(physical.length).toBeGreaterThan(logicalLines(result.content).length);
    for (const line of physical) {
      expect(utf8Length(line)).toBeLessThanOrEqual(75);
      expect(line.includes('\r')).toBe(false);
      expect(line.includes('\n')).toBe(false);
    }
    expect(physical.slice(1).some((line) => line.startsWith(' '))).toBe(true);
    expect(physical.filter((line) => line.startsWith(' '))).toHaveLength(
      physical.length - logicalLines(result.content).length,
    );
    expect(unfold(result.content)).not.toContain('\r\n ');
  });

  it('folds exactly at the 75-octet boundary and never splits a UTF-8 code point', () => {
    const prefix = 'X-WR-CALNAME:';
    const exactName = 'A'.repeat(75 - prefix.length);
    const resultExact = buildPlanIcs(fixtureInput({ calendarName: exactName }));
    const exactLine = physicalLines(resultExact.content).find((line) => line.startsWith(prefix));
    expect(exactLine).toBe(`${prefix}${exactName}`);
    expect(utf8Length(exactLine ?? '')).toBe(75);

    for (const marker of ['é', '€', '😀']) {
      const name = `${'A'.repeat(75 - prefix.length - 1)}${marker}${'B'.repeat(10)}`;
      const result = buildPlanIcs(fixtureInput({ calendarName: name }));
      const physical = physicalLines(result.content);
      const firstIndex = physical.findIndex((line) => line.startsWith(prefix));

      expect(firstIndex).toBeGreaterThanOrEqual(0);
      expect(physical[firstIndex]).toBe(`${prefix}${'A'.repeat(75 - prefix.length - 1)}`);
      expect(physical[firstIndex + 1].startsWith(' ')).toBe(true);
      expect(physical[firstIndex + 1].startsWith(` ${marker}`)).toBe(true);
      for (const line of physical) {
        expect(utf8Length(line)).toBeLessThanOrEqual(75);
      }
      expect(unfold(result.content)).toContain(`X-WR-CALNAME:${name}`);
    }
  });
});

describe('buildPlanIcs — size boundaries', () => {
  it('handles a one-week plan and a 104-week plan with eventCount equal to total sessions', () => {
    const oneWeek = buildPlanIcs(
      fixtureInput({ plan: makePlan([makeWeek({ sessions: [makeSession({ id: ulid(1) })] })]) }),
    );
    expect(oneWeek.eventCount).toBe(1);

    const weeks: PlanWeek[] = [];
    for (let index = 0; index < 104; index += 1) {
      const epochDay = Math.floor(Date.UTC(2026, 0, 3) / 86_400_000) + index * 7;
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'UTC',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
      const parts = formatter.formatToParts(epochDay * 86_400_000);
      const date = ['year', 'month', 'day']
        .map((type) => parts.find((part) => part.type === type)?.value ?? '')
        .join('-');
      weeks.push(
        makeWeek({
          weekNo: index + 1,
          startDate: date,
          sessions: [
            makeSession({
              id: ulid(index + 1),
              weekNo: index + 1,
              date,
              targets: [target('easy_slow', 360)],
            }),
          ],
        }),
      );
    }
    const longPlan = buildPlanIcs(fixtureInput({ plan: makePlan(weeks) }));

    expect(longPlan.eventCount).toBe(104);
    expect(longPlan.uids).toHaveLength(104);
    expect(components(longPlan.content, 'VEVENT')).toHaveLength(104);
  });

  it('handles 0 m and 200 000 m distances and 60 / 3 600 s/km paces', () => {
    const boundaries = [
      { distance: 0, pace: 60, expectedEnd: '20260501T053100' },
      { distance: 0, pace: 3_600, expectedEnd: '20260501T053100' },
      { distance: 200_000, pace: 60, expectedEnd: '20260501T085000' },
      { distance: 200_000, pace: 3_600, expectedEnd: '20260501T133000' },
    ];

    for (const boundary of boundaries) {
      const result = buildPlanIcs(
        singleSessionInput({
          date: '2026-05-01',
          plannedDistanceM: boundary.distance,
          targets: [target('pace', boundary.pace)],
        }),
      );
      expect(components(result.content, 'VEVENT')[0]).toContain(
        `DTEND;TZID=Asia/Jakarta:${boundary.expectedEnd}`,
      );
    }
  });
});

describe('buildPlanIcs — fail-closed validation (REQ-F01-10)', () => {
  it('rejects an invalid timeZone with a RangeError naming timeZone', () => {
    expectRangeError(() => buildPlanIcs(fixtureInput({ timeZone: 'Mars/Olympus' })), 'timeZone');
    expectRangeError(() => buildPlanIcs(fixtureInput({ timeZone: '' })), 'timeZone');
    expectRangeError(
      () => buildPlanIcs(fixtureInput({ timeZone: null as unknown as string })),
      'timeZone',
    );
  });

  it('rejects malformed defaultSessionTimes values naming the slot', () => {
    expectRangeError(
      () =>
        buildPlanIcs(
          fixtureInput({
            defaultSessionTimes: { ...DEFAULT_TIMES, quality: '24:00' },
          }),
        ),
      'defaultSessionTimes.quality',
    );
    expectRangeError(
      () =>
        buildPlanIcs(
          fixtureInput({
            defaultSessionTimes: { ...DEFAULT_TIMES, long: '5:00' },
          }),
        ),
      'defaultSessionTimes.long',
    );
    expectRangeError(
      () =>
        buildPlanIcs(
          fixtureInput({
            defaultSessionTimes: { ...DEFAULT_TIMES, strength: '12:60' },
          }),
        ),
      'defaultSessionTimes.strength',
    );
    expectRangeError(
      () =>
        buildPlanIcs(
          fixtureInput({
            defaultSessionTimes: null as unknown as PlanIcsSessionTimes,
          }),
        ),
      'defaultSessionTimes',
    );
  });

  it('rejects an invalid now with a RangeError naming now', () => {
    for (const now of ['not-an-instant', '2026-12-24', '2026-02-30T00:00:00Z', '']) {
      expectRangeError(() => buildPlanIcs(fixtureInput({ now })), 'now');
    }
    expectRangeError(() => buildPlanIcs(fixtureInput({ now: null as unknown as string })), 'now');
  });

  it('rejects empty weeks, zero-session weeks and missing or empty phases', () => {
    expectRangeError(() => buildPlanIcs(fixtureInput({ plan: makePlan([]) })), 'plan.weeks');

    const zeroSessions = makePlan([makeWeek({ sessions: [] })]);
    expectRangeError(() => buildPlanIcs(fixtureInput({ plan: zeroSessions })), 'plan.weeks');

    const emptyPhase = makePlan([makeWeek({ phase: '' as PlanWeek['phase'] })]);
    expectRangeError(() => buildPlanIcs(fixtureInput({ plan: emptyPhase })), 'phase');

    const missingPhase = shallowCopy(fixturePlan());
    missingPhase.weeks[1].sessions[0].weekNo = 9;
    expectRangeError(() => buildPlanIcs(fixtureInput({ plan: missingPhase })), 'phase');
  });

  it('rejects duplicate session ids before building the document', () => {
    const duplicate = shallowCopy(fixturePlan());
    duplicate.weeks[1].sessions[0].id = duplicate.weeks[0].sessions[0].id;
    expectRangeError(() => buildPlanIcs(fixtureInput({ plan: duplicate })), 'duplicate session id');
  });

  it('rejects a non-finite or negative plannedDistanceM', () => {
    for (const plannedDistanceM of [Number.NaN, Number.POSITIVE_INFINITY, -1]) {
      expectRangeError(
        () => buildPlanIcs(singleSessionInput({ plannedDistanceM })),
        'plannedDistanceM',
      );
    }
  });

  it('rejects a non-finite or non-positive target pace', () => {
    for (const paceSecPerKm of [Number.NaN, Number.POSITIVE_INFINITY, 0, -5]) {
      expectRangeError(
        () => buildPlanIcs(singleSessionInput({ targets: [target('threshold', paceSecPerKm)] })),
        'paceSecPerKm',
      );
    }
  });

  it('rejects undefined and null casts with RangeError, never TypeError', () => {
    const nullInput = null as unknown as PlanIcsInput;
    const undefinedInput = undefined as unknown as PlanIcsInput;
    expectRangeError(() => buildPlanIcs(nullInput), 'input');
    expectRangeError(() => buildPlanIcs(undefinedInput), 'input');
    expectRangeError(() => buildPlanIcs(fixtureInput({ plan: null as unknown as Plan })), 'plan');

    const nullWeeks = {
      ...fixturePlan(),
      weeks: null as unknown as PlanWeek[],
    };
    expectRangeError(() => buildPlanIcs(fixtureInput({ plan: nullWeeks })), 'plan.weeks');

    const nullSession = shallowCopy(fixturePlan());
    nullSession.weeks[0].sessions = [null as unknown as PlannedSession];
    expectRangeError(() => buildPlanIcs(fixtureInput({ plan: nullSession })), 'plan.weeks');

    const badTarget = shallowCopy(fixturePlan());
    badTarget.weeks[0].sessions[0].targets = [null as unknown as PlannedTarget];
    expectRangeError(() => buildPlanIcs(fixtureInput({ plan: badTarget })), 'targets');

    const badSlot = shallowCopy(fixturePlan());
    (badSlot.weeks[0].sessions[0] as { slot: unknown }).slot = 'swim';
    expectRangeError(() => buildPlanIcs(fixtureInput({ plan: badSlot })), 'slot');

    const badDate = shallowCopy(fixturePlan());
    badDate.weeks[0].sessions[0].date = '2026-02-30';
    expectRangeError(() => buildPlanIcs(fixtureInput({ plan: badDate })), 'date');

    const badTitle = shallowCopy(fixturePlan());
    (badTitle.weeks[0].sessions[0] as { title: unknown }).title = 42;
    expectRangeError(() => buildPlanIcs(fixtureInput({ plan: badTitle })), 'title');

    const badTemplate = shallowCopy(fixturePlan());
    badTemplate.weeks[0].sessions[2].strengthTemplate = 'D' as StrengthTemplate;
    expectRangeError(() => buildPlanIcs(fixtureInput({ plan: badTemplate })), 'strengthTemplate');

    const noCalendarName = null as unknown as string;
    expectRangeError(
      () => buildPlanIcs(fixtureInput({ calendarName: noCalendarName })),
      'calendarName',
    );
  });
});
