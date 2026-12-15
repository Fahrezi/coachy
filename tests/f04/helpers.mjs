/**
 * F04 — Web calls /api/health: shared helpers for the QA acceptance suite.
 *
 * Test-only tooling: file walking, JSON/TS reading, pnpm invocation and the
 * esbuild + Node probe runner used to execute the real `apps/web` modules
 * (health client, HomePage, AppShell) with a mocked `fetch` and a controlled
 * clock. Nothing here touches the network, the clock of the host, or the repo.
 */
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

/** Repository root (this file lives in tests/f04/). */
export const repoRoot = path.join(import.meta.dirname, '..', '..');
export const webDir = path.join(repoRoot, 'apps/web');
export const webSrcDir = path.join(webDir, 'src');
export const apiDir = path.join(repoRoot, 'apps/api');
export const probeDir = path.join(import.meta.dirname, 'probe');

export const START_MARKER = '__F04_PROBE_START__';
export const END_MARKER = '__F04_PROBE_END__';

export function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

export function readText(filePath) {
  return readFileSync(filePath, 'utf8');
}

export function relativeToRepo(filePath) {
  return path.relative(repoRoot, filePath);
}

/** Remove block and line comments so documentation may mention forbidden APIs. */
export function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

const DEFAULT_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.css', '.html'];

/** Recursively collect files under `dir` (skips node_modules, dist, .vite). */
export function walkFiles(dir, extensions = DEFAULT_EXTENSIONS) {
  if (!existsSync(dir)) return [];
  const found = [];
  for (const entry of readdirSync(dir).sort()) {
    if (
      entry === 'node_modules' ||
      entry === 'dist' ||
      entry === '.vite' ||
      entry === '.vite-temp'
    ) {
      continue;
    }
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      found.push(...walkFiles(full, extensions));
    } else if (extensions.some((extension) => full.endsWith(extension))) {
      found.push(full);
    }
  }
  return found;
}

export function isTestFile(filePath) {
  return /\.test\.[cm]?[jt]sx?$/.test(filePath);
}

/** Source files under apps/web/src; production-only unless includeTests. */
export function sourceFiles({ includeTests = false } = {}) {
  const all = walkFiles(webSrcDir);
  return includeTests ? all : all.filter((file) => !isTestFile(file));
}

/** Run a command synchronously and return status plus merged output. */
export function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    timeout: 300_000,
    ...options,
  });
  return {
    status: result.status,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}`,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}

export function pnpm(cwd, args, options = {}) {
  return run('pnpm', args, { cwd, ...options });
}

/** Locate esbuild inside the pnpm virtual store (bundled with Vite). */
export function locateEsbuild() {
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

const probeCache = new Map();

/**
 * Bundle a probe entry with esbuild and run it under Node.
 * Returns `{ report, stdout, stderr, status }`.
 */
export function runProbe({ entry, jsdom = false, timeout = 120_000 }) {
  const cacheKey = `${entry}:${jsdom}`;
  if (probeCache.has(cacheKey)) return probeCache.get(cacheKey);

  const esbuildDir = locateEsbuild();
  const requireFromEsbuild = createRequire(path.join(esbuildDir, 'package.json'));
  const esbuild = requireFromEsbuild(esbuildDir);

  const workDir = mkdtempSync(path.join(tmpdir(), 'f04-probe-'));
  const outfile = path.join(workDir, 'probe.mjs');
  try {
    symlinkSync(path.join(webDir, 'node_modules'), path.join(workDir, 'node_modules'), 'dir');

    esbuild.buildSync({
      entryPoints: [entry],
      outfile,
      bundle: true,
      platform: 'node',
      format: 'esm',
      target: 'node20',
      external: jsdom ? ['jsdom'] : [],
      logLevel: 'silent',
      nodePaths: [path.join(webDir, 'node_modules'), path.join(repoRoot, 'node_modules')],
      jsx: 'automatic',
      banner: {
        js: 'const __F04_ENV__ = { DEV: true, PROD: false, MODE: "test", BASE_URL: "/", SSR: false };',
      },
      define: {
        'import.meta.env': '__F04_ENV__',
        'process.env.NODE_ENV': '"test"',
      },
    });

    const result = spawnSync(process.execPath, [outfile], {
      cwd: workDir,
      encoding: 'utf8',
      timeout,
    });
    const stdout = result.stdout ?? '';
    const stderr = result.stderr ?? '';
    const startIndex = stdout.indexOf(START_MARKER);
    const endIndex = stdout.indexOf(END_MARKER);

    if (result.status !== 0 || startIndex === -1 || endIndex === -1) {
      throw new Error(
        `probe ${path.basename(entry)} failed (exit ${result.status}).\n` +
          `STDOUT:\n${stdout}\nSTDERR:\n${stderr}`,
      );
    }

    const json = stdout.slice(startIndex + START_MARKER.length, endIndex).trim();
    const parsed = { report: JSON.parse(json), stdout, stderr, status: result.status };
    probeCache.set(cacheKey, parsed);
    return parsed;
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

/** Node probe for the pure health client (no DOM). */
export function runHealthProbe() {
  return runProbe({ entry: path.join(probeDir, 'health-entry.mjs'), jsdom: false });
}

/** jsdom probe for HomePage / AppShell rendering. */
export function runHomeProbe() {
  return runProbe({ entry: path.join(probeDir, 'home-entry.mjs'), jsdom: true });
}
