import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { describe, test } from 'node:test';
import { apiDir, apiSrcDir, readJson, registerTsResolution, repoRoot } from './helpers.mjs';

describe('F02 package, tsconfig and root script contract (REQ-F02-1/8/9, AC-F02-8)', () => {
  test('apps/api/package.json matches the contract', () => {
    const pkg = readJson(path.join(apiDir, 'package.json'));
    assert.equal(pkg.name, '@coach/api');
    assert.equal(pkg.private, true);
    assert.equal(pkg.type, 'module');
    assert.equal(pkg.scripts.dev, 'wrangler dev --port 8787');
    assert.equal(pkg.scripts.deploy, 'wrangler deploy');
    assert.equal(pkg.scripts.typecheck, 'tsc --noEmit');
  });

  test('dependencies are limited to DR-06', () => {
    const pkg = readJson(path.join(apiDir, 'package.json'));
    const runtimeDeps = Object.keys(pkg.dependencies ?? {}).sort();
    assert.deepEqual(runtimeDeps, ['hono']);
    const devDeps = Object.keys(pkg.devDependencies ?? {}).sort();
    const allowedDevDeps = ['@cloudflare/workers-types', 'vitest', 'wrangler'];
    for (const dep of devDeps) {
      assert.ok(allowedDevDeps.includes(dep), `unexpected devDependency: ${dep}`);
    }
    for (const required of allowedDevDeps) {
      assert.ok(devDeps.includes(required), `missing devDependency: ${required}`);
    }
  });

  test('apps/api/tsconfig.json extends the base config and uses workers types', () => {
    const tsconfigPath = path.join(apiDir, 'tsconfig.json');
    assert.equal(existsSync(tsconfigPath), true);
    const tsconfig = readJson(tsconfigPath);
    assert.equal(tsconfig.extends, '../../tsconfig.base.json');
    const types = tsconfig.compilerOptions?.types ?? [];
    assert.ok(types.includes('@cloudflare/workers-types'), 'types must include workers-types');
    assert.notEqual(tsconfig.compilerOptions?.noEmit, false);
  });

  test('required source entrypoints exist', () => {
    for (const file of ['app.ts', 'routes/health.ts', 'index.ts', 'env.ts']) {
      assert.equal(existsSync(path.join(apiSrcDir, file)), true, `apps/api/src/${file} must exist`);
    }
  });

  test('root package.json scripts match the phase plan contract', () => {
    const pkg = readJson(path.join(repoRoot, 'package.json'));
    const expected = {
      dev: 'pnpm -r --parallel --if-present run dev',
      'dev:web': 'pnpm --filter @coach/web dev',
      'dev:api': 'pnpm --filter @coach/api dev',
      build: 'pnpm -r --if-present run build',
      test: 'vitest run',
      lint: 'eslint .',
      typecheck: 'pnpm -r run typecheck',
      'format:check': 'prettier --check .',
      'deploy:api': 'pnpm --filter @coach/api deploy',
      'deploy:web': 'pnpm --filter @coach/web deploy',
      'test:e2e': 'node scripts/test-e2e-placeholder.mjs',
    };
    for (const [name, command] of Object.entries(expected)) {
      assert.equal(pkg.scripts[name], command, `root script "${name}" must match the plan`);
    }
  });

  test('root vitest config registers an apps/api project with environment node', async () => {
    registerTsResolution();
    const configPath = path.join(repoRoot, 'vitest.config.ts');
    const original = process.cwd();
    process.chdir(repoRoot);
    try {
      const mod = await import(`${configPath}?t=${Date.now()}`);
      const config = typeof mod.default === 'function' ? await mod.default({}) : mod.default;
      const projects = config?.test?.projects ?? [];
      const apiProject = projects.find((project) => {
        if (typeof project === 'string') return project === 'apps/api';
        return project?.test?.name === 'apps/api' || project?.test?.root === 'apps/api';
      });
      assert.ok(apiProject, 'root vitest config must include an apps/api project');
      const environment =
        typeof apiProject === 'string' ? 'node' : (apiProject.test.environment ?? 'node');
      assert.equal(environment, 'node', 'apps/api vitest project must use environment node');
    } finally {
      process.chdir(original);
    }
  });

  test('apps/api tsconfig sources are strict-compatible (no explicit strict:false)', () => {
    const tsconfigText = readFileSync(path.join(apiDir, 'tsconfig.json'), 'utf8');
    assert.equal(/"strict"\s*:\s*false/.test(tsconfigText), false);
    const baseText = readFileSync(path.join(repoRoot, 'tsconfig.base.json'), 'utf8');
    assert.equal(/"strict"\s*:\s*true/.test(baseText), true, 'base config must stay strict');
  });
});
