/**
 * F06 — Dev-only "Load demo profile" stub (DR-01): shared QA test helpers.
 *
 * Test-only tooling: repo paths, source walking/comment stripping, pnpm
 * invocation, and the esbuild + Node probe runner that executes the real
 * `apps/web` modules under jsdom with a controlled `import.meta.env.DEV`.
 * Nothing here touches the network, the host clock, or repository state.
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

/** Repository root (this file lives in tests/f06/). */
export const repoRoot = path.join(import.meta.dirname, '..', '..');
export const webDir = path.join(repoRoot, 'apps/web');
export const webSrcDir = path.join(webDir, 'src');
export const distDir = path.join(webDir, 'dist');
export const probeDir = path.join(import.meta.dirname, 'probe');

export const START_MARKER = '__F06_PROBE_START__';
export const END_MARKER = '__F06_PROBE_END__';

/** Exact contract values from the F06 feature card. */
export const DEV_COMPONENT_REL = 'apps/web/src/dev/LoadDemoProfileStub.tsx';
export const SETTINGS_PAGE_REL = 'apps/web/src/routes/SettingsPage.tsx';
export const DEV_COMPONENT_PATH = path.join(webSrcDir, 'dev/LoadDemoProfileStub.tsx');
export const SETTINGS_PAGE_PATH = path.join(webSrcDir, 'routes/SettingsPage.tsx');
export const MARKER_KEY = 'coach.dev.demoProfileStub';
export const MARKER_VALUE = '1';
export const BUTTON_LABEL = 'Load demo profile';
export const CONFIRMATION_TEXT = 'Demo profile stub loaded — placeholder only, no training data';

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

const DEFAULT_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.css', '.html', '.json'];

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

/** Recursively collect every file under `dir` with no extension filter. */
export function walkAllFiles(dir) {
  if (!existsSync(dir)) return [];
  const found = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      found.push(...walkAllFiles(full));
    } else {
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
 * Bundle the F06 jsdom probe with esbuild and run it under Node.
 * `dev` controls the stubbed `import.meta.env.DEV` flag so the SettingsPage
 * guard can be verified in both directions against the real source.
 * Returns `{ report, stdout, stderr, status }`.
 */
export function runF06Probe({ dev }) {
  const cacheKey = `dev:${String(dev)}`;
  if (probeCache.has(cacheKey)) return probeCache.get(cacheKey);

  const esbuildDir = locateEsbuild();
  const requireFromEsbuild = createRequire(path.join(esbuildDir, 'package.json'));
  const esbuild = requireFromEsbuild(esbuildDir);

  const workDir = mkdtempSync(path.join(tmpdir(), 'f06-probe-'));
  const outfile = path.join(workDir, 'probe.mjs');
  try {
    symlinkSync(path.join(webDir, 'node_modules'), path.join(workDir, 'node_modules'), 'dir');

    esbuild.buildSync({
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
      banner: {
        js: `globalThis.__F06_ENV__ = { DEV: ${dev ? 'true' : 'false'}, PROD: ${
          dev ? 'false' : 'true'
        }, MODE: "${dev ? 'development' : 'production'}", BASE_URL: "/", SSR: false };`,
      },
      define: {
        'import.meta.env': 'globalThis.__F06_ENV__',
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
        `F06 probe (DEV=${String(dev)}) failed (exit ${result.status}).\n` +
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

/** Fixed-width scan matching the F03 375 px structural rule (max 320 px). */
const SPACING_PX = {
  0: 0,
  px: 1,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  3.5: 14,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  9: 36,
  10: 40,
  11: 44,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,
  28: 112,
  32: 128,
  36: 144,
  40: 160,
  44: 176,
  48: 192,
  52: 208,
  56: 224,
  60: 240,
  64: 256,
  72: 288,
  80: 320,
  96: 384,
};

export function fixedWidthFindings(text, maxWidthPx = 320) {
  const findings = [];
  const patterns = [
    { label: 'Tailwind w-[Npx]', regex: /(^|[\s"'`])w-\[(\d+(?:\.\d+)?)px\]/g },
    { label: 'Tailwind min-w-[Npx]', regex: /(^|[\s"'`])min-w-\[(\d+(?:\.\d+)?)px\]/g },
    { label: 'Tailwind basis-[Npx]', regex: /(^|[\s"'`])basis-\[(\d+(?:\.\d+)?)px\]/g },
    { label: 'CSS width: Npx', regex: /(?:^|[;{\s])(?:min-)?width\s*:\s*(\d+(?:\.\d+)?)px/g },
  ];
  for (const { label, regex } of patterns) {
    for (const match of text.matchAll(regex)) {
      const value = Number(match[2] ?? match[1]);
      if (value > maxWidthPx) findings.push(`${label} = ${value}px`);
    }
  }
  for (const match of text.matchAll(/(?:^|[\s"'`])(?:min-)?w-(\d+(?:\.\d+)?)(?=[\s"'`]|$)/g)) {
    const value = SPACING_PX[match[1]];
    if (value !== undefined && value > maxWidthPx) {
      findings.push(`Tailwind w-${match[1]} = ${value}px`);
    }
  }
  return findings;
}
