/**
 * Phase 04 F05 QA acceptance — the CSV example
 * (`templates/marathon-2day-v1.csv`).
 *
 * Covers AC-F05-4 (the CSV parses to a `Template` whose session order, kinds and
 * pace tokens match the JSON session list, phase by phase) and REQ-F05-5 (the
 * documented dialect: exact header line, `;`-separated `type[:distanceKm[:pace]]`
 * cells, no comment, no quoting, LF only, the header supplied by the caller).
 * Also exercises the card's invalid-input matrix: a CSV without its header, a row
 * with a bad pace token and a JSON with an added unknown field must each be
 * rejected while the shipped pair stays valid.
 *
 * Written from the feature card before reading the implementation.
 */
import { describe, expect, it } from 'vitest';

import {
  parseTemplate,
  TemplateValidationError,
} from '../../../packages/planner/src/parse-template';
import type { Template, TemplateSession } from '../../../packages/shared/src/domain/template';
import {
  CSV_HEADER_LINE,
  CSV_NAME,
  JSON_NAME,
  TEMPLATES_DIR,
  csvRows,
  csvText,
  hasControlCharacter,
  headerOf,
  jsonText,
  templateCsv,
  templateJson,
} from './helpers';

interface SessionSignature {
  readonly phase: string;
  readonly slot: string;
  readonly kind: string;
  readonly paceTokens: ReadonlyArray<string | null>;
}

function signatureOf(template: Template): SessionSignature[] {
  return template.sessions.map((session) => ({
    phase: session.phase,
    slot: session.slot,
    kind: session.kind,
    paceTokens: session.segments.map((segment) => segment.pace ?? null),
  }));
}

/** The `segments` cell of a CSV row split into `type[:distanceKm[:pace]]` items. */
function segmentItems(row: string[]): string[][] {
  return (row[4] ?? '').split(';').map((item) => item.split(':'));
}

function rejectCsv(text: string): void {
  expect(() => parseTemplate(text, { format: 'csv', header: headerOf(templateJson()) })).toThrow(
    TemplateValidationError,
  );
}

describe('AC-F05-4 — the CSV parses to the same session table as the JSON', () => {
  it('parses with parseTemplate(csv, { format: "csv", header })', () => {
    expect(() => templateCsv()).not.toThrow();
    const csv = templateCsv();
    expect(csv.sessions).toHaveLength(templateJson().sessions.length);
  });

  it('matches the JSON session order, phases, slots, kinds and pace tokens exactly', () => {
    const csv = templateCsv();
    const json = templateJson();

    expect(signatureOf(csv)).toEqual(signatureOf(json));
    expect(csv.sessions.map((session) => session.phase)).toEqual(
      json.sessions.map((session) => session.phase),
    );
  });

  it('keeps the caller-supplied header, phases and tests (REQ-F03-6 / DR-50 A2)', () => {
    const json = templateJson();
    const csv = templateCsv();

    expect(headerOf(csv)).toEqual(headerOf(json));
    expect(csv.tests).toEqual(json.tests);
    expect(csv.weekPattern).toEqual(json.weekPattern);
  });

  it('keeps the three taper long-run rows in rotation order (DR-60 B)', () => {
    const taperLongRows = csvRows().filter(
      (cells) => cells[0] === 'taper' && cells[1] === 'sun' && cells[2] === 'long',
    );

    expect(taperLongRows).toEqual([
      ['taper', 'sun', 'long', 'progress-16', 'easy:progress-16:easy_slow'],
      ['taper', 'sun', 'long', 'progress-20', 'easy:progress-20:easy_slow'],
      ['taper', 'sun', 'long', 'progress-24', 'easy:progress-24:easy_slow'],
    ]);
  });
});

