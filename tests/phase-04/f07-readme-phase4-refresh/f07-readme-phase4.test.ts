/**
 * Phase 04 F07 QA acceptance — `README.md` Phase 4 refresh (`B-03-01`)
 * (AC-F07-3, AC-F07-4, AC-F07-5 and the REQ-F07-2/REQ-F07-4 honesty arms).
 *
 * Written from the F07 card and the plan before reading the delivered README,
 * as an INDEPENDENT second opinion to the Phase 02 F11 guard suite: the F11
 * validators (`tests/phase-02/f11-readme-phase2-refresh`) own the three-region
 * diff, the layout block and the exists/does-not-exist structure; this suite
 * owns the facts neither of them can see — that every README path resolves,
 * that the derived placeholder inventory is the tree's, that every capability
 * the README attributes to a package is a real barrel export, that the
 * 11-script inventory is intact with no QA runner documented (DR-21), and the
 * security/privacy clauses.
 *
 * Deterministic: local files only, synthetic temp trees, no network, no clock.
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const REPO_ROOT = resolve(import.meta.dirname, '..', '..', '..');
const README = readFileSync(join(REPO_ROOT, 'README.md'), 'utf8');
const ROOT_MANIFEST = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8')) as {
  scripts: Record<string, string>;
};

/** Flatten wrapped markdown prose onto one line. */
const flat = (text: string): string => text.replace(/\s+/g, ' ').trim();

/** The opening summary paragraph (before the first `##` section). */
function summaryParagraph(markdown: string): string {
  const firstHeading = /^##\s+/m.exec(markdown);
  const intro = firstHeading ? markdown.slice(0, firstHeading.index) : markdown;
  return flat(intro.replace(/^#\s+.*$/m, ''));
}

const COUNT_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
];

/** The derived count stated right before `anchor` inside one sentence. */
function statesCount(text: string, count: number, anchor: string): boolean {
  const word = COUNT_WORDS[count];
  const quantity = word ? `(?:\\b${count}\\b|\\b${word}\\b)` : `\\b${count}\\b`;
  return new RegExp(`${quantity}[^.]*${anchor}`, 'i').test(text);
}

/** Package directory names under `<root>/packages` that carry a manifest. */
function packageDirs(root: string): string[] {
  const packagesDir = join(root, 'packages');
  if (!existsSync(packagesDir)) return [];
  return readdirSync(packagesDir, { withFileTypes: true })
    .filter(
      (entry) => entry.isDirectory() && existsSync(join(packagesDir, entry.name, 'package.json')),
    )
    .map((entry) => entry.name)
    .sort();
}

/**
 * AC-F07-4: the placeholder inventory derived from the tree — a package whose
 * `src/index.ts` still exports the Phase 1 placeholder constant `PACKAGE_NAME`
 * is a placeholder, every other package carries real code.
 */
function placeholderPackages(root: string): string[] {
  return packageDirs(root).filter((dir) => {
    const indexPath = join(root, 'packages', dir, 'src', 'index.ts');
    return existsSync(indexPath) && readFileSync(indexPath, 'utf8').includes('PACKAGE_NAME');
  });
}

/** Every backticked path token in `markdown` that starts at a repo root. */
function documentedPaths(markdown: string): string[] {
  const tokens = [...markdown.matchAll(/`([A-Za-z0-9_./*-]+)`/g)].map((match) => match[1]);
  return tokens.filter(
    (token) =>
      /^(?:apps|packages|db|scripts|docs|tests|templates)\//.test(token) && !token.includes('*'),
  );
}

/** Every `pnpm <script>` name documented in `markdown` (builtins excluded). */
function documentedScripts(markdown: string): string[] {
  const builtins = new Set([
    'add',
    'audit',
    'config',
    'create',
    'deploy',
    'dlx',
    'env',
    'exec',
    'install',
    'link',
    'list',
    'ls',
    'publish',
    'remove',
    'run',
    'store',
    'update',
    'why',
  ]);
  const normalized = markdown.replace(/\bpnpm\s+run\s+/g, 'pnpm ');
  const pattern = /\bpnpm\s+([a-z][a-z0-9]*(?::[a-z0-9-]+)*)/g;
  const found = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(normalized)) !== null) {
    if (!builtins.has(match[1])) found.add(match[1]);
  }
  return [...found].sort();
}

/** Source text of every file under `<repo>/packages/<pkg>/src`. */
function packageSources(pkg: string): string {
  const srcDir = join(REPO_ROOT, 'packages', pkg, 'src');
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : full.endsWith('.ts') ? [full] : [];
    });
  return walk(srcDir)
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');
}

