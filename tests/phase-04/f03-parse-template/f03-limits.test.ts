/**
 * Phase 04 F03 QA acceptance — AC-F03-3 (the document limits of REQ-F03-3).
 *
 * 256 KB / 500 characters are the build-plan §4.1 limits, checked before any
 * interpretation. Written from the feature card before reading the
 * implementation.
 */
import { describe, expect, it } from 'vitest';

import { parseTemplate } from '../../../packages/planner/src/parse-template';
import {
  EXAMPLE_JSON,
  asDoc,
  baseDoc,
  expectValidationError,
  issuePaths,
  longProgression,
} from './helpers';

const MAX_TEMPLATE_BYTES = 262_144;
const MAX_STRING_LENGTH = 500;

const byteLength = (source: string): number => Buffer.byteLength(source, 'utf8');

/** The example document padded with JSON-insignificant trailing spaces. */
function paddedTo(bytes: number): string {
  const base = byteLength(EXAMPLE_JSON);
  return `${EXAMPLE_JSON}${' '.repeat(bytes - base)}`;
}

/** The example document padded with trailing spaces past the limit. */
function paddedBeyond(bytes: number): string {
  return `${EXAMPLE_JSON}${' '.repeat(bytes)}`;
}

describe('AC-F03-3 — the 262 144-byte document limit', () => {
  it('accepts exactly 262 144 bytes', () => {
    const atLimit = paddedTo(MAX_TEMPLATE_BYTES);
    expect(byteLength(atLimit)).toBe(MAX_TEMPLATE_BYTES);
    expect(asDoc(parseTemplate(atLimit))).toStrictEqual(baseDoc());
  });

  it('rejects 262 145 bytes at the document root', () => {
    const overLimit = paddedTo(MAX_TEMPLATE_BYTES + 1);
    expect(byteLength(overLimit)).toBe(MAX_TEMPLATE_BYTES + 1);
    expect(issuePaths(() => parseTemplate(overLimit))).toContain('$');
  });

  it('rejects a 10 MB document at the document root', () => {
    const huge = paddedBeyond(10 * 1024 * 1024);
    const error = expectValidationError(() => parseTemplate(huge));
    expect([...error.issues].map((issue) => issue.path)).toContain('$');
    // The limit is checked before any interpretation: the message is a fixed
    // text that never echoes the document.
    expect(error.message.length).toBeLessThan(MAX_STRING_LENGTH);
    expect(error.message).not.toContain('schemaVersion');
  });

  it('counts UTF-8 bytes, not UTF-16 code units', () => {
    // 140 000 `é` = 140 000 code units but 280 000 UTF-8 bytes.
    const wide = `${EXAMPLE_JSON}${'é'.repeat(140_000)}`;
    expect(wide.length).toBe(EXAMPLE_JSON.length + 140_000);
    expect(byteLength(wide)).toBeGreaterThan(MAX_TEMPLATE_BYTES);
    expect(issuePaths(() => parseTemplate(wide))).toContain('$');
  });
});

describe('AC-F03-3 — the 500-character string limit', () => {
  const atLimit = `1+1${'+1'.repeat(248)} `;
  const overLimit = `1+1${'+1'.repeat(249)}`;

  it('uses exactly 500 and 501 characters respectively', () => {
    expect(atLimit).toHaveLength(MAX_STRING_LENGTH);
    expect(overLimit).toHaveLength(MAX_STRING_LENGTH + 1);
  });

  it('accepts a 500-character string in an expression slot', () => {
    const doc = baseDoc();
    longProgression(doc).startKm = atLimit;
    expect(() => parseTemplate(JSON.stringify(doc))).not.toThrow();
  });

  it('rejects a 501-character string in an expression slot', () => {
    const doc = baseDoc();
    longProgression(doc).startKm = overLimit;
    const paths = issuePaths(() => parseTemplate(JSON.stringify(doc)));
    expect(paths).toContain('progression.long.startKm');
  });

  it('rejects a 501-character string in a plain text field', () => {
    const doc = baseDoc();
    doc.name = 'A'.repeat(MAX_STRING_LENGTH + 1);
    expect(issuePaths(() => parseTemplate(JSON.stringify(doc)))).toContain('name');
  });
});

describe('AC-F03-3 / AC-F03-9 — a non-string source is an issue, never a RangeError', () => {
  const nonStrings: ReadonlyArray<readonly [string, unknown]> = [
    ['number', 5],
    ['null', null],
    ['undefined', undefined],
    ['plain object', {}],
    ['array', []],
    ['boolean', true],
    ['bigint', BigInt(7)],
    ['symbol', Symbol('payload')],
  ];

  it('rejects every non-string source with a $-rooted issue and no RangeError', () => {
    for (const [label, source] of nonStrings) {
      const error = expectValidationError(() =>
        parseTemplate(source as unknown as Parameters<typeof parseTemplate>[0]),
      );
      expect(error instanceof RangeError, label).toBe(false);
      expect(
        [...error.issues].map((issue) => issue.path),
        label,
      ).toContain('$');
    }
  });
});

describe('AC-F03-3 — an unknown format fails closed', () => {
  it('rejects a format outside json|csv instead of guessing', () => {
    const error = expectValidationError(() =>
      parseTemplate(EXAMPLE_JSON, { format: 'xml' as unknown as 'json' }),
    );
    expect(error.message.length).toBeGreaterThan(0);
  });
});
