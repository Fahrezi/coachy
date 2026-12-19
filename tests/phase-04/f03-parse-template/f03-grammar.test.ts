/**
 * Phase 04 F03 QA acceptance — AC-F03-6 (pace tokens through the F02 grammar),
 * AC-F03-5 (eval-like strings rejected wherever an expression is accepted) and
 * the `distanceKm` token / expression-grammar arms of REQ-F03-5.
 *
 * Written from the feature card before reading the implementation.
 */
import { describe, expect, it } from 'vitest';

import { parseTemplate } from '../../../packages/planner/src/parse-template';
import {
  asDoc,
  baseDoc,
  issuePaths,
  longProgression,
  qualityProgression,
  segment,
  session,
} from './helpers';

const PACE_TOKENS = [
  'easy_slow',
  'easy_fast',
  'threshold',
  'interval',
  'rep',
  'marathon',
  'goal',
  'current_race',
] as const;

const PACE_PATH = 'sessions.1.segments.1.pace';
const DISTANCE_PATH = 'sessions.1.segments.1.distanceKm';
const LONG_START_PATH = 'progression.long.startKm';

/** Parse the example with one pace token in the tempo segment. */
function withPace(pace: string): () => unknown {
  return () => {
    const doc = baseDoc();
    segment(doc, 1, 1).pace = pace;
    return parseTemplate(JSON.stringify(doc));
  };
}

/** Parse the example with one `distanceKm` value in the tempo segment. */
function withDistance(distanceKm: unknown): () => unknown {
  return () => {
    const doc = baseDoc();
    segment(doc, 1, 1).distanceKm = distanceKm;
    return parseTemplate(JSON.stringify(doc));
  };
}

/** Parse the example with one `progression.long.startKm` value. */
function withLongStart(startKm: unknown): () => unknown {
  return () => {
    const doc = baseDoc();
    longProgression(doc).startKm = startKm;
    return parseTemplate(JSON.stringify(doc));
  };
}

describe('AC-F03-6 — the eight pace tokens and their valid offsets are accepted', () => {
  it.each(PACE_TOKENS)('accepts the bare token %s', (token) => {
    expect(withPace(token)).not.toThrow();
  });

  it.each(PACE_TOKENS)('accepts %s with every valid offset form', (token) => {
    for (const offset of ['+1s', '+5s', '-5s', '+600s', '-600s']) {
      expect(withPace(`${token}${offset}`), `${token}${offset}`).not.toThrow();
    }
  });

  it('keeps the pace token verbatim in the parsed Template', () => {
    const doc = baseDoc();
    segment(doc, 1, 1).pace = 'threshold+5s';
    expect(
      (
        asDoc(parseTemplate(JSON.stringify(doc))).sessions as Array<{
          segments: Array<Record<string, unknown>>;
        }>
      )[1].segments[1].pace,
    ).toBe('threshold+5s');
  });
});

describe('AC-F03-6 — pace tokens outside the grammar are issues', () => {
  const BAD = ['+601s', '+0s', '-0s', '+1.5s', '+s', '+1m', 'easy', 'EASY_SLOW', ''];

  it.each(BAD.map((value) => [`tempo${value}`, value] as const))(
    'rejects the pace value %s at the segment path',
    (_label, value) => {
      const paths = issuePaths(withPace(value));
      expect(paths).toContain(PACE_PATH);
    },
  );

  it('rejects an offset-only token and a double offset', () => {
    for (const value of ['+5s', 'threshold+1s+1s', 'threshold 5s', ' threshold']) {
      expect(issuePaths(withPace(value)), value).toContain(PACE_PATH);
    }
  });
});

describe('AC-F03-7 / REQ-F03-5 — distanceKm tokens', () => {
  it.each(['fill', 'progress', 'progress-1', 'progress-200'])('accepts the token %s', (token) => {
    expect(withDistance(token)).not.toThrow();
  });

  it.each([1, 1.5, 200, 0.4])('accepts the numeric distance %s', (distance) => {
    expect(withDistance(distance)).not.toThrow();
  });

  it.each(['progress-0', 'progress-201', 'fill-2', 'progress-', 'miles', '', 'progress-1.5'])(
    'rejects the token %s at the segment path',
    (token) => {
      expect(issuePaths(withDistance(token))).toContain(DISTANCE_PATH);
    },
  );

  it.each([0, -1, 201])('rejects the numeric distance %s', (distance) => {
    const error = issuePaths(withDistance(distance));
    expect(error.length).toBeGreaterThan(0);
  });
});

