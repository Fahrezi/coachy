/**
 * Phase 04 F03 QA acceptance — AC-F03-12 (added at the F03 gate, rework 1, `D-04-F03-1`).
 *
 * Written from the updated feature card (§REQ-F03-3, §REQ-F03-6, §AC-F03-12) **before** re-reading
 * `packages/planner/src/parse-template.ts`; the module was inspected afterwards only for the
 * coverage-gap review. The card's rule is unconditional:
 *
 *   the CSV `distance_km` cell is validated on EVERY row, before the value is used or discarded —
 *   an off-grammar token, a control character and an empty cell are each an issue at `row <n>` and
 *   are never silently dropped, INCLUDING when the first segment item declares its own
 *   `distanceKm`; a valid cell fills `segments[0].distanceKm` only when that item declares none,
 *   and a valid-but-unused cell is discarded with no issue.
 *
 * The round-0 defect case (`miles` with `easy:fill`) stays in `f03-csv.test.ts` › `[D-04-F03-1]`
 * untouched; this file widens the matrix around it (leading/middle/trailing control characters,
 * the token boundaries, empty/whitespace/negative/zero/overflow cells, the valid-unused control)
 * and carries the fail-order bite control.
 *
 * Deterministic: fixed fixtures, no clock, no randomness, no network, no sleeps. Nothing is
 * skipped, focused or expected-fail.
 */
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { csvSource, exampleHeader, readText, PLANNER_SRC } from './helpers';
import { parseTemplate, type TemplateHeader } from '../../../packages/planner/src/parse-template';

const HEADER: TemplateHeader = exampleHeader();

function parseRows(rows: readonly string[]): unknown {
  return parseTemplate(csvSource(rows), { format: 'csv', header: HEADER });
}

/** The issue list of a rejected table, as reported. */
function rowIssues(rows: readonly string[]): readonly { path: string; message: string }[] {
  try {
    parseRows(rows);
  } catch (error) {
    const issuesList = (error as { issues?: readonly { path: string; message: string }[] }).issues;
    if (issuesList !== undefined) return issuesList;
    throw error;
  }
  throw new Error('expected a TemplateValidationError, but nothing was thrown');
}

describe('AC-F03-12 — the CSV distance_km cell is validated unconditionally', () => {
  // The first segment item declares its own distance, so the round-0 code never used the cell:
  // this is exactly the fail-open position the gate named.
  it.each([
    ['an off-grammar token', 'miles'],
    ['progress-0', 'progress-0'],
    ['progress-201', 'progress-201'],
    ['progress-01 (leading zero)', 'progress-01'],
    ['fill-2', 'fill-2'],
    ['a negative decimal', '-2'],
    ['a zero decimal', '0'],
    ['a zero decimal with a fraction', '0.0'],
    ['a bare decimal point', '.0'],
    ['a whitespace-only cell', ' '],
    ['a progress token with no count', 'progress-'],
    ['a case variant', 'FILL'],
    ['an overflowing digit string (Infinity)', '9'.repeat(400)],
  ])('rejects %s on an unused cell position at row 1', (_label, cell) => {
    const reported = rowIssues([`base,sat,quality,${cell},easy:fill`]);

    expect(reported).toHaveLength(1);
    expect(reported[0].path).toBe('row 1');
  });

  it.each([
    ['leading', '\u0000fill'],
    ['middle', 'fi\u0000ll'],
    ['trailing', 'fill\u007f'],
    ['del only', '\u007f'],
    ['vertical tab', 'fill\u000b'],
  ])('rejects a control character at the %s position and never strips it', (_label, cell) => {
    const reported = rowIssues([`base,sat,quality,${cell},easy:fill`]);

    expect(reported).toHaveLength(1);
    expect(reported[0].path).toBe('row 1');
    // Nothing stripped, nothing carried: no issue message echoes the cell or the control char.
    expect(reported[0].message).not.toContain('\u0000');
    expect(reported[0].message).not.toContain('\u007f');
    expect(reported[0].message).not.toContain('fill');
  });

  it('rejects an empty distance cell with and without an explicit item distance', () => {
    for (const row of ['base,sat,quality,,easy:fill', 'base,sat,quality,,easy']) {
      const reported = rowIssues([row]);
      expect(reported, row).toHaveLength(1);
      expect(reported[0].path, row).toBe('row 1');
    }
  });

  it('rejects a broken cell on a later row only, at that row path', () => {
    const reported = rowIssues([
      'base,sat,quality,fill,easy:fill',
      'peak,sun,long,miles,easy:fill',
    ]);

    expect(reported).toHaveLength(1);
    expect(reported[0].path).toBe('row 2');
  });

  it('reports every broken row of a table at its own row path', () => {
    const reported = rowIssues([
      'base,sat,quality,miles,easy:fill',
      'base,sat,quality,fill,easy:fill',
      'peak,sun,long,,easy:fill',
    ]);

    expect([...reported].map((issue) => issue.path)).toEqual(['row 1', 'row 3']);
  });
});

