/**
 * F02 — test-only probe runner for the Settings banner (AC-F02-9, AC-F02-10).
 *
 * Renders the real `apps/web/src/routes/SettingsPage.tsx` (and the real route
 * tree) under jsdom with a controlled `navigator.storage`, then prints one JSON
 * report. The technique mirrors the Phase-01 F06 probe: esbuild bundles the probe
 * with `apps/web`'s own `node_modules`, and the bundle runs in a child Node
 * process so a broken render can never take the test runner down with it.
 *
 * `persistStub`, when set, replaces `apps/web/src/storage/persist.ts` with a stub
 * whose `requestPersistentStorage` resolves that literal value — the only way to
 * exercise the card's failure mode "banner render with an unknown result value
 * (nothing)". `stubApplied` reports whether the resolution actually happened, so
 * a missed interception fails loudly instead of silently testing the real helper.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

/** Repository root (this file lives in tests/phase-05/f02-…/). */
export const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
export const webDir = path.join(repoRoot, 'apps', 'web');
export const probeDir = path.join(import.meta.dirname, 'probe');

export const START_MARKER = '__F02_PROBE_START__';
export const END_MARKER = '__F02_PROBE_END__';

/** The fixed banner text (DR-67), byte-for-byte. */
export const BANNER_TEXT =
  'Storage permission was denied. Your data stays on this device, but the browser may clear it.';

/** Locate esbuild inside the pnpm virtual store (bundled with Vite). */
function locateEsbuild() {
  const storeDir = path.join(repoRoot, 'node_modules', '.pnpm');
  const candidates = readdirSync(storeDir)
    .filter((entry) => entry.startsWith('esbuild@'))
    .sort()
    .map((entry) => path.join(storeDir, entry, 'node_modules', 'esbuild'));

  for (const candidate of candidates) {
    if (existsSync(path.join(candidate, 'package.json'))) {
      return candidate;
    }
  }

  throw new Error('esbuild package not found under node_modules/.pnpm');
}

/** Replace the persist helper with a stub resolving one literal result. */
function persistStubPlugin(result, markApplied) {
  const namespace = 'f02-persist-stub';

  return {
    name: 'f02-persist-stub',
    setup(build) {
      build.onResolve({ filter: /storage\/persist(?:\.ts|\.js)?$/ }, () => ({
        path: 'persist-stub',
        namespace,
      }));
      build.onLoad({ filter: /.*/, namespace }, () => {
        markApplied();

        return {
          contents: [
            'export function requestPersistentStorage() {',
            '  globalThis.__F02_STUB__.calls += 1;',
            `  return Promise.resolve(${JSON.stringify(result)});`,
            '}',
          ].join('\n'),
          loader: 'js',
          resolveDir: probeDir,
        };
      });
    },
  };
}

const probeCache = new Map();

/**
 * Bundle and run the probe once per `(dev, persistStub)` pair.
 * Returns `{ report, stubApplied, stdout, stderr, status }`.
 *
 * Async because the `persistStub` interception needs an esbuild plugin, and
 * esbuild refuses plugins in its synchronous API ("Cannot use plugins in
 * synchronous API calls"). The test file awaits the returned promise at module
 * scope, so every bundle is still built at most once per process.
 */
export function runF02Probe({ dev, persistStub = null }) {
  const cacheKey = `dev:${String(dev)}:stub:${persistStub === null ? 'real' : persistStub}`;
  if (probeCache.has(cacheKey)) {
    return probeCache.get(cacheKey);
  }

  const pending = buildAndRun({ dev, persistStub });
  probeCache.set(cacheKey, pending);
  return pending;
}

async function buildAndRun({ dev, persistStub }) {
  const esbuildDir = locateEsbuild();
  const requireFromEsbuild = createRequire(path.join(esbuildDir, 'package.json'));
  const esbuild = requireFromEsbuild(esbuildDir);

  const workDir = mkdtempSync(path.join(tmpdir(), 'f02-probe-'));
  const outfile = path.join(workDir, 'probe.mjs');
  let stubApplied = false;

  try {
    symlinkSync(path.join(webDir, 'node_modules'), path.join(workDir, 'node_modules'), 'dir');

    await esbuild.build({
      entryPoints: [path.join(probeDir, 'entry.mjs')],
      outfile,
      bundle: true,
      platform: 'node',
      format: 'esm',
      target: 'node20',
      external: ['jsdom'],
      logLevel: 'silent',
      nodePaths: [path.join(webDir, 'node_modules'), path.join(repoRoot, 'node_modules')],
      jsx: 'automatic',
      plugins:
        persistStub === null
          ? []
          : [
              persistStubPlugin(persistStub, () => {
                stubApplied = true;
              }),
            ],
      banner: {
        js: [
          `globalThis.__F02_ENV__ = { DEV: ${dev ? 'true' : 'false'}, PROD: ${
            dev ? 'false' : 'true'
          }, MODE: ${dev ? '"development"' : '"production"'}, BASE_URL: '/', SSR: false, STUB: ${
            persistStub === null ? 'false' : 'true'
          } };`,
          'globalThis.__F02_STUB__ = { calls: 0 };',
        ].join('\n'),
      },
      define: {
        'import.meta.env': 'globalThis.__F02_ENV__',
        'process.env.NODE_ENV': '"test"',
      },
    });

    const result = spawnSync(process.execPath, [outfile], {
      cwd: workDir,
      encoding: 'utf8',
      timeout: 120_000,
    });
    const stdout = result.stdout ?? '';
    const stderr = result.stderr ?? '';
    const startIndex = stdout.indexOf(START_MARKER);
    const endIndex = stdout.indexOf(END_MARKER);

    if (result.status !== 0 || startIndex === -1 || endIndex === -1) {
      throw new Error(
        `F02 probe (dev=${String(dev)}, stub=${String(persistStub)}) failed ` +
          `(exit ${result.status}).\nSTDOUT:\n${stdout}\nSTDERR:\n${stderr}`,
      );
    }

    const json = stdout.slice(startIndex + START_MARKER.length, endIndex).trim();
    return {
      report: JSON.parse(json),
      stubApplied: persistStub === null ? null : stubApplied,
      stdout,
      stderr,
      status: result.status,
    };
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}
