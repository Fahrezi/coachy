/**
 * Phase 04 F03 QA acceptance — AC-F03-7 (the semantic rules of REQ-F03-5) and
 * the failure-mode coverage: aggregated, deduplicated, deterministically
 * sorted issues and a bounded 1 000-issue document.
 *
 * Written from the feature card before reading the implementation.
 */
import { describe, expect, it } from 'vitest';

import { parseTemplate } from '../../../packages/planner/src/parse-template';
import {
  asList,
  baseDoc,
  constraints,
  expectValidationError,
  isSorted,
  issuePaths,
  issues,
  phase,
  segment,
  session,
  tests,
  weekPattern,
  weeks,
} from './helpers';

const PLANNER_PHASES = ['base', 'build', 'peak', 'taper'];

describe('AC-F03-7 — phase cross-references', () => {
  it('rejects a session phase that is not declared', () => {
    const doc = baseDoc();
    session(doc).phase = 'speed';
    expect(issuePaths(() => parseTemplate(JSON.stringify(doc)))).toContain('sessions.0.phase');
  });

  it('rejects a phase name outside base|build|peak|taper', () => {
    const doc = baseDoc();
    phase(doc, 0).name = 'warmup';
    const paths = issuePaths(() => parseTemplate(JSON.stringify(doc)));
    expect(paths).toContain('phases.0.name');
  });

  it('rejects a duplicate phase name', () => {
    const doc = baseDoc();
    phase(doc, 3).name = 'base';
    const paths = issuePaths(() => parseTemplate(JSON.stringify(doc)));
    expect(
      paths.some((path) => /^phases\.\d+\.name$/.test(path)),
      paths.join(','),
    ).toBe(true);
  });

  it('accepts the four phase names in a different order', () => {
    const doc = baseDoc();
    const fractions = asList(doc.phases).map((entry) => entry.fraction);
    doc.phases = [...PLANNER_PHASES]
      .reverse()
      .map((name, index) => ({ name, fraction: fractions[index] }));
    expect(() => parseTemplate(JSON.stringify(doc))).not.toThrow();
  });
});

describe('AC-F03-7 — fraction sums', () => {
  function withFractions(fractions: readonly number[]): () => unknown {
    return () => {
      const doc = baseDoc();
      doc.phases = PLANNER_PHASES.map((name, index) => ({ name, fraction: fractions[index] }));
      return parseTemplate(JSON.stringify(doc));
    };
  }

  it('rejects a sum of 0.99', () => {
    const paths = issuePaths(withFractions([0.5, 0.25, 0.125, 0.115]));
    expect(paths.some((path) => path === 'phases' || path.startsWith('phases.'))).toBe(true);
  });

  it('rejects a sum of 1.01', () => {
    const paths = issuePaths(withFractions([0.5, 0.25, 0.125, 0.135]));
    expect(paths.some((path) => path === 'phases' || path.startsWith('phases.'))).toBe(true);
  });

  it('accepts a sum inside the 1e-9 tolerance', () => {
    expect(withFractions([0.5, 0.25, 0.125, 0.1250000005])).not.toThrow();
  });

  it('rejects a sum outside the 1e-9 tolerance', () => {
    const paths = issuePaths(withFractions([0.5, 0.25, 0.125, 0.125000002]));
    expect(
      paths.some((path) => path === 'phases' || path.startsWith('phases.')),
      paths.join(','),
    ).toBe(true);
  });
});

describe('AC-F03-7 — weeks, weekPattern and taperWeeks', () => {
  it('rejects weeks.min > weeks.ideal and weeks.ideal > weeks.max', () => {
    const minTooHigh = baseDoc();
    weeks(minTooHigh).min = 35;
    let paths = issuePaths(() => parseTemplate(JSON.stringify(minTooHigh)));
    expect(
      paths.some((path) => /^weeks(\.\w+)?$/.test(path)),
      paths.join(','),
    ).toBe(true);

    const idealTooHigh = baseDoc();
    weeks(idealTooHigh).ideal = 45;
    paths = issuePaths(() => parseTemplate(JSON.stringify(idealTooHigh)));
    expect(
      paths.some((path) => /^weeks(\.\w+)?$/.test(path)),
      paths.join(','),
    ).toBe(true);
  });

  it('rejects weekPattern.quality === weekPattern.long', () => {
    const doc = baseDoc();
    weekPattern(doc).long = weekPattern(doc).quality;
    const paths = issuePaths(() => parseTemplate(JSON.stringify(doc)));
    expect(
      paths.some((path) => /^weekPattern(\.\w+)?$/.test(path)),
      paths.join(','),
    ).toBe(true);
  });

  it('rejects taperWeeks equal to weeks.max and accepts weeks.max - 1', () => {
    // `constraints.taperWeeks` is schema-bounded at 16, so the semantic rule is
    // exercised with `weeks.max` inside the schema's own bounds.
    const atMax = baseDoc();
    atMax.weeks = { min: 10, ideal: 14, max: 16 };
    constraints(atMax).taperWeeks = 16;
    expect(issuePaths(() => parseTemplate(JSON.stringify(atMax)))).toContain(
      'constraints.taperWeeks',
    );

    const belowMax = baseDoc();
    belowMax.weeks = { min: 10, ideal: 14, max: 16 };
    constraints(belowMax).taperWeeks = 15;
    expect(() => parseTemplate(JSON.stringify(belowMax))).not.toThrow();
  });
});