describe('AC-F03-12 — the mapping rule is unchanged', () => {
  it.each([['fill'], ['progress'], ['progress-1'], ['progress-200'], ['0.5'], ['42'], ['0.001']])(
    'accepts the valid cell %s that the mapping then discards, with no issue',
    (cell) => {
      const result = parseRows([`base,sat,quality,${cell},easy:8`]) as {
        sessions: { segments: unknown[] }[];
      };

      // The explicit item distance wins and the unused cell is discarded without an issue.
      expect(result.sessions[0].segments[0]).toStrictEqual({ type: 'easy', distanceKm: 8 });
    },
  );

  it.each([['fill'], ['progress'], ['progress-1'], ['progress-200'], ['0.5'], ['42']])(
    'still applies the valid cell %s to an undeclared first segment',
    (cell) => {
      const result = parseRows([`base,sat,quality,${cell},easy;strides`]) as {
        sessions: { segments: { type: string; distanceKm?: number | string }[] }[];
      };

      const expected = /^\d+(\.\d+)?$/.test(cell) ? Number(cell) : cell;
      expect(result.sessions[0].segments[0]).toStrictEqual({ type: 'easy', distanceKm: expected });
      expect(result.sessions[0].segments[1]).toStrictEqual({ type: 'strides' });
    },
  );

  it('keeps the segments cell own distance grammar at the segment path', () => {
    const reported = rowIssues(['base,sat,quality,fill,easy:miles']);

    expect([...reported].map((issue) => issue.path)).toContain('sessions.0.segments.0.distanceKm');
  });
});

describe('AC-F03-12 bite control — the row cell is validated before the segment build', () => {
  const ROW_CHECK = 'parseRowDistanceCell(distanceCell)';
  const SEGMENT_BUILD = 'buildCsvSegments(segmentsCell';

  /** True when the row cell check appears before the segments build in the module text. */
  function validatesCellBeforeSegments(source: string): boolean {
    const rowCheckAt = source.indexOf(ROW_CHECK);
    const segmentBuildAt = source.indexOf(SEGMENT_BUILD);
    if (rowCheckAt < 0 || segmentBuildAt < 0) return false;
    return rowCheckAt < segmentBuildAt;
  }

  it('the delivered module validates the cell before the segments are built', () => {
    const source = readText(join(PLANNER_SRC, 'parse-template.ts'));

    expect(source).toContain(ROW_CHECK);
    expect(source).toContain(SEGMENT_BUILD);
    expect(validatesCellBeforeSegments(source)).toBe(true);
  });

  it('the fail-order guard bites on a moved or removed check', () => {
    const source = readText(join(PLANNER_SRC, 'parse-template.ts'));
    const rowCheckAt = source.indexOf(ROW_CHECK);

    // Round-0 order (the check only reachable after the segments were built) must fail the guard.
    const movedAfter = `${source.slice(0, rowCheckAt)}${source.slice(rowCheckAt).replace(ROW_CHECK, '')}\n${ROW_CHECK}`;
    expect(movedAfter).not.toBe(source);
    expect(validatesCellBeforeSegments(movedAfter)).toBe(false);

    // A removed check must fail it too.
    expect(validatesCellBeforeSegments(source.replace(ROW_CHECK, 'undefined'))).toBe(false);

    // Sanity: the unmutated source passes, so the control is not vacuous in the other direction.
    expect(validatesCellBeforeSegments(source)).toBe(true);
  });

  it('the same row shape with a valid cell still parses (differential control)', () => {
    // The rejection above is attributable to the cell grammar, not to the row shape: a parser that
    // rejected every row, or every distance cell, would fail this arm.
    const accepted = parseRows(['base,sat,quality,fill,easy:fill']) as {
      sessions: { id: string }[];
    };

    expect(accepted.sessions).toHaveLength(1);
    expect(accepted.sessions[0].id).toBe('csv-1');
  });
});
