/**
 * F03 — Web app shell: shared helpers for the QA acceptance suite.
 *
 * Everything here is test-only tooling: file walking, JSON reading, pnpm
 * invocation, and the jsdom DOM probe that renders the real route tree with
 * React 19 + react-router MemoryRouter (the planned AC-F03-1 test shape).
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

/** Repository root (this file lives in tests/f03/). */
export const repoRoot = path.join(import.meta.dirname, '..', '..');
export const webDir = path.join(repoRoot, 'apps/web');
export const webSrcDir = path.join(webDir, 'src');
export const probeEntry = path.join(import.meta.dirname, 'probe', 'entry.mjs');

/**
 * Route/label map from the Phase 09 feature card interface contract (DR-110 D):
 * the seven primary destinations, in order, each marking its own nav link.
 */
export const ROUTES = [
  { path: '/', label: 'Home', title: 'Welcome back' },
  { path: '/plan', label: 'Plan', title: 'Plan' },
  { path: '/trends', label: 'Trends', title: 'Trends' },
  { path: '/advice', label: 'Advice', title: 'Advice' },
  { path: '/strength', label: 'Strength', title: 'Strength' },
  { path: '/fitness', label: 'Fitness', title: 'Fitness' },
  { path: '/settings', label: 'Settings', title: 'Settings' },
];

/** Pages reachable in-page and intentionally outside the primary nav (DR-110 D). */
export const SECONDARY_ROUTES = [
  { path: '/onboarding', title: 'Onboarding' },
  { path: '/activity/01J000000000000000000000A1', title: 'Activity' },
  { path: '/reviews', title: 'Reviews' },
];

export const NOT_FOUND = { path: '/nope', title: 'Not found' };

/** Expected nav entries in order (AC-F03-3). */
export const NAV_LINKS = ROUTES.map((route) => ({ label: route.label, href: route.path }));

/** Route files required by REQ-F03-5 and Phase 09 F01 (relative to apps/web). */
export const ROUTE_FILES = [
  'src/routes/HomePage.tsx',
  'src/routes/PlanPage.tsx',
  'src/routes/ActivityPage.tsx',
  'src/routes/TrendsPage.tsx',
  'src/routes/AdvicePage.tsx',
  'src/routes/StrengthPage.tsx',
  'src/routes/FitnessPage.tsx',
  'src/routes/ReviewsPage.tsx',
  'src/routes/SettingsPage.tsx',
  'src/routes/OnboardingPage.tsx',
  'src/routes/NotFoundPage.tsx',
];

export function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

export function readText(filePath) {
  return readFileSync(filePath, 'utf8');
}

const DEFAULT_SOURCE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.css', '.html'];

/** Recursively collect files under `dir` (skips node_modules, dist, .vite). */
export function walkFiles(dir, extensions = DEFAULT_SOURCE_EXTENSIONS) {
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

/** Source files under apps/web/src, production-only unless includeTests. */
export function sourceFiles({ includeTests = false } = {}) {
  const all = walkFiles(webSrcDir);
  return includeTests ? all : all.filter((file) => !isTestFile(file));
}

export function relativeToRepo(filePath) {
  return path.relative(repoRoot, filePath);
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

/**
 * Tap-target height estimate for a Tailwind class string, per REQ-F03-8:
 * explicit `min-h-*` / `h-*` of at least 44 px, or vertical padding that
 * reaches 44 px with a conservative 20 px line box.
 */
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
};

export function tapTargetHeightPx(className) {
  const classes = String(className ?? '')
    .split(/\s+/)
    .filter(Boolean);
  let explicit = 0;
  for (const token of classes) {
    const arbitrary = token.match(/^(?:min-h|h)-\[(\d+(?:\.\d+)?)px\]$/);
    if (arbitrary) {
      explicit = Math.max(explicit, Number(arbitrary[1]));
      continue;
    }
    const scaled = token.match(/^(?:min-h|h)-(\d+(?:\.\d+)?)$/);
    if (scaled && SPACING_PX[scaled[1]] !== undefined) {
      explicit = Math.max(explicit, SPACING_PX[scaled[1]]);
    }
  }
  if (explicit > 0) return explicit;

  let paddingY = 0;
  for (const token of classes) {
    const arbitraryPad = token.match(/^py-\[(\d+(?:\.\d+)?)px\]$/);
    if (arbitraryPad) {
      paddingY = Math.max(paddingY, Number(arbitraryPad[1]) * 2);
      continue;
    }
    const pad = token.match(/^py-(\d+(?:\.\d+)?)$/);
    if (pad && SPACING_PX[pad[1]] !== undefined) {
      paddingY = Math.max(paddingY, SPACING_PX[pad[1]] * 2);
      continue;
    }
    const allPad = token.match(/^p-(\d+(?:\.\d+)?)$/);
    if (allPad && SPACING_PX[allPad[1]] !== undefined) {
      paddingY = Math.max(paddingY, SPACING_PX[allPad[1]] * 2);
    }
  }
  return paddingY > 0 ? paddingY + 20 : 0;
}

let cachedProbe = null;

/**
 * Bundle the DOM probe with esbuild and run it under Node with jsdom.
 * Returns `{ report, status, stderr }`; throws when the probe cannot run.
 */
export function runDomProbe() {
  if (cachedProbe) return cachedProbe;

  const esbuildDir = locateEsbuild();
  const requireFromEsbuild = createRequire(path.join(esbuildDir, 'package.json'));
  const esbuild = requireFromEsbuild(esbuildDir);

  const workDir = mkdtempSync(path.join(tmpdir(), 'f03-probe-'));
  const outfile = path.join(workDir, 'probe.mjs');
  try {
    // The probe imports `jsdom` at runtime; point it at apps/web's install.
    symlinkSync(path.join(webDir, 'node_modules'), path.join(workDir, 'node_modules'), 'dir');

    esbuild.buildSync({
      entryPoints: [probeEntry],
      outfile,
      bundle: true,
      platform: 'node',
      format: 'esm',
      target: 'node20',
      external: ['jsdom'],
      logLevel: 'silent',
      nodePaths: [path.join(webDir, 'node_modules')],
      jsx: 'automatic',
      banner: {
        js: 'const __F03_ENV__ = { DEV: true, PROD: false, MODE: "test", BASE_URL: "/" };',
      },
      define: {
        'import.meta.env': '__F03_ENV__',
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
    const startMarker = '__F03_PROBE_START__';
    const endMarker = '__F03_PROBE_END__';
    const startIndex = stdout.indexOf(startMarker);
    const endIndex = stdout.indexOf(endMarker);

    if (result.status !== 0 || startIndex === -1 || endIndex === -1) {
      throw new Error(
        `DOM probe failed (exit ${result.status}).\nSTDOUT:\n${stdout}\nSTDERR:\n${stderr}`,
      );
    }

    const json = stdout.slice(startIndex + startMarker.length, endIndex).trim();
    cachedProbe = { report: JSON.parse(json), status: result.status, stderr };
    return cachedProbe;
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}
