import { templateSchema } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { PLANNER_LIMITS } from './config';
import {
  TemplateValidationError,
  parseTemplate,
  type ParseTemplateOptions,
  type TemplateFormat,
  type TemplateHeader,
  type TemplateIssue,
} from './parse-template';

/**
 * The build plan §4.1 example template, verbatim (AC-F03-1). Pure ASCII, so its character count
 * equals its UTF-8 byte count (used by the size-boundary tests).
 */
const EXAMPLE_JSON = `{
  "schemaVersion": 1,
  "id": "marathon-2day-v1",
  "name": "Marathon, 2 runs per week",
  "author": "owner",
  "target": { "distance_m": 42195 },
  "runsPerWeek": 2,
  "weeks": { "min": 20, "ideal": 30, "max": 40 },
  "constraints": {
    "maxWeeklyIncreasePct": 10,
    "allowLongRunShareAbove": 0.6,
    "recoveryWeekEvery": 4,
    "recoveryWeekFactor": 0.7,
    "maxLongRunKm": 30,
    "taperWeeks": 3
  },
  "weekPattern": { "quality": "sat", "long": "sun", "strength": ["mon", "wed", "thu"] },
  "phases": [
    { "name": "base",  "fraction": 0.50 },
    { "name": "build", "fraction": 0.35 },
    { "name": "peak",  "fraction": 0.10 },
    { "name": "taper", "fraction": 0.05 }
  ],
  "progression": {
    "long":  { "startKm": "max(longestRecentRunKm + 1, 10)", "peakKm": 30, "stepKm": 1 },
    "quality": { "startKm": 6, "peakKm": 14 }
  },
  "sessions": [
    { "id": "q-base-strides", "phase": "base",  "slot": "quality", "kind": "easy",
      "segments": [ { "type": "easy", "distanceKm": "fill" }, { "type": "strides", "count": 4, "seconds": 20 } ] },
    { "id": "q-base-tempo",   "phase": "base",  "slot": "quality", "kind": "quality",
      "segments": [ { "type": "warmup", "distanceKm": 1.5, "pace": "easy_slow" },
                    { "type": "tempo",  "distanceKm": "progress", "pace": "threshold+5s" },
                    { "type": "cooldown", "distanceKm": 1.5, "pace": "easy_slow" } ] },
    { "id": "l-easy",         "phase": "base",  "slot": "long", "kind": "long",
      "segments": [ { "type": "easy", "distanceKm": "progress", "pace": "easy_slow" } ] },
    { "id": "l-mp-finish",    "phase": "peak",  "slot": "long", "kind": "long",
      "segments": [ { "type": "easy", "distanceKm": "progress-8", "pace": "easy_slow" },
                    { "type": "marathon", "distanceKm": 8, "pace": "goal" } ] }
  ],
  "tests": [ { "week": "fraction:0.55", "kind": "race", "distance_m": 21097, "label": "Half marathon test" } ]
}`;

const CSV_HEADER_LINE = 'week,day,kind,distance_km,segments';

/** The fixed row-level message for an off-grammar CSV `distance_km` cell (REQ-F03-6, AC-F03-12). */
const ROW_DISTANCE_MESSAGE = 'The distance cell must be a positive number or a distance token';

const VALID_CSV = [
  CSV_HEADER_LINE,
  'base,sat,easy,fill,easy',
  'base,sun,long,progress,easy:progress:easy_slow',
].join('\n');

type JsonObject = Record<string, unknown>;

function decodeExample(): JsonObject {
  return JSON.parse(EXAMPLE_JSON) as JsonObject;
}

function exampleHeader(): TemplateHeader {
  const template = decodeExample();
  delete template.sessions;
  return template as unknown as TemplateHeader;
}

function section(parent: JsonObject, key: string): JsonObject {
  return parent[key] as JsonObject;
}

function firstSegment(template: JsonObject): JsonObject {
  const sessions = template.sessions as JsonObject[];
  const segments = sessions[0].segments as JsonObject[];
  return segments[0];
}

function mutatedSource(mutate: (template: JsonObject) => void): string {
  const template = decodeExample();
  mutate(template);
  return JSON.stringify(template);
}

function issueListOf(source: string, options?: ParseTemplateOptions): TemplateIssue[] {
  try {
    parseTemplate(source, options);
  } catch (error: unknown) {
    if (error instanceof TemplateValidationError) {
      return error.issues.map((issue) => ({ path: issue.path, message: issue.message }));
    }
    throw error;
  }
  throw new Error('Expected the source to be rejected');
}

