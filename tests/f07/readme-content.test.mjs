/**
 * F07 — README content and ordering contract.
 *
 * REQ-F07-3/5/6, AC-F07-6: README documents, in order, the project summary,
 * prerequisites, install, dev servers, per-app dev, checks, test:e2e placeholder
 * warning, Worker dry-run, owner-only deploys, workspace layout, and a
 * "what exists / what does not exist yet" section. Also pins the prerequisites,
 * ports, no-paid service, local-only M1, health-only Worker, and manual owner
 * check disclosures.
 *
 * Run: node --test tests/f07/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { describe, it } from 'node:test';

import { README_PATH, near, readText } from './helpers.mjs';

const README = existsSync(README_PATH) ? readText(README_PATH) : '';

/** Split markdown into sections keyed by ATX heading. */
function markdownSections(markdown) {
  const lines = markdown.split(/\r?\n/);
  const sections = [];
  let current = { heading: '', level: 0, body: [] };

  for (const line of lines) {
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      sections.push(current);
      current = { heading: heading[2], level: heading[1].length, body: [] };
    } else {
      current.body.push(line);
    }
  }
  sections.push(current);

  return sections.map((section) => ({
    heading: section.heading,
    level: section.level,
    body: section.body.join('\n'),
  }));
}

function sectionMatching(headingRegex) {
  return markdownSections(README).find((section) => headingRegex.test(section.heading));
}

