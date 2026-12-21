/**
 * Phase 04 F03 QA acceptance — AC-F03-9 / REQ-F03-2 (the error contract).
 *
 * `TemplateValidationError` is an `Error` with `name`, an aggregated readonly
 * `issues` list and a bounded fixed-English message that never echoes user
 * text and carries the issue count.
 *
 * Written from the feature card before reading the implementation.
 */
import { describe, expect, it } from 'vitest';

import {
  TemplateValidationError,
  parseTemplate,
} from '../../../packages/planner/src/parse-template';
import {
  baseDoc,
  expectValidationError,
  issuePaths,
  segment,
  session,
  tests,
  weekPattern,
} from './helpers';

/** A document that fails with at least two issues. */
function brokenSource(): string {
  const doc = baseDoc();
  session(doc).phase = 'nowhere';
  tests(doc)[0].week = 'ab12';
  return JSON.stringify(doc);
}

describe('AC-F03-9 — TemplateValidationError is a well-formed Error', () => {
  it('is an Error and a TemplateValidationError with name, issues and a message', () => {
    const error = expectValidationError(() => parseTemplate(brokenSource()));

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(TemplateValidationError);
    expect(error.name).toBe('TemplateValidationError');
    expect(Array.isArray(error.issues)).toBe(true);
    expect(error.issues.length).toBeGreaterThanOrEqual(2);
    expect(typeof error.message).toBe('string');
    expect(error.message.length).toBeGreaterThan(0);
    expect(typeof error.stack).toBe('string');
  });

  it('reports an issue count in the summary message', () => {
    const error = expectValidationError(() => parseTemplate(brokenSource()));
    expect(error.message).toMatch(new RegExp(`\\b${error.issues.length}\\b`));
  });

  it('keeps issues readonly (frozen, not a live array)', () => {
    const error = expectValidationError(() => parseTemplate(brokenSource()));
    expect(Object.isFrozen(error.issues)).toBe(true);

    const first = error.issues[0];
    expect(() => {
      (error.issues as unknown as unknown[]).push({ path: '$', message: 'injected' });
    }).toThrow();
    expect(error.issues[0]).toStrictEqual(first);
  });

  it('every issue is a { path, message } pair of strings', () => {
    for (const issue of expectValidationError(() => parseTemplate(brokenSource())).issues) {
      expect(Object.keys(issue).sort()).toEqual(['message', 'path']);
      expect(typeof issue.path).toBe('string');
      expect(typeof issue.message).toBe('string');
    }
  });
});

describe('AC-F03-9 — the message never echoes user text', () => {
  it('never echoes a long payload and never emits a message above 200 characters', () => {
    const payload = `PAYLOAD-${'x'.repeat(393)}`; // 401 characters
    expect(payload).toHaveLength(401);

    const doc = baseDoc();
    doc.name = payload;
    const error = expectValidationError(() => parseTemplate(JSON.stringify(doc)));

    expect(error.message).not.toContain(payload);
    expect(error.message).not.toContain('PAYLOAD-');
    expect(error.message.length).toBeLessThanOrEqual(200);
    for (const issue of error.issues) {
      expect(issue.message).not.toContain(payload);
      expect(issue.message.length).toBeLessThanOrEqual(200);
    }
  });

  it('does not echo a hostile document body in any issue message', () => {
    const markers = ['<script>alert(1)</script>', 'SECRET-MARKER-42'];
    const doc = baseDoc();
    doc.name = markers[0];
    doc.id = markers[1];
    session(doc).kind = markers[0];
    const source = JSON.stringify(doc);

    const error = expectValidationError(() =>
      parseTemplate(source.replace('"owner"', '"o"{"a":1}')),
    );
    for (const marker of markers) {
      expect(error.message).not.toContain(marker);
      for (const issue of error.issues) expect(issue.message).not.toContain(marker);
    }
  });
});

describe('AC-F03-9 — non-string sources and the aggregation contract', () => {
  it('rejects a non-string source with a TemplateValidationError, not a RangeError', () => {
    for (const source of [5, null, undefined, {}, [], true]) {
      let caught: unknown;
      try {
        parseTemplate(source as unknown as string);
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(TemplateValidationError);
      expect(caught instanceof RangeError).toBe(false);
    }
  });

  it('aggregates: a five-error document reports all five, sorted', () => {
    // Only post-schema (semantic) violations: REQ-F03-5 runs the semantic
    // rules once the strict schema passes, so a schema failure would
    // short-circuit them by contract.
    const doc = baseDoc();
    session(doc).phase = 'nowhere';
    segment(doc, 1, 1).distanceKm = 'fill-2';
    tests(doc)[0].week = 'ab12';
    weekPattern(doc).long = 'sat';
    doc.phases = [
      { name: 'base', fraction: 0.5 },
      { name: 'build', fraction: 0.25 },
      { name: 'peak', fraction: 0.125 },
      { name: 'taper', fraction: 0.115 },
    ];

    const paths = issuePaths(() => parseTemplate(JSON.stringify(doc)));
    expect(paths).toHaveLength(5);
    expect(paths).toEqual([
      'phases',
      'sessions.0.phase',
      'sessions.1.segments.1.distanceKm',
      'tests.0.week',
      'weekPattern',
    ]);
    expect([...paths].sort()).toEqual(paths);
  });
});