function pathsOf(source: string, options?: ParseTemplateOptions): string[] {
  return issueListOf(source, options).map((issue) => issue.path);
}

function expectRejectedAt(source: string, path: string, options?: ParseTemplateOptions): void {
  expect(pathsOf(source, options)).toContain(path);
}

describe('parseTemplate — the §4.1 example round-trip (AC-F03-1, REQ-F03-1, REQ-F03-7)', () => {
  it('parses the example into a Template equal to the decoded JSON, strings untouched', () => {
    const parsed = parseTemplate(EXAMPLE_JSON);

    expect(parsed).toStrictEqual(decodeExample());
    expect(templateSchema.safeParse(parsed).success).toBe(true);
    // Expression strings and pace tokens stay strings: nothing is evaluated or resolved.
    expect(parsed.progression.long.startKm).toBe('max(longestRecentRunKm + 1, 10)');
    expect(parsed.sessions[1].segments[1].pace).toBe('threshold+5s');
    expect(parsed.sessions[3].segments[1].distanceKm).toBe(8);
  });

  it('is deterministic and returns a fresh object graph on every call', () => {
    const first = parseTemplate(EXAMPLE_JSON);
    const second = parseTemplate(EXAMPLE_JSON);

    expect(first).toStrictEqual(second);
    expect(first).not.toBe(second);
    expect(first.sessions[0]).not.toBe(second.sessions[0]);
    expect(first.sessions[0].segments[0]).not.toBe(second.sessions[0].segments[0]);

    first.sessions[0].kind = 'mutated';
    expect(second.sessions[0].kind).toBe('easy');
    expect(parseTemplate(EXAMPLE_JSON).sessions[0].kind).toBe('easy');
  });

  it('accepts every pace token of the F02 grammar and its offsets', () => {
    for (const token of PLANNER_LIMITS.paceTokens) {
      for (const pace of [token, `${token}+5s`, `${token}-5s`]) {
        const source = mutatedSource((template) => {
          firstSegment(template).pace = pace;
        });
        expect(() => parseTemplate(source)).not.toThrow();
        expect(parseTemplate(source).sessions[0].segments[0].pace).toBe(pace);
      }
    }
  });

  it('accepts every distance token form and a numeric distance', () => {
    for (const distanceKm of ['fill', 'progress', 'progress-1', 'progress-200', 0.5, 42]) {
      const source = mutatedSource((template) => {
        firstSegment(template).distanceKm = distanceKm;
      });
      expect(() => parseTemplate(source)).not.toThrow();
      expect(parseTemplate(source).sessions[0].segments[0].distanceKm).toBe(distanceKm);
    }
  });

  it('accepts the four phase names in any order and any declaration order of sessions', () => {
    const source = mutatedSource((template) => {
      const phases = template.phases as JsonObject[];
      template.phases = [phases[3], phases[1], phases[0], phases[2]];
    });

    expect(parseTemplate(source).phases.map((phase) => phase.name)).toEqual([
      'taper',
      'build',
      'base',
      'peak',
    ]);
  });

  it('accepts an integer test week and the fraction grammar boundaries', () => {
    for (const week of [1, 104, 'fraction:0', 'fraction:1', 'fraction:0.55', 'fraction:0.123456']) {
      const source = mutatedSource((template) => {
        const tests = template.tests as JsonObject[];
        tests[0].week = week;
      });
      expect(() => parseTemplate(source)).not.toThrow();
    }
  });

  it('accepts a taper of weeks.max - 1 and rejects exactly weeks.max', () => {
    // `weeks.max` 16 is the largest plan whose taper bound the shared schema also allows, so the
    // rejection below comes from the semantic rule alone.
    const accepted = mutatedSource((template) => {
      const weeks = section(template, 'weeks');
      weeks.min = 8;
      weeks.ideal = 12;
      weeks.max = 16;
      section(template, 'constraints').taperWeeks = 15;
    });
    expect(() => parseTemplate(accepted)).not.toThrow();

    const rejected = mutatedSource((template) => {
      const weeks = section(template, 'weeks');
      weeks.min = 8;
      weeks.ideal = 12;
      weeks.max = 16;
      section(template, 'constraints').taperWeeks = 16;
    });
    expectRejectedAt(rejected, 'constraints.taperWeeks');
  });

  it('accepts a stepKm of 0 (hold) on both progressions', () => {
    const source = mutatedSource((template) => {
      section(section(template, 'progression'), 'long').stepKm = 0;
      section(section(template, 'progression'), 'quality').stepKm = 0;
    });

    expect(() => parseTemplate(source)).not.toThrow();
  });
});

