/**
 * F02 — format detection and the 10 MB size gate.
 *
 * Criteria: AC-F02-3 (exact 10 MiB boundary, `too-large` one byte more, gate before parse) and
 * AC-F02-4 (extension/content mismatch, unknown extension, empty file), plus the two documented
 * limits from the card §Interface Contract.
 *
 * Requirements: REQ-F02-1 (extension **and** magic bytes; FIT header-size byte `0x0C`/`0x0E`
 * followed by the protocol version; GPX/TCX `<?xml`/`<gpx`/`<TrainingCenterDatabase` after an
 * optional BOM), REQ-F02-2 (10 MiB cap before parsing).
 *
 * No fixtures are read from disk and no network is used: every buffer is built in-process by the
 * deterministic QA generator.
 */
import { describe, expect, it } from 'vitest';

import {
  MAX_IMPORT_BYTES,
  MAX_LAPS,
  detectFormat,
  parseActivityFile,
} from '../../../apps/web/src/import/parse/index';

import {
  FIT_MAIN,
  GPX_RUN,
  TCX_MAIN,
  gpxPaddedToBytes,
} from '../../fixtures/phase-06/activity-files';

import {
  captureOutcome,
  captureThrow,
  expectBoundedMessage,
  expectImportError,
} from './f02-helpers';
import type { ResultActivity } from './f02-helpers';

const UTF8_BOM = [0xef, 0xbb, 0xbf];

describe('F02 format detection (AC-F02-4, REQ-F02-1)', () => {
  it('detects each valid fixture from its extension and its magic bytes', () => {
    expect(detectFormat(FIT_MAIN.fileName, FIT_MAIN.bytes)).toBe('fit');
    expect(detectFormat(GPX_RUN.fileName, GPX_RUN.bytes)).toBe('gpx');
    expect(detectFormat(TCX_MAIN.fileName, TCX_MAIN.bytes)).toBe('tcx');

    // A 14-byte FIT header (`0x0E`) is the second documented FIT magic (REQ-F02-1).
    const fourteenByteHeader = Uint8Array.from(FIT_MAIN.bytes);
    fourteenByteHeader[0] = 0x0e;
    expect(detectFormat('run.fit', fourteenByteHeader)).toBe('fit');
  });

  it('accepts a BOM-prefixed file and a root element without an XML prolog', () => {
    const gpxWithBom = Uint8Array.from([...UTF8_BOM, ...GPX_RUN.bytes]);
    expect(detectFormat('run.gpx', gpxWithBom)).toBe('gpx');

    const tcxWithBom = Uint8Array.from([...UTF8_BOM, ...TCX_MAIN.bytes]);
    expect(detectFormat('run.tcx', tcxWithBom)).toBe('tcx');

    // The prolog is optional: the root element alone must still be recognised.
    const gpxText = new TextDecoder().decode(GPX_RUN.bytes).replace(/^<\?xml[^>]*\?>\s*/u, '');
    expect(gpxText.startsWith('<gpx')).toBe(true);
    expect(detectFormat('run.gpx', new TextEncoder().encode(gpxText))).toBe('gpx');

    const tcxText = new TextDecoder().decode(TCX_MAIN.bytes).replace(/^<\?xml[^>]*\?>\s*/u, '');
    expect(tcxText.startsWith('<TrainingCenterDatabase')).toBe(true);
    expect(detectFormat('run.tcx', new TextEncoder().encode(tcxText))).toBe('tcx');
  });

  it('refuses an extension/content mismatch with unsupported-format', () => {
    const cases: readonly { readonly fileName: string; readonly bytes: Uint8Array }[] = [
      { fileName: 'run.fit', bytes: GPX_RUN.bytes },
      { fileName: 'run.fit', bytes: TCX_MAIN.bytes },
      { fileName: 'run.gpx', bytes: FIT_MAIN.bytes },
      { fileName: 'run.tcx', bytes: GPX_RUN.bytes },
      { fileName: 'run.tcx', bytes: new TextEncoder().encode('not xml at all') },
    ];

    for (const testCase of cases) {
      const detected = captureThrow(() => detectFormat(testCase.fileName, testCase.bytes));
      const error = expectImportError(detected, ['unsupported-format']);
      expectBoundedMessage(error);

      // …and the public entry point reports the same documented code.
      const parsed = captureThrow(() => parseActivityFile(testCase.fileName, testCase.bytes));
      expectImportError(parsed, ['unsupported-format']);
    }
  });

  it('refuses an unknown extension with unsupported-format', () => {
    for (const fileName of ['run.json', 'run.csv', 'export.gz', 'run.zip', 'run', '']) {
      const error = captureThrow(() => detectFormat(fileName, GPX_RUN.bytes));
      expectImportError(error, ['unsupported-format']);
      expectBoundedMessage(error);
    }
  });

  it('refuses an empty file with a documented ImportError, never a raw TypeError', () => {
    for (const fileName of ['empty.fit', 'empty.gpx', 'empty.tcx']) {
      const error = captureThrow(() => parseActivityFile(fileName, new Uint8Array(0)));
      const importError = expectImportError(error);
      // An empty buffer is never "too large" (REQ-F02-2 is a size gate, not a content check).
      expect(importError.code).not.toBe('too-large');
      expectBoundedMessage(importError);
    }
  });
});

describe('F02 size gate (AC-F02-3, REQ-F02-2)', () => {
  it('accepts exactly 10 MiB and refuses 10 MiB + 1 with too-large', () => {
    expect(MAX_IMPORT_BYTES).toBe(10 * 1024 * 1024);
    expect(MAX_LAPS).toBe(500);

    // Exactly at the cap: the gate must not fire, and the file must still parse to its expected
    // activity (the padding is an XML comment, so the activity is the unpadded one).
    const atCap = gpxPaddedToBytes(MAX_IMPORT_BYTES);
    expect(atCap.bytes.length).toBe(MAX_IMPORT_BYTES);

    const parsed = captureOutcome(() => parseActivityFile(atCap.fileName, atCap.bytes));
    expect(
      parsed.threw,
      `a file of exactly ${MAX_IMPORT_BYTES} bytes must be accepted, received ${
        parsed.error instanceof Error ? parsed.error.message : String(parsed.error)
      }`,
    ).toBe(false);

    const activity = parsed.value as ResultActivity;
    expect(activity.source).toBe('gpx');
    expect(atCap.expected?.distanceM).toBeTypeOf('number');
    const expectedDistanceM = atCap.expected?.distanceM ?? 0;
    expect(
      Math.abs(activity.distanceM - expectedDistanceM),
      `distance at the size cap: ${activity.distanceM} vs ${expectedDistanceM}`,
    ).toBeLessThanOrEqual(expectedDistanceM * 0.01);

    // One byte more: refused before any parsing, with the documented code and a bounded message.
    const oversized = Uint8Array.from([...atCap.bytes, 0x78]);
    expect(oversized.length).toBe(MAX_IMPORT_BYTES + 1);

    const error = captureThrow(() => parseActivityFile(atCap.fileName, oversized));
    expectImportError(error, ['too-large']);
    expectBoundedMessage(error);
  });
});