describe('AC-F03-7 — distance tokens and tests[].week', () => {
  it.each(['progress-0', 'progress-201', 'fill-2'])(
    'rejects the distance token %s at the segment path',
    (token) => {
      const doc = baseDoc();
      segment(doc, 1, 1).distanceKm = token;
      expect(issuePaths(() => parseTemplate(JSON.stringify(doc)))).toContain(
        'sessions.1.segments.1.distanceKm',
      );
    },
  );

  function withTestWeek(week: unknown): () => unknown {
    return () => {
      const doc = baseDoc();
      tests(doc)[0].week = week;
      return parseTemplate(JSON.stringify(doc));
    };
  }

  it.each([
    1,
    104,
    'fraction:0',
    'fraction:1',
    'fraction:0.55',
    'fraction:0.123456',
    'fraction:0.0',
  ])('accepts tests[].week = %s', (week) => {
    expect(withTestWeek(week)).not.toThrow();
  });

  it.each([
    'fraction:1.5',
    'fraction:0.55x',
    'ab12',
    'fraction:',
    'fraction:0.1234567',
    'fraction:1.0000001',
    'fraction:-0.1',
    0,
    105,
  ])('rejects tests[].week = %s', (week) => {
    expect(issuePaths(() => withTestWeek(week)())).toContain('tests.0.week');
  });

  it('keeps a valid tests[].week verbatim', () => {
    const doc = baseDoc();
    tests(doc)[0].week = 'fraction:0.55';
    const parsed = parseTemplate(JSON.stringify(doc));
    expect(parsed.tests?.[0].week).toBe('fraction:0.55');
  });
});

describe('AC-F03-7 — issues are aggregated, deduplicated and sorted', () => {
  it('reports every issue of a multi-error document, sorted by path then message', () => {
    // Semantic (post-schema) violations only: REQ-F03-5 runs these once the
    // strict schema passes.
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

    const reported = issues(() => parseTemplate(JSON.stringify(doc)));
    const paths = reported.map((issue) => issue.path);

    expect(paths).toEqual([
      'phases',
      'sessions.0.phase',
      'sessions.1.segments.1.distanceKm',
      'tests.0.week',
      'weekPattern',
    ]);

    expect(isSorted(paths), paths.join(' | ')).toBe(true);
    const pairs = reported.map((issue) => `${issue.path}\u0000${issue.message}`);
    expect(new Set(pairs).size).toBe(pairs.length);
    for (const issue of reported) {
      expect(issue.path.length).toBeGreaterThan(0);
      expect(issue.message.length).toBeGreaterThan(0);
    }
  });

  it('reports the same sorted paths on every call (deterministic)', () => {
    const doc = baseDoc();
    session(doc).phase = 'nowhere';
    tests(doc)[0].week = 'ab12';
    const source = JSON.stringify(doc);

    const first = issuePaths(() => parseTemplate(source));
    const second = issuePaths(() => parseTemplate(source));
    const third = issuePaths(() => parseTemplate(source));
    expect(second).toEqual(first);
    expect(third).toEqual(first);
  });
});

describe('AC-F03-7 / failure modes — a 1 000-issue document stays bounded', () => {
  it('reports all 1 000 issues with bounded messages, sorted and fast', () => {
    const doc = baseDoc();
    doc.sessions = Array.from({ length: 200 }, (_unused, index) => ({
      id: `csv-fuzz-${index}`,
      phase: 'base',
      slot: 'quality',
      kind: 'easy',
      segments: Array.from({ length: 5 }, () => ({
        type: 'easy',
        distanceKm: 'fill',
        pace: 'bogus',
      })),
    }));

    const source = JSON.stringify(doc);
    const started = performance.now();
    const error = expectValidationError(() => parseTemplate(source));
    const elapsed = performance.now() - started;

    const paths = [...error.issues].map((issue) => issue.path);
    expect(paths).toHaveLength(1_000);
    expect(isSorted(paths)).toBe(true);
    for (const issue of error.issues) expect(issue.message.length).toBeLessThanOrEqual(200);
    expect(elapsed).toBeLessThan(5_000);

    // No partial Template escapes and the list is stable.
    const again = issuePaths(() => parseTemplate(source));
    expect(again).toEqual(paths);
  });
});