describe('parseTemplate — document limits (AC-F03-3, REQ-F03-3)', () => {
  it('accepts exactly 262 144 UTF-8 bytes and rejects 262 145 bytes at the root', () => {
    const padding = PLANNER_LIMITS.maxTemplateBytes - EXAMPLE_JSON.length;
    const atLimit = `${EXAMPLE_JSON}${' '.repeat(padding)}`;
    const overLimit = `${atLimit} `;

    expect(() => parseTemplate(atLimit)).not.toThrow();
    expect(issueListOf(overLimit)).toEqual([
      {
        path: '$',
        message: `Template source must not exceed ${PLANNER_LIMITS.maxTemplateBytes} bytes of UTF-8`,
      },
    ]);
  });

  it('rejects a 10 MB source at the root without parsing it', () => {
    const huge = `{${'a'.repeat(10 * 1024 * 1024)}`;

    expect(issueListOf(huge)).toEqual([
      {
        path: '$',
        message: `Template source must not exceed ${PLANNER_LIMITS.maxTemplateBytes} bytes of UTF-8`,
      },
    ]);
  });

  it('measures UTF-8 bytes, not UTF-16 code units', () => {
    // 140 000 characters, 280 000 UTF-8 bytes: over the byte limit but not the character count.
    const multibyte = 'é'.repeat(140_000);

    expect(issueListOf(multibyte)).toEqual([
      {
        path: '$',
        message: `Template source must not exceed ${PLANNER_LIMITS.maxTemplateBytes} bytes of UTF-8`,
      },
    ]);
  });

  it('accepts a 500-character string and rejects 501 characters', () => {
    const accepted = mutatedSource((template) => {
      section(section(template, 'progression'), 'long').startKm = `1${' '.repeat(
        PLANNER_LIMITS.maxStringLength - 1,
      )}`;
    });
    expect(() => parseTemplate(accepted)).not.toThrow();

    const rejected = mutatedSource((template) => {
      section(section(template, 'progression'), 'long').startKm = `1${' '.repeat(
        PLANNER_LIMITS.maxStringLength,
      )}`;
    });
    expectRejectedAt(rejected, 'progression.long.startKm');
  });

  it('rejects a non-string source with one root issue, never a RangeError', () => {
    for (const source of [5, null, undefined, {}, [], true] as unknown[]) {
      const call = (): unknown => parseTemplate(source as string);
      expect(call).toThrow(TemplateValidationError);
      expect(issueListOf(source as string)).toEqual([
        { path: '$', message: 'Template source must be a string' },
      ]);
    }
  });

  it('rejects an unknown format option', () => {
    expectRejectedAt(EXAMPLE_JSON, '$', {
      format: 'yaml' as unknown as TemplateFormat,
    });
  });
});

describe('parseTemplate — control characters (AC-F03-4)', () => {
  it('rejects a control character in any string with the field path and never strips it', () => {
    for (const control of ['\u0000', '\n', '\t', '\u007f']) {
      const source = mutatedSource((template) => {
        template.name = `Marathon${control}2 runs`;
      });
      const issues = issueListOf(source);

      expect(issues.map((issue) => issue.path)).toContain('name');
      expect(issues.some((issue) => issue.message.includes('control character'))).toBe(true);
      expect(() => parseTemplate(source)).toThrow(TemplateValidationError);
    }
  });

  it('rejects a control character in a nested session, segment and test string', () => {
    expectRejectedAt(
      mutatedSource((template) => {
        const sessions = template.sessions as JsonObject[];
        sessions[0].kind = 'easy\u0007';
      }),
      'sessions.0.kind',
    );

    expectRejectedAt(
      mutatedSource((template) => {
        firstSegment(template).type = 'easy\u000b';
      }),
      'sessions.0.segments.0.type',
    );

    expectRejectedAt(
      mutatedSource((template) => {
        const tests = template.tests as JsonObject[];
        tests[0].label = 'Half\u0000 marathon';
      }),
      'tests.0.label',
    );
  });

  it('keeps a clean template byte-faithful (no stripping of visible text)', () => {
    const parsed = parseTemplate(EXAMPLE_JSON);

    expect(parsed.name).toBe('Marathon, 2 runs per week');
    expect(parsed.author).toBe('owner');
    expect(parsed.tests?.[0]?.label).toBe('Half marathon test');
  });
});