describe('REQ-F05-5 — the documented CSV dialect', () => {
  const text = csvText();
  const lines = text.split('\n').filter((line) => line.length > 0);

  it('starts with the exact header line and has one row per template session', () => {
    expect(lines[0]).toBe(CSV_HEADER_LINE);
    expect(lines.length).toBe(templateJson().sessions.length + 1);
    expect(lines.length).toBe(14);
  });

  it('is LF only, free of control characters, comments and quoting', () => {
    expect(text.includes('\r')).toBe(false);
    expect(hasControlCharacter(text)).toBe(false);
    expect(lines.some((line) => line.trimStart().startsWith('#'))).toBe(false);
    expect(text.includes('"')).toBe(false);
    expect(text.includes("'")).toBe(false);
  });

  it('gives every row five cells with the phase name, a weekday and the F02 cell grammar', () => {
    const jsonSessions: TemplateSession[] = templateJson().sessions;

    for (const [index, row] of csvRows().entries()) {
      expect(row, `row ${index + 1}`).toHaveLength(5);
      expect(['sat', 'sun'], `row ${index + 1} day`).toContain(row[1]);
      expect(row[2], `row ${index + 1} kind`).toBe(jsonSessions[index].kind);

      for (const item of segmentItems(row)) {
        expect(item.length, `row ${index + 1} cell "${item.join(':')}"`).toBeGreaterThanOrEqual(1);
        expect(item.length).toBeLessThanOrEqual(3);
        for (const part of item) expect(part.length).toBeGreaterThan(0);
      }
    }
  });

  it('carries the same pace tokens as the JSON and no field the cell grammar lacks', () => {
    const jsonSessions: TemplateSession[] = templateJson().sessions;

    for (const [index, row] of csvRows().entries()) {
      const jsonPaces = jsonSessions[index].segments.map((segment) => segment.pace ?? null);
      const csvPaces = segmentItems(row).map((item) => item[2] ?? null);
      expect(csvPaces, `row ${index + 1}`).toEqual(jsonPaces);
    }

    // DR-60 C: `count` and `seconds` are JSON-only, so no cell can carry them.
    expect(text.includes('count')).toBe(false);
    expect(text.includes('seconds')).toBe(false);
  });

  it('is shipped beside the JSON document under templates/', () => {
    expect([JSON_NAME, CSV_NAME].sort()).toEqual(['marathon-2day-v1.csv', 'marathon-2day-v1.json']);
    expect(lines[0]).toBe(CSV_HEADER_LINE);
    expect(TEMPLATES_DIR.endsWith('templates')).toBe(true);
  });
});

describe('invalid input — a rejected CSV or JSON leaves the shipped pair valid', () => {
  it('rejects a CSV whose header line is missing', () => {
    const withoutHeader = csvText().split('\n').slice(1).join('\n');
    expect(withoutHeader.startsWith('week,day,kind')).toBe(false);
    rejectCsv(withoutHeader);
  });

  it('rejects a CSV row with a bad pace token', () => {
    const broken = csvText().replace('tempo:progress:threshold+5s', 'tempo:progress:threshold+5x');
    expect(broken).not.toBe(csvText());
    rejectCsv(broken);
  });

  it('rejects a CSV row whose cell grammar is widened with a fourth field', () => {
    const broken = csvText().replace('easy:progress-16:easy_slow', 'easy:progress-16:easy_slow:4');
    expect(broken).not.toBe(csvText());
    rejectCsv(broken);
  });

  it('rejects a CSV supplied without its header (DR-50 A2)', () => {
    expect(() => parseTemplate(csvText())).toThrow(TemplateValidationError);
  });

  it('rejects a JSON document with an added unknown field', () => {
    const document = JSON.parse(jsonText()) as Record<string, unknown>;
    document.unknownField = 'x';
    expect(() => parseTemplate(JSON.stringify(document))).toThrow(TemplateValidationError);

    const sessionLevel = JSON.parse(jsonText()) as Record<string, unknown>;
    const sessions = sessionLevel.sessions as Array<Record<string, unknown>>;
    sessions[0].extra = 1;
    expect(() => parseTemplate(JSON.stringify(sessionLevel))).toThrow(TemplateValidationError);
  });

  it('leaves the shipped pair valid after every rejected probe', () => {
    expect(templateJson().id).toBe('marathon-2day-v1');
    expect(templateCsv().sessions).toHaveLength(13);
    expect(csvText().split('\n')[0]).toBe(CSV_HEADER_LINE);
    expect(jsonText().length).toBeGreaterThan(0);
  });
});
