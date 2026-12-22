import { stripControlChars } from '@coach/shared';

import { MAX_ERROR_MESSAGE_LENGTH } from './limits';

/**
 * The one error type the parsers may throw (REQ-F02-8, REQ-F02-9; DR-75 item 11).
 *
 * Every failure — a 10 MiB-plus upload, an unknown extension, a corrupt or truncated file, a file
 * with no usable records — surfaces as this class with a constant English message from
 * `IMPORT_ERROR_MESSAGES`. The message never contains file content, the file name, a URL, an XML
 * snippet or a record value: a caller may show it verbatim, and a caller may never learn anything
 * about the file from it.
 */

/** The four documented failure codes. Nothing else escapes the parse layer. */
export type ImportErrorCode = 'too-large' | 'unsupported-format' | 'corrupt' | 'no-records';

/**
 * The default message per code. Constant text, so no input — hostile or not — can widen it.
 * `too-large` and `unsupported-format` are actionable; `corrupt` and `no-records` deliberately say
 * nothing about what was found.
 */
export const IMPORT_ERROR_MESSAGES: Readonly<Record<ImportErrorCode, string>> = Object.freeze({
  'too-large': 'This file is larger than the 10 MB import limit.',
  'unsupported-format': 'This file type is not supported. Choose a FIT, GPX or TCX file.',
  corrupt: 'This file could not be read. It is corrupt or not an activity file.',
  'no-records': 'This file contains no activity records.',
});

export class ImportError extends Error {
  readonly code: ImportErrorCode;

  constructor(code: ImportErrorCode, message: string = IMPORT_ERROR_MESSAGES[code]) {
    super(boundMessage(message));
    this.name = 'ImportError';
    this.code = code;
  }
}

/**
 * Convert anything thrown inside the parse layer into an `ImportError` (REQ-F02-8: only
 * `ImportError` escapes; library `TypeError`/`RangeError` are caught and converted).
 *
 * An existing `ImportError` is passed through unchanged so its code survives; every other value —
 * including a string thrown by a dependency — becomes `corrupt`.
 */
export function toImportError(error: unknown): ImportError {
  if (error instanceof ImportError) {
    return error;
  }

  return new ImportError('corrupt');
}

/**
 * Strip control characters, squash runs of whitespace and cut to the bound, so a message is
 * always a single short line of printable characters (REQ-F02-9).
 */
function boundMessage(message: string): string {
  const cleaned = stripControlChars(message).replace(/\s+/g, ' ').trim();
  const bounded = cleaned.slice(0, MAX_ERROR_MESSAGE_LENGTH);

  return bounded === '' ? IMPORT_ERROR_MESSAGES.corrupt : bounded;
}
