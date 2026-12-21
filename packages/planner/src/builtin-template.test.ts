import { readdirSync, readFileSync } from 'node:fs';

import type { Template } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { PLANNER_LIMITS } from './config';
import { parseTemplate } from './parse-template';
import type { TemplateHeader } from './parse-template';
import { parsePaceToken } from './pace-token';

/**
 * The built-in `marathon-2day-v1` template files (F05, build plan §4.1, Appendix B, DR-50 A11).
 *
 * The two shipped files are the deliverable of this feature; this test is the developer-side guard
 * that they exist, parse through the F03 trust boundary and express the same session table. It is
 * the one place under `packages/planner/src` that touches the filesystem: every other module in the
 * package stays free of `node:` imports (REQ-F05-6, AC-F05-8).
 *
 * Paths resolve from `import.meta.url`, never `process.cwd()`, so the test passes from any working
 * directory and in a fresh clone (REQ-F05-6, AC-F05-7).
 */

/** The repository `templates/` directory, one level above `packages/`. */
const TEMPLATES_DIRECTORY = new URL('../../../templates/', import.meta.url);

const JSON_FILE_NAME = 'marathon-2day-v1.json';
const CSV_FILE_NAME = 'marathon-2day-v1.csv';

/** REQ-F05-4: the JSON document stays small enough to read and review by hand. */
const MAX_JSON_BYTES = 16 * 1024;

/** REQ-F05-4 / AC-F05-2: the files use relative terms only, so no absolute calendar date. */
const ABSOLUTE_DATE_PATTERN = /\d{4}-\d{2}-\d{2}/;

/** Security (XSS / injection): no markup, no remote reference, no executable shell text. */
const MARKUP_PATTERN = /[<>]|https?:|javascript:|<\/?[a-z]/i;

/** AC-F05-8: the only two files shipped under `templates/`. */
const EXPECTED_TEMPLATE_FILES = [CSV_FILE_NAME, JSON_FILE_NAME];

/** AC-F05-9: the taper keeps the fixed 4 km quality session (shorter than the 6 km quality start). */
const TAPER_QUALITY_KM = 4;

const CSV_HEADER_LINE = 'week,day,kind,distance_km,segments';

/**
 * What the CSV grammar of §4.1 / DR-50 A2 can carry per session: `week,day,kind,distance_km,
 * segments` with `type[:distanceKm[:pace]]` items — it has no field for a segment `count` or
 * `seconds`, so those stay in the JSON half of the pair.
 */
interface SessionSignature {
  readonly phase: string;
  readonly slot: string;
  readonly kind: string;
  readonly paceTokens: readonly (string | null)[];
}

function readTemplateFile(name: string): string {
  return readFileSync(new URL(name, TEMPLATES_DIRECTORY), 'utf8');
}

function templateJson(): Template {
  return parseTemplate(readTemplateFile(JSON_FILE_NAME));
}

/** The CSV upload path: the session table plus the header the caller supplies (DR-50 A2). */
function templateCsv(): Template {
  return parseTemplate(readTemplateFile(CSV_FILE_NAME), {
    format: 'csv',
    header: headerOf(templateJson()),
  });
}

/** The `Template` minus its session table: the header a CSV upload carries (REQ-F03-6). */
function headerOf(template: Template): TemplateHeader {
  const { sessions, ...header } = template;

  if (sessions.length === 0) {
    throw new Error('The built-in template must carry sessions');
  }

  return header;
}

/** A control character (U+0000-U+001F, U+007F) other than the line feed that ends a line. */
function hasControlCharacter(text: string): boolean {
  for (const character of text) {
    const code = character.codePointAt(0);
    if (code !== undefined && (code <= 0x1f || code === 0x7f) && character !== '\n') {
      return true;
    }
  }

  return false;
}

function signatureOf(template: Template): readonly SessionSignature[] {
  return template.sessions.map((session) => ({
    phase: session.phase,
    slot: session.slot,
    kind: session.kind,
    paceTokens: session.segments.map((segment) => segment.pace ?? null),
  }));
}

