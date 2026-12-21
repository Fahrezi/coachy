/**
 * Phase 04 F03 QA acceptance — AC-F03-8 (the CSV path of REQ-F03-6).
 *
 * Written from the feature card before reading the implementation: a header is
 * required, the first non-empty line is exactly
 * `week,day,kind,distance_km,segments`, every later line is one five-cell
 * session row with ids `csv-<n>`, and the assembled document goes through the
 * same schema + semantic pipeline as JSON.
 */
import { describe, expect, it } from 'vitest';

import { templateSchema } from '../../../packages/shared/src/domain/template';
import { parseTemplate } from '../../../packages/planner/src/parse-template';
import type { TemplateHeader } from '../../../packages/planner/src/parse-template';
import {
  CSV_HEADER,
  baseDoc,
  csvSource,
  exampleHeader,
  expectValidationError,
  issuePaths,
} from './helpers';

const HEADER = exampleHeader();

function parseCsv(rows: readonly string[], header?: TemplateHeader): () => unknown {
  return () => parseTemplate(csvSource(rows), { format: 'csv', header: header ?? HEADER });
}

function csvIssuePaths(rows: readonly string[]): string[] {
  return issuePaths(parseCsv(rows));
}

describe('AC-F03-8 — a valid CSV table + header converts to the same Template', () => {
  it('produces the contracted sessions with phase, slot, kind, segments and ids', () => {
    const result = parseTemplate(
      csvSource([
        'base,sat,quality,fill,easy:fill;strides',
        'peak,sun,long,8,marathon:10:goal;easy:5:easy_slow',
      ]),
      { format: 'csv', header: HEADER },
    );

    expect(result.sessions).toStrictEqual([
      {
        id: 'csv-1',
        phase: 'base',
        slot: 'quality',
        kind: 'quality',
        segments: [{ type: 'easy', distanceKm: 'fill' }, { type: 'strides' }],
      },
      {
        id: 'csv-2',
        phase: 'peak',
        slot: 'long',
        kind: 'long',
        segments: [
          { type: 'marathon', distanceKm: 10, pace: 'goal' },
          { type: 'easy', distanceKm: 5, pace: 'easy_slow' },
        ],
      },
    ]);
    expect(result.weekPattern).toStrictEqual(HEADER.weekPattern);
    expect(result.id).toBe(HEADER.id);
    expect(result.schemaVersion).toBe(1);
  });

  it('the assembled template satisfies the shared schema', () => {
    const parsed = templateSchema.safeParse(
      parseTemplate(csvSource(['base,sat,quality,fill,easy:fill']), {
        format: 'csv',
        header: HEADER,
      }),
    );
    if (!parsed.success) throw new Error(JSON.stringify(parsed.error.issues));
    expect(parsed.success).toBe(true);
  });

  it('produces session ids of the form csv-<rowNumber>, unique and <= 100 chars', () => {
    const rows = Array.from({ length: 3 }, () => 'base,sat,quality,fill,easy:fill');
    const result = parseTemplate(csvSource(rows), { format: 'csv', header: HEADER });
    expect(result.sessions.map((session) => session.id)).toEqual(['csv-1', 'csv-2', 'csv-3']);
    for (const session of result.sessions) expect(session.id.length).toBeLessThanOrEqual(100);
  });

  it('accepts a CRLF table and skips empty lines', () => {
    const source = `${CSV_HEADER}\r\n\r\nbase,sat,quality,fill,easy:fill\r\n\r\n`;
    const result = parseTemplate(source, { format: 'csv', header: HEADER });
    expect(result.sessions).toHaveLength(1);
    expect(result.sessions[0].id).toBe('csv-1');
  });

  it('maps the row distance_km into the first segment when that item declares none', () => {
    // Documented dev assumption (card-silent): the row distance fills the first
    // segment; an explicit `type:<distanceKm>` in the segments cell wins.
    const result = parseTemplate(csvSource(['base,sat,quality,progress,easy;strides']), {
      format: 'csv',
      header: HEADER,
    });
    expect(result.sessions[0].segments[0]).toStrictEqual({
      type: 'easy',
      distanceKm: 'progress',
    });
    expect(result.sessions[0].segments[1]).toStrictEqual({ type: 'strides' });
  });

  it('is deterministic for the same table', () => {
    const rows = ['base,sat,quality,fill,easy:fill', 'peak,sun,long,8,marathon:10:goal'];
    expect(parseCsv(rows)()).toStrictEqual(parseCsv(rows)());
  });
});

