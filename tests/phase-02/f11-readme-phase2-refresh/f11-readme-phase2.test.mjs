/**
 * F11 — README Phase 2 refresh acceptance guards (REQ-F11-1..REQ-F11-6,
 * AC-F11-1..AC-F11-5).
 *
 * Written from the F11 card before reading the delivered README diff shape:
 * the Phase 2 README may change ONLY three regions — the opening summary
 * paragraph, the `packages/shared/` + `packages/storage/` layout lines, and
 * the "what exists / what does not exist yet" section — while every Phase 1
 * README contract (section order, prerequisites `.env` sentence, 11 root
 * scripts, owner-only deploy boundary, `test:e2e` placeholder warning) stays
 * byte-for-byte intact.
 *
 * The fixture `f11-phase1-baseline.md` is the committed pre-F11 README
 * (`git show HEAD:README.md` at the F10 commit `5db4d7e`), i.e. the Phase 01
 * baseline named by the card. Every validator is also exercised against
 * mutated copies of the README (negative controls) and against the Phase 1
 * baseline (which must FAIL the Phase 2 checks) so the guards are proven to
 * bite.
 *
 * Deterministic, no network, fixed fixture data only.
 * Run: node --test tests/phase-02/f11-readme-phase2-refresh/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const README_PATH = join(REPO_ROOT, 'README.md');
const BASELINE_PATH = join(import.meta.dirname, 'f11-phase1-baseline.md');

const README = readFileSync(README_PATH, 'utf8');
const BASELINE = readFileSync(BASELINE_PATH, 'utf8');
const ROOT_MANIFEST = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8'));

/** The 11 root scripts fixed by the Phase 01 root-script contract. */
const CONTRACT_ROOT_SCRIPTS = [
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
];

/** Level-2 headings whose bodies REQ-F11-2 keeps byte-for-byte. */
const UNCHANGED_HEADINGS = [
  'Prerequisites',
  'Install',
  'Run both dev servers',
  'Run one app in dev',
  'Checks',
  'End-to-end tests',
  'Worker dry-run',
  'Deploy (owner only)',
  'Root scripts',
];

