/**
 * Phase 04 F03 QA acceptance — AC-F03-4 (control characters are rejected, never
 * stripped: the Phase 4 half of `B-02-08`).
 *
 * Written from the feature card before reading the implementation:
 * `U+0000`–`U+001F` and `U+007F` anywhere in a string is an issue at that
 * field's path, and a clean document round-trips byte-faithfully.
 */
import { describe, expect, it } from 'vitest';

import { parseTemplate } from '../../../packages/planner/src/parse-template';
import {
  asDoc,
  asList,
  baseDoc,
  issuePaths,
  longProgression,
  segment,
  session,
  tests,
  qualityProgression,
} from './helpers';

type Mutator = (doc: ReturnType<typeof baseDoc>) => void;

const CASES: ReadonlyArray<readonly [string, string, Mutator]> = [
  ['NUL in name', 'name', (doc) => (doc.name = 'Marathon\u0000two')],
  ['LF in name', 'name', (doc) => (doc.name = 'Marathon\ntwo')],
  ['TAB in name', 'name', (doc) => (doc.name = 'Marathon\ttwo')],
  ['DEL in name', 'name', (doc) => (doc.name = 'Marathon\u007ftwo')],
  ['VT in author', 'author', (doc) => (doc.author = 'owner\u000bname')],
  ['CR in session kind', 'sessions.0.kind', (doc) => (session(doc).kind = 'eas\ry')],
  [
    'NUL in segment type',
    'sessions.0.segments.0.type',
    (doc) => (segment(doc).type = 'eas\u0000y'),
  ],
  [
    'TAB in segment pace token',
    'sessions.1.segments.1.pace',
    (doc) => (segment(doc, 1, 1).pace = 'threshold\t5s'),
  ],
  ['DEL in test label', 'tests.0.label', (doc) => (tests(doc)[0].label = 'Half\u007fmarathon')],
  [
    'LF in expression string',
    'progression.long.startKm',
    (doc) => (longProgression(doc).startKm = 'max(\n10, 5)'),
  ],
  ['TAB in phase name', 'phases.0.name', (doc) => (asList(doc.phases)[0].name = 'ba\ttse')],
];

describe('AC-F03-4 — control characters are rejected with the field path', () => {
  it.each(CASES)('%s is an issue at %s', (_label, path, mutate) => {
    const doc = baseDoc();
    mutate(doc);
    const paths = issuePaths(() => parseTemplate(JSON.stringify(doc)));
    expect(paths).toContain(path);
  });

  it('rejects a control character in a nested string that would otherwise be valid', () => {
    // `progress-8` is a valid distance token; `progress-8\u0001` is not, and the
    // rejection must not repair it into the valid token.
    const doc = baseDoc();
    segment(doc, 3, 0).distanceKm = 'progress-8\u0001';
    expect(issuePaths(() => parseTemplate(JSON.stringify(doc)))).toContain(
      'sessions.3.segments.0.distanceKm',
    );
  });
});

describe('AC-F03-4 — nothing is stripped: a clean document is byte-faithful', () => {
  it('keeps every clean string exactly as uploaded', () => {
    const doc = baseDoc();
    doc.name = 'Marathon, 2 runs per week — ümläut ✓';
    const result = asDoc(parseTemplate(JSON.stringify(doc)));
    expect(result.name).toBe('Marathon, 2 runs per week — ümläut ✓');
  });

  it('rejects rather than strips: no issue path is repaired into a Template', () => {
    const doc = baseDoc();
    doc.name = 'Marathon\u0000two';
    expect(() => parseTemplate(JSON.stringify(doc))).toThrow();
    // The clean document still parses, so the rejection was about the string,
    // not about the fixture.
    expect(asDoc(parseTemplate(JSON.stringify(baseDoc()))).name).toBe('Marathon, 2 runs per week');
  });

  it('rejects a control character in the quality progression expression', () => {
    const doc = baseDoc();
    qualityProgression(doc).startKm = '6\u0007';
    expect(issuePaths(() => parseTemplate(JSON.stringify(doc)))).toContain(
      'progression.quality.startKm',
    );
  });
});
