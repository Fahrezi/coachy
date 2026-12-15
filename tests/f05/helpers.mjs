/**
 * F05 — PWA: shared helpers for the QA acceptance suite.
 *
 * Test-only tooling: repo paths, text/JSON/PNG readers, pnpm invocation, and
 * the esbuild + Node probe runner used to execute the real `apps/web` modules
 * (`src/pwa/pwaConfig.ts`, `vite.config.ts`) with a stubbed `vite-plugin-pwa`
 * so the options the developer passes to the plugin can be asserted.
 *
 * Nothing here touches the network, the host clock, or repository state.
 */
import { spawnSync } from 'node:child_process';
import { Buffer } from 'node:buffer';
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

/** Repository root (this file lives in tests/f05/). */
export const repoRoot = path.join(import.meta.dirname, '..', '..');
export const webDir = path.join(repoRoot, 'apps/web');
export const webSrcDir = path.join(webDir, 'src');
export const publicDir = path.join(webDir, 'public');
export const distDir = path.join(webDir, 'dist');
export const probeDir = path.join(import.meta.dirname, 'probe');

export const START_MARKER = '__F05_PROBE_START__';
export const END_MARKER = '__F05_PROBE_END__';

/** Origin used for every URL match assertion (synthetic, never contacted). */
export const APP_ORIGIN = 'https://example.test';

/** Exact manifest values fixed by REQ-F05-1 / plan.md §PWA contract. */
export const MANIFEST_CONTRACT = {
  name: 'Running Coach',
  short_name: 'Coach',
  start_url: '/',
  scope: '/',
  display: 'standalone',
};

export const ICON_CONTRACT = [
  { src: '/icons/icon-192.png', sizes: '192x192', width: 192, height: 192 },
  { src: '/icons/icon-512.png', sizes: '512x512', width: 512, height: 512 },
];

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
 * `aliases` let a probe substitute one module (the PWA plugin) with a local
 * test double while keeping the rest of the real config.
 * Returns `{ report, stdout, stderr, status }`.
 */
export function runProbe({ entry, aliases = {}, external = [], timeout = 120_000 }) {
  const cacheKey = `${entry}:${external.join(',')}:${Object.keys(aliases).join(',')}`;
  if (probeCache.has(cacheKey)) return probeCache.get(cacheKey);

  const esbuildDir = locateEsbuild();
  const requireFromEsbuild = createRequire(path.join(esbuildDir, 'package.json'));
  const esbuild = requireFromEsbuild(esbuildDir);

  const workDir = mkdtempSync(path.join(tmpdir(), 'f05-probe-'));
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
      external,
      alias: aliases,
      logLevel: 'silent',
      nodePaths: [path.join(webDir, 'node_modules'), path.join(repoRoot, 'node_modules')],
      jsx: 'automatic',
      banner: {
        js: 'const __F05_ENV__ = { DEV: false, PROD: true, MODE: "production", BASE_URL: "/", SSR: false };',
      },
      define: {
        'import.meta.env': '__F05_ENV__',
        'process.env.NODE_ENV': '"production"',
      },
    });

    const result = spawnSync(process.execPath, [outfile], {
      cwd: workDir,
      encoding: 'utf8',
      timeout,
    });
    const stdout = result.stdout ?? '';
    const stderr = result.stderr ?? '';

    if (result.status !== 0) {
      throw new Error(
        `probe ${path.basename(entry)} failed (exit ${result.status}).\n` +
          `STDOUT:\n${stdout}\nSTDERR:\n${stderr}`,
      );
    }

    const startIndex = stdout.indexOf(START_MARKER);
    const endIndex = stdout.indexOf(END_MARKER);
    if (startIndex === -1 || endIndex === -1) {
      throw new Error(
        `probe ${path.basename(entry)} produced no report.\nSTDOUT:\n${stdout}\nSTDERR:\n${stderr}`,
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

/** Probe that imports the real `apps/web/src/pwa/pwaConfig.ts`. */
export function runPwaConfigProbe() {
  return runProbe({ entry: path.join(probeDir, 'pwa-config-entry.mjs') });
}

/**
 * Probe that imports the real `apps/web/vite.config.ts` with
 * `vite-plugin-pwa` replaced by the recording test double in
 * `tests/f05/fixtures/` (the other plugins stay real and resolve from
 * `apps/web/node_modules`).
 */
export function runViteConfigProbe() {
  return runProbe({
    entry: path.join(probeDir, 'vite-config-entry.mjs'),
    aliases: {
      'vite-plugin-pwa': path.join(import.meta.dirname, 'fixtures/vite-plugin-pwa-stub.mjs'),
    },
    external: ['vite', '@vitejs/plugin-react', '@tailwindcss/vite'],
  });
}

/**
 * Parse a PNG: signature, IHDR type and the exact pixel dimensions.
 * Returns `{ exists, bytes, isPng, width, height, colorType, bitDepth, hasIend }`.
 */
export function readPngInfo(filePath) {
  if (!existsSync(filePath)) return { exists: false };
  const bytes = readFileSync(filePath);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const isPng = bytes.length >= 33 && bytes.subarray(0, 8).equals(signature);
  const ihdrType = isPng ? bytes.subarray(12, 16).toString('latin1') : '';
  return {
    exists: true,
    bytes,
    byteLength: bytes.length,
    isPng: isPng && ihdrType === 'IHDR',
    width: isPng ? bytes.readUInt32BE(16) : null,
    height: isPng ? bytes.readUInt32BE(20) : null,
    bitDepth: isPng ? bytes[24] : null,
    colorType: isPng ? bytes[25] : null,
    hasIend: bytes.includes(Buffer.from('IEND', 'latin1')),
  };
}

let buildResult = null;

/** Run the root `pnpm build` once per process and cache the result. */
export function buildWebApp() {
  if (!buildResult) {
    buildResult = pnpm(repoRoot, ['build']);
  }
  return buildResult;
}

/** All `url:` entries of the generated precache manifest inside sw.js. */
export function precacheUrls(swSource) {
  const urls = new Set();
  for (const match of swSource.matchAll(/url\s*:\s*["']([^"']+)["']/g)) {
    urls.add(match[1]);
  }
  return [...urls].sort();
}
