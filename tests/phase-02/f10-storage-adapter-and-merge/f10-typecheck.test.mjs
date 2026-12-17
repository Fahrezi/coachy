/**
 * F10 — AC-F10-7 machine check: the `StorageAdapter` contract is implementable.
 *
 * Runs the workspace TypeScript compiler over `f10-adapter-stub.typecheck.ts`
 * with the strict options of `tsconfig.base.json`. The probe declares a stub
 * with exactly the seven contracted members (both `read` overloads), so:
 *   - an eighth required interface member breaks the stub (compile error);
 *   - the `@ts-expect-error` directive on the extended-interface assignment is
 *     only satisfied while the stub really lacks that member.
 *
 * Deterministic, no network, no source modification.
 * Run: node --test tests/phase-02/f10-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const TSC_BIN = join(REPO_ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
const PROBE_FILE = join(
  REPO_ROOT,
  'tests',
  'phase-02',
  'f10-storage-adapter-and-merge',
  'f10-adapter-stub.typecheck.ts',
);

/** The strict compiler options fixed by `tsconfig.base.json`. */
const STRICT_FLAGS = [
  '--noEmit',
  '--strict',
  '--target',
  'ES2022',
  '--module',
  'ESNext',
  '--moduleResolution',
  'Bundler',
  '--isolatedModules',
  '--forceConsistentCasingInFileNames',
  '--noUnusedLocals',
  '--noUnusedParameters',
  '--noFallthroughCasesInSwitch',
  '--skipLibCheck',
];

function runTsc(target) {
  const result = spawnSync(process.execPath, [TSC_BIN, ...STRICT_FLAGS, target], {
    encoding: 'utf8',
    cwd: REPO_ROOT,
    timeout: 120_000,
  });

  return {
    status: result.status,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}`,
  };
}

describe('AC-F10-7 — StorageAdapter is implementable under strict TypeScript', () => {
  it('the probe file and the workspace TypeScript compiler are present', () => {
    assert.ok(existsSync(TSC_BIN), 'missing node_modules/typescript/bin/tsc');
    assert.ok(existsSync(PROBE_FILE), 'missing f10-adapter-stub.typecheck.ts');
  });

  it('a stub carrying exactly the seven contracted members compiles with no diagnostic', () => {
    const result = runTsc(PROBE_FILE);

    assert.equal(result.status, 0, `tsc reported diagnostics:\n${result.output}`);
    assert.equal(/error TS\d+/.test(result.output), false, result.output);
  });
});