/** True when `sources` exports the binding `name`. */
function exportsName(sources: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\bexport\\b[^;]*\\b${escaped}\\b`).test(sources);
}

const SENTENCE_NEGATION = /\b(?:no|not|never|without|none|nothing)\b/i;

describe('F07 README paths resolve (REQ-F07-3 / AC-F07-5)', () => {
  it('every backticked README path exists in the tree', () => {
    const paths = documentedPaths(README);
    // Guard the guard: the refreshed README really does name repo paths.
    expect(paths.length).toBeGreaterThanOrEqual(8);
    const missing = paths.filter((token) => !existsSync(join(REPO_ROOT, token)));
    expect(missing).toEqual([]);
  });

  it('the built-in template files named in the README exist and parse', () => {
    const jsonPath = join(REPO_ROOT, 'templates', 'marathon-2day-v1.json');
    const csvPath = join(REPO_ROOT, 'templates', 'marathon-2day-v1.csv');
    expect(existsSync(jsonPath)).toBe(true);
    expect(existsSync(csvPath)).toBe(true);
    expect(README).toContain('`templates/marathon-2day-v1.json`');
    expect(README).toContain('`templates/marathon-2day-v1.csv`');

    const template = JSON.parse(readFileSync(jsonPath, 'utf8')) as { id?: string };
    expect(template.id).toBe('marathon-2day-v1');
    expect(readFileSync(csvPath, 'utf8').split('\n')[0].trim()).toBe(
      'week,day,kind,distance_km,segments',
    );
  });

  it('every `@coach/*` name and `--filter` target resolves to a real manifest', () => {
    const real = new Set<string>();
    for (const group of ['apps', 'packages']) {
      const groupDir = join(REPO_ROOT, group);
      if (!existsSync(groupDir)) continue;
      for (const entry of readdirSync(groupDir, { withFileTypes: true })) {
        const manifest = join(groupDir, entry.name, 'package.json');
        if (entry.isDirectory() && existsSync(manifest)) {
          real.add((JSON.parse(readFileSync(manifest, 'utf8')) as { name: string }).name);
        }
      }
    }
    expect(real.size).toBe(8);
    const mentioned = new Set(README.match(/@coach\/[a-z0-9-]+/g) ?? []);
    for (const name of mentioned) expect(real.has(name)).toBe(true);
    for (const name of README.matchAll(/(?:--filter|-F)\s+(@coach\/[a-z0-9-]+)/g)) {
      expect(real.has(name[1])).toBe(true);
    }
  });
});

describe('F07 derived placeholder inventory (AC-F07-4)', () => {
  it('the tree has exactly one placeholder package (agent) and the README states it', () => {
    // Phase 08 F01 (DR-96 / DR-98, pre-authorized): coach-engine is now a real
    // rule-engine package, so only `agent` remains a placeholder.
    expect(placeholderPackages(REPO_ROOT)).toEqual(['agent']);

    // ... and the summary states the DERIVED count and names the placeholder
    // plus coach-engine as the real rule-engine package.
    const summary = summaryParagraph(README);
    expect(statesCount(summary, 1, 'placeholder')).toBe(true);
    expect(summary).toContain('agent');
    expect(summary).toContain('coach-engine');
    expect(summary).toMatch(/`packages\/coach-engine`[^.]*rule[- ]engine/i);
    expect(/no training logic/i.test(summary)).toBe(false);
  });

  it('a third placeholder package in the tree would break the summary claim', () => {
    const root = mkdtempSync(join(tmpdir(), 'f07-derived-'));
    try {
      for (const dir of [
        'agent',
        'coach-engine',
        'fitness',
        'ghost',
        'planner',
        'shared',
        'storage',
      ]) {
        mkdirSync(join(root, 'packages', dir, 'src'), { recursive: true });
        writeFileSync(
          join(root, 'packages', dir, 'package.json'),
          `${JSON.stringify({ name: `@coach/${dir}`, version: '0.0.0' })}\n`,
        );
        const placeholder = ['agent', 'coach-engine', 'ghost'].includes(dir);
        writeFileSync(
          join(root, 'packages', dir, 'src', 'index.ts'),
          placeholder
            ? `export const PACKAGE_NAME = '@coach/${dir}';\n`
            : 'export const ok = true;\n',
        );
      }

      const derived = placeholderPackages(root);
      expect(derived).toEqual(['agent', 'coach-engine', 'ghost']);

      const summary = summaryParagraph(README);
      // The unchanged README claims "two": the derived count no longer matches,
      // so the claim is rejected instead of silently passing.
      expect(statesCount(summary, derived.length, 'placeholder')).toBe(false);
      expect(derived.filter((name) => summary.includes(name))).toEqual(['agent', 'coach-engine']);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('F07 script inventory and QA-runner silence (REQ-F07-2)', () => {
  it('the root manifest still declares exactly the 11 contracted scripts', () => {
    expect(Object.keys(ROOT_MANIFEST.scripts).sort()).toEqual([
      'build',
      'deploy:api',
      'deploy:web',
      'dev',
      'dev:api',
      'dev:web',
      'format:check',
      'lint',
      'test',
      'test:e2e',
      'typecheck',
    ]);
  });

  it('the README documents exactly those 11 scripts and no 12th command', () => {
    const documented = documentedScripts(README);
    expect(documented).toEqual(Object.keys(ROOT_MANIFEST.scripts).sort());

    const rows = README.split('\n').filter((line) => /^\|\s*`pnpm\s/.test(line));
    expect(rows).toHaveLength(11);
  });

  it('the Phase 02 and Phase 04 QA runners stay undocumented (DR-21)', () => {
    for (const pattern of [
      /vitest\s+run\b/i,
      /node\s+--test\b/i,
      /tests\/phase-0[234]/,
      /--config\s+tests\//,
    ]) {
      expect(README).not.toMatch(pattern);
    }
  });
});

describe('F07 README claims are backed by real exports (REQ-F07-4)', () => {
  /** The README-named planner API -> the exact Phase 04 barrel runtime surface (DR-62). */
  it('the four planner functions the README names are exported by packages/planner', () => {
    const planner = packageSources('planner');
    for (const name of ['parseTemplate', 'generatePlan', 'diffPlans', 'rebaselinePlan']) {
      expect(README).toContain(name);
      expect(exportsName(planner, name)).toBe(true);
    }
    // No over-claim: the README names no planner capability outside the barrel.
    const barrel = readFileSync(join(REPO_ROOT, 'packages', 'planner', 'src', 'index.ts'), 'utf8');
    const valueExports = [...barrel.matchAll(/^export \{([^}]*)\} from/gm)]
      .flatMap((match) => match[1].split(','))
      .map((name) => name.trim())
      .filter((name) => name.length > 0)
      .sort();
    // Phase 10 F01 QA re-pin (DR-125 B, exact and additive): the planner barrel
    // gains `buildPlanIcs` (the `.ics` builder); the runtime surface is 9 -> 10.
    expect(valueExports).toEqual([
      'PLANNER_LIMITS',
      'TemplateValidationError',
      'buildPlanIcs',
      'diffPlans',
      'evaluateExpression',
      'generatePlan',
      'parseExpression',
      'parsePaceToken',
      'parseTemplate',
      'rebaselinePlan',
    ]);
  });

  it('the fitness claims the README makes are real packages/fitness exports', () => {
    const fitness = packageSources('fitness');
    for (const [claim, name] of [
      ['VDOT from a race result', 'vdotFromResult'],
      ['equivalent race times', 'equivalentTime'],
      ['the six training paces', 'trainingPaces'],
      ['goal-feasibility classification', 'feasibility'],
      ['volume and long-run readiness', 'volumeReadiness'],
      ['baseline selection', 'selectBaselineVdot'],
    ] as const) {
      expect(fitness, claim).toMatch(/export/);
      expect(exportsName(fitness, name)).toBe(true);
    }
  });

  it('the storage claims the README makes are real packages/storage exports', () => {
    const storage = packageSources('storage');
    for (const name of ['StorageAdapter', 'mergeRecords']) {
      expect(README).toContain(name);
      expect(exportsName(storage, name)).toBe(true);
    }
  });
});

