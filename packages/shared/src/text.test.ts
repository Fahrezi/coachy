import { describe, expect, it } from 'vitest';

import { safeTextSchema, stripControlChars } from './text';

const NON_STRINGS: unknown[] = [42, null, undefined, {}, [], true];

describe('stripControlChars', () => {
  it('removes C0 control characters but keeps newline and tab', () => {
    expect(stripControlChars('a\u0000b\u0007c\u001bd\u001fe')).toBe('abcde');
    expect(stripControlChars('line1\nline2')).toBe('line1\nline2');
    expect(stripControlChars('col1\tcol2')).toBe('col1\tcol2');
    expect(stripControlChars('\n\t\n')).toBe('\n\t\n');
    expect(stripControlChars('carriage\rreturn')).toBe('carriagereturn');
  });

  it('removes DEL and the C1 control characters', () => {
    expect(stripControlChars('a\u007fb')).toBe('ab');
    expect(stripControlChars('a\u0080\u0085\u009fb')).toBe('ab');
  });

  it('keeps printable ASCII and non-ASCII text unchanged', () => {
    const printable = ' !"#$%&\'()*+,-./0123456789:;<=>?@AZ[\\]^_`az{|}~';
    expect(stripControlChars(printable)).toBe(printable);
    expect(stripControlChars('Lari 5 km — 7:23/km ünïcödé')).toBe('Lari 5 km — 7:23/km ünïcödé');
  });

  it('keeps HTML markup as plain text', () => {
    const html = '<script>alert(1)</script>';
    expect(stripControlChars(html)).toBe(html);
    expect(stripControlChars('<b>ok</b> & <img src=x onerror=alert(1)>')).toBe(
      '<b>ok</b> & <img src=x onerror=alert(1)>',
    );
  });

  it('leaves an empty string empty and is idempotent', () => {
    expect(stripControlChars('')).toBe('');
    const messy = '\u0000a\u0007b\u001bc\u007f\nd\te';
    expect(stripControlChars(stripControlChars(messy))).toBe(stripControlChars(messy));
  });

  it('strips exactly the code points 0x00-0x1F (except \\n and \\t) and 0x7F-0x9F', () => {
    for (let code = 0; code <= 0x9f; code += 1) {
      const char = String.fromCharCode(code);
      const kept = code === 0x09 || code === 0x0a || (code >= 0x20 && code < 0x7f);
      expect(stripControlChars(`x${char}y`)).toBe(kept ? `x${char}y` : 'xy');
    }
  });
});

describe('safeTextSchema', () => {
  const noteSchema = safeTextSchema(200);

  it('accepts a 200-character note unchanged', () => {
    const note = 'a'.repeat(200);
    expect(noteSchema.safeParse(note).success).toBe(true);
    expect(noteSchema.parse(note)).toBe(note);
  });

  it('rejects a 201-character note instead of truncating it', () => {
    const result = noteSchema.safeParse('a'.repeat(201));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message.length ?? 0).toBeGreaterThan(0);
    }
  });

  it('rejects a 500-character note', () => {
    expect(noteSchema.safeParse('a'.repeat(500)).success).toBe(false);
  });

  it('rejects a too-long note even when it contains control characters', () => {
    // The length limit is validated on the input, so the stripped value is never a silent fix.
    expect(noteSchema.safeParse(`a\u0000${'b'.repeat(200)}`).success).toBe(false);
  });

  it('strips control characters from an accepted note and keeps newline and tab', () => {
    const result = noteSchema.safeParse('a\u0000b\u0007c\u001bd\u007fe\nf\tg');
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe('abcde\nf\tg');
    }
  });

  it('accepts a script-looking note as plain text and returns it unchanged', () => {
    const note = '<script>alert(1)</script>';
    expect(noteSchema.parse(note)).toBe(note);
  });

  it('accepts real free text with markup and newlines', () => {
    const note = 'Felt heavy.\n<b>Hamstring</b> tight & sore — 5/10 <img src=x onerror=alert(1)>';
    expect(noteSchema.parse(note)).toBe(note);
  });

  it('accepts an empty string and rejects non-strings', () => {
    expect(noteSchema.parse('')).toBe('');
    for (const value of NON_STRINGS) {
      expect(noteSchema.safeParse(value).success).toBe(false);
    }
  });

  it('applies the requested maximum per call', () => {
    expect(safeTextSchema(1).safeParse('ab').success).toBe(false);
    expect(safeTextSchema(0).safeParse('a').success).toBe(false);
    expect(safeTextSchema(0).safeParse('').success).toBe(true);
    expect(safeTextSchema(500).safeParse('a'.repeat(500)).success).toBe(true);
  });
});
