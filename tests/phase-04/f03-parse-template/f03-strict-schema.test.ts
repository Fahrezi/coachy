/**
 * Phase 04 F03 QA acceptance — AC-F03-2 (unknown fields rejected at every
 * level), plus the card's invalid-input matrix: missing field, wrong type,
 * `__proto__`/`constructor` payloads, non-object roots and malformed JSON.
 *
 * Written from the feature card before reading the implementation.
 */
import { describe, expect, it } from 'vitest';

import { parseTemplate } from '../../../packages/planner/src/parse-template';
import {
  asDoc,
  asList,
  baseDoc,
  expectValidationError,
  issuePaths,
  longProgression,
  phase,
  progression,
  segment,
  session,
  target,
  tests,
  weekPattern,
  weeks,
} from './helpers';

type Mutator = (doc: ReturnType<typeof baseDoc>) => void;

const UNKNOWN_FIELDS: ReadonlyArray<readonly [string, string, Mutator]> = [
  ['root', '$', (doc) => (doc.unexpected = 1)],
  ['target', 'target', (doc) => (target(doc).unexpected = 1)],
  ['weeks', 'weeks', (doc) => (weeks(doc).unexpected = 1)],
  [
    'constraints',
    'constraints',
    (doc) => (doc.constraints = { ...asDoc(doc.constraints), unexpected: 1 }),
  ],
  ['weekPattern', 'weekPattern', (doc) => (weekPattern(doc).unexpected = 'mon')],
  ['a phase', 'phases.0', (doc) => (phase(doc).unexpected = 1)],
  ['progression', 'progression', (doc) => (progression(doc).unexpected = 1)],
  ['progression.long', 'progression.long', (doc) => (longProgression(doc).unexpected = 1)],
  ['a session', 'sessions.0', (doc) => (session(doc).unexpected = 1)],
  ['a segment', 'sessions.0.segments.0', (doc) => (segment(doc).unexpected = 1)],
  ['a test', 'tests.0', (doc) => (tests(doc)[0].unexpected = 1)],
];

describe('AC-F03-2 — an unknown field at any level is rejected with the parent path', () => {
  it.each(UNKNOWN_FIELDS)('an unknown field in %s is an issue at %s', (_label, path, mutate) => {
    const doc = baseDoc();
    mutate(doc);
    const paths = issuePaths(() => parseTemplate(JSON.stringify(doc)));
    expect(paths).toContain(path);
  });

  it('does not silently drop the unknown field from an otherwise valid document', () => {
    const doc = baseDoc();
    doc.unexpected = 'dropped?';
    expect(() => parseTemplate(JSON.stringify(doc))).toThrow();
  });
});

describe('AC-F03-2 / invalid input — missing fields and wrong types', () => {
  it('rejects a missing required field with its path', () => {
    const doc = baseDoc();
    delete doc.runsPerWeek;
    expect(issuePaths(() => parseTemplate(JSON.stringify(doc)))).toContain('runsPerWeek');

    const withoutSessions = baseDoc();
    delete withoutSessions.sessions;
    expect(issuePaths(() => parseTemplate(JSON.stringify(withoutSessions)))).toContain('sessions');
  });

  it('rejects a wrong type with its path', () => {
    const stringRuns = baseDoc();
    stringRuns.runsPerWeek = '2';
    expect(issuePaths(() => parseTemplate(JSON.stringify(stringRuns)))).toContain('runsPerWeek');

    const badDistance = baseDoc();
    target(badDistance).distance_m = -4_000;
    expect(issuePaths(() => parseTemplate(JSON.stringify(badDistance)))).toContain(
      'target.distance_m',
    );

    const badPhases = baseDoc();
    badPhases.phases = { base: 0.5 };
    expect(issuePaths(() => parseTemplate(JSON.stringify(badPhases)))).toContain('phases');
  });

  it('rejects an out-of-range value the schema bounds (slot, count, seconds)', () => {
    const badSlot = baseDoc();
    session(badSlot).slot = 'midweek';
    expect(issuePaths(() => parseTemplate(JSON.stringify(badSlot)))).toContain('sessions.0.slot');

    const badCount = baseDoc();
    segment(badCount).count = 0;
    expect(issuePaths(() => parseTemplate(JSON.stringify(badCount)))).toContain(
      'sessions.0.segments.0.count',
    );
  });
});

describe('AC-F03-2 / security — __proto__ and constructor payloads', () => {
  it('rejects a __proto__ key at the root without polluting Object.prototype', () => {
    const source = `{"__proto__":{"polluted":true},${JSON.stringify(baseDoc()).slice(1)}`;
    expect(() => parseTemplate(source)).toThrow();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call({}, 'polluted')).toBe(false);
  });

  it('rejects a constructor key at the root and inside a session', () => {
    const rootPayload = `{"constructor":{"prototype":{"polluted":true}},${JSON.stringify(
      baseDoc(),
    ).slice(1)}`;
    expect(() => parseTemplate(rootPayload)).toThrow();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();

    const doc = baseDoc();
    asList(doc.sessions)[0].constructor = { prototype: { polluted: true } };
    expect(() => parseTemplate(JSON.stringify(doc))).toThrow();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe('AC-F03-2 — non-object roots and malformed JSON', () => {
  const roots: ReadonlyArray<readonly [string, string]> = [
    ['array', '[]'],
    ['null', 'null'],
    ['number', '5'],
    ['string', '"template"'],
    ['boolean', 'true'],
    ['empty string', ''],
    ['whitespace', '   '],
  ];

  it.each(roots)('rejects a %s root with a $-rooted issue', (_label, source) => {
    const error = expectValidationError(() => parseTemplate(source));
    expect([...error.issues].map((issue) => issue.path)).toContain('$');
  });

  it('rejects an empty object root with per-field issues (it is a plain object)', () => {
    const paths = issuePaths(() => parseTemplate('{}'));
    expect(paths.length).toBeGreaterThan(0);
    expect(paths).toContain('schemaVersion');
    expect(paths).toContain('id');
    // No issue is attributed to the (valid) root object itself.
    expect(paths).not.toContain('$');
  });

  it('a malformed document is a TemplateValidationError, never an uncaught SyntaxError', () => {
    const malformed = '{"schemaVersion": 1, "id": "SECRET-MARKER", oops}';
    let caught: unknown;
    try {
      parseTemplate(malformed);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(Error);
    expect(caught instanceof SyntaxError).toBe(false);
    const error = expectValidationError(() => parseTemplate(malformed));
    expect([...error.issues].map((issue) => issue.path)).toContain('$');
    // A fixed message: the document text is never echoed.
    expect(error.message).not.toContain('SECRET-MARKER');
    for (const issue of error.issues) expect(issue.message).not.toContain('SECRET-MARKER');
  });

  it('never returns a partial Template when the document is invalid', () => {
    const doc = baseDoc();
    session(doc).phase = 'nowhere';
    let result: unknown;
    try {
      result = parseTemplate(JSON.stringify(doc));
    } catch (error) {
      expect(error).toBeDefined();
    }
    expect(result).toBeUndefined();
    expect(asDoc(baseDoc()).sessions).toBeDefined();
  });
});