const PNPM_BUILTINS = new Set([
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

/** Split markdown on level-2 headings. The pre-heading text is `intro`. */
function splitSections(markdown) {
  const sections = [];
  let heading = 'intro';
  let body = [];

  for (const line of markdown.split(/\r?\n/)) {
    const match = /^##\s+(.*)$/.exec(line);
    if (match) {
      sections.push({ heading, body: body.join('\n') });
      heading = match[1].trim();
      body = [];
    } else {
      body.push(line);
    }
  }
  sections.push({ heading, body: body.join('\n') });
  return sections;
}

function sectionMatching(markdown, headingRegex) {
  return splitSections(markdown).find((section) => headingRegex.test(section.heading));
}

/** Normalize line endings and trailing blank lines for byte-intent compares. */
function normalizeBlock(text) {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .replace(/\n+$/, '');
}

/** Collapse all whitespace (wrapped prose -> one line). */
function flat(text) {
  return text.replace(/\s+/g, ' ').trim();
}

/** Markdown bullet items of a block, with wrapped lines joined. */
function bullets(block) {
  const items = [];
  let current = null;

  for (const line of block.split(/\r?\n/)) {
    if (/^\s*-\s+/.test(line)) {
      if (current !== null) items.push(current);
      current = line.replace(/^\s*-\s+/, '');
    } else if (current !== null && /^\s+\S/.test(line)) {
      current += ` ${line.trim()}`;
    } else if (current !== null) {
      items.push(current);
      current = null;
    }
  }
  if (current !== null) items.push(current);
  return items.map(flat);
}

/** The ```` ```text ```` layout block lines of the Workspace layout section. */
function layoutLines(markdown) {
  const section = sectionMatching(markdown, /^Workspace layout$/);
  assert.ok(section, 'README must have a "Workspace layout" section');
  const block = /```text\n([\s\S]*?)```/.exec(section.body);
  assert.ok(block, 'Workspace layout must contain a ```text block');
  return block[1].split(/\r?\n/).filter((line) => line.length > 0);
}

/** All real workspace package names from apps/* and packages/ manifesets. */
function workspacePackageNames() {
  const names = new Set();
  for (const group of ['apps', 'packages']) {
    const groupDir = join(REPO_ROOT, group);
    if (!existsSync(groupDir)) continue;
    for (const entry of readdirSync(groupDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const manifest = join(groupDir, entry.name, 'package.json');
      if (existsSync(manifest)) {
        names.add(JSON.parse(readFileSync(manifest, 'utf8')).name);
      }
    }
  }
  return names;
}

/** Every `pnpm <script>` name documented in the README (builtins excluded). */
function documentedRootScripts(markdown) {
  const normalized = markdown.replace(/\bpnpm\s+run\s+/g, 'pnpm ');
  const pattern = /\bpnpm\s+([a-z][a-z0-9]*(?::[a-z0-9-]+)*)/g;
  const found = new Set();
  let match;

  while ((match = pattern.exec(normalized)) !== null) {
    if (!PNPM_BUILTINS.has(match[1])) found.add(match[1]);
  }
  return [...found].sort();
}

/**
 * English number words accepted for a derived count (the README states the
 * placeholder count in prose: "Two packages (`coach-engine` and `agent`) ...").
 */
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
  'eleven',
  'twelve',
];

/** A sentence-level negation, used to separate "no X ships yet" from "X ships". */
const NEGATION = /\b(?:no|not|never|without|none|nothing)\b/i;

/**
 * AC-F07-4: the placeholder count is DERIVED from the tree, never a literal.
 * A `packages/<dir>/src/index.ts` that still exports the Phase 1 placeholder
 * constant `PACKAGE_NAME` is a placeholder package; every other package
 * directory carries real code. Measured after Phase 4: 2 placeholders
 * (`coach-engine`, `agent`) and 4 real packages (shared, fitness, planner,
 * storage) — a third placeholder would break the README claim instead of
 * silently passing (F07 card boundary requirement).
 */
function packageInventory() {
  const packagesDir = join(REPO_ROOT, 'packages');
  const entries = readdirSync(packagesDir, { withFileTypes: true }).filter(
    (entry) => entry.isDirectory() && existsSync(join(packagesDir, entry.name, 'package.json')),
  );
  // Guard the derivation: the Phase 4 workspace has six domain packages.
  assert.ok(
    entries.length >= 6,
    `expected at least six packages/* manifests, derived ${entries.length}`,
  );

  const placeholders = [];
  const real = [];
  for (const entry of entries) {
    const indexPath = join(packagesDir, entry.name, 'src', 'index.ts');
    const source = existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : '';
    (source.includes('PACKAGE_NAME') ? placeholders : real).push(entry.name);
  }
  assert.ok(
    placeholders.length < entries.length,
    'derived every package as a placeholder — PACKAGE_NAME detection is broken',
  );
  return { placeholders: placeholders.sort(), real: real.sort() };
}

/** Match a derived count either as a digit or as its English word. */
function countPattern(count) {
  const word = COUNT_WORDS[count];
  return word ? `(?:\\b${count}\\b|\\b${word}\\b)` : `\\b${count}\\b`;
}

/** True when `text` states `count` right before `anchor` inside one sentence. */
function statesCount(text, count, anchor) {
  return new RegExp(`${countPattern(count)}[^.]*${anchor}`, 'i').test(text);
}

/** AC-F11-2 / AC-F07-4: opening summary states the post-Phase 4 workspace honestly. */
function checkSummary(markdown) {
  const problems = [];
  const firstHeading = /^##\s+/m.exec(markdown);
  if (!firstHeading) return ['README must use `##` sections'];
  const intro = flat(markdown.slice(0, firstHeading.index).replace(/^#\s+.*$/m, ''));

  const inventory = packageInventory();

  const required = [
    ['Phase 2 state', /Phase 2/i],
    ['apps/web', /`apps\/web`/],
    ['apps/api', /`apps\/api`/],
    ['packages/*', /`packages\/\*`/],
    ['db/migrations', /`db\/migrations`/],
    ['HOME routes', /Home,?\s+Plan,?\s+Reviews and Settings/i],
    ['health call', /GET \/api\/health/],
    ['Worker serves only health', /serves only[^.]*health/i],
    ['packages/shared', /`packages\/shared`/],
    ['shared zod schemas', /zod\s+(?:schemas|schema)/i],
    ['shared units helpers', /\bunits?\b/i],
    ['shared date helpers', /\bdate\b/i],
    ['shared review enums', /review\s+enums?/i],
    ['shared English translation', /English translation/i],
    ['packages/storage', /`packages\/storage`/],
    ['StorageAdapter', /`StorageAdapter`/],
    ['mergeRecords', /`mergeRecords`/],
    // AC-F07-1(a) / REQ-F07-4: the summary names what now exists (Phase 03/04).
    ['packages/fitness', /`packages\/fitness`/],
    ['fitness model', /fitness model/i],
    ['packages/planner', /`packages\/planner`/],
    ['plan generator', /plan generator/i],
    ['template engine', /template engine/i],
    ['templates/ directory', /`templates\/`/],
    ['parseTemplate', /parseTemplate/],
    ['generatePlan', /generatePlan/],
    ['rebaselinePlan', /rebaselinePlan/],
    ['diffPlans', /diffPlans/],
    // Phase 08 F01 (DR-96 / DR-98): coach-engine is now a real rule-engine
    // package; only `agent` remains a placeholder.
    ['packages/coach-engine', /`packages\/coach-engine`/],
    ['coach-engine rule engine', /rule[- ]engine/i],
    ['coach-engine adjustment pipeline', /adjustment pipeline/i],
  ];
  for (const [label, pattern] of required) {
    if (!pattern.test(intro)) problems.push(`summary missing ${label}`);
  }

  // AC-F07-4: the stale pre-Phase-3 claim is gone, and the placeholder count is
  // the DERIVED one (not a literal), naming every derived placeholder package.
  if (/no training logic/i.test(intro)) {
    problems.push('summary still claims "no training logic" (training logic partly exists)');
  }
  if (!statesCount(intro, inventory.placeholders.length, 'placeholder')) {
    problems.push(
      `summary does not state the derived placeholder count (${inventory.placeholders.length})`,
    );
  }
  for (const name of inventory.placeholders) {
    if (!intro.includes(name)) {
      problems.push(`summary does not name placeholder package ${name}`);
    }
  }

  if (/six\b[^.]*placeholder/i.test(intro)) {
    problems.push('summary still calls all six packages placeholders');
  }

  // REQ-F07-4: the summary still says plainly what does not exist yet.
  if (
    !/(?:no|not|never|without)\b[^.]*\b(?:UI|local database|activity import|rule engine|AI)\b/i.test(
      intro,
    )
  ) {
    problems.push(
      'summary does not say plainly that no UI, storage, import, rule engine or AI ships yet',
    );
  }

  // AC-F07-1(a): capabilities that do not exist yet may not be claimed as shipped.
  // Sentence-level: the legitimate "no UI flow, local database ... ships yet"
  // sentence carries one negation, a positive claim does not.
  for (const sentence of intro.split(/(?<=[.!?])\s+/)) {
    for (const [label, pattern] of [
      ['a local database', /local database/i],
      ['activity import', /activity import/i],
      ['a rule engine', /rule engine/i],
      ['a dashboard UI', /dashboard UI/i],
      ['an onboarding UI', /onboarding UI/i],
      ['an AI coach', /\bAI\b/i],
    ]) {
      if (pattern.test(sentence) && !NEGATION.test(sentence)) {
        problems.push(`summary claims ${label}, which does not exist yet`);
      }
    }
  }
  return problems;
}

/** The packages that carry real code after Phases 2-8 (REQ-F07-1 b, REQ-F01-11). */
const REAL_PACKAGE_DIRS = ['shared', 'storage', 'fitness', 'planner', 'coach-engine'];

/** The one package that is still a Phase 1 placeholder after Phase 8. */
const PLACEHOLDER_PACKAGE_DIRS = ['agent'];

/** Indented layout lines of one package directory. */
function layoutLinesFor(lines, dir) {
  return lines.filter((line) => new RegExp(`^\\s{2}${dir}/`).test(line));
}

/** A layout line of one of the real packages (may differ from the fixture). */
function isRealPackageLine(line) {
  return /^\s{2}(?:shared|storage|fitness|planner|coach-engine)\//.test(line);
}

/** A layout line of the `templates/` entry (the permitted addition). */
function isTemplatesLayoutLine(line) {
  return /^templates\/\s*$/.test(line) || /^\s{2}marathon-2day-v1\.\*/.test(line);
}

/** AC-F11-1 / AC-F07-2: layout block is accurate and only the real package lines changed. */
function checkLayout(markdown, baseline) {
  const problems = [];
  const current = layoutLines(markdown);
  const base = layoutLines(baseline);

  for (const dir of [...REAL_PACKAGE_DIRS, ...PLACEHOLDER_PACKAGE_DIRS]) {
    if (layoutLinesFor(base, dir).length !== 1) {
      return [`baseline layout fixture malformed (${dir} line)`];
    }
    if (layoutLinesFor(current, dir).length !== 1) {
      problems.push(`layout block must keep exactly one ${dir}/ line`);
    }
  }

  // AC-F07-2: only the four real package lines and the two `templates/` lines
  // may differ from the Phase 1 baseline; every other layout line (including
  // coach-engine/ and agent/) stays byte-identical to the fixture.
  const stripAdapted = (lines) =>
    lines.filter((line) => !isRealPackageLine(line) && !isTemplatesLayoutLine(line));
  try {
    assert.deepEqual(stripAdapted(current), stripAdapted(base));
  } catch {
    problems.push(
      'layout lines other than the four real packages and the templates/ entry differ from the Phase 1 baseline',
    );
  }
  const templateLines = current.filter(isTemplatesLayoutLine);
  if (current.length !== base.length + templateLines.length) {
    problems.push(
      `layout block added or removed lines (${base.length} baseline -> ${current.length} current)`,
    );
  }
  if (templateLines.length !== 2) {
    problems.push(
      `layout block must carry exactly two templates/ lines (directory + built-in files), got ${templateLines.length}`,
    );
  }

  const shared = current.find((line) => /^\s{2}shared\//.test(line)) ?? '';
  const storage = current.find((line) => /^\s{2}storage\//.test(line)) ?? '';

  for (const [label, pattern] of [
    ['@coach/shared', /@coach\/shared/],
    ['zod', /zod/i],
    ['schemas', /schema/i],
    ['units', /unit/i],
    ['date helpers', /date/i],
    ['review enums', /review/i],
    ['English translation', /English/i],
    ['translation file', /translation/i],
  ]) {
    if (!pattern.test(shared)) problems.push(`shared layout line missing ${label}`);
  }
  if (/placeholder/i.test(shared) || /arrive in Phase 2/i.test(shared)) {
    problems.push('shared layout line is still described as a placeholder');
  }

  for (const [label, pattern] of [
    ['@coach/storage', /@coach\/storage/],
    ['StorageAdapter', /StorageAdapter/],
    ['mergeRecords', /mergeRecords/],
  ]) {
    if (!pattern.test(storage)) problems.push(`storage layout line missing ${label}`);
  }
  if (/placeholder/i.test(storage) || /Phase 5/i.test(storage)) {
    problems.push('storage layout line is still described as a placeholder');
  }

  // AC-F07-2: packages/fitness and packages/planner describe the real packages.
  const fitness = current.find((line) => /^\s{2}fitness\//.test(line)) ?? '';
  for (const [label, pattern] of [
    ['@coach/fitness', /@coach\/fitness/],
    ['fitness model', /fitness model/i],
    ['VDOT', /\bVDOT\b/],
    ['paces', /\bpaces?\b/i],
    ['readiness', /readiness/i],
  ]) {
    if (!pattern.test(fitness)) problems.push(`fitness layout line missing ${label}`);
  }
  if (/placeholder/i.test(fitness) || /Phase 3/i.test(fitness)) {
    problems.push('fitness layout line is still described as a placeholder');
  }

  const planner = current.find((line) => /^\s{2}planner\//.test(line)) ?? '';
  for (const [label, pattern] of [
    ['@coach/planner', /@coach\/planner/],
    ['template parser', /template/i],
    ['plan generator', /plan generator/i],
    ['plan diff', /diff/i],
    ['re-baseline', /re-?baseline/i],
    ['built-in templates', /built-?in templates?/i],
  ]) {
    if (!pattern.test(planner)) problems.push(`planner layout line missing ${label}`);
  }
  if (/placeholder/i.test(planner) || /Phase 4/i.test(planner)) {
    problems.push('planner layout line is still described as a placeholder');
  }

  // Phase 08 F01 (REQ-F01-11): packages/coach-engine now describes the real
  // rule-engine package; only agent/ keeps the Phase 1 placeholder wording.
  const coachEngine = current.find((line) => /^\s{2}coach-engine\//.test(line)) ?? '';
  for (const [label, pattern] of [
    ['@coach/coach-engine', /@coach\/coach-engine/],
    ['rule engine', /rule[- ]engine/i],
    ['frozen config', /frozen config/i],
    ['adjustment pipeline', /adjustment pipeline/i],
    ['guardrails', /guardrails/i],
  ]) {
    if (!pattern.test(coachEngine)) problems.push(`coach-engine layout line missing ${label}`);
  }
  if (/placeholder/i.test(coachEngine)) {
    problems.push('coach-engine layout line is still described as a placeholder');
  }

  // AC-F07-2: agent/ keeps its placeholder wording verbatim.
  for (const dir of PLACEHOLDER_PACKAGE_DIRS) {
    const line = layoutLinesFor(current, dir)[0];
    if (line !== undefined && line !== layoutLinesFor(base, dir)[0]) {
      problems.push(`placeholder layout line ${dir}/ changed from the Phase 1 baseline`);
    }
    if (line === undefined || !/placeholder/i.test(line)) {
      problems.push(`placeholder layout line ${dir}/ no longer says placeholder`);
    }
  }

  // AC-F07-2 / REQ-F07-3: the templates/ entry names the built-in template
  // directory and both delivered template files.
  const templatesIndex = current.findIndex((line) => /^templates\/\s*$/.test(line));
  if (templatesIndex < 0) {
    problems.push('layout block lacks a templates/ entry');
  } else {
    const fileLine = current[templatesIndex + 1] ?? '';
    if (
      !/templates\/marathon-2day-v1\.json|\bmarathon-2day-v1\.json\b/.test(fileLine) ||
      !/\bmarathon-2day-v1\.csv\b/.test(fileLine)
    ) {
      problems.push(
        'templates/ entry does not name both marathon-2day-v1.json and marathon-2day-v1.csv',
      );
    }
    if (!/built-?in/i.test(fileLine)) {
      problems.push('templates/ entry does not say the template is built in');
    }
  }

  const baseSection = sectionMatching(baseline, /^Workspace layout$/);
  const currentSection = sectionMatching(markdown, /^Workspace layout$/);
  const baseTail = baseSection ? baseSection.body.split(/```\s*\n/).slice(-1)[0] : '';
  const currentTail = currentSection ? currentSection.body.split(/```\s*\n/).slice(-1)[0] : '';
  if (normalizeBlock(baseTail) !== normalizeBlock(currentTail)) {
    problems.push('layout "Root tooling files" paragraph changed');
  }
  return problems;
}

/** AC-F11-3: exists / does-not-exist lists match the Phase 2 inventory. */
function checkWhatExists(markdown, baseline) {
  const problems = [];
  const current = sectionMatching(markdown, /what\s+exists/i);
  const base = sectionMatching(baseline, /what\s+exists/i);
  if (!current) return ['README lacks the "what exists" section'];
  if (!base) return ['baseline fixture lacks the "what exists" section'];

  if (!/does\s+not\s+exist/i.test(current.heading)) {
    problems.push('what-exists heading no longer says what does not exist yet');
  }
  if (!/\*\*Exists now:\*\*/.test(current.body)) problems.push('missing "Exists now" block');
  if (!/\*\*Does not exist yet/.test(current.body)) {
    problems.push('missing "Does not exist yet" block');
  }
  if (!/does\s+not\s+exist|not\s+yet/i.test(current.body)) {
    problems.push('section body does not say what does not exist yet');
  }

  const existsBlock = current.body.split(/\*\*Does not exist yet/i)[0] ?? '';
  const missingBlock = current.body.split(/\*\*Does not exist yet/i)[1] ?? '';
  const baseExistsBlock = base.body.split(/\*\*Does not exist yet/i)[0] ?? '';
  const baseMissingBlock = base.body.split(/\*\*Does not exist yet/i)[1] ?? '';

  const existsBullets = bullets(existsBlock);
  const missingBullets = bullets(missingBlock);
  const baseExistsBullets = bullets(baseExistsBlock);
  const baseMissingBullets = bullets(baseMissingBlock);

  // New shared bullet (REQ-F11-1 item 3).
  const sharedBullet = existsBullets.find((item) => /`packages\/shared`/.test(item));
  if (!sharedBullet) {
    problems.push('"Exists now" lacks a packages/shared bullet');
  } else {
    for (const [label, pattern] of [
      ['zod schemas', /zod\s+schemas?/i],
      ['units helper', /\bunits?\b/i],
      ['date helper', /\bdate\b/i],
      ['review enums', /review\s+enums?/i],
      ['English translation', /English translation/i],
    ]) {
      if (!pattern.test(sharedBullet)) problems.push(`shared bullet missing ${label}`);
    }
  }

  // New storage bullet (REQ-F11-1 item 3).
  const storageBullet = existsBullets.find((item) => /`packages\/storage`/.test(item));
  if (!storageBullet) {
    problems.push('"Exists now" lacks a packages/storage bullet');
  } else {
    for (const [label, pattern] of [
      ['StorageAdapter', /StorageAdapter/],
      ['mergeRecords', /mergeRecords/],
    ]) {
      if (!pattern.test(storageBullet)) problems.push(`storage bullet missing ${label}`);
    }
  }

  // Workspace bullet: the derived real/placeholder inventory, not a literal.
  const inventory = packageInventory();
  const workspaceBullet = existsBullets.find(
    (item) => /`apps\/web`/.test(item) && /`apps\/api`/.test(item) && /`packages\/\*`/.test(item),
  );
  if (!workspaceBullet) {
    problems.push('"Exists now" lacks the workspace bullet');
  } else {
    if (/six\s+placeholder/i.test(workspaceBullet)) {
      problems.push('workspace bullet still calls all six packages placeholders');
    }
    if (!statesCount(workspaceBullet, inventory.real.length, 'real')) {
      problems.push(
        `workspace bullet does not state the derived real-package count (${inventory.real.length})`,
      );
    }
    for (const name of inventory.real) {
      if (!workspaceBullet.includes(name)) {
        problems.push(`workspace bullet does not name real package ${name}`);
      }
    }
    if (!statesCount(workspaceBullet, inventory.placeholders.length, 'placeholder')) {
      problems.push(
        `workspace bullet does not state the derived placeholder count (${inventory.placeholders.length})`,
      );
    }
    for (const name of inventory.placeholders) {
      if (!workspaceBullet.includes(name)) {
        problems.push(`workspace bullet does not name placeholder package ${name}`);
      }
    }
  }

  // AC-F07-1(c): the fitness model and the planner/template engine now exist.
  const fitnessBullet = existsBullets.find((item) => /`packages\/fitness`/.test(item));
  if (!fitnessBullet) {
    problems.push('"Exists now" lacks a packages/fitness bullet');
  } else {
    for (const [label, pattern] of [
      ['fitness model', /fitness model/i],
      ['VDOT', /\bVDOT\b/],
      ['paces', /\bpaces?\b/i],
      ['readiness', /readiness/i],
    ]) {
      if (!pattern.test(fitnessBullet)) problems.push(`fitness bullet missing ${label}`);
    }
  }

  const plannerBullet = existsBullets.find((item) => /`packages\/planner`/.test(item));
  if (!plannerBullet) {
    problems.push('"Exists now" lacks a packages/planner bullet');
  } else {
    for (const [label, pattern] of [
      ['parseTemplate', /parseTemplate/],
      ['generatePlan', /generatePlan/],
      ['rebaselinePlan', /rebaselinePlan/],
      ['diffPlans', /diffPlans/],
      ['built-in template files', /templates\/marathon-2day-v1\.(?:json|csv)/],
    ]) {
      if (!pattern.test(plannerBullet)) problems.push(`planner bullet missing ${label}`);
    }
  }

  // Every other Phase 1 "Exists now" bullet stays verbatim.
  const baseWorkspaceBullet = baseExistsBullets.find(
    (item) => /`apps\/web`/.test(item) && /`packages\/\*`/.test(item),
  );
  for (const baseBullet of baseExistsBullets) {
    if (baseBullet === baseWorkspaceBullet) continue;
    if (!existsBullets.includes(baseBullet)) {
      problems.push(`Phase 1 "Exists now" bullet changed or missing: ${baseBullet.slice(0, 60)}`);
    }
  }

  // AC-F07-1(c) / AC-F07-4: the does-not-exist block may drop what now exists but
  // must stay non-empty (no false completeness claim) and keep the honest list.
  if (missingBullets.length === 0) {
    problems.push('"Does not exist yet" block is empty (false completeness claim)');
  }
  const trainingBullet = missingBullets.find((item) => /^Training (?:logic|features):/i.test(item));
  if (!trainingBullet) {
    problems.push('"Does not exist yet" lacks a training bullet');
  } else {
    if (/\bschemas?\b|\bunits?\b|storage\s+contracts?/i.test(trainingBullet)) {
      problems.push('training bullet still claims schemas/units/storage contracts missing');
    }
    // Training logic now partly exists: these may not be listed as missing.
    for (const [label, pattern] of [
      ['fitness model', /fitness model/i],
      ['plan generator', /plan generator/i],
      ['template engine', /template engine/i],
      // DR-69 B (Phase 05 F03, QA-only, pre-authorized, stricter): Phase 5 delivers
      // the local database and FileExport, so a README that lists either as
      // missing is a false claim. This replaces the Phase-2 "must contain
      // `local database`" arm with its inverse — the guard still bites, on the
      // Phase 5 truth instead of the Phase 2 state.
      ['local database', /local database/i],
      ['export/import', /export\/import/i],
    ]) {
      if (pattern.test(trainingBullet)) {
        problems.push(`training bullet still claims the ${label} is missing`);
      }
    }
    for (const [label, pattern] of [
      ['activity import', /activity import/i],
      ['check-ins', /check-ins/i],
      ['rule engine', /rule engine/i],
      ['onboarding screens', /onboarding/i],
      ['dashboard screens', /dashboard/i],
      ['future-paces screens', /future-paces/i],
      ['demo-data generator', /demo-data generator/i],
    ]) {
      if (!pattern.test(trainingBullet)) problems.push(`training bullet lost ${label}`);
    }
    const laterRange = /Phases\s+(\d+)\s*[–-]\s*11/.exec(trainingBullet);
    if (!laterRange) {
      problems.push('training bullet lost its later-phase range (Phases 5–11)');
    } else if (Number(laterRange[1]) < 5) {
      problems.push(`training bullet claims work from Phases ${laterRange[1]}–11 is still missing`);
    }
  }

  // Later-phase bullets stay verbatim.
  const baseTraining = baseMissingBullets.find((item) =>
    /^Training (?:logic|features):/i.test(item),
  );
  for (const baseBullet of baseMissingBullets) {
    if (baseBullet === baseTraining) continue;
    if (!missingBullets.includes(baseBullet)) {
      problems.push(
        `Phase 1 "Does not exist yet" bullet changed or missing: ${baseBullet.slice(0, 60)}`,
      );
    }
  }
  return problems;
}

/** AC-F11-4: section order, unchanged sections, script/package contracts. */
function checkUnchangedSections(markdown, baseline) {
  const problems = [];
  const currentSections = splitSections(markdown);
  const baseSections = splitSections(baseline);

  if (currentSections.length !== baseSections.length) {
    problems.push(
      `section count changed (baseline ${baseSections.length}, current ${currentSections.length})`,
    );
  }

  for (const heading of UNCHANGED_HEADINGS) {
    const current = currentSections.find((section) => section.heading === heading);
    const base = baseSections.find((section) => section.heading === heading);
    if (!base) {
      problems.push(`baseline fixture missing section "${heading}"`);
      continue;
    }
    if (!current) {
      problems.push(`README is missing the "${heading}" section`);
      continue;
    }
    if (normalizeBlock(current.body) !== normalizeBlock(base.body)) {
      problems.push(`section "${heading}" is not byte-identical to the Phase 1 baseline`);
    }
  }

  const baselineHeadings = baseSections.slice(1, -1).map((section) => section.heading);
  const currentHeadings = currentSections.slice(1, -1).map((section) => section.heading);
  if (JSON.stringify(baselineHeadings) !== JSON.stringify(currentHeadings)) {
    problems.push('level-2 heading order changed');
  }

  const lastHeading = currentSections[currentSections.length - 1]?.heading ?? '';
  if (!/what\s+exists/i.test(lastHeading) || !/does\s+not\s+exist/i.test(lastHeading)) {
    problems.push('last section heading must still say what exists and what does not exist yet');
  }
  return problems;
}

/** AC-F11-4 / REQ-F11-3: exact 11-script inventory, no 12th command. */
function checkScriptInventory(markdown) {
  const problems = [];
  const rootKeys = Object.keys(ROOT_MANIFEST.scripts).sort();
  if (JSON.stringify(rootKeys) !== JSON.stringify(CONTRACT_ROOT_SCRIPTS)) {
    problems.push('root package.json scripts no longer match the 11-script contract');
  }
  const documented = documentedRootScripts(markdown);
  if (JSON.stringify(documented) !== JSON.stringify(CONTRACT_ROOT_SCRIPTS)) {
    problems.push(`README documents pnpm scripts: ${documented.join(', ')}`);
  }
  for (const [label, pattern] of [
    ['pnpm add', /\bpnpm\s+add\b/],
    ['pnpm dlx', /\bpnpm\s+dlx\b/],
    ['npx', /\bnpx\s/],
    ['npm install', /\bnpm\s+(?:install|i|add)\b/],
  ]) {
    if (pattern.test(markdown)) problems.push(`README promotes a dependency command (${label})`);
  }
  return problems;
}

/** AC-F11-4: section order and required anchors. */
function checkSectionOrder(markdown) {
  const problems = [];
  const anchors = [
    ['prerequisites', /\bprerequisites?\b/i],
    ['pnpm install', /pnpm\s+install\b/],
    ['pnpm dev', /pnpm\s+dev(?![:a-z0-9-])/],
    ['pnpm dev:web', /pnpm\s+dev:web\b/],
    ['pnpm dev:api', /pnpm\s+dev:api\b/],
    ['pnpm lint', /pnpm\s+lint\b/],
    ['pnpm typecheck', /pnpm\s+typecheck\b/],
    ['pnpm test', /pnpm\s+test(?![:a-z0-9-])/],
    ['pnpm build', /pnpm\s+build\b/],
    ['pnpm format:check', /pnpm\s+format:check\b/],
    ['pnpm test:e2e', /pnpm\s+test:e2e\b/],
    ['worker dry-run', /pnpm\s+--filter\s+@coach\/api\s+exec\s+wrangler\s+deploy\s+--dry-run/],
    ['pnpm deploy:api', /pnpm\s+deploy:api\b/],
    ['pnpm deploy:web', /pnpm\s+deploy:web\b/],
    ['workspace layout', /\bworkspace\s+layout\b/i],
    ['what exists', /what\s+exists/i],
  ];
  let previous = -1;
  for (const [label, pattern] of anchors) {
    const match = pattern.exec(markdown);
    if (!match) {
      problems.push(`README missing anchor: ${label}`);
      continue;
    }
    if (match.index <= previous) {
      problems.push(`README anchor out of order: ${label}`);
    }
    previous = match.index;
  }
  return problems;
}

/** AC-F11-4: @coach names and --filter targets resolve to real packages. */
function checkPackageReferences(markdown) {
  const problems = [];
  const real = workspacePackageNames();
  const mentioned = new Set(markdown.match(/@coach\/[a-z0-9-]+/g) ?? []);
  for (const name of mentioned) {
    if (!real.has(name)) problems.push(`README references unknown package ${name}`);
  }
  for (const required of ['@coach/api', '@coach/web']) {
    if (!mentioned.has(required)) problems.push(`README no longer references ${required}`);
  }
  const filtered = [...markdown.matchAll(/(?:--filter|-F)\s+(@coach\/[a-z0-9-]+)/g)].map(
    (match) => match[1],
  );
  if (filtered.length === 0) problems.push('README documents no filtered pnpm command');
  for (const name of filtered) {
    if (!real.has(name)) problems.push(`README filters on unknown package ${name}`);
  }
  if (!/pnpm\s+--filter\s+@coach\/api\s+exec\s+wrangler\s+deploy\s+--dry-run/.test(markdown)) {
    problems.push('Worker dry-run command changed');
  }
  return problems;
}

/** AC-F11-5 + DR-13 B: no .env instruction, secret, assignment or external URL. */
function checkEnvAndSafety(markdown, baseline) {
  const problems = [];
  const envLines = markdown.split(/\r?\n/).filter((line) => /\.env\b/.test(line));
  const baseEnvLines = baseline.split(/\r?\n/).filter((line) => /\.env\b/.test(line));

  if (envLines.length !== 1) {
    problems.push(`expected exactly one .env line (negated prerequisite), got ${envLines.length}`);
  }
  for (const line of envLines) {
    if (!/\b(?:no|not|never|without|none)\b/i.test(line)) {
      problems.push(`non-negated .env mention: ${line}`);
    }
    if (!/\bphase\s*1\b/i.test(line) || !/\bsecrets?\b/i.test(line)) {
      problems.push(`.env line is not the Phase 1 prerequisites sentence: ${line}`);
    }
  }
  if (JSON.stringify(envLines) !== JSON.stringify(baseEnvLines)) {
    problems.push('the .env prerequisite sentence is not byte-identical to the Phase 1 baseline');
  }

  if (/\.env\.example|\.dev\.vars/i.test(markdown)) {
    problems.push('README mentions .env.example or .dev.vars');
  }
  if (
    /\b(?:API_KEY|API_TOKEN|SECRET|CLIENT_SECRET|PRIVATE_KEY|ACCESS_KEY|AUTH_TOKEN|PASSWORD)\b\s*[:=]/i.test(
      markdown,
    )
  ) {
    problems.push('README contains an env-var/secret assignment');
  }
  for (const pattern of [
    /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
    /\bAKIA[0-9A-Z]{16}\b/,
    /\bsk-[A-Za-z0-9]{16,}\b/,
    /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
  ]) {
    if (pattern.test(markdown)) problems.push('README contains a secret-shaped value');
  }

  for (const name of ['.env', '.env.local', '.env.example', '.dev.vars']) {
    if (existsSync(join(REPO_ROOT, name))) problems.push(`repository root contains ${name}`);
  }
  for (const entry of readdirSync(REPO_ROOT)) {
    if (entry.startsWith('.env.') || entry === '.env' || entry === '.dev.vars') {
      problems.push(`repository root contains env file ${entry}`);
    }
  }

  for (const url of markdown.match(/https?:\/\/[^\s`)"'<>]+/g) ?? []) {
    const host = /^https?:\/\/([^/:]+)/i.exec(url)?.[1]?.toLowerCase() ?? '';
    if (!['localhost', '127.0.0.1'].includes(host)) {
      problems.push(`README references external URL: ${url}`);
    }
  }

  for (const line of markdown.split(/\r?\n/)) {
    if (
      /\b(?:wrangler\s+(?:pages\s+)?deploy|pnpm\s+--filter\s+@coach\/(?:api|web)\s+(?:exec\s+wrangler\s+)?deploy)\b/i.test(
        line,
      ) &&
      !/--dry-run\b/.test(line)
    ) {
      problems.push(`README documents a real deploy command: ${line}`);
    }
  }
  if (/\bwrangler\s+pages\s+deploy\b/i.test(markdown)) {
    problems.push('README documents wrangler pages deploy');
  }
  return problems;
}

const ALL_ACCEPTANCE_CHECKS = [
  ['summary', (text) => checkSummary(text)],
  ['layout', (text) => checkLayout(text, BASELINE)],
  ['what-exists', (text) => checkWhatExists(text, BASELINE)],
  ['unchanged-sections', (text) => checkUnchangedSections(text, BASELINE)],
  ['script-inventory', (text) => checkScriptInventory(text)],
  ['section-order', (text) => checkSectionOrder(text)],
  ['package-references', (text) => checkPackageReferences(text)],
  ['env-and-safety', (text) => checkEnvAndSafety(text, BASELINE)],
];

describe('F11 README Phase 2 acceptance (AC-F11-1..AC-F11-5)', () => {
  it('AC-F11-1: layout describes packages/shared and packages/storage, others unchanged', () => {
    assert.deepEqual(checkLayout(README, BASELINE), []);
  });

  it('AC-F11-2: summary states the post-Phase 2 workspace without false claims', () => {
    assert.deepEqual(checkSummary(README), []);
  });

  it('AC-F11-3: what-exists lists shared + storage and fixes the does-not-exist list', () => {
    assert.deepEqual(checkWhatExists(README, BASELINE), []);
  });

  it('AC-F11-4: section order, byte-identical Phase 1 sections and 11-script inventory hold', () => {
    assert.deepEqual(checkUnchangedSections(README, BASELINE), []);
    assert.deepEqual(checkScriptInventory(README), []);
    assert.deepEqual(checkSectionOrder(README), []);
    assert.deepEqual(checkPackageReferences(README), []);
  });

  it('AC-F11-5: no .env instruction, secret, assignment or external URL; no 12th pnpm command', () => {
    assert.deepEqual(checkEnvAndSafety(README, BASELINE), []);
  });

  it('all F11 validators pass together on the delivered README (single problem list empty)', () => {
    const problems = ALL_ACCEPTANCE_CHECKS.flatMap(([name, check]) =>
      check(README).map((problem) => `${name}: ${problem}`),
    );
    assert.deepEqual(problems, []);
  });

  it('Phase 1 baseline fixture is the pre-F11 README and WOULD have failed the Phase 2 checks', () => {
    // The fixture must be the Phase 1 baseline (not a copy of the new README).
    assert.match(BASELINE, /## What exists in Phase 1 — and what does not exist yet/);
    assert.match(BASELINE, /placeholder stub \(schemas arrive in Phase 2\)/);

    // The Phase 2 content checks fail on the pre-F11 README (red-first evidence).
    for (const name of ['summary', 'layout', 'what-exists']) {
      const check = ALL_ACCEPTANCE_CHECKS.find(([label]) => label === name)[1];
      assert.ok(
        check(BASELINE).length > 0,
        `the ${name} guard does not bite on the pre-F11 Phase 1 README`,
      );
    }

    // The preservation guards pass on the baseline by construction: they pin
    // what the Phase 2 README must keep, not what it must change.
    for (const name of [
      'unchanged-sections',
      'script-inventory',
      'section-order',
      'package-references',
      'env-and-safety',
    ]) {
      const check = ALL_ACCEPTANCE_CHECKS.find(([label]) => label === name)[1];
      assert.deepEqual(
        check(BASELINE),
        [],
        `the ${name} preservation guard should hold on the Phase 1 baseline`,
      );
    }
  });
});

describe('F11 negative controls — a violating README must fail the guard', () => {
  const mutate = (from, to) => {
    assert.ok(README.includes(from), `mutation anchor missing in README: ${from}`);
    return README.replace(from, to);
  };

  it('12th pnpm command (Phase 2 QA runner) is rejected', () => {
    const mutated = mutate(
      'pnpm format:check\n```',
      'pnpm format:check\npnpm vitest run --config tests/phase-02/vitest.config.ts\n```',
    );
    assert.ok(checkScriptInventory(mutated).length > 0);
  });

  it('non-existent @coach package or --filter target is rejected', () => {
    const mutated = mutate(
      '## Prerequisites\n',
      'See `@coach/ghost` and `pnpm --filter @coach/ghost dev` for details.\n\n## Prerequisites\n',
    );
    assert.ok(checkPackageReferences(mutated).length > 0);
  });

  it('.env instruction or assignment is rejected', () => {
    const instruction = mutate(
      '- No secrets and no `.env` files are needed in Phase 1.',
      '- Create a `.env` file with `API_KEY=your-key-here`.',
    );
    assert.ok(checkEnvAndSafety(instruction, BASELINE).length > 0);

    const assignment = mutate(
      '## Prerequisites\n',
      'Set `API_KEY=1234567890abcdef` before running.\n\n## Prerequisites\n',
    );
    assert.ok(checkEnvAndSafety(assignment, BASELINE).length > 0);

    const example = mutate(
      'No secrets and no `.env` files',
      'No secrets and no `.env.example` file',
    );
    assert.ok(checkEnvAndSafety(example, BASELINE).length > 0);
  });

  it('external URL is rejected', () => {
    const mutated = mutate(
      '## Prerequisites\n',
      'Docs: http://example.com/setup\n\n## Prerequisites\n',
    );
    assert.ok(checkEnvAndSafety(mutated, BASELINE).length > 0);
  });

  it('a claimed-but-missing feature in the summary is rejected', () => {
    const mutated = mutate(
      'and no UI flow,\nlocal database, activity import, rule engine evaluation or AI ships yet.',
      'and the local database, the rule engine, activity import or AI ships yet.',
    );
    assert.ok(checkSummary(mutated).length > 0);

    const sixPlaceholders = mutate(
      'One package (`agent`) is still a placeholder',
      'all six packages are placeholder stubs',
    );
    assert.ok(checkSummary(sixPlaceholders).length > 0);
  });

  it('a placeholder layout line or wrong shared/storage description is rejected', () => {
    const placeholder = mutate(
      '@coach/shared — zod schemas, units/date helpers, review enums + English translation',
      '@coach/shared — placeholder stub (schemas arrive in Phase 2)',
    );
    assert.ok(checkLayout(placeholder, BASELINE).length > 0);

    const missingStorage = mutate(
      '@coach/storage — StorageAdapter interface and mergeRecords',
      '@coach/storage — helper package',
    );
    assert.ok(checkLayout(missingStorage, BASELINE).length > 0);

    const restartTooling = mutate(
      'Root tooling files: `package.json`',
      'Root tooling files: `package.json` (updated)',
    );
    assert.ok(checkLayout(restartTooling, BASELINE).length > 0);

    const placeholderCoachEngine = mutate(
      '@coach/coach-engine — rule engine: frozen config, adjustment pipeline + guardrails (Phase 8)',
      '@coach/coach-engine — placeholder stub, pure (Phases 18 and later)',
    );
    assert.ok(checkLayout(placeholderCoachEngine, BASELINE).length > 0);
  });

  it('a does-not-exist list that still claims schemas/units/storage contracts fail', () => {
    // DR-69 B (Phase 05 F03, QA-only, pre-authorized): the mutation anchor is the
    // *current* training bullet (Phase 5 removed `local database and
    // export/import` from it, REQ-F03-10). The false claim the arm injects is
    // unchanged, so the bite control still proves the guard rejects a README that
    // re-declares delivered work as missing.
    const mutated = mutate(
      '- Training features: activity import, check-ins and the review screens, the rule engine and its\n  adjustments, onboarding, dashboard and future-paces screens, the demo-data generator\n  (Phases 5–11).',
      '- Training features: schemas, units, storage contracts, fitness model, plan generator, local\n  database and export/import, activity import, check-ins, rule engine, onboarding and dashboard\n  UI, demo-data generator (Phases 2–11).',
    );
    const problems = checkWhatExists(mutated, BASELINE);

    assert.ok(problems.length > 0);
    // The injected false claims are named, so the arm cannot pass on an
    // unrelated complaint.
    assert.ok(problems.some((problem) => /schemas|units|storage contracts/.test(problem)));
    assert.ok(problems.some((problem) => /local database/.test(problem)));
    assert.ok(problems.some((problem) => /export\/import/.test(problem)));
  });

  it('a drop of a Phase 1 exists-now bullet is rejected', () => {
    const mutated = mutate('- The `pnpm test:e2e` placeholder notice.\n', '');
    assert.ok(checkWhatExists(mutated, BASELINE).length > 0);
  });

  it('an edit to an unchanged section (deploy boundary, prerequisites, e2e warning) is rejected', () => {
    const deploy = mutate('**Agents never run them**', '**Agents may run them**');
    assert.ok(checkUnchangedSections(deploy, BASELINE).length > 0);

    const e2e = mutate(
      'Real browser end-to-end coverage\n(Playwright) arrives in Phase 9',
      'Real browser end-to-end coverage\n(Playwright) arrives in Phase 12',
    );
    assert.ok(checkUnchangedSections(e2e, BASELINE).length > 0);

    const prereq = mutate('Node.js 20 or newer', 'Node.js 22 or newer');
    assert.ok(checkUnchangedSections(prereq, BASELINE).length > 0);
  });

  it('a removed e2e placeholder warning or reordered section is rejected', () => {
    const removedWarning = mutate(
      '**Placeholder warning:** `pnpm test:e2e` runs no tests in Phase 1.',
      '**Note:** `pnpm test:e2e` runs tests.',
    );
    assert.ok(checkUnchangedSections(removedWarning, BASELINE).length > 0);

    const reordered = mutate('## Install\n', '## Install (moved)\n');
    assert.ok(checkUnchangedSections(reordered, BASELINE).length > 0);
  });

  it('an extra heading/section is rejected', () => {
    const mutated = mutate('## Prerequisites\n', '## Extra\n\n## Prerequisites\n');
    assert.ok(checkUnchangedSections(mutated, BASELINE).length > 0);
  });

  it('all mutated READMEs are rejected by the combined validator', () => {
    const mutations = [
      (text) =>
        text.replace(
          'pnpm format:check\n```',
          'pnpm format:check\npnpm vitest run --config tests/phase-02/vitest.config.ts\n```',
        ),
      (text) =>
        text.replace(
          'No secrets and no `.env` files are needed in Phase 1.',
          'Create a `.env` file with `API_KEY=your-key-here`.',
        ),
      (text) =>
        text.replace(
          'and no UI flow,\nlocal database, activity import, rule engine evaluation or AI ships yet.',
          'and the local database, the rule engine, activity import or AI ships yet.',
        ),
      (text) =>
        text.replace(
          '@coach/shared — zod schemas, units/date helpers, review enums + English translation',
          '@coach/shared — placeholder stub (schemas arrive in Phase 2)',
        ),
    ];
    for (const mutateText of mutations) {
      const mutated = mutateText(README);
      assert.notEqual(mutated, README, 'mutation did not change the README');
      const problems = ALL_ACCEPTANCE_CHECKS.flatMap(([name, check]) =>
        check(mutated).map((problem) => `${name}: ${problem}`),
      );
      assert.ok(problems.length > 0, 'combined validator accepted a violating README');
    }
  });
});
