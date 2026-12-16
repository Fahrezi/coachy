import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Repository root (this file lives in tests/f07/). */
export const REPO_ROOT = join(import.meta.dirname, '..', '..');

/** Sanctioned F07 placeholder script path, relative to the repo root. */
export const PLACEHOLDER_SCRIPT_REL = 'scripts/test-e2e-placeholder.mjs';

/** Absolute path to the sanctioned F07 placeholder script. */
export const PLACEHOLDER_SCRIPT = join(REPO_ROOT, PLACEHOLDER_SCRIPT_REL);

/** Absolute path to the root README. */
export const README_PATH = join(REPO_ROOT, 'README.md');

/** Root scripts fixed by plan.md section "Root scripts (exact names)". */
export const EXPECTED_ROOT_SCRIPTS = {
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

/** Workspace package names fixed by plan.md "Workspace packages". */
export const WORKSPACE_PACKAGE_NAMES = [
  '@coach/web',
  '@coach/api',
  '@coach/shared',
  '@coach/fitness',
  '@coach/planner',
  '@coach/coach-engine',
  '@coach/agent',
  '@coach/storage',
];

export function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function readText(path) {
  return readFileSync(path, 'utf8');
}

/**
 * Run a command synchronously and return exit status plus separated streams.
 * `output` is stdout followed by stderr (convenience for assertions).
 */
export function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    timeout: 300_000,
    ...options,
  });
  const stdout = result.stdout ?? '';
  const stderr = result.stderr ?? '';

  return {
    status: result.status,
    signal: result.signal,
    error: result.error,
    stdout,
    stderr,
    output: `${stdout}${stderr}`,
  };
}

/** Run a pnpm command from the given working directory. */
export function pnpm(cwd, args, options = {}) {
  return run('pnpm', args, { cwd, ...options });
}

/** Run the placeholder script with `node` directly (absolute script path). */
export function runPlaceholderWithNode(cwd, args = [], options = {}) {
  return run('node', [PLACEHOLDER_SCRIPT, ...args], { cwd, ...options });
}

/** Non-empty trimmed lines of a captured stream. */
export function nonEmptyLines(text) {
  return text
    .trim()
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/**
 * Strip pnpm's own script banner lines (`> pkg@version script cwd` and
 * `> command`). The script's own output is whatever remains.
 */
export function stripPnpmBanner(text) {
  return text
    .split(/\r?\n/)
    .filter((line) => !line.startsWith('> '))
    .join('\n');
}

/** Every window of `text` within `radius` chars of a match of `regex`. */
export function matchWindows(text, regex, radius = 300) {
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
  const global = new RegExp(regex.source, flags);
  const windows = [];
  let match;

  while ((match = global.exec(text)) !== null) {
    const start = Math.max(0, match.index - radius);
    const end = Math.min(text.length, match.index + match[0].length + radius);
    windows.push(text.slice(start, end));
    if (match[0].length === 0) {
      global.lastIndex += 1;
    }
  }

  return windows;
}

/** True when some window around `anchor` satisfies `predicate`. */
export function near(text, anchor, predicate, radius = 300) {
  return matchWindows(text, anchor, radius).some((window) => predicate(window));
}

/**
 * Extract every root script name documented as `pnpm <script>` in the README.
 * Built-in pnpm subcommands (`install`, `exec`, ...) are excluded; package
 * filter invocations (`pnpm --filter ...`) do not match the script pattern.
 */
export function extractDocumentedRootScripts(readme) {
  const builtins = new Set([
    'add',
    'audit',
    'bin',
    'config',
    'create',
    'deploy',
    'dlx',
    'env',
    'exec',
    'fetch',
    'help',
    'import',
    'init',
    'install',
    'link',
    'list',
    'ls',
    'outdated',
    'pack',
    'patch',
    'prune',
    'publish',
    'rebuild',
    'remove',
    'root',
    'run',
    'server',
    'setup',
    'store',
    'unlink',
    'up',
    'update',
    'version',
    'why',
  ]);

  const normalized = readme.replace(/\bpnpm\s+run\s+/g, 'pnpm ');
  const scriptPattern = /\bpnpm\s+([a-z][a-z0-9]*(?::[a-z0-9-]+)*)/g;
  const found = new Set();
  let match;

  while ((match = scriptPattern.exec(normalized)) !== null) {
    const name = match[1];
    if (!builtins.has(name)) {
      found.add(name);
    }
  }

  return [...found].sort();
}