describe('parseTemplate — strict schema and unknown fields (AC-F03-2, REQ-F03-4)', () => {
  it('rejects an unknown field at the root', () => {
    const source = mutatedSource((template) => {
      template.extraField = 1;
    });

    expectRejectedAt(source, '$');
    expect(issueListOf(source)[0]?.message).toContain('extraField');
  });

  it('rejects an unknown field in every nested object level', () => {
    const cases: ReadonlyArray<readonly [string, (template: JsonObject) => void]> = [
      ['target', (template) => (section(template, 'target').extra = 1)],
      ['weeks', (template) => (section(template, 'weeks').extra = 1)],
      ['constraints', (template) => (section(template, 'constraints').extra = 1)],
      ['weekPattern', (template) => (section(template, 'weekPattern').extra = 1)],
      ['phases.0', (template) => ((template.phases as JsonObject[])[0].extra = 1)],
      ['progression', (template) => (section(template, 'progression').extra = 1)],
      [
        'progression.long',
        (template) => (section(section(template, 'progression'), 'long').extra = 1),
      ],
      ['sessions.0', (template) => ((template.sessions as JsonObject[])[0].extra = 1)],
      ['sessions.0.segments.0', (template) => (firstSegment(template).extra = 1)],
      ['tests.0', (template) => ((template.tests as JsonObject[])[0].extra = 1)],
    ];

    for (const [path, mutate] of cases) {
      expectRejectedAt(mutatedSource(mutate), path);
    }
  });

  it('rejects a missing required field and a wrong type', () => {
    expectRejectedAt(
      mutatedSource((template) => {
        delete template.runsPerWeek;
      }),
      'runsPerWeek',
    );
    expectRejectedAt(
      mutatedSource((template) => {
        template.runsPerWeek = 'two';
      }),
      'runsPerWeek',
    );
    expectRejectedAt(
      mutatedSource((template) => {
        template.sessions = 'none';
      }),
      'sessions',
    );
  });

  it('rejects a __proto__ or constructor payload without polluting the prototype', () => {
    const protoSource = `{"__proto__": {"polluted": true},${EXAMPLE_JSON.slice(1)}`;
    const constructorSource = `{"constructor": {"polluted": true},${EXAMPLE_JSON.slice(1)}`;

    expectRejectedAt(protoSource, '$');
    expectRejectedAt(constructorSource, '$');

    const probe: JsonObject = {};
    expect(probe.polluted).toBeUndefined();
    expect(Object.keys(Object.prototype).includes('polluted')).toBe(false);
  });

  it('rejects a JSON array, null, number or string root', () => {
    for (const source of ['[]', 'null', '42', '"template"', 'true']) {
      expectRejectedAt(source, '$');
    }
  });

  it('rejects malformed JSON with one fixed issue that never echoes the source', () => {
    const issues = issueListOf('{"id": "x", oops}');

    expect(issues).toEqual([{ path: '$', message: 'Template source is not valid JSON' }]);
  });

  it('rejects an empty string as a JSON source', () => {
    expectRejectedAt('', '$');
  });
});

