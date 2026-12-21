/**
 * Phase 04 F05 QA acceptance — the shipped JSON template
 * (`templates/marathon-2day-v1.json`).
 *
 * Covers AC-F05-1 (parse with zero issues + the exact contracted §4.1 header,
 * size and control-character rules), AC-F05-2 (Appendix B expressed in relative
 * terms only), AC-F05-3 (exactly the half-marathon test at `fraction:0.55`),
 * AC-F05-9's template half (three relative taper long runs, DR-60 B) and
 * REQ-F05-4 (human-readable file hygiene).
 *
 * Written from the feature card before reading the delivered data files.
 */
import { describe, expect, it } from 'vitest';

import type { TemplateSession } from '../../../packages/shared/src/domain/template';
import { PLANNER_LIMITS } from '../../../packages/planner/src/config';
import { parsePaceToken } from '../../../packages/planner/src/pace-token';
import { parseTemplate } from '../../../packages/planner/src/parse-template';
import { templateSchema } from '../../../packages/shared/src/domain/template';
import {
  JSON_NAME,
  MAX_JSON_BYTES,
  TAPER_LONG_TOKENS,
  byteLength,
  collectStrings,
  hasControlCharacter,
  headerOf,
  jsonText,
  listNames,
  rawJsonDocument,
  readText,
  templateJson,
  TEMPLATES_DIR,
} from './helpers';

/** The eight F02 pace tokens (REQ-F05-2). */
const PACE_TOKENS = [
  'easy_slow',
  'easy_fast',
  'marathon',
  'threshold',
  'interval',
  'rep',
  'goal',
  'current_race',
];

/** The F02 distance-token grammar: `fill`, `progress`, `progress-<N>` with N in 1..200. */
const DISTANCE_TOKEN_PATTERN = /^(fill|progress|progress-[1-9]\d{0,2})$/;

/** REQ-F05-4 / AC-F05-2: relative terms only, so no absolute calendar date anywhere. */
const ABSOLUTE_DATE_PATTERN = /\d{4}-\d{2}-\d{2}/;

/** The numeric `distanceKm` values the structure needs (warm-up, cooldown, race-pace finish). */
const FIXED_NUMERIC_DISTANCES = [1, 1.5, 2, 8];

function sessionsOf(template = templateJson()): TemplateSession[] {
  return template.sessions;
}

describe('AC-F05-1 — the shipped JSON parses with zero issues and the exact contracted header', () => {
  it('decodes as JSON and satisfies the strict shared schema with zero issues', () => {
    const decoded: unknown = JSON.parse(jsonText());
    const parsed = templateSchema.safeParse(decoded);
    expect(parsed.success, JSON.stringify(parsed.error?.issues ?? [])).toBe(true);
    expect(parsed.success ? parsed.data.schemaVersion : null).toBe(1);
  });

  it('parseTemplate returns the Template without throwing', () => {
    expect(() => parseTemplate(jsonText())).not.toThrow();
    expect(templateJson().id).toBe('marathon-2day-v1');
  });

  it('carries exactly the §4.1 header of REQ-F05-1', () => {
    const template = templateJson();

    expect(headerOf(template)).toEqual({
      schemaVersion: 1,
      id: 'marathon-2day-v1',
      name: 'Marathon, 2 runs per week',
      author: 'owner',
      target: { distance_m: 42195 },
      runsPerWeek: 2,
      weeks: { min: 20, ideal: 30, max: 40 },
      constraints: {
        maxWeeklyIncreasePct: 10,
        allowLongRunShareAbove: 0.6,
        recoveryWeekEvery: 4,
        recoveryWeekFactor: 0.7,
        maxLongRunKm: 30,
        taperWeeks: 3,
      },
      weekPattern: { quality: 'sat', long: 'sun', strength: ['mon', 'wed', 'thu'] },
      phases: [
        { name: 'base', fraction: 0.5 },
        { name: 'build', fraction: 0.35 },
        { name: 'peak', fraction: 0.1 },
        { name: 'taper', fraction: 0.05 },
      ],
      progression: {
        long: { startKm: 'max(longestRecentRunKm + 1, 10)', peakKm: 30, stepKm: 1 },
        quality: { startKm: 6, peakKm: 14 },
      },
      tests: [
        { week: 'fraction:0.55', kind: 'race', distance_m: 21097, label: 'Half marathon test' },
      ],
    });
  });

  it('declares 13 sessions (11 pre-DR-60 + the two extra taper long runs)', () => {
    expect(templateJson().sessions).toHaveLength(13);
  });

  it('is at most 16 KB, LF only, two-space indented and newline-terminated (REQ-F05-4)', () => {
    const text = jsonText();

    expect(byteLength(text)).toBeLessThanOrEqual(MAX_JSON_BYTES);
    expect(text.endsWith('\n')).toBe(true);
    expect(text.includes('\r')).toBe(false);
    expect(hasControlCharacter(text)).toBe(false);
    for (const line of text.split('\n')) {
      const indentation = line.length - line.trimStart().length;
      expect(line.slice(0, indentation), `tab or odd indentation in: ${line}`).toBe(
        ' '.repeat(indentation),
      );
      expect(indentation % 2, `odd indentation in: ${line}`).toBe(0);
    }
  });

  it('keeps the §4.1 example sessions verbatim', () => {
    const byId = new Map(sessionsOf().map((session) => [session.id, session]));

    expect(byId.get('q-base-strides')).toEqual({
      id: 'q-base-strides',
      phase: 'base',
      slot: 'quality',
      kind: 'easy',
      segments: [
        { type: 'easy', distanceKm: 'fill' },
        { type: 'strides', count: 4, seconds: 20 },
      ],
    });
    expect(byId.get('q-base-tempo')).toEqual({
      id: 'q-base-tempo',
      phase: 'base',
      slot: 'quality',
      kind: 'quality',
      segments: [
        { type: 'warmup', distanceKm: 1.5, pace: 'easy_slow' },
        { type: 'tempo', distanceKm: 'progress', pace: 'threshold+5s' },
        { type: 'cooldown', distanceKm: 1.5, pace: 'easy_slow' },
      ],
    });
    expect(byId.get('l-easy')).toEqual({
      id: 'l-easy',
      phase: 'base',
      slot: 'long',
      kind: 'long',
      segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
    });
    expect(byId.get('l-mp-finish')).toEqual({
      id: 'l-mp-finish',
      phase: 'peak',
      slot: 'long',
      kind: 'long',
      segments: [
        { type: 'easy', distanceKm: 'progress-8', pace: 'easy_slow' },
        { type: 'marathon', distanceKm: 8, pace: 'goal' },
      ],
    });
  });
});