describe('F07 security and privacy hygiene (AC-F07-5)', () => {
  it('the README carries no script/HTML payload', () => {
    for (const pattern of [
      /<script\b/i,
      /<iframe\b/i,
      /javascript:/i,
      /\bonerror\s*=/i,
      /\bdangerouslySetInnerHTML\b/i,
    ]) {
      expect(README).not.toMatch(pattern);
    }
  });

  it('the README keeps localhost-only URLs and the single negated .env sentence', () => {
    for (const url of README.match(/https?:\/\/[^\s`)"'<>]+/g) ?? []) {
      const host = /^https?:\/\/([^/:]+)/i.exec(url)?.[1]?.toLowerCase() ?? '';
      expect(['localhost', '127.0.0.1']).toContain(host);
    }
    const envLines = README.split('\n').filter((line) => /\.env\b/.test(line));
    expect(envLines).toHaveLength(1);
    expect(envLines[0]).toMatch(SENTENCE_NEGATION);
    expect(envLines[0]).toMatch(/secrets?/i);
    expect(README).not.toMatch(/\.env\.example|\.dev\.vars/);
  });

  it('the owner-only deploy boundary and the Phase 9 e2e notice stay intact', () => {
    expect(flat(README)).toContain('**Agents never run them**; the owner runs them manually.');
    expect(flat(README)).toContain(
      '**Placeholder warning:** `pnpm test:e2e` runs no tests in Phase 1.',
    );
    expect(README).toMatch(/\(Playwright\) arrives in Phase 9/);
    for (const line of README.split('\n')) {
      if (/\bwrangler\s+(?:pages\s+)?deploy\b/i.test(line)) expect(line).toMatch(/--dry-run\b/);
    }
  });

  it('the privacy invariants are unchanged: on-device training data, no paid service', () => {
    const text = flat(README);
    expect(text).toContain('**M1 stores training data only on the device**');
    expect(text).toMatch(/no paid or third-party hosted service is used/);
    for (const sentence of text.split(/(?<=[.!?])\s+/)) {
      if (
        /\btraining data\b/i.test(sentence) &&
        /\b(?:sent|uploaded|synced|shared)\b/i.test(sentence)
      ) {
        expect(sentence).toMatch(SENTENCE_NEGATION);
      }
    }
  });
});
