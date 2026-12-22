import { describe, expect, it } from 'vitest';

import { ImportError, IMPORT_ERROR_MESSAGES, toImportError, type ImportErrorCode } from './errors';
import { MAX_ERROR_MESSAGE_LENGTH } from './limits';

const CODES: readonly ImportErrorCode[] = [
  'too-large',
  'unsupported-format',
  'corrupt',
  'no-records',
];

describe('ImportError', () => {
  it('carries the documented code and a fixed English message per code', () => {
    for (const code of CODES) {
      const error = new ImportError(code);

      expect(error).toBeInstanceOf(Error);
      expect(error.code).toBe(code);
      expect(error.name).toBe('ImportError');
      expect(error.message).toBe(IMPORT_ERROR_MESSAGES[code]);
    }
  });

  it('keeps every default message short and free of control characters', () => {
    for (const code of CODES) {
      const message = IMPORT_ERROR_MESSAGES[code];

      expect(message.length).toBeGreaterThan(0);
      expect(message.length).toBeLessThanOrEqual(MAX_ERROR_MESSAGE_LENGTH);
      // eslint-disable-next-line no-control-regex
      expect(message).not.toMatch(/[\u0000-\u001f\u007f]/);
    }
  });

  it('truncates, strips control characters and collapses whitespace in a custom message', () => {
    const hostile = `line one\n\n\t${'x'.repeat(1_000)}`;
    const error = new ImportError('corrupt', hostile);

    expect(error.message.length).toBeLessThanOrEqual(MAX_ERROR_MESSAGE_LENGTH);
    expect(error.message.startsWith('line one ')).toBe(true);
    // eslint-disable-next-line no-control-regex
    expect(error.message).not.toMatch(/[\u0000-\u001f\u007f]/);
    expect(error.message).not.toContain('\n');
  });

  it('ships default messages that cannot describe a file, a value or a location', () => {
    for (const code of CODES) {
      const message = IMPORT_ERROR_MESSAGES[code];

      expect(message).not.toMatch(/\.(?:fit|gpx|tcx)|https?:/);

      // `too-large` names the documented 10 MB limit; a failure message that says nothing about
      // what was found must not carry any digit at all.
      if (code !== 'too-large') {
        expect(message).not.toMatch(/\d/);
      }
    }
  });
});

describe('toImportError', () => {
  it('passes an ImportError through unchanged, keeping its code', () => {
    const original = new ImportError('too-large');

    const converted = toImportError(original);

    expect(converted).toBe(original);
    expect(converted.code).toBe('too-large');
  });

  it('converts a library TypeError, RangeError or thrown string into corrupt', () => {
    for (const thrown of [
      new TypeError('x is not a function'),
      new RangeError('out of range'),
      'boom',
      undefined,
      null,
      { code: 'corrupt' },
    ]) {
      const converted = toImportError(thrown);

      expect(converted).toBeInstanceOf(ImportError);
      expect(converted.code).toBe('corrupt');
      expect(converted.message).toBe(IMPORT_ERROR_MESSAGES.corrupt);
    }
  });
});
