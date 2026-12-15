/**
 * F07 — `test:e2e` placeholder script acceptance tests.
 *
 * Written from the F07 feature card (REQ-F07-1/2/3, AC-F07-1/2/3) before
 * reading the implementation. All checks are deterministic: no network, fixed
 * synthetic temp directories, no wall-clock sleeps.
 *
 * Run: node --test tests/f07/*.test.mjs
 */
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import {
  PLACEHOLDER_SCRIPT,
  PLACEHOLDER_SCRIPT_REL,
  REPO_ROOT,
  nonEmptyLines,
  pnpm,
  readText,
  run,
  runPlaceholderWithNode,
  stripPnpmBanner,
} from './helpers.mjs';

/** AC-F07-2: no pass/passed/passing/green wording anywhere in the output. */
const FORBIDDEN_PASS_WORDS = /\b(?:pass|passed|passing|green)\b/i;

/** AC-F07-2: no fake test counts / test-runner result summaries. */
const FAKE_COUNT_PATTERNS = [
  /\b\d+\s+(?:tests?|specs?|files?|checks?|cases?)\b/i,
  /\b(?:tests?|specs?|files?|checks?|cases?|passed|passing|failing|failed|skipped)\s*[:=]\s*\d+/i,
  /^\s*(?:ok|not ok)\s+\d+/im,
  /\b\d+\s*(?:passed|failing|failed|skipped|todo)\b/i,
  /[✓✔✗✘]/,
];

const SCRIPT_SOURCE = existsSync(PLACEHOLDER_SCRIPT) ? readText(PLACEHOLDER_SCRIPT) : '';