/** Every string of a decoded document, walked iteratively (arrays and plain objects). */
function collectStrings(value: unknown): readonly string[] {
  const found: string[] = [];
  const stack: unknown[] = [value];

  while (stack.length > 0) {
    const node = stack.pop();
    if (typeof node === 'string') {
      found.push(node);
      continue;
    }
    if (Array.isArray(node)) {
      stack.push(...node);
      continue;
    }
    if (typeof node === 'object' && node !== null) {
      stack.push(...Object.values(node));
    }
  }

  return found;
}

describe('the built-in marathon-2day-v1 template (JSON)', () => {
  it('parses with zero issues and the exact contracted header', () => {
    const template = templateJson();

    expect(template.schemaVersion).toBe(1);
    expect(template.id).toBe('marathon-2day-v1');
    expect(template.name).toBe('Marathon, 2 runs per week');
    expect(template.author).toBe('owner');
    expect(template.target).toEqual({ distance_m: 42195 });
    expect(template.runsPerWeek).toBe(2);
    expect(template.weeks).toEqual({ min: 20, ideal: 30, max: 40 });
    expect(template.constraints).toEqual({
      maxWeeklyIncreasePct: 10,
      allowLongRunShareAbove: 0.6,
      recoveryWeekEvery: 4,
      recoveryWeekFactor: 0.7,
      maxLongRunKm: 30,
      taperWeeks: 3,
    });
    expect(template.weekPattern).toEqual({
      quality: 'sat',
      long: 'sun',
      strength: ['mon', 'wed', 'thu'],
    });
    expect(template.phases).toEqual([
      { name: 'base', fraction: 0.5 },
      { name: 'build', fraction: 0.35 },
      { name: 'peak', fraction: 0.1 },
      { name: 'taper', fraction: 0.05 },
    ]);
    expect(template.progression).toEqual({
      long: { startKm: 'max(longestRecentRunKm + 1, 10)', peakKm: 30, stepKm: 1 },
      quality: { startKm: 6, peakKm: 14 },
    });
  });

  it('keeps the §4.1 example sessions verbatim', () => {
    const byId = new Map(templateJson().sessions.map((session) => [session.id, session]));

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

  it('carries exactly the half-marathon test at fraction:0.55', () => {
    expect(templateJson().tests).toEqual([
      {
        week: 'fraction:0.55',
        kind: 'race',
        distance_m: 21097,
        label: 'Half marathon test',
      },
    ]);
  });

  it('expresses Appendix B: a quality Saturday and an easy long Sunday in every phase', () => {
    const template = templateJson();
    const phaseNames = template.phases.map((phase) => phase.name);

    for (const phase of phaseNames) {
      const quality = template.sessions.filter(
        (session) => session.phase === phase && session.slot === 'quality',
      );
      const long = template.sessions.filter(
        (session) => session.phase === phase && session.slot === 'long',
      );

      expect(quality.length).toBeGreaterThan(0);
      expect(long.length).toBeGreaterThan(0);
      // Appendix B: the long run is an easy long run in every phase.
      for (const session of long) {
        expect(session.kind).toBe('long');
        expect(session.segments[0]?.pace).toBe('easy_slow');
      }
    }

    // Appendix B: the long run follows the progression. `base` / `build` / `peak` use the bare
    // `progress` token, the `peak` version that finishes with 8 km at goal pace starts at
    // `progress-8`, and the `taper` reduces volume through its own relative offsets (DR-60 B).
    const longTokens = template.sessions
      .filter((session) => session.slot === 'long')
      .map((session) => session.segments[0]?.distanceKm);

    expect(longTokens).toContain('progress');
    expect(longTokens).toContain('progress-8');

    const peakFinish = template.sessions.find((session) => session.id === 'l-mp-finish');
    expect(peakFinish?.segments.at(-1)).toEqual({
      type: 'marathon',
      distanceKm: 8,
      pace: 'goal',
    });

    // Appendix B: base = strides and a short tempo, build = longer tempo and cruise intervals at
    // threshold pace, peak = race-pace segments, taper = shorter volume with race-pace kilometers.
    const baseQuality = template.sessions.filter(
      (session) => session.phase === 'base' && session.slot === 'quality',
    );
    expect(baseQuality.map((session) => session.id)).toEqual(['q-base-strides', 'q-base-tempo']);
    expect(baseQuality.some((session) => session.segments.some((s) => s.type === 'strides'))).toBe(
      true,
    );

    const buildQuality = template.sessions.filter(
      (session) => session.phase === 'build' && session.slot === 'quality',
    );
    const buildPaces = buildQuality.flatMap((session) =>
      session.segments.map((segment) => segment.pace),
    );
    expect(buildPaces).toContain('threshold');
    expect(buildQuality.some((session) => session.segments.some((s) => s.type === 'cruise'))).toBe(
      true,
    );

    const peakQuality = template.sessions.filter(
      (session) => session.phase === 'peak' && session.slot === 'quality',
    );
    const peakPaces = peakQuality.flatMap((session) =>
      session.segments.map((segment) => segment.pace),
    );
    expect(peakPaces).toContain('marathon');
    expect(peakPaces).toContain('goal');

    // Taper: the total distance is fixed and shorter than the plan's quality distance.
    const taperQuality = template.sessions.filter(
      (session) => session.phase === 'taper' && session.slot === 'quality',
    );
    const taperKm = taperQuality.flatMap((session) =>
      session.segments.map((segment) =>
        typeof segment.distanceKm === 'number' ? segment.distanceKm : 0,
      ),
    );
    const taperTotal = taperKm.reduce((sum, km) => sum + km, 0);
    const qualityStartKm = template.progression.quality.startKm;
    expect(typeof qualityStartKm).toBe('number');
    expect(taperTotal).toBeGreaterThan(0);
    expect(taperTotal).toBeLessThan(Number(qualityStartKm));
    expect(taperTotal).toBe(TAPER_QUALITY_KM);
  });

  it('reduces the taper long-run volume through three relative sessions (DR-60 B, AC-F05-9)', () => {
    const template = templateJson();
    const taperLongs = template.sessions.filter(
      (session) => session.phase === 'taper' && session.slot === 'long',
    );

    // Exactly three, in the rotation order `pickTemplateSession` walks (`phaseIndex % count`), so
    // the three taper weeks resolve 14 / 10 / 6 km against the 30 km peak.
    expect(taperLongs.map((session) => session.id)).toEqual([
      'l-taper-16',
      'l-taper-20',
      'l-taper-24',
    ]);
    expect(taperLongs.map((session) => session.segments[0]?.distanceKm)).toEqual([
      'progress-16',
      'progress-20',
      'progress-24',
    ]);

    for (const session of taperLongs) {
      // Appendix B's "shorter volume": never the bare `progress` token (which holds the 30 km peak),
      // and always an easy long run.
      expect(session.kind).toBe('long');
      expect(session.segments).toHaveLength(1);
      expect(session.segments[0]?.distanceKm).not.toBe('progress');
      expect(session.segments[0]?.pace).toBe('easy_slow');
    }

    // Every offset is inside the F02 grammar and strictly increasing, so the resolved long run
    // shrinks week by week.
    const offsets = taperLongs.map((session) =>
      Number(String(session.segments[0]?.distanceKm).slice('progress-'.length)),
    );
    for (const offset of offsets) {
      expect(Number.isInteger(offset)).toBe(true);
      expect(offset).toBeGreaterThan(0);
      expect(offset).toBeLessThanOrEqual(200);
    }
    expect([...offsets].sort((left, right) => left - right)).toEqual(offsets);
    expect(offsets.at(-1)).toBeGreaterThan(offsets[0] ?? 0);

    // The offset never consumes the whole target: the smallest resolved long run stays positive.
    expect(offsets.at(-1)).toBeLessThan(template.progression.long.peakKm);
  });

  it('uses only the F02 pace grammar and the F02 distance tokens, never a numeric pace', () => {
    const template = templateJson();

    for (const session of template.sessions) {
      expect(template.phases.map((phase) => phase.name)).toContain(session.phase);

      for (const segment of session.segments) {
        if (segment.pace !== undefined) {
          const token = parsePaceToken(segment.pace);
          expect(token).not.toBeNull();
          expect(PLANNER_LIMITS.paceTokens).toContain(token?.base);
        }

        if (segment.distanceKm !== undefined) {
          if (typeof segment.distanceKm === 'number') {
            expect(segment.distanceKm).toBeGreaterThan(0);
          } else {
            // `fill`, `progress`, `progress-<N>` (REQ-F05-2, DR-50 A1).
            expect(
              /^(fill|progress|progress-[1-9]\d{0,2})$/.test(segment.distanceKm),
              segment.distanceKm,
            ).toBe(true);
          }
        }
      }
    }

    // The expression grammar is the only executable-looking text in the document.
    const expressions = collectStrings(template).filter((text) => text.includes('('));

    expect(expressions).toEqual(['max(longestRecentRunKm + 1, 10)']);
  });

  it('is small, indented by two spaces, LF-terminated and free of control characters and dates', () => {
    const json = readTemplateFile(JSON_FILE_NAME);

    expect(Buffer.byteLength(json, 'utf8')).toBeLessThanOrEqual(MAX_JSON_BYTES);
    expect(json.endsWith('\n')).toBe(true);
    // LF endings only: no CR anywhere, and no control character besides the line feed.
    expect(json.includes('\r')).toBe(false);
    expect(hasControlCharacter(json)).toBe(false);
    expect(ABSOLUTE_DATE_PATTERN.test(json)).toBe(false);
    expect(MARKUP_PATTERN.test(json)).toBe(false);

    for (const line of json.split('\n')) {
      const indentation = line.length - line.trimStart().length;
      expect(line.slice(0, indentation)).toBe(' '.repeat(indentation));
      expect(indentation % 2).toBe(0);
    }
  });
});

describe('the built-in marathon-2day-v1 template (CSV)', () => {
  it('parses to the same session table as the JSON file', () => {
    const json = templateJson();
    const csv = templateCsv();

    expect(signatureOf(csv)).toEqual(signatureOf(json));
    expect(csv.sessions.map((session) => session.id)).toEqual(
      json.sessions.map((_session, index) => `csv-${index + 1}`),
    );
  });

  it('keeps the CSV-side header, phases and weekday placement of the JSON template', () => {
    const json = templateJson();
    const csv = templateCsv();

    expect(csv.phases).toEqual(json.phases);
    expect(csv.weekPattern).toEqual(json.weekPattern);
    expect(csv.tests).toEqual(json.tests);
    expect(csv.sessions.map((session) => session.phase)).toEqual(
      json.sessions.map((session) => session.phase),
    );
  });

  it('mirrors the three taper long-run rows of the JSON in the same order (DR-60 B)', () => {
    const rows = readTemplateFile(CSV_FILE_NAME)
      .split('\n')
      .filter((line) => line.length > 0)
      .slice(1)
      .map((line) => line.split(','));

    const taperLongRows = rows.filter(
      (cells) => cells[0] === 'taper' && cells[1] === 'sun' && cells[2] === 'long',
    );

    expect(taperLongRows).toEqual([
      ['taper', 'sun', 'long', 'progress-16', 'easy:progress-16:easy_slow'],
      ['taper', 'sun', 'long', 'progress-20', 'easy:progress-20:easy_slow'],
      ['taper', 'sun', 'long', 'progress-24', 'easy:progress-24:easy_slow'],
    ]);
  });

  it('is the documented row format: the exact header line, no comment, no quoting, LF only', () => {
    const csv = readTemplateFile(CSV_FILE_NAME);
    const lines = csv.split('\n').filter((line) => line.length > 0);

    expect(csv.includes('\r')).toBe(false);
    expect(hasControlCharacter(csv)).toBe(false);
    expect(ABSOLUTE_DATE_PATTERN.test(csv)).toBe(false);
    expect(lines[0]).toBe(CSV_HEADER_LINE);
    expect(lines.some((line) => line.startsWith('#'))).toBe(false);
    expect(csv.includes('"')).toBe(false);
    expect(lines.length).toBe(templateJson().sessions.length + 1);

    for (const line of lines.slice(1)) {
      expect(line.split(',')).toHaveLength(5);
    }
  });
});

describe('the built-in template files on disk', () => {
  it('ships exactly the JSON document and its CSV example under templates/', () => {
    expect([...readdirSync(TEMPLATES_DIRECTORY)].sort()).toEqual(EXPECTED_TEMPLATE_FILES);
  });
});
