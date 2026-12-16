/**
 * F07 placeholder for the root `test:e2e` script (Phase 1).
 *
 * Phase 1 installs no browser harness, so this script runs no tests: it prints a
 * single-line notice and exits 0. Real browser end-to-end coverage arrives with
 * the UI phase (roadmap Phase 9).
 *
 * - dependency-free (only the Node builtin `node:process`), no network, no I/O
 *   beyond the one stdout line;
 * - extra CLI arguments are ignored on purpose (nothing reads `process.argv`);
 * - the notice must never claim that any test ran or report a result count, so a
 *   zero exit code cannot be mistaken for coverage.
 */
import process from 'node:process';

const NOTICE =
  'test:e2e placeholder: the end-to-end suite is not implemented in Phase 1. ' +
  'Real browser e2e coverage (Playwright) arrives in Phase 9 (onboarding and dashboard UI). ' +
  'No tests were run and no results are reported.';

process.stdout.write(`${NOTICE}\n`);
process.exitCode = 0;