describe('F07 README ordering (REQ-F07-3)', () => {
  it('documents sections and commands in the required order', () => {
    const orderedAnchors = [
      ['prerequisites', /\bprerequisites?\b/i],
      ['pnpm install', /pnpm\s+install\b/],
      ['pnpm dev (both servers)', /pnpm\s+dev(?![:a-z0-9-])/],
      ['pnpm dev:web', /pnpm\s+dev:web\b/],
      ['pnpm dev:api', /pnpm\s+dev:api\b/],
      ['pnpm lint', /pnpm\s+lint\b/],
      ['pnpm typecheck', /pnpm\s+typecheck\b/],
      ['pnpm test', /pnpm\s+test(?![:a-z0-9-])/],
      ['pnpm build', /pnpm\s+build\b/],
      ['pnpm format:check', /pnpm\s+format:check\b/],
      ['pnpm test:e2e', /pnpm\s+test:e2e\b/],
      ['Worker dry-run', /pnpm\s+--filter\s+@coach\/api\s+exec\s+wrangler\s+deploy\s+--dry-run/],
      ['pnpm deploy:api', /pnpm\s+deploy:api\b/],
      ['pnpm deploy:web', /pnpm\s+deploy:web\b/],
      [
        'workspace layout',
        /workspace\s+(?:layout|structure)|repo(?:sitory)?\s+layout|project\s+(?:layout|structure)/i,
      ],
      ['what exists / what does not exist yet', /what\s+exists/i],
    ];

    let previousIndex = -1;
    for (const [label, pattern] of orderedAnchors) {
      const match = pattern.exec(README);
      assert.ok(match, `README is missing the required "${label}" entry`);
      assert.ok(
        match.index > previousIndex,
        `README entry "${label}" appears out of order (index ${match.index}, previous ${previousIndex})`,
      );
      previousIndex = match.index;
    }
  });

  it('project summary paragraph appears before the prerequisites section', () => {
    const firstSectionHeading = /^##\s+/m.exec(README);
    assert.ok(firstSectionHeading, 'README must use markdown sections');
    const intro = README.slice(0, firstSectionHeading.index);
    const paragraphs = intro
      .split(/\r?\n/)
      .filter((line) => !/^#\s/.test(line))
      .join('\n')
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter((paragraph) => paragraph.length > 0);

    assert.ok(paragraphs.length >= 1, 'README must open with a project summary paragraph');
    assert.ok(paragraphs[0].length >= 40, `project summary looks empty: "${paragraphs[0]}"`);
    assert.ok(!/```/.test(paragraphs[0]), 'project summary must be prose, not a code block');
  });
});

describe('F07 README content checklist (AC-F07-6)', () => {
  it('prerequisites document Node >= 20 and pnpm via corepack', () => {
    assert.ok(
      near(
        README,
        /\bNode(?:\.js)?\b/gi,
        (window) => /\b20\b/.test(window) && /(?:>=|≥|\+|higher|later|above)/.test(window),
        60,
      ),
      'README must state Node >= 20',
    );
    assert.match(README, /\bcorepack\b/i, 'README must mention pnpm via corepack');
  });

  it('prerequisites state no secrets or .env are needed in Phase 1', () => {
    assert.ok(
      near(
        README,
        /\.env\b/gi,
        (window) =>
          /\b(?:secret|credential)/i.test(window) &&
          /\bphase\s*1\b/i.test(window) &&
          /\b(?:need|needed|required|requires?)\b/i.test(window),
        220,
      ),
      'README must state that no secrets or .env are needed in Phase 1',
    );
  });

  it('documents both dev servers on ports 5173 (web) and 8787 (api)', () => {
    assert.ok(
      near(README, /5173/g, (window) => /\bweb\b/i.test(window), 120),
      'web port 5173',
    );
    assert.ok(
      near(README, /8787/g, (window) => /\bapi\b/i.test(window), 120),
      'api port 8787',
    );
  });

  it('documents pnpm test:e2e with an honest placeholder warning', () => {
    assert.ok(
      near(
        README,
        /pnpm\s+test:e2e\b/g,
        (window) =>
          /placeholder/i.test(window) &&
          (/\bphase\s*1\b/i.test(window) ||
            /not\s+(?:yet\s+)?implemented/i.test(window) ||
            /no\s+(?:real\s+)?e2e/i.test(window)),
        500,
      ),
      'README must warn that pnpm test:e2e is a Phase 1 placeholder',
    );
  });

  it('does not falsely claim e2e tests pass', () => {
    assert.doesNotMatch(
      README,
      /\b(?:e2e|end[- ]to[- ]end)\b[^\n]{0,80}\b(?:pass|passing|passed|green)\b/i,
      'README must not claim the e2e suite passes',
    );
  });

  it('labels deploy:api and deploy:web as owner-only and says agents never run them', () => {
    for (const [label, pattern] of [
      ['deploy:api', /pnpm\s+deploy:api\b/g],
      ['deploy:web', /pnpm\s+deploy:web\b/g],
    ]) {
      assert.ok(
        near(
          README,
          pattern,
          (window) => /owner[- ]only|only\s+(?:the\s+)?owner/i.test(window),
          500,
        ),
        `README must label ${label} as owner-only`,
      );
    }

    assert.ok(
      near(
        README,
        /\bagents?\b/gi,
        (window) => /\bnever\b/i.test(window) && /\b(?:run|execute|deploy)\b/i.test(window),
        180,
      ),
      'README must state that agents never run the deploy scripts',
    );
  });

  it('states no paid or third-party hosted service is used', () => {
    assert.ok(
      near(
        README,
        /\bpaid\b/gi,
        (window) =>
          /\b(?:no|not|never|without)\b/i.test(window) &&
          /third[- ]party/i.test(window) &&
          /hosted|service/i.test(window),
        220,
      ),
      'README must state that no paid or third-party hosted service is used',
    );
    assert.match(README, /third[- ]party/i);
  });

  it('states M1 stores training data only on the device', () => {
    assert.ok(
      near(
        README,
        /\bM1\b/g,
        (window) =>
          /training\s+data/i.test(window) &&
          /(?:on[- ]device|on\s+the\s+device|device[- ]only|local[- ]only|stays?\s+on|never\s+leaves|never\s+(?:be\s+)?(?:sent|uploaded|shared)|only\s+on\s+(?:the\s+)?device)/i.test(
            window,
          ),
        400,
      ),
      'README must state that M1 stores training data only on the device',
    );
  });

  it('states the Worker currently serves only GET /api/health', () => {
    assert.ok(
      near(README, /GET\s+\/api\/health/g, (window) => /\bonly\b/i.test(window), 250),
      'README must state the Worker serves only GET /api/health',
    );
  });

  it('documents the workspace layout with both apps, packages, and db', () => {
    const layout = sectionMatching(
      /workspace\s+(?:layout|structure)|repo(?:sitory)?\s+layout|project\s+(?:layout|structure)/i,
    );
    assert.ok(layout, 'README must have a workspace layout section');
    // Accept a flat layout path ("apps/web") or an indented tree ("apps/" + "web/").
    assert.match(layout.body, /apps\/web|\bapps\/[\s\S]*?\bweb\//, 'layout must list apps/web');
    assert.match(layout.body, /apps\/api|\bapps\/[\s\S]*?\bapi\//, 'layout must list apps/api');
    assert.match(layout.body, /packages\//, 'layout must list packages/');
    assert.match(layout.body, /\bdb\b/, 'layout must list db/');

    for (const pkg of ['shared', 'fitness', 'planner', 'coach-engine', 'agent', 'storage']) {
      assert.match(
        layout.body,
        new RegExp(`\\b${pkg}\\b`),
        `layout must mention the ${pkg} package`,
      );
    }
  });

  it('has a short what exists / what does not exist yet section', () => {
    const section = sectionMatching(/what\s+exists/i);
    assert.ok(section, 'README must have a "what exists / what does not exist yet" section');
    assert.match(
      section.body,
      /does\s+not\s+exist|not\s+yet|not\s+(?:implemented|included|built)|nothing\s+yet/i,
      'section must say what does not exist yet',
    );
  });

  it('documents the manual owner browser checks honestly (health, 375 px, offline)', () => {
    assert.match(README, /\bmanual\b/i, 'README must identify manual checks');
    assert.match(README, /\bowner\b/i, 'README must identify owner actions');
    assert.match(README, /\b375\s*px\b/i, 'README must mention 375 px');
    assert.match(README, /\boffline\b/i, 'README must mention the offline check');

    assert.ok(
      near(README, /375\s*px/gi, (window) => /manual|owner/i.test(window), 600),
      '375 px must be documented as a manual/owner check',
    );
    assert.ok(
      near(README, /\boffline\b/gi, (window) => /manual|owner/i.test(window), 600),
      'offline shell must be documented as a manual/owner check',
    );
    assert.ok(
      near(README, /\bhealth\b/gi, (window) => /\bbrowser\b/i.test(window), 300),
      'README must document checking the health result in a browser',
    );
  });
});
