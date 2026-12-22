import { ImportError, toImportError } from './errors';
import { parseFitActivity } from './fit';
import { decodeText, hasForbiddenDeclaration, parseGpxActivity, xmlRootName } from './gpx';
import { MAX_FORMAT_SNIFF_BYTES, MAX_IMPORT_BYTES } from './limits';
import type { ImportFormat, ParsedActivity } from './schema';
import { parseTcxActivity } from './tcx';

/**
 * The import parse entry point (Phase 06 interface contract; REQ-F02-1, REQ-F02-2).
 *
 * `parseActivityFile` is synchronous, pure and runtime-agnostic: no DOM, no network, no worker, no
 * clock, no module state and no logging, so the same call runs in `node`, in jsdom and inside the
 * F03 worker. Exactly one error type escapes (`ImportError`), and nothing in its message can echo
 * the file name or the file content.
 */

export { ImportError } from './errors';
export { MAX_IMPORT_BYTES, MAX_LAPS } from './limits';
export { parsedActivitySchema } from './schema';
export type { ImportFormat, ParsedActivity } from './schema';

/** A 12-byte FIT header (no header CRC) — the header-size byte of a valid FIT file. */
const FIT_HEADER_SIZE_12 = 0x0c;

/** A 14-byte FIT header (with header CRC). */
const FIT_HEADER_SIZE_14 = 0x0e;

/** Highest plausible FIT protocol version byte; anything above is not a FIT header. */
const MAX_FIT_PROTOCOL_VERSION = 0x40;

/** The root element each XML extension must carry. */
const XML_ROOT_BY_EXTENSION: Readonly<Record<'gpx' | 'tcx', string>> = Object.freeze({
  gpx: 'gpx',
  tcx: 'TrainingCenterDatabase',
});

/**
 * Decide the format from the extension **and** the content, so a renamed file is refused instead
 * of being parsed as the wrong thing (REQ-F02-1).
 *
 * An unknown or missing extension, and a mismatch between the extension and the bytes, throw
 * `ImportError('unsupported-format')`. An empty file has no content to detect and no records, so it
 * throws `ImportError('no-records')` (REQ-F02-2) before a format parser ever runs.
 *
 * A document that declares a `<!DOCTYPE` or an `<!ENTITY` is `corrupt`, never `unsupported-format`
 * (R-02): the extension already said the bytes are GPX/TCX, so the failure is corruption, and the
 * refusal runs before the root-name sniff — the first element of such a file is `!DOCTYPE`, which
 * would otherwise read as a wrong root. The check is the shared one from the reader, so detection
 * and the reader cannot drift apart.
 */
export function detectFormat(fileName: string, bytes: Uint8Array): ImportFormat {
  const extension = extensionOf(fileName);

  if (extension === null) {
    throw new ImportError('unsupported-format');
  }

  if (!isByteArray(bytes) || bytes.length === 0) {
    throw new ImportError('no-records');
  }

  if (extension === 'fit') {
    if (!looksLikeFit(bytes)) {
      throw new ImportError('unsupported-format');
    }

    return 'fit';
  }

  const head = decodeText(bytes.subarray(0, MAX_FORMAT_SNIFF_BYTES));

  if (hasForbiddenDeclaration(head)) {
    throw new ImportError('corrupt');
  }

  const rootName = xmlRootName(head);

  if (rootName === XML_ROOT_BY_EXTENSION[extension]) {
    return extension;
  }

  // A declaration with no root element inside the sniff window is still XML; the format parser
  // then decides between a real activity, `no-records` and `corrupt`.
  if (rootName === null && startsWithXmlDeclaration(head)) {
    return extension;
  }

  throw new ImportError('unsupported-format');
}

/**
 * Parse an uploaded activity file into a validated `ParsedActivity`.
 *
 * Order is part of the contract: the byte cap is checked **before** any parsing (AC-F02-3), then
 * the format is detected, then the format parser runs and its result is validated by the strict
 * schema. Every throw — including a library `TypeError`/`RangeError` — is converted to
 * `ImportError`, so no other error type escapes this function (REQ-F02-8).
 */
export function parseActivityFile(fileName: string, bytes: Uint8Array): ParsedActivity {
  try {
    if (!isByteArray(bytes)) {
      throw new ImportError('corrupt');
    }

    if (bytes.length > MAX_IMPORT_BYTES) {
      throw new ImportError('too-large');
    }

    const format = detectFormat(fileName, bytes);

    if (format === 'fit') {
      return parseFitActivity(bytes);
    }

    if (format === 'gpx') {
      return parseGpxActivity(bytes);
    }

    return parseTcxActivity(bytes);
  } catch (error) {
    throw toImportError(error);
  }
}

/**
 * Whether a value is a `Uint8Array`, checked by its tag rather than `instanceof`: a byte array
 * created in another realm (a worker, a vm context, a test runner) is still the same thing.
 */
function isByteArray(value: unknown): value is Uint8Array {
  return Object.prototype.toString.call(value) === '[object Uint8Array]';
}

/** The lowercase `.fit`/`.gpx`/`.tcx` extension, or `null` for anything else. */
function extensionOf(fileName: string): 'fit' | 'gpx' | 'tcx' | null {
  if (typeof fileName !== 'string') {
    return null;
  }

  const dot = fileName.lastIndexOf('.');
  if (dot < 0 || dot === fileName.length - 1) {
    return null;
  }

  const extension = fileName.slice(dot + 1).toLowerCase();

  return extension === 'fit' || extension === 'gpx' || extension === 'tcx' ? extension : null;
}

/**
 * A FIT header starts with the header-size byte (12 or 14) followed by the protocol version
 * (REQ-F02-1). The full `.FIT` magic, the header CRC and the file CRC are enforced by the FIT
 * reader, so this check stays a cheap signature test.
 */
function looksLikeFit(bytes: Uint8Array): boolean {
  if (bytes.length < 2) {
    return false;
  }

  const headerSize = bytes[0];
  const protocolVersion = bytes[1];

  return (
    (headerSize === FIT_HEADER_SIZE_12 || headerSize === FIT_HEADER_SIZE_14) &&
    protocolVersion > 0 &&
    protocolVersion < MAX_FIT_PROTOCOL_VERSION
  );
}

/** Whether the decoded head starts with an XML declaration, after an optional BOM and spaces. */
function startsWithXmlDeclaration(head: string): boolean {
  const withoutBom = head.charCodeAt(0) === 0xfeff ? head.slice(1) : head;

  return withoutBom.trimStart().startsWith('<?xml');
}
