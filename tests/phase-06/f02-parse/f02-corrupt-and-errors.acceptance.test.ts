/**
 * F02 — corrupt files, DOCTYPE/ENTITY refusal and the error surface.
 *
 * Criteria: AC-F02-5 (truncated FIT, FIT with a bad CRC, malformed XML, `<!DOCTYPE`/`<!ENTITY` ->
 * `ImportError('corrupt')` with a bounded message), AC-F02-4 (record-less input), REQ-F02-2
 * (`no-records`), REQ-F02-4 (refusal before parse, no entity expansion) and REQ-F02-8/REQ-F02-9
 * (only `ImportError` escapes; the message never echoes file content, a file name or a value).
 *
 * Every corrupt fixture is synthetic and deterministic; nothing is read from disk.
 */
import { describe, expect, it } from 'vitest';

import { ImportError, parseActivityFile } from '../../../apps/web/src/import/parse/index';

import {
  CORRUPT_FIXTURES,
  FIT_BAD_CRC,
  FIT_FILE_ID_ONLY,
  FIT_MISSING_CRC,
  FIT_TRUNCATED,
  GPX_DOCTYPE,
  GPX_ENTITY_BOMB,
  GPX_MALFORMED,
  TCX_ENTITY,
  TCX_MALFORMED,
} from '../../fixtures/phase-06/activity-files';

import {
  captureThrow,
  describeThrown,
  expectBoundedMessage,
  expectImportError,
  fixtureLabel,
} from './f02-helpers';

describe('F02 corrupt files (AC-F02-5, REQ-F02-4)', () => {
  it('AC-F02-5: a truncated FIT file is corrupt, not silently empty', () => {
    const error = captureThrow(() =>
      parseActivityFile(FIT_TRUNCATED.fileName, FIT_TRUNCATED.bytes),
    );

    expectImportError(error, ['corrupt']);
    expectBoundedMessage(error);
  });

  it('AC-F02-5: a FIT file with a wrong or missing trailing CRC is corrupt', () => {
    for (const fixture of [FIT_BAD_CRC, FIT_MISSING_CRC]) {
      const error = captureThrow(() => parseActivityFile(fixture.fileName, fixture.bytes));
      const importError = expectImportError(error, ['corrupt']);
      expectBoundedMessage(importError);
      expect(
        describeThrown(importError),
        `${fixtureLabel(fixture)}: a CRC failure must be reported as a typed ImportError`,
      ).not.toContain('TypeError');
    }
  });

  it('AC-F02-5: malformed XML is corrupt for both GPX and TCX', () => {
    for (const fixture of [GPX_MALFORMED, TCX_MALFORMED]) {
      const error = captureThrow(() => parseActivityFile(fixture.fileName, fixture.bytes));
      // Name the fixture in the failure: an unterminated/mismatched document is malformed XML and
      // must not be read as a partial activity (AC-F02-5).
      expect(error, `${fixtureLabel(fixture)}: malformed XML must be refused`).toBeDefined();
      const importError = expectImportError(error, ['corrupt']);
      expectBoundedMessage(importError);
    }
  });

  it('AC-F02-5/REQ-F02-4: <!DOCTYPE and <!ENTITY are refused case-insensitively, unexpanded', () => {
    for (const fixture of [GPX_DOCTYPE, GPX_ENTITY_BOMB, TCX_ENTITY]) {
      const error = captureThrow(() => parseActivityFile(fixture.fileName, fixture.bytes));
      const importError = expectImportError(error, ['corrupt']);

      // The refusal happens before parse: no entity is ever expanded, so the message stays short
      // and cannot contain the expansion of the entity bomb.
      const message = expectBoundedMessage(importError);
      expect(message.toLowerCase()).not.toContain('lollol');
      expect(message.length).toBeLessThanOrEqual(200);

      // A refused file never yields a partial activity.
      expect(importError).not.toHaveProperty('distanceM');
    }
  });

  it('AC-F02-2/REQ-F02-2: a record-less file is refused with no-records', () => {
    const error = captureThrow(() =>
      parseActivityFile(FIT_FILE_ID_ONLY.fileName, FIT_FILE_ID_ONLY.bytes),
    );

    expectImportError(error, ['no-records']);
    expectBoundedMessage(error);
  });

  it('REQ-F02-8/REQ-F02-9: only ImportError escapes, and the message never echoes the file', () => {
    for (const fixture of CORRUPT_FIXTURES) {
      const error = captureThrow(() => parseActivityFile(fixture.fileName, fixture.bytes));

      expect(error, `${fixtureLabel(fixture)}: expected a throw`).toBeDefined();
      expect(
        error instanceof ImportError,
        `${fixtureLabel(fixture)}: only ImportError may escape, received ${describeThrown(error)}`,
      ).toBe(true);

      const importError = expectImportError(error);
      expect(
        ['too-large', 'unsupported-format', 'corrupt', 'no-records'],
        `${fixtureLabel(fixture)}: undocumented code ${String(importError.code)}`,
      ).toContain(importError.code);
      expectBoundedMessage(importError);
    }
  });
});
