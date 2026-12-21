/**
 * Phase 04 F03 QA acceptance — AC-F03-1 (the §4.1 example round-trips) and
 * REQ-F03-7 (fresh object, deterministic, no derived values).
 *
 * Written from the feature card before reading the implementation.
 */
import { describe, expect, it } from 'vitest';

import { templateSchema } from '../../../packages/shared/src/domain/template';
import { parseTemplate } from '../../../packages/planner/src/parse-template';
import { EXAMPLE_JSON, asDoc, baseDoc, exampleHeader } from './helpers';

describe('AC-F03-1 — the §4.1 example template parses to the decoded JSON', () => {
  it('returns a Template strictly equal to the decoded document', () => {
    const result = asDoc(parseTemplate(EXAMPLE_JSON));
    expect(result).toStrictEqual(baseDoc());
  });

  it('satisfies the shared template schema', () => {
    const parsed = templateSchema.safeParse(parseTemplate(EXAMPLE_JSON));
    if (!parsed.success) throw new Error(JSON.stringify(parsed.error.issues));
    expect(parsed.success).toBe(true);
  });

  it('keeps expression strings verbatim and derives nothing', () => {
    const result = asDoc(parseTemplate(EXAMPLE_JSON));

    expect(asDoc(result.progression).long).toStrictEqual({
      startKm: 'max(longestRecentRunKm + 1, 10)',
      peakKm: 30,
      stepKm: 1,
    });

    const documents = baseDoc();
    // Distance tokens, pace tokens and day names stay exactly as uploaded: no
    // pace number, no resolved distance, no derived weekday.
    expect(result.sessions).toStrictEqual(documents.sessions);
    expect(result.weekPattern).toStrictEqual(documents.weekPattern);
    expect(result.phases).toStrictEqual(documents.phases);
    expect(result.tests).toStrictEqual(documents.tests);

    const tokens = (result.sessions as Array<{ segments: Array<Record<string, unknown>> }>)
      .flatMap((session) => session.segments)
      .flatMap((segment) => [segment.distanceKm, segment.pace])
      .filter((value): value is string => typeof value === 'string');
    expect(tokens).toContain('fill');
    expect(tokens).toContain('progress');
    expect(tokens).toContain('progress-8');
    expect(tokens).toContain('threshold+5s');

    // No key is added or dropped at any level.
    expect(Object.keys(result).sort()).toEqual(Object.keys(documents).sort());
  });

  it('is deterministic across calls', () => {
    const first = parseTemplate(EXAMPLE_JSON);
    const second = parseTemplate(EXAMPLE_JSON);
    expect(second).toStrictEqual(first);
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  });

  it('returns a fresh object graph every call (REQ-F03-7)', () => {
    const first = parseTemplate(EXAMPLE_JSON);
    const second = parseTemplate(EXAMPLE_JSON);

    expect(second).not.toBe(first);
    expect(second.sessions).not.toBe(first.sessions);
    expect(second.sessions[0]).not.toBe(first.sessions[0]);
    expect(second.sessions[0].segments[0]).not.toBe(first.sessions[0].segments[0]);
    expect(second.weekPattern.strength).not.toBe(first.weekPattern.strength);

    // Mutating the result never reaches a later parse.
    first.sessions[0].kind = 'mutated-by-test';
    expect(parseTemplate(EXAMPLE_JSON).sessions[0].kind).toBe('easy');
  });

  it('defaults to JSON and ignores a supplied header (REQ-F03-1, REQ-F03-6)', () => {
    const withHeader = parseTemplate(EXAMPLE_JSON, { header: exampleHeader() });
    expect(asDoc(withHeader)).toStrictEqual(baseDoc());

    const explicit = parseTemplate(EXAMPLE_JSON, { format: 'json' });
    expect(asDoc(explicit)).toStrictEqual(baseDoc());
  });
});