describe('AC-F03-8 — header contract', () => {
  it('requires a header for format csv', () => {
    const error = expectValidationError(() =>
      parseTemplate(csvSource(['base,sat,quality,fill,easy:fill']), { format: 'csv' }),
    );
    expect([...error.issues].map((issue) => issue.path)).toContain('header');
  });

  it('rejects a null or structurally invalid header', () => {
    for (const header of [null, {}, { id: 'x' }]) {
      const error = expectValidationError(() =>
        parseTemplate(csvSource(['base,sat,quality,fill,easy:fill']), {
          format: 'csv',
          header: header as unknown as TemplateHeader,
        }),
      );
      expect([...error.issues].map((issue) => issue.path)).toContain('header');
    }
  });

  it('rejects a header that carries its own sessions array', () => {
    const header = { ...baseDoc() } as unknown as TemplateHeader;
    const error = expectValidationError(() =>
      parseTemplate(csvSource(['base,sat,quality,fill,easy:fill']), { format: 'csv', header }),
    );
    expect([...error.issues].map((issue) => issue.path)).toContain('header');
  });

  it('never mutates the supplied header', () => {
    const header = exampleHeader();
    const before = JSON.stringify(header);
    const result = parseTemplate(csvSource(['base,sat,quality,fill,easy:fill']), {
      format: 'csv',
      header,
    });
    expect(JSON.stringify(header)).toBe(before);
    // No shared references with the result either.
    expect(result.weekPattern.strength).not.toBe(header.weekPattern.strength);
    result.weekPattern.strength.push('fri');
    expect(JSON.stringify(header)).toBe(before);
  });
});

describe('AC-F03-8 — table and cell grammar', () => {
  it.each([
    ['swapped columns', 'week,day,kind,segments,distance_km'],
    ['an extra column', `${CSV_HEADER},notes`],
    ['a missing column', 'week,day,kind,distance_km'],
    ['a different case', 'Week,Day,Kind,Distance_km,Segments'],
    ['a byte-order mark', `\uFEFF${CSV_HEADER}`],
  ])('rejects a header row with %s', (_label, headerLine) => {
    const source = csvSource(['base,sat,quality,fill,easy:fill'], headerLine);
    const error = expectValidationError(() =>
      parseTemplate(source, { format: 'csv', header: HEADER }),
    );
    const paths = [...error.issues].map((issue) => issue.path);
    expect(
      paths.some((path) => path === 'header' || /^row 1$/.test(path)),
      paths.join(','),
    ).toBe(true);
  });

  it('rejects a table with zero rows (sessions min 1)', () => {
    const paths = csvIssuePaths([]);
    expect(paths.some((path) => path === 'sessions' || path.startsWith('sessions.'))).toBe(true);
  });

  const ROW_ERRORS: ReadonlyArray<readonly [string, string, RegExp]> = [
    ['a four-cell row', 'base,sat,quality,fill', /^row 1$/],
    ['a six-cell row', 'base,sat,quality,fill,easy:fill,extra', /^row 1$/],
    ['an unknown day', 'base,mon,quality,fill,easy:fill', /^row 1$/],
    ['an unknown phase', 'speed,sat,quality,fill,easy:fill', /^row 1$/],
    ['an empty kind', 'base,sat,,fill,easy:fill', /^row 1$/],
    ['a bad pace in the segments cell', 'base,sat,quality,fill,easy:fill:easy', /^row 1$/],
    ['an empty segment item', 'base,sat,quality,fill,easy:fill;;strides', /^row 1$/],
    ['an off-grammar distance cell', 'base,sat,quality,miles,easy', /^(row 1|sessions\.0.*)$/],
  ];

  it.each(ROW_ERRORS)('rejects a row with %s', (_label, row, expectedPath) => {
    const paths = csvIssuePaths([row]);
    expect(
      paths.some((path) => expectedPath.test(path)),
      paths.join(','),
    ).toBe(true);
  });

  it('[D-04-F03-1] rejects an off-grammar distance cell even when the first segment declares its own distance (REQ-F03-6)', () => {
    // The card's cell grammar is unconditional: `distance_km` = a number or a
    // distance token. When the first segment carries its own `distanceKm` the
    // cell value is dropped without validation, so `miles` (and a control
    // character) is silently accepted.
    const paths = csvIssuePaths(['base,sat,quality,miles,easy:fill']);
    expect(
      paths.some((path) => /^(row 1|sessions\.0.*)$/.test(path)),
      paths.join(','),
    ).toBe(true);
  });

  it('rejects both bad rows of a table and reports them at row 1 and row 3', () => {
    const paths = csvIssuePaths([
      'base,sat,quality,fill,easy:fill:easy',
      'base,sat,quality,fill,easy:fill',
      'base,mon,quality,fill,easy:fill',
    ]);
    expect(paths).toContain('row 1');
    expect(paths).toContain('row 3');
  });

  it('rejects a control character carried by a cell at the decoded field path', () => {
    const paths = csvIssuePaths(['base,sat,qua\u0000lity,fill,easy:fill']);
    expect(paths).toContain('sessions.0.kind');
  });

  it('rejects an empty table body and a whitespace-only line set', () => {
    const paths = issuePaths(() =>
      parseTemplate(`${CSV_HEADER}\n   \n\n`, { format: 'csv', header: HEADER }),
    );
    expect(paths.some((path) => path === 'sessions' || path.startsWith('sessions.'))).toBe(true);
  });
});
