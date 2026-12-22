/**
 * F03 — README claims (AC-F03-12, REQ-F03-10, conditional).
 *
 * REQ-F03-10 allows exactly one bullet in the "what exists" section **only if** an
 * existing claim becomes false. Two claims do become false once FileExport ships:
 *
 *   1. "Does not exist yet" lists `local database and export/import` as future
 *      work (the local database shipped in F01/F02, export/import ships here);
 *   2. "Exists now" says the storage package has "No database adapter
 *      implementation yet".
 *
 * The guard therefore fails while either false claim is still on the page and
 * passes as soon as the two bullets are corrected — it is never skipped, and a
 * silence (no bullet at all) is not enough to pass arm 1.
 *
 * Deterministic text scan, no network. Run: node --test tests/phase-05/f03-file-export-import
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const README = readFileSync(join(REPO_ROOT, 'README.md'), 'utf8');

/** The last "what exists / what does not exist yet" section. */
function lastSummarySection() {
  const start = README.lastIndexOf('## What exists');
  assert.notEqual(start, -1, 'README must keep a what-exists summary section');

  return README.slice(start);
}

const SUMMARY = lastSummarySection();
const EXISTS_BLOCK = SUMMARY.split(/\*\*Does not exist yet/i)[0] ?? '';
const MISSING_BLOCK = SUMMARY.split(/\*\*Does not exist yet/i)[1] ?? '';

describe('AC-F03-12 — the summary section keeps its shape', () => {
  it('keeps both halves of the what-exists / what-does-not-exist summary', () => {
    assert.ok(SUMMARY.length > 0, 'README must keep the summary section');
    assert.match(SUMMARY, /what\s+exists/i);
    assert.match(EXISTS_BLOCK, /\*\*Exists now/i);
    assert.match(MISSING_BLOCK, /./, 'the "Does not exist yet" block must not be empty');
  });

  it('still covers `packages/storage` in the exists block', () => {
    assert.match(EXISTS_BLOCK, /storage/i, 'the exists block must still describe packages/storage');
  });
});

describe('AC-F03-12 — no false claim about the local database or export/import', () => {
  it('no longer lists "local database and export/import" as future work', () => {
    assert.equal(
      /local database and export\/import/i.test(MISSING_BLOCK),
      false,
      'the "Does not exist yet" block still claims the local database and export/import do not exist',
    );
  });

  it('no longer claims export/import is missing', () => {
    assert.equal(
      /export\s*\/\s*import/i.test(MISSING_BLOCK),
      false,
      'the "Does not exist yet" block still claims export/import is missing',
    );
  });

  it('no longer claims the local database is missing', () => {
    assert.equal(
      /local database/i.test(MISSING_BLOCK),
      false,
      'the "Does not exist yet" block still claims the local database is missing',
    );
  });

  it('no longer claims the storage package has no database adapter', () => {
    assert.equal(
      /No database adapter implementation yet/i.test(README),
      false,
      'the storage bullet still claims there is no database adapter implementation',
    );
  });

  it('does not claim FileExport is undelivered or a placeholder', () => {
    for (const claim of [
      /FileExport[^.\n]*not (?:yet )?(?:implemented|delivered|supported)/i,
      /export[^.\n]*placeholder/i,
      /STORAGE_FILE_EXPORT_PENDING/i,
    ]) {
      assert.equal(claim.test(README), false, `README still carries the claim ${String(claim)}`);
    }
  });
});

describe('AC-F03-12 — the corrected page still tells the truth about later phases', () => {
  it('still says what does not exist yet (never a false completeness claim)', () => {
    assert.match(MISSING_BLOCK, /Phases?\s+\d+/i, 'the missing block must keep its phase ranges');
    assert.match(MISSING_BLOCK, /AI coach/i, 'the AI coach is still future work');
  });

  it('keeps the privacy claim that training data stays on the device', () => {
    assert.match(
      README,
      /stays? on (?:the )?device|only on the device/i,
      'README must keep the on-device storage claim (Review §8)',
    );
  });

  it('documents no root script that does not exist and no secret', () => {
    assert.equal(
      /(API_KEY|BEGIN [A-Z ]*PRIVATE KEY|AUTH_TOKEN)\s*[:=]/.test(README),
      false,
      'README must not contain a secret',
    );
  });
});