describe('AC-F05-2 — Appendix B in relative terms only', () => {
  it('uses only F02 pace tokens and never a numeric or absolute pace', () => {
    for (const session of sessionsOf()) {
      for (const segment of session.segments) {
        if (segment.pace === undefined) continue;
        expect(typeof segment.pace, `${session.id}: pace must be a token string`).toBe('string');
        const token = parsePaceToken(segment.pace);
        expect(token, `${session.id}: "${segment.pace}" must parse`).not.toBeNull();
        expect(PACE_TOKENS, `${session.id}: "${segment.pace}" base`).toContain(token?.base);
        expect(PLANNER_LIMITS.paceTokens).toContain(token?.base);
      }
    }
  });

  it('carries no absolute date and no per-week absolute distance', () => {
    expect(ABSOLUTE_DATE_PATTERN.test(jsonText())).toBe(false);

    const numericDistances = new Set<number>();
    for (const session of sessionsOf()) {
      // A session is anchored by phase + slot, never by a week number or a date.
      expect(Object.keys(session).sort()).toEqual(['id', 'kind', 'phase', 'segments', 'slot']);
      const longRun = session.slot === 'long';
      for (const segment of session.segments) {
        expect(
          Object.keys(segment).every((key) =>
            ['type', 'distanceKm', 'pace', 'count', 'seconds'].includes(key),
          ),
        ).toBe(true);
        if (typeof segment.distanceKm === 'number') {
          numericDistances.add(segment.distanceKm);
        }
      }
      if (longRun) {
        // The long-run distance is always relative (the generator resolves it).
        expect(
          typeof session.segments[0]?.distanceKm,
          `${session.id}: long-run distance must be a token`,
        ).toBe('string');
      }
    }

    // The only absolute numbers left are the fixed warm-up / cooldown / finish distances.
    expect([...numericDistances].sort((left, right) => left - right)).toEqual(
      FIXED_NUMERIC_DISTANCES,
    );
  });

  it('uses only F02 distance tokens besides the fixed segment distances', () => {
    for (const session of sessionsOf()) {
      for (const segment of session.segments) {
        if (segment.distanceKm === undefined) continue;
        if (typeof segment.distanceKm === 'number') {
          expect(segment.distanceKm).toBeGreaterThan(0);
          continue;
        }
        expect(segment.distanceKm, `${session.id} distanceKm`).toMatch(DISTANCE_TOKEN_PATTERN);
      }
    }
  });

  it('expresses base quality as easy + strides and a short tempo', () => {
    const base = sessionsOf().filter((s) => s.phase === 'base' && s.slot === 'quality');
    expect(base.length).toBeGreaterThanOrEqual(2);

    const strides = base.find((session) => session.segments.some((s) => s.type === 'strides'));
    expect(strides, 'a base quality session with strides').toBeDefined();
    const strideSegment = strides?.segments.find((segment) => segment.type === 'strides');
    expect(strideSegment?.count).toBeGreaterThan(0);
    expect(strideSegment?.seconds).toBeGreaterThan(0);

    const tempo = base.find((session) => session.segments.some((s) => s.type === 'tempo'));
    expect(tempo, 'a base quality session with a tempo').toBeDefined();
    const tempoSegment = tempo?.segments.find((segment) => segment.type === 'tempo');
    expect(tempoSegment?.pace).toBe('threshold+5s');
    expect(tempoSegment?.distanceKm).toBe('progress');
    const warmup = tempo?.segments.find((segment) => segment.type === 'warmup');
    const cooldown = tempo?.segments.find((segment) => segment.type === 'cooldown');
    expect(warmup?.distanceKm).toBe(1.5);
    expect(warmup?.pace).toBe('easy_slow');
    expect(cooldown?.distanceKm).toBe(1.5);
    expect(cooldown?.pace).toBe('easy_slow');
  });

  it('expresses build quality as a longer tempo and cruise intervals at threshold pace', () => {
    const build = sessionsOf().filter((s) => s.phase === 'build' && s.slot === 'quality');
    const tempo = build.find((session) => session.segments.some((s) => s.type === 'tempo'));
    const cruise = build.find((session) => session.segments.some((s) => s.type === 'cruise'));

    expect(tempo, 'a build tempo session').toBeDefined();
    expect(cruise, 'a build cruise-interval session').toBeDefined();
    expect(tempo?.segments.find((s) => s.type === 'tempo')?.pace).toBe('threshold');
    expect(cruise?.segments.find((s) => s.type === 'cruise')?.pace).toBe('threshold');
    expect(cruise?.segments.find((s) => s.type === 'cruise')?.count).toBeGreaterThanOrEqual(1);

    // "Longer tempo": `progress` fills the week's quality target beside the fixed segments, so a
    // smaller fixed warm-up/cooldown total leaves a longer tempo than the base session's.
    const fixedKm = (session: TemplateSession | undefined) =>
      (session?.segments ?? [])
        .filter((segment) => segment.type === 'warmup' || segment.type === 'cooldown')
        .reduce(
          (sum, segment) => sum + (typeof segment.distanceKm === 'number' ? segment.distanceKm : 0),
          0,
        );
    const baseTempo = sessionsOf().find(
      (session) => session.phase === 'base' && session.segments.some((s) => s.type === 'tempo'),
    );
    expect(fixedKm(tempo)).toBeLessThan(fixedKm(baseTempo));
    expect(tempo?.segments.some((segment) => segment.distanceKm === 'progress')).toBe(true);
  });

  it('expresses peak quality with race-pace segments', () => {
    const peak = sessionsOf().filter((s) => s.phase === 'peak' && s.slot === 'quality');
    const paces = peak.flatMap((session) => session.segments.map((segment) => segment.pace));
    expect(paces).toContain('marathon');
    expect(paces).toContain('goal');
  });

  it('expresses taper quality as shorter volume with a few race-pace kilometres', () => {
    const taper = sessionsOf().filter((s) => s.phase === 'taper' && s.slot === 'quality');
    expect(taper).toHaveLength(1);
    const session = taper[0];
    const totalKm = session.segments.reduce(
      (sum, segment) => sum + (typeof segment.distanceKm === 'number' ? segment.distanceKm : 0),
      0,
    );
    expect(totalKm).toBe(4);
    expect(session.segments.map((segment) => segment.pace)).toContain('goal');
    // Shorter than the plan's quality start (6 km, REQ-F05-1 progression).
    expect(totalKm).toBeLessThan(6);
  });

  it('runs the long session easy in every phase and keeps the peak 8 km goal finish', () => {
    for (const phase of ['base', 'build', 'peak', 'taper']) {
      const longs = sessionsOf().filter((s) => s.phase === phase && s.slot === 'long');
      expect(longs.length, `${phase} long session`).toBeGreaterThan(0);
      for (const session of longs) {
        expect(session.kind).toBe('long');
        expect(session.segments[0]?.pace).toBe('easy_slow');
      }
    }

    const finish = sessionsOf().find(
      (session) =>
        session.slot === 'long' &&
        session.segments.at(-1)?.pace === 'goal' &&
        session.segments.at(-1)?.distanceKm === 8,
    );
    expect(finish, 'a long run finishing with 8 km at goal pace').toBeDefined();
    expect(finish?.segments[0]?.distanceKm).toBe('progress-8');
  });

  it('uses the bare progress token in base/build/peak and the three taper reductions (DR-60 B)', () => {
    const tokenOf = (session: TemplateSession) => session.segments[0]?.distanceKm;

    for (const phase of ['base', 'build', 'peak']) {
      for (const session of sessionsOf().filter((s) => s.phase === phase && s.slot === 'long')) {
        const token = tokenOf(session);
        expect(
          token === 'progress' || token === 'progress-8',
          `${session.id}: ${String(token)}`,
        ).toBe(true);
      }
    }

    const taperLongs = sessionsOf()
      .filter((s) => s.phase === 'taper' && s.slot === 'long')
      .map(tokenOf);
    expect(taperLongs).toEqual([...TAPER_LONG_TOKENS]);
  });

  it('carries no executable expression beyond max(...)', () => {
    const document = rawJsonDocument();
    const parenthesised = collectStrings(document).filter((text) => text.includes('('));
    expect(parenthesised).toEqual(['max(longestRecentRunKm + 1, 10)']);

    const text = jsonText();
    for (const pattern of [/\beval\s*\(/, /\bFunction\s*\(/, /\brequire\s*\(/, /\bimport\s*\(/]) {
      expect(pattern.test(text), pattern.source).toBe(false);
    }
  });
});

describe('AC-F05-3 — exactly the half-marathon test at fraction:0.55', () => {
  it('carries one test, the half marathon at 55 % of the plan', () => {
    expect(templateJson().tests).toEqual([
      { week: 'fraction:0.55', kind: 'race', distance_m: 21097, label: 'Half marathon test' },
    ]);
  });

  it('does not list the week-1 5K time trial (the generator adds it for a stale baseline)', () => {
    const text = jsonText();
    expect(text.includes('time_trial')).toBe(false);
    expect(text.includes('5000')).toBe(false);
    expect(templateJson().tests?.some((test) => test.distance_m === 5000)).toBe(false);
  });
});

describe('AC-F05-9 (template half) — three relative taper long runs, DR-60 B', () => {
  it('declares exactly three taper long sessions in rotation order with the reduction tokens', () => {
    const taperLongs = sessionsOf().filter((s) => s.phase === 'taper' && s.slot === 'long');

    expect(taperLongs.map((session) => session.segments[0]?.distanceKm)).toEqual([
      ...TAPER_LONG_TOKENS,
    ]);
    expect(taperLongs.map((session) => session.id)).toEqual([
      'l-taper-16',
      'l-taper-20',
      'l-taper-24',
    ]);
  });

  it('keeps each taper long run single-segment, easy and never the bare progress token', () => {
    for (const session of sessionsOf().filter((s) => s.phase === 'taper' && s.slot === 'long')) {
      expect(session.kind).toBe('long');
      expect(session.segments).toHaveLength(1);
      expect(session.segments[0]?.type).toBe('easy');
      expect(session.segments[0]?.pace).toBe('easy_slow');
      expect(session.segments[0]?.distanceKm).not.toBe('progress');
    }
  });

  it('uses strictly increasing integer offsets below the 30 km peak, so the long run shrinks', () => {
    const offsets = sessionsOf()
      .filter((session) => session.phase === 'taper' && session.slot === 'long')
      .map((session) => Number(String(session.segments[0]?.distanceKm).slice('progress-'.length)));

    expect(offsets).toEqual([16, 20, 24]);
    for (const offset of offsets) expect(Number.isInteger(offset)).toBe(true);
    for (let index = 1; index < offsets.length; index += 1) {
      expect(offsets[index]).toBeGreaterThan(offsets[index - 1]);
    }
    // 30 km peak − offset: 14 / 10 / 6 km, all positive.
    const peakKm = templateJson().progression.long.peakKm;
    for (const offset of offsets) expect(offset).toBeLessThan(peakKm);
  });
});

describe('AC-F05-8 (directory half) — templates/ ships exactly the JSON document and its CSV', () => {
  it('contains exactly marathon-2day-v1.json and marathon-2day-v1.csv', () => {
    expect(listNames(TEMPLATES_DIR)).toEqual(['marathon-2day-v1.csv', JSON_NAME]);
  });

  it('the documented CSV header line is present in the pair', () => {
    expect(readText(`${TEMPLATES_DIR}/marathon-2day-v1.csv`).split('\n')[0]).toBe(
      'week,day,kind,distance_km,segments',
    );
  });
});
