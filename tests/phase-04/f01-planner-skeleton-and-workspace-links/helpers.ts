/**
 * Shared read-only helpers for the Phase 04 F01 acceptance tests.
 *
 * Deterministic: fixed paths, local files only, no network, no clock, no
 * randomness, no writes outside the OS temp directory (guard-bite copy).
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const REPO_ROOT = resolve(import.meta.dirname, '..', '..', '..');
export const PLANNER_DIR = join(REPO_ROOT, 'packages', 'planner');
export const PLANNER_SRC = join(PLANNER_DIR, 'src');

export function readJson<T = Record<string, unknown>>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, 'utf8')) as T;
}

export function readText(filePath: string): string {
  return readFileSync(filePath, 'utf8');
}

/** Recursively list files under `dir` as sorted POSIX-style relative paths. */
export function listFiles(dir: string, prefix = ''): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      return entry.isDirectory() ? listFiles(join(dir, entry.name), relativePath) : [relativePath];
    })
    .sort();
}

/** All static/dynamic import and re-export specifiers in a TypeScript source. */
export function importSpecifiers(source: string): string[] {
  const specifiers: string[] = [];
  for (const match of source.matchAll(/(?:from|import)\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    specifiers.push(match[1]);
  }
  for (const match of source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) {
    specifiers.push(match[1]);
  }
  return specifiers;
}

export interface LockfileDependency {
  specifier?: string;
  version?: string;
}

export interface LockfileImporter {
  raw: string;
  empty: boolean;
  groups: string[];
  dependencies: Record<string, LockfileDependency>;
  devDependencies: Record<string, LockfileDependency>;
  optionalDependencies: Record<string, LockfileDependency>;
}

/**
 * Parse the `importers:` block of `pnpm-lock.yaml` into an exact map of
 * importer path -> importer block (dependencies, devDependencies,
 * optionalDependencies).
 */
export function parseLockfileImporters(lockText: string): Map<string, LockfileImporter> {
  const section = lockText.split('\nimporters:\n')[1]?.split('\npackages:\n')[0] ?? '';
  const importers = new Map<string, LockfileImporter>();
  let current: LockfileImporter | null = null;
  let group:
    | keyof Pick<LockfileImporter, 'dependencies' | 'devDependencies' | 'optionalDependencies'>
    | null = null;
  let dep: LockfileDependency | null = null;

  for (const line of section.split('\n')) {
    if (line.trim().length === 0) continue;

    const header = line.match(/^ {2}(\S+):(.*)$/);
    if (header) {
      current = {
        raw: line,
        empty: header[2].includes('{}'),
        groups: [],
        dependencies: {},
        devDependencies: {},
        optionalDependencies: {},
      };
      importers.set(header[1], current);
      group = null;
      dep = null;
      continue;
    }
    if (!current) continue;
    current.raw = `${current.raw}\n${line}`;

    const groupMatch = line.match(/^ {4}(\w+):$/);
    if (groupMatch) {
      group = groupMatch[1] as typeof group;
      current.groups.push(groupMatch[1]);
      dep = null;
      continue;
    }

    const depMatch = line.match(/^ {6}'?([@\w./-]+)'?:$/);
    if (depMatch && group) {
      dep = {};
      current[group][depMatch[1]] = dep;
      continue;
    }

    const valueMatch = line.match(/^ {8}(specifier|version): (.+)$/);
    if (valueMatch && group && dep) {
      dep[valueMatch[1] as 'specifier' | 'version'] = valueMatch[2].replace(/^['"]|['"]$/g, '');
    }
  }

  return importers;
}

/**
 * Run `node --test <file>` in an arbitrary working directory (used for guard
 * bite checks against a mutated temp copy of the tree).
 */
export function runNodeTest(cwd: string, relPath: string) {
  const result = spawnSync(process.execPath, ['--test', relPath], {
    cwd,
    encoding: 'utf8',
    timeout: 120_000,
  });
  return {
    status: result.status,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}`,
  };
}