describe('parseTemplate — grammar-rejected strings (AC-F03-5, AC-F03-6)', () => {
  it('rejects an eval-like string wherever an expression is accepted', () => {
    for (const payload of [
      "eval('1')",
      "Function('return 1')()",
      'max(1); process.exit(1)',
      'constructor',
      '__proto__',
      'globalThis',
      'require("fs")',
    ]) {
      const long = mutatedSource((template) => {
        section(section(template, 'progression'), 'long').startKm = payload;
      });
      const quality = mutatedSource((template) => {
        section(section(template, 'progression'), 'quality').startKm = payload;
      });

      expectRejectedAt(long, 'progression.long.startKm');
      expectRejectedAt(quality, 'progression.quality.startKm');
    }
  });

  it('keeps an HTML-looking payload as data (accepted, never interpreted)', () => {
    const source = mutatedSource((template) => {
      template.name = '<img src=x onerror="alert(1)">';
      template.id = 'template-x';
      const tests = template.tests as JsonObject[];
      tests[0].label = '<script>alert(1)</script>';
    });
    const parsed = parseTemplate(source);

    expect(parsed.name).toBe('<img src=x onerror="alert(1)">');
    expect(parsed.tests?.[0]?.label).toBe('<script>alert(1)</script>');
  });

  it('rejects an unknown, oversized or malformed pace token', () => {
    for (const pace of ['easy', 'threshold+601s', 'threshold+0s', 'threshold+1.5s', 'fast', '']) {
      const source = mutatedSource((template) => {
        firstSegment(template).pace = pace;
      });

      if (pace === '') {
        // An empty pace fails the shared schema's min length instead of the grammar.
        expectRejectedAt(source, 'sessions.0.segments.0.pace');
        continue;
      }
      expectRejectedAt(source, 'sessions.0.segments.0.pace');
    }
  });

  it('rejects an off-grammar distance token', () => {
    for (const distanceKm of ['progress-0', 'progress-201', 'fill-2', 'progress-01', 'miles']) {
      const source = mutatedSource((template) => {
        firstSegment(template).distanceKm = distanceKm;
      });

      expectRejectedAt(source, 'sessions.0.segments.0.distanceKm');
    }
  });
});

describe('parseTemplate — semantic rules (AC-F03-7, REQ-F03-5)', () => {
  it('rejects a session phase that is not declared', () => {
    const source = mutatedSource((template) => {
      const sessions = template.sessions as JsonObject[];
      sessions[0].phase = 'cutback';
    });

    expectRejectedAt(source, 'sessions.0.phase');
  });

  it('rejects a phase name outside base, build, peak and taper', () => {
    const source = mutatedSource((template) => {
      const phases = template.phases as JsonObject[];
      phases[0].name = 'cutback';
    });

    expectRejectedAt(source, 'phases.0.name');
  });

  it('rejects a duplicate phase name', () => {
    const source = mutatedSource((template) => {
      const phases = template.phases as JsonObject[];
      phases[1].name = 'base';
      phases[1].fraction = 0.35;
    });

    expectRejectedAt(source, 'phases.1.name');
  });

  it('rejects phase fractions that sum to 0.99 or 1.01', () => {
    for (const fraction of [0.49, 0.51]) {
      const source = mutatedSource((template) => {
        const phases = template.phases as JsonObject[];
        phases[0].fraction = fraction;
      });

      expectRejectedAt(source, 'phases');
    }
  });

  it('rejects weeks.min > weeks.ideal and weeks.ideal > weeks.max', () => {
    expectRejectedAt(
      mutatedSource((template) => {
        section(template, 'weeks').min = 31;
      }),
      'weeks',
    );
    expectRejectedAt(
      mutatedSource((template) => {
        section(template, 'weeks').max = 29;
      }),
      'weeks',
    );
  });

  it('rejects identical quality and long weekdays', () => {
    const source = mutatedSource((template) => {
      section(template, 'weekPattern').long = 'sat';
    });

    expectRejectedAt(source, 'weekPattern');
  });

  it('rejects an off-grammar test week', () => {
    for (const week of [
      'fraction:1.5',
      'fraction:0.55x',
      'ab12',
      'fraction:',
      'fraction:0.1234567',
    ]) {
      const source = mutatedSource((template) => {
        const tests = template.tests as JsonObject[];
        tests[0].week = week;
      });

      expectRejectedAt(source, 'tests.0.week');
    }
  });

  it('aggregates every issue, sorted by path then message, with no partial Template', () => {
    const source = mutatedSource((template) => {
      template.name = 'Marathon\u0000';
      section(template, 'weeks').min = 31;
      section(template, 'weekPattern').long = 'sat';
      const sessions = template.sessions as JsonObject[];
      sessions[0].phase = 'cutback';
      firstSegment(template).pace = 'bogus';
    });

    const issues = issueListOf(source);

    // Every violated rule is reported, in the deterministic order (path, then message).
    expect(issues.map((issue) => issue.path)).toEqual([
      'name',
      'sessions.0.phase',
      'sessions.0.segments.0.pace',
      'weekPattern',
      'weeks',
    ]);
    for (let index = 1; index < issues.length; index += 1) {
      const earlier = issues[index - 1];
      const later = issues[index];
      expect(
        earlier.path < later.path ||
          (earlier.path === later.path && earlier.message <= later.message),
      ).toBe(true);
    }
    expect(() => parseTemplate(source)).toThrow(TemplateValidationError);
  });

  it('reports 1 000 issues for a heavily broken template, bounded and deterministically', () => {
    const sessions: JsonObject[] = [];
    for (let index = 0; index < 200; index += 1) {
      sessions.push({
        id: `broken-${index}`,
        phase: 'cutback',
        slot: 'quality',
        kind: 'easy',
        segments: [
          { type: 'a', pace: 'bogus-1' },
          { type: 'b', pace: 'bogus-2' },
          { type: 'c', pace: 'bogus-3' },
          { type: 'd', pace: 'bogus-4' },
        ],
      });
    }
    const source = mutatedSource((template) => {
      template.sessions = sessions;
    });

    const issues = issueListOf(source);

    expect(issues).toHaveLength(1000);
    expect(issueListOf(source)).toStrictEqual(issues);
    expect(issues.every((issue) => issue.message.length <= 200)).toBe(true);
  });
});