describe('F07 test:e2e placeholder script', () => {
  let viaPnpm;
  let direct;
  let bareDir;

  before(() => {
    bareDir = mkdtempSync(join(tmpdir(), 'f07-bare-'));
    viaPnpm = pnpm(REPO_ROOT, ['test:e2e']);
    direct = runPlaceholderWithNode(REPO_ROOT);
  });

  after(() => {
    rmSync(bareDir, { recursive: true, force: true });
  });

  it('REQ-F07-1: scripts/test-e2e-placeholder.mjs exists as a regular .mjs file', () => {
    assert.equal(existsSync(PLACEHOLDER_SCRIPT), true, `${PLACEHOLDER_SCRIPT_REL} is missing`);
    assert.equal(statSync(PLACEHOLDER_SCRIPT).isFile(), true);
    assert.ok(PLACEHOLDER_SCRIPT_REL.endsWith('.mjs'), 'script must be an ESM .mjs module');
  });

  it('REQ-F07-2: root package.json test:e2e runs `node scripts/test-e2e-placeholder.mjs`', () => {
    const { scripts } = JSON.parse(readText(join(REPO_ROOT, 'package.json')));
    assert.equal(scripts['test:e2e'], 'node scripts/test-e2e-placeholder.mjs');
  });

  it('AC-F07-1: `pnpm test:e2e` exits 0 and prints the placeholder notice', () => {
    assert.equal(viaPnpm.error, undefined, String(viaPnpm.error));
    assert.equal(viaPnpm.status, 0, `exit=${viaPnpm.status}\n${viaPnpm.output}`);
    assert.equal(viaPnpm.signal, null, `killed by ${viaPnpm.signal}`);

    const scriptOutput = stripPnpmBanner(viaPnpm.output);
    assert.ok(scriptOutput.trim().length > 0, 'placeholder notice must not be empty');
    assert.match(scriptOutput, /placeholder/i, 'notice must keep the word "placeholder"');
    assert.match(scriptOutput, /not\s+(?:yet\s+)?implemented/i, 'notice must say not implemented');
    assert.match(scriptOutput, /\bphase\s*1\b/i, 'notice must name Phase 1');
  });

  it('REQ-F07-1: notice names which later phase adds the e2e suite', () => {
    const scriptOutput = stripPnpmBanner(viaPnpm.output);
    const phaseNumbers = [...scriptOutput.matchAll(/\bphase\s*(\d+)\b/gi)].map((m) => Number(m[1]));
    // Either an explicit later phase number (> 1) or an explicit "later phase" statement.
    assert.ok(
      phaseNumbers.some((n) => n > 1) || /\blater\s+phases?\b/i.test(scriptOutput),
      `notice must name the later phase that adds e2e:\n${scriptOutput}`,
    );
  });

  it('AC-F07-1: `pnpm test:e2e` prints exactly one line of script output', () => {
    const scriptLines = nonEmptyLines(stripPnpmBanner(viaPnpm.output));
    assert.equal(
      scriptLines.length,
      1,
      `expected a single-line notice, got ${scriptLines.length}:\n${scriptLines.join('\n')}`,
    );
  });

  it('REQ-F07-1: direct `node scripts/test-e2e-placeholder.mjs` prints one line and exits 0', () => {
    assert.equal(direct.error, undefined, String(direct.error));
    assert.equal(direct.status, 0, `exit=${direct.status}\n${direct.output}`);
    const lines = nonEmptyLines(direct.output);
    assert.equal(
      lines.length,
      1,
      `expected a single-line notice from direct node, got ${lines.length}:\n${direct.output}`,
    );
    assert.match(direct.output, /placeholder/i);
    assert.match(direct.output, /not\s+(?:yet\s+)?implemented/i);
    assert.match(direct.output, /\bphase\s*1\b/i);
  });

  it('REQ-F07-2: pnpm test:e2e runs the same placeholder as direct node', () => {
    const directLine = nonEmptyLines(direct.output)[0];
    const pnpmLine = nonEmptyLines(stripPnpmBanner(viaPnpm.output))[0];
    assert.equal(pnpmLine, directLine, 'pnpm test:e2e must invoke the placeholder script');
  });

  it('AC-F07-2: output contains no pass/passed/passing/green wording', () => {
    for (const [label, text] of [
      ['pnpm script output', stripPnpmBanner(viaPnpm.output)],
      ['direct node output', direct.output],
    ]) {
      assert.doesNotMatch(
        text,
        FORBIDDEN_PASS_WORDS,
        `${label} contains forbidden pass/green wording:\n${text}`,
      );
    }
  });

  it('AC-F07-2: output contains no fake test counts or runner summary', () => {
    for (const [label, text] of [
      ['pnpm script output', stripPnpmBanner(viaPnpm.output)],
      ['direct node output', direct.output],
    ]) {
      for (const pattern of FAKE_COUNT_PATTERNS) {
        assert.doesNotMatch(
          text,
          pattern,
          `${label} looks like a fake test result (${pattern}):\n${text}`,
        );
      }
    }
  });

  it('AC-F07-1 failure mode: placeholder never prints nothing and never prints to stderr', () => {
    assert.ok(direct.stdout.trim().length > 0, 'notice must be printed to stdout');
    assert.equal(direct.stderr.trim(), '', `unexpected stderr output:\n${direct.stderr}`);
  });

  it('AC-F07-3 boundary: script runs with node alone from an unrelated empty cwd', () => {
    const result = runPlaceholderWithNode(bareDir);
    assert.equal(result.status, 0, `exit=${result.status}\n${result.output}`);
    assert.equal(nonEmptyLines(result.output).length, 1, result.output);
    assert.match(result.output, /placeholder/i);
  });

  it('AC-F07-3: script is dependency-free — runs as a lone file in an empty directory', () => {
    const loneScript = join(bareDir, 'test-e2e-placeholder.mjs');
    copyFileSync(PLACEHOLDER_SCRIPT, loneScript);
    const result = run('node', [loneScript], { cwd: bareDir });

    assert.equal(result.error, undefined, String(result.error));
    assert.equal(result.status, 0, `exit=${result.status}\n${result.output}`);
    assert.equal(nonEmptyLines(result.output).length, 1, result.output);
    assert.match(result.output, /placeholder/i);
  });

  it('AC-F07-3: script ignores extra CLI arguments instead of failing', () => {
    const extra = runPlaceholderWithNode(REPO_ROOT, ['--unknown', 'extra', '--flag=1']);
    assert.equal(extra.status, 0, `exit=${extra.status}\n${extra.output}`);
    assert.equal(nonEmptyLines(extra.output).length, 1, extra.output);
    assert.equal(extra.output.trim(), direct.output.trim(), 'extra args changed the notice');
  });

  it('AC-F07-3: `pnpm test:e2e -- --extra` still prints the notice and exits 0', () => {
    const extra = pnpm(REPO_ROOT, ['test:e2e', '--', '--extra']);
    assert.equal(extra.status, 0, `exit=${extra.status}\n${extra.output}`);
    assert.match(stripPnpmBanner(extra.output), /placeholder/i);
    assert.equal(nonEmptyLines(stripPnpmBanner(extra.output)).length, 1, extra.output);
  });

  it('REQ-F07-1: script is ESM with no CommonJS require/exports', () => {
    assert.doesNotMatch(SCRIPT_SOURCE, /(?:^|[^\w.])require\s*\(/);
    assert.doesNotMatch(SCRIPT_SOURCE, /\bmodule\.exports\b/);
    assert.doesNotMatch(SCRIPT_SOURCE, /\bexports\./);
  });

  it('AC-F07-3: script imports only node: builtins (no third-party dependencies)', () => {
    const specifiers = [];
    const staticImport = /\b(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g;
    const dynamicImport = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

    for (const pattern of [staticImport, dynamicImport]) {
      let match;
      while ((match = pattern.exec(SCRIPT_SOURCE)) !== null) {
        specifiers.push(match[1]);
      }
    }

    for (const specifier of specifiers) {
      assert.match(
        specifier,
        /^node:/,
        `placeholder must not depend on external package "${specifier}"`,
      );
      assert.notEqual(
        specifier,
        'node:test',
        'placeholder must not be a fake test runner (no node:test import)',
      );
    }
  });

  it('AC-F07-3 / security: script performs no network access', () => {
    const forbidden = [
      /\bfetch\s*\(/,
      /\bXMLHttpRequest\b/,
      /\bWebSocket\b/,
      /\bsendBeacon\b/,
      /node:(?:http|https|http2|net|tls|dns|dgram)\b/,
      /\bhttps?\.(?:request|get)\s*\(/,
      /https?:\/\//i,
    ];
    for (const pattern of forbidden) {
      assert.doesNotMatch(
        SCRIPT_SOURCE,
        pattern,
        `placeholder script must be offline-safe (matched ${pattern})`,
      );
    }
  });
});
