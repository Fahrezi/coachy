/**
 * F01 — Workspace and root tooling: scope boundary and hygiene checks.
 *
 * F01-scope point-in-time assertions (REQ-F01-11 plus the "no leftover scratch
 * files" rule). When F02/F03 create `apps/` and F07 creates `scripts/`, the
 * "directory must not exist yet" assertions are retired by the feature that
 * legitimately introduces them.
 *
 * F07 QA adaptation (backlog carryover, scoping-only): the old "no scripts/
 * directory exists yet" guard is replaced by positive pinning — `scripts/`
 * must now exist and contain ONLY the sanctioned `test-e2e-placeholder.mjs`
 * file, with no nested files, no test/spec files, and no fake e2e coverage.
 * The guard is strictly narrower than "anything goes" and no other F01
 * assertion is changed or weakened.
 *
 * Run: node --test tests/f01/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { PACKAGES, REPO_ROOT, readText } from './lib.mjs';

describe('REQ-F01-11 scope boundary', () => {
  it('apps/ only contains contracted apps (api, web)', () => {
    const appsDir = join(REPO_ROOT, 'apps');
    if (!existsSync(appsDir)) return;
    const entries = readdirSync(appsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
    for (const name of entries) {
      assert.ok(['api', 'web'].includes(name), `unexpected app directory: apps/${name}`);
    }
  });

  it('scripts/ contains only the sanctioned F07 placeholder script (no fake tests)', () => {
    const scriptsDir = join(REPO_ROOT, 'scripts');
    assert.equal(existsSync(scriptsDir), true, 'scripts/ must hold the sanctioned F07 placeholder');
    const entries = readdirSync(scriptsDir, { withFileTypes: true });
    assert.deepStrictEqual(
      entries.map((entry) => ({ name: entry.name, isFile: entry.isFile() })),
      [{ name: 'test-e2e-placeholder.mjs', isFile: true }],
      'scripts/ must contain only the sanctioned test-e2e-placeholder.mjs file',
    );
    const files = readdirSync(scriptsDir, { recursive: true }).map(String);
    const fakeTests = files.filter((name) => /\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(name));
    assert.deepStrictEqual(fakeTests, [], 'scripts/ must not contain fake e2e test files');
  });

  it('no .env, .env.example or .dev.vars file is present at the root', () => {
    const entries = readdirSync(REPO_ROOT);
    const forbidden = entries.filter(
      (name) => name === '.env' || name.startsWith('.env.') || name === '.dev.vars',
    );
    assert.deepStrictEqual(forbidden, [], 'no env/secret files may be committed');
  });

  it('no build or coverage output directories exist in the workspace', () => {
    const roots = [REPO_ROOT, ...PACKAGES.map(([dir]) => join(REPO_ROOT, 'packages', dir))];

    for (const root of roots) {
      for (const artifact of ['dist', 'coverage', '.wrangler']) {
        assert.equal(
          existsSync(join(root, artifact)),
          false,
          `${join(root, artifact)} must not exist after F01`,
        );
      }
    }
  });

  it('no leftover negative/scratch test files remain in any package', () => {
    for (const [dir] of PACKAGES) {
      const src = join(REPO_ROOT, 'packages', dir, 'src');
      const files = readdirSync(src);
      const stray = files.filter((name) => /negative|scratch|tmp|probe/i.test(name));
      assert.deepStrictEqual(stray, [], `stray files in packages/${dir}/src`);
    }
  });

  it('no SQL files anywhere under db/', () => {
    const walk = (dir) =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
      });

    const dbDir = join(REPO_ROOT, 'db');
    const files = walk(dbDir);
    assert.ok(files.length > 0, 'db/ must contain the migrations README');
    assert.deepStrictEqual(
      files.filter((file) => file.endsWith('.sql')),
      [],
      'Phase 1 must not contain SQL migrations',
    );
  });

  it('the DB README does not authorize tables beyond users/sessions/public_templates', () => {
    const readme = readText(join(REPO_ROOT, 'db', 'migrations', 'README.md'));
    assert.match(readme, /only[\s\S]*three tables/i);
    assert.match(readme, /Never add tables/i);
  });
});