describe('parseTemplate — CSV session table (AC-F03-8, REQ-F03-6)', () => {
  function expectedCsvSessions(): JsonObject[] {
    return [
      {
        id: 'csv-1',
        phase: 'base',
        slot: 'quality',
        kind: 'easy',
        segments: [{ type: 'easy', distanceKm: 'fill' }],
      },
      {
        id: 'csv-2',
        phase: 'base',
        slot: 'long',
        kind: 'long',
        segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
      },
    ];
  }

  it('converts a valid CSV plus header into the same Template structure', () => {
    const parsed = parseTemplate(VALID_CSV, { format: 'csv', header: exampleHeader() });

    expect(parsed.sessions).toStrictEqual(expectedCsvSessions());
    expect(parsed).toStrictEqual({ ...exampleHeader(), sessions: expectedCsvSessions() });
    expect(templateSchema.safeParse(parsed).success).toBe(true);
  });

  it('accepts every phase name and both contracted weekdays', () => {
    const csv = [
      CSV_HEADER_LINE,
      'base,sat,easy,8,easy',
      'build,sun,long,progress,easy::easy_slow',
      'peak,sat,quality,10,warmup:1.5:easy_slow;tempo:progress:threshold+5s',
      'taper,sun,long,6,easy',
    ].join('\n');
    const parsed = parseTemplate(csv, { format: 'csv', header: exampleHeader() });

    expect(parsed.sessions.map((session) => session.phase)).toEqual([
      'base',
      'build',
      'peak',
      'taper',
    ]);
    expect(parsed.sessions.map((session) => session.slot)).toEqual([
      'quality',
      'long',
      'quality',
      'long',
    ]);
    expect(parsed.sessions.map((session) => session.id)).toEqual([
      'csv-1',
      'csv-2',
      'csv-3',
      'csv-4',
    ]);
    // The row distance fills the first segment only when that segment declares none.
    expect(parsed.sessions[0].segments[0].distanceKm).toBe(8);
    expect(parsed.sessions[2].segments[0].distanceKm).toBe(1.5);
    expect(parsed.sessions[2].segments).toHaveLength(2);
  });

  it('requires a header for the csv format', () => {
    expectRejectedAt(VALID_CSV, 'header', { format: 'csv' });
    expectRejectedAt(VALID_CSV, 'header', {
      format: 'csv',
      header: null as unknown as TemplateHeader,
    });
    expectRejectedAt(VALID_CSV, 'header', {
      format: 'csv',
      header: { id: 'x' } as unknown as TemplateHeader,
    });
  });

  it('rejects a header that carries its own session table', () => {
    const header = { ...exampleHeader(), sessions: [] } as unknown as TemplateHeader;

    expect(issueListOf(VALID_CSV, { format: 'csv', header })).toEqual([
      { path: 'header', message: 'The CSV header must not carry its own sessions' },
    ]);
  });

  it('rejects a wrong header row, a byte-order mark and an empty table', () => {
    expectRejectedAt(
      ['week,day,kind,distance,segments', 'base,sat,easy,fill,easy'].join('\n'),
      'header',
      { format: 'csv', header: exampleHeader() },
    );
    expectRejectedAt(
      ['week,kind,day,distance_km,segments', 'base,easy,sat,fill,easy'].join('\n'),
      'header',
      { format: 'csv', header: exampleHeader() },
    );
    expectRejectedAt(`\uFEFF${VALID_CSV}`, 'header', {
      format: 'csv',
      header: exampleHeader(),
    });
    expectRejectedAt('   ', 'header', { format: 'csv', header: exampleHeader() });
  });

  it('rejects a wrong cell count with a row path', () => {
    const csv = [CSV_HEADER_LINE, 'base,sat,easy,fill'].join('\n');

    expectRejectedAt(csv, 'row 1', { format: 'csv', header: exampleHeader() });
  });

  it('rejects an unknown day, an unknown phase, an empty kind and a bad pace with a row path', () => {
    const header = exampleHeader();

    expectRejectedAt([CSV_HEADER_LINE, 'base,mon,easy,fill,easy'].join('\n'), 'row 1', {
      format: 'csv',
      header,
    });
    expectRejectedAt([CSV_HEADER_LINE, 'cutback,sat,easy,fill,easy'].join('\n'), 'row 1', {
      format: 'csv',
      header,
    });
    expectRejectedAt([CSV_HEADER_LINE, 'base,sat,,fill,easy'].join('\n'), 'row 1', {
      format: 'csv',
      header,
    });
    expectRejectedAt([CSV_HEADER_LINE, 'base,sat,easy,fill,easy::bogus'].join('\n'), 'row 1', {
      format: 'csv',
      header,
    });
    expectRejectedAt([CSV_HEADER_LINE, 'base,sat,easy,fill,easy;;easy'].join('\n'), 'row 1', {
      format: 'csv',
      header,
    });
  });

  it('aggregates row issues across the table', () => {
    const csv = [
      CSV_HEADER_LINE,
      'base,mon,easy,fill,easy',
      'base,sat,easy,fill,easy',
      'cutback,sun,long,fill,easy',
    ].join('\n');
    const issues = issueListOf(csv, { format: 'csv', header: exampleHeader() });

    expect(issues.map((issue) => issue.path)).toEqual(['row 1', 'row 3']);
  });

  it('rejects an empty table (zero sessions) through the shared schema', () => {
    const csv = `${CSV_HEADER_LINE}\n`;

    expectRejectedAt(csv, 'sessions', { format: 'csv', header: exampleHeader() });
  });

  it('rejects an off-grammar distance cell at the row path, before it can be used', () => {
    // Relocated from `sessions.0.segments.0.distanceKm` (rework 1, R-01): the cell is now a row
    // grammar check, so the issue lands on the row path before the value is ever used.
    const csv = [CSV_HEADER_LINE, 'base,sat,easy,miles,easy'].join('\n');

    expect(issueListOf(csv, { format: 'csv', header: exampleHeader() })).toEqual([
      { path: 'row 1', message: ROW_DISTANCE_MESSAGE },
    ]);
  });

  it('rejects an off-grammar distance cell even when the first segment declares its own distance', () => {
    for (const cell of ['miles', 'progress-0', 'progress-201', 'fill-2', '0', '0.0', '-2']) {
      const csv = [CSV_HEADER_LINE, `base,sat,easy,${cell},easy:fill`].join('\n');

      expect(pathsOf(csv, { format: 'csv', header: exampleHeader() })).toEqual(['row 1']);
    }
  });

  it('rejects a control character in a distance cell and never strips it', () => {
    for (const cell of ['fi\u0000ll', 'fill\u007f', '\u0007progress']) {
      const csv = [CSV_HEADER_LINE, `base,sat,easy,${cell},easy:fill`].join('\n');
      const issues = issueListOf(csv, { format: 'csv', header: exampleHeader() });

      expect(issues).toEqual([{ path: 'row 1', message: ROW_DISTANCE_MESSAGE }]);
      // The rejected text never reaches a message (no stripping, no carry-over).
      expect(issues[0]?.message.includes('\u0000')).toBe(false);
      expect(issues[0]?.message.includes(cell)).toBe(false);
    }
  });

  it('rejects an empty distance cell even when the first segment declares its own distance', () => {
    const csv = [CSV_HEADER_LINE, 'base,sat,easy,,easy:fill'].join('\n');

    expect(issueListOf(csv, { format: 'csv', header: exampleHeader() })).toEqual([
      { path: 'row 1', message: ROW_DISTANCE_MESSAGE },
    ]);
  });

  it('accepts a valid distance cell the mapping rule then discards, mapping unchanged', () => {
    for (const cell of ['fill', 'progress', 'progress-1', 'progress-200', '0.5', '42']) {
      const csv = [CSV_HEADER_LINE, `base,sat,easy,${cell},easy:8`].join('\n');
      const parsed = parseTemplate(csv, { format: 'csv', header: exampleHeader() });

      // The explicit `type:<distanceKm>` in the segments cell wins; the valid row cell is unused.
      expect(parsed.sessions[0].segments).toStrictEqual([{ type: 'easy', distanceKm: 8 }]);
    }
  });

  it('keeps the used-cell mapping: the row value fills only an undeclared first segment', () => {
    const csv = [
      CSV_HEADER_LINE,
      'base,sat,easy,8,easy',
      'base,sun,long,progress-1,easy;strides',
    ].join('\n');
    const parsed = parseTemplate(csv, { format: 'csv', header: exampleHeader() });

    expect(parsed.sessions[0].segments).toStrictEqual([{ type: 'easy', distanceKm: 8 }]);
    expect(parsed.sessions[1].segments).toStrictEqual([
      { type: 'easy', distanceKm: 'progress-1' },
      { type: 'strides' },
    ]);
  });

  it('still reports an off-grammar distance inside the segments cell at the segment path', () => {
    const csv = [CSV_HEADER_LINE, 'base,sat,easy,fill,easy:miles'].join('\n');

    expectRejectedAt(csv, 'sessions.0.segments.0.distanceKm', {
      format: 'csv',
      header: exampleHeader(),
    });
  });

  it('rejects a control character carried by a cell', () => {
    const csv = [CSV_HEADER_LINE, 'base,sat,easy\u0007,fill,easy'].join('\n');

    expectRejectedAt(csv, 'sessions.0.kind', { format: 'csv', header: exampleHeader() });
  });

  it('never mutates the supplied header and shares no reference with the result', () => {
    const header = exampleHeader();
    const before = JSON.stringify(header);
    const parsed = parseTemplate(VALID_CSV, { format: 'csv', header });

    expect(JSON.stringify(header)).toBe(before);
    expect(parsed.phases).not.toBe(header.phases);
    expect(parsed.sessions).toHaveLength(2);

    parsed.phases[0].name = 'mutated';
    expect(header.phases[0].name).toBe('base');
  });

  it('ignores the header option for the json format', () => {
    const parsed = parseTemplate(EXAMPLE_JSON, { format: 'json', header: exampleHeader() });

    expect(parsed.sessions).toHaveLength(4);
  });
});

