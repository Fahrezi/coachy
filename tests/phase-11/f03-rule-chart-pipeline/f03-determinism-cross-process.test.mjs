/**
 * Phase 11 F03 — cross-process determinism guard (AC-F03-8; REQ-F03-5).
 *
 * Spawns the same generator + app-path evaluate entry in two separate Node processes under
 * different host `TZ` values (same seed and same injected `now` dates) and asserts the JSON
 * fingerprints are byte-identical: dataset hash (ids included), advice/draft output hash
 * (rule ids, links, params and ordering included), rule-id sets and per-date order hashes.
 *
 * Run: node --test --test-concurrency=1 tests/phase-11/f03-rule-chart-pipeline/*.test.mjs
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const configPath = path.join(repoRoot, 'tests', 'phase-11', 'vitest.config.ts');
const entryPath = path.join(
  repoRoot,
  'tests',
  'phase-11',
  'f03-rule-chart-pipeline',
  'f03-cross-process-entry.ts',
);

function viteNodeBin() {
  const pnpmDir = path.join(repoRoot, 'node_modules', '.pnpm');
  const match = readdirSync(pnpmDir)
    .filter((name) => name.startsWith('vite-node@'))
    .sort()
    .map((name) => path.join(pnpmDir, name, 'node_modules', 'vite-node', 'vite-node.mjs'))
    .find((file) => existsSync(file));
  assert.ok(match, 'vite-node CLI (Vitest dependency) was not found in node_modules/.pnpm');
  return match;
}

function runInProcess(timeZone) {
  const result = spawnSync(process.execPath, [viteNodeBin(), '--config', configPath, entryPath], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 120_000,
    maxBuffer: 20 * 1024 * 1024,
    env: { ...process.env, TZ: timeZone },
  });
  assert.equal(result.status, 0, `vite-node entry failed (TZ=${timeZone}): ${result.stderr}`);
  const lines = result.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('{') && line.endsWith('}'));
  assert.ok(lines.length >= 1, `no JSON fingerprint printed (TZ=${timeZone}): ${result.stdout}`);
  return JSON.parse(lines[lines.length - 1]);
}

describe('AC-F03-8 — same seed and now produce identical output across two processes', () => {
  it('two separate processes with different host time zones print identical dataset, advice and ordering fingerprints', () => {
    const first = runInProcess('UTC');
    const second = runInProcess('America/New_York');

    assert.equal(typeof first.datasetHash, 'string');
    assert.equal(first.datasetHash.length, 64);
    assert.equal(second.datasetHash, first.datasetHash, 'dataset hash (ids included) must match');
    assert.equal(second.outputsHash, first.outputsHash, 'advice/draft output hash must match');
    assert.deepStrictEqual(second.adviceRuleIds, first.adviceRuleIds);
    assert.deepStrictEqual(second.draftRuleIds, first.draftRuleIds);
    assert.deepStrictEqual(second.orderHashes, first.orderHashes);
    assert.equal(second.activityId, first.activityId);
    assert.equal(second.planId, first.planId);
    assert.ok(first.adviceRuleIds.length > 0, 'expected advice rule ids at the action dates');
    assert.ok(first.draftRuleIds.length > 0, 'expected draft rule ids at the action dates');
  });
});
