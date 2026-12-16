/**
 * F04 health-client probe entry (no DOM, no React).
 *
 * Bundled by esbuild (tests/f04/helpers.mjs) and run under Node. Executes the
 * real `apps/web/src/api/health.ts` against mocked `fetch` responses with a
 * controlled clock, then prints one JSON report between markers.
 */
import process from 'node:process';
import { runHealthScenarios } from './health-scenarios.mjs';

try {
  const report = await runHealthScenarios();
  const payload = `\n__F04_PROBE_START__\n${JSON.stringify(report)}\n__F04_PROBE_END__\n`;
  process.stdout.write(payload, () => process.exit(0));
} catch (error) {
  process.stderr.write(`PROBE_ERROR: ${error?.stack ?? String(error)}\n`, () => process.exit(1));
}