describe('parseTemplate — error contract (AC-F03-9, REQ-F03-2)', () => {
  it('is an Error with the contracted name, a readonly issue list and a bounded message', () => {
    const source = mutatedSource((template) => {
      template.extra = 1;
      section(template, 'weeks').min = 31;
    });
    let caught: unknown;
    try {
      parseTemplate(source);
    } catch (error: unknown) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(Error);
    expect(caught).toBeInstanceOf(TemplateValidationError);
    const failure = caught as TemplateValidationError;

    expect(failure.name).toBe('TemplateValidationError');
    expect(Array.isArray(failure.issues)).toBe(true);
    expect(Object.isFrozen(failure.issues)).toBe(true);
    expect(failure.message).toBe(
      `Template validation failed with ${failure.issues.length} issue${
        failure.issues.length === 1 ? '' : 's'
      }`,
    );
    expect(failure.message.length).toBeLessThanOrEqual(200);
    expect(failure.stack).toBeDefined();
  });

  it('never echoes a long user string in the summary or the issues', () => {
    const payload = `x${'y'.repeat(400)}`;
    const source = mutatedSource((template) => {
      const tests = template.tests as JsonObject[];
      tests[0].label = payload;
    });
    const failure = ((): TemplateValidationError => {
      try {
        parseTemplate(source);
      } catch (error: unknown) {
        return error as TemplateValidationError;
      }
      throw new Error('Expected the source to be rejected');
    })();

    expect(failure.message.includes(payload)).toBe(false);
    for (const issue of failure.issues) {
      expect(issue.message.length).toBeLessThanOrEqual(200);
      expect(issue.message.includes(payload)).toBe(false);
    }
  });

  it('constructs the same error from a hand-built issue list, sorted', () => {
    const failure = new TemplateValidationError([
      { path: 'b', message: 'second' },
      { path: 'a', message: 'third' },
      { path: 'a', message: 'first' },
    ]);

    expect(failure.issues).toEqual([
      { path: 'a', message: 'first' },
      { path: 'a', message: 'third' },
      { path: 'b', message: 'second' },
    ]);
    expect(failure.message).toBe('Template validation failed with 3 issues');
  });
});