describe('AC-F03-5 — eval-like strings are rejected wherever an expression is accepted', () => {
  const HOSTILE = [
    "eval('1')",
    'eval("1")',
    'Function("return 1")()',
    'max(1); process.exit(1)',
    'constructor',
    '__proto__',
    'prototype',
    'globalThis',
    'process.exit(1)',
    'require("fs")',
    'import("fs")',
  ];

  it.each(HOSTILE)('rejects %s in progression.long.startKm', (payload) => {
    expect(issuePaths(() => withLongStart(payload)())).toContain(LONG_START_PATH);
  });

  it.each(HOSTILE)('rejects %s in progression.quality.startKm', (payload) => {
    const doc = baseDoc();
    qualityProgression(doc).startKm = payload;
    expect(issuePaths(() => parseTemplate(JSON.stringify(doc)))).toContain(
      'progression.quality.startKm',
    );
  });

  it('never executes a payload: a rejected template leaves no side effect', () => {
    const marker = `qa-marker-${String(7 * 7)}`;
    const doc = baseDoc();
    longProgression(doc).startKm = `eval('globalThis.${marker} = 1')`;
    expect(() => parseTemplate(JSON.stringify(doc))).toThrow();
    expect((globalThis as unknown as Record<string, unknown>)[marker]).toBeUndefined();
  });

  it('keeps an HTML/script payload in a text field as data (never interpreted)', () => {
    const payload = '<img src=x onerror="alert(1)">';
    const doc = baseDoc();
    session(doc).kind = payload;
    doc.author = '<script>alert(1)</script>';

    let result: unknown;
    try {
      result = parseTemplate(JSON.stringify(doc));
    } catch {
      // Rejection is an acceptable outcome for untrusted text; interpretation
      // is not.
      return;
    }
    const parsed = asDoc(result);
    expect(asDoc(session(asDoc(parsed))).kind).toBe(payload);
    expect(parsed.author).toBe('<script>alert(1)</script>');
  });
});

describe('REQ-F03-5 — the named-function expression grammar is enforced', () => {
  it.each([
    'max(longestRecentRunKm + 1, 10)',
    'min(10, 5)',
    'round(2.5)',
    '1 + 2 * 3',
    '(1 + 2) * 3',
    'avgWeeklyKm4w / 4',
  ])('accepts the expression %s', (expression) => {
    expect(withLongStart(expression)).not.toThrow();
  });

  it.each([
    'max()',
    'max(1)',
    'round(1, 2)',
    'max(1,)',
    '1e3',
    '0x10',
    '10 % 3',
    'a.b',
    '`1`',
    '1 2',
    '1 ;',
    '(1',
    '',
  ])('rejects the expression %s at the expression path', (expression) => {
    expect(issuePaths(() => withLongStart(expression)())).toContain(LONG_START_PATH);
  });

  it('accepts a numeric startKm as is and stepKm 0 as "hold"', () => {
    const doc = baseDoc();
    longProgression(doc).startKm = 8;
    longProgression(doc).stepKm = 0;
    qualityProgression(doc).stepKm = 0;
    const result = asDoc(parseTemplate(JSON.stringify(doc)));
    expect(asDoc(result.progression).long).toMatchObject({ startKm: 8, stepKm: 0 });
    expect(asDoc(result.progression).quality).toMatchObject({ stepKm: 0 });
  });

  it('rejects a negative stepKm through the schema', () => {
    const doc = baseDoc();
    longProgression(doc).stepKm = -1;
    expect(issuePaths(() => parseTemplate(JSON.stringify(doc)))).toContain(
      'progression.long.stepKm',
    );

    const quality = baseDoc();
    qualityProgression(quality).stepKm = -0.5;
    expect(issuePaths(() => parseTemplate(JSON.stringify(quality)))).toContain(
      'progression.quality.stepKm',
    );
  });
});
