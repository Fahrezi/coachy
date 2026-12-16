/**
 * F07 — Security and privacy hygiene for README.md and the placeholder script.
 *
 * AC-F07-7 / REQ-F07-6: no secrets, credentials, `.env` instructions, or real
 * health/personal data in README.md or scripts/test-e2e-placeholder.mjs.
 *
 * Run: node --test tests/f07/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
  PLACEHOLDER_SCRIPT,
  PLACEHOLDER_SCRIPT_REL,
  README_PATH,
  REPO_ROOT,
  readText,
} from './helpers.mjs';

const README = existsSync(README_PATH) ? readText(README_PATH) : '';
const SCRIPT = existsSync(PLACEHOLDER_SCRIPT) ? readText(PLACEHOLDER_SCRIPT) : '';

/** Credential/secret shapes that must never appear in docs or scripts. */
const SECRET_PATTERNS = [
  ['private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['OpenAI-style key', /\bsk-[A-Za-z0-9]{16,}\b/],
  ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{20,}\b/],
  [
    'key/secret/token assignment',
    /\b(?:api[_-]?key|secret|token|password|passwd|bearer)\b\s*[:=]\s*['"`]?[A-Za-z0-9_-]{8,}/i,
  ],
];

const NEGATION = /\b(?:no|not|never|without|none|doesn't|don't|needn't|isn't|aren't)\b/i;

describe('F07 security hygiene (AC-F07-7)', () => {
  it('README contains no secret or credential values', () => {
    for (const [label, pattern] of SECRET_PATTERNS) {
      assert.doesNotMatch(README, pattern, `README contains a ${label}`);
    }
  });

  it('placeholder script contains no secret or credential values', () => {
    for (const [label, pattern] of SECRET_PATTERNS) {
      assert.doesNotMatch(SCRIPT, pattern, `${PLACEHOLDER_SCRIPT_REL} contains a ${label}`);
    }
  });

  it('README never mentions .env outside a negative statement', () => {
    const envLines = README.split(/\r?\n/).filter((line) => /\.env\b/.test(line));
    for (const line of envLines) {
      assert.match(
        line,
        NEGATION,
        `README instructs or references .env without a negation: ${line}`,
      );
    }
  });

  it('README does not document a .env.example or secret env var setup', () => {
    for (const text of [README, SCRIPT]) {
      assert.doesNotMatch(text, /\.env\.example/i);
      assert.doesNotMatch(
        text,
        /\b(?:API_KEY|API_TOKEN|SECRET|CLIENT_SECRET|PRIVATE_KEY|ACCESS_KEY|AUTH_TOKEN|PASSWORD)\b\s*[:=]/i,
        'secrets must not be configured through documented env assignments',
      );
    }
  });

  it('placeholder script has no .env reference and no environment-variable requirement', () => {
    assert.doesNotMatch(SCRIPT, /\.env\b/i);
  });

  it('README and script contain no real personal or health data', () => {
    for (const [label, text] of [
      ['README', README],
      ['placeholder script', SCRIPT],
    ]) {
      assert.doesNotMatch(
        text,
        /[\w.+-]+@[\w-]+\.[A-Za-z]{2,}/,
        `${label} contains an email address`,
      );
      assert.doesNotMatch(
        text,
        /\b(?:heart\s*rate|resting\s*hr|body\s*mass|weight)\s*[:=]\s*\d+/i,
        `${label} contains measured personal health data`,
      );
    }
  });

  it('no .env, .env.example, or .dev.vars file was added at the repo root', () => {
    for (const name of ['.env', '.env.example', '.dev.vars']) {
      assert.equal(existsSync(`${REPO_ROOT}/${name}`), false, `${name} must not exist`);
    }
  });

  it('README references no external URLs (localhost only) and the script has none', () => {
    const urls = README.match(/https?:\/\/[^\s`)"'<>]+/g) ?? [];
    for (const url of urls) {
      const host = /^https?:\/\/([^/:]+)/i.exec(url)?.[1]?.toLowerCase() ?? '';
      assert.ok(
        ['localhost', '127.0.0.1'].includes(host),
        `README references an external URL: ${url}`,
      );
    }
    assert.doesNotMatch(SCRIPT, /https?:\/\//i, 'placeholder script must not contain URLs');
  });

  it('README names only owner-only deploy scripts — no raw deploy command beyond --dry-run', () => {
    const deployLines = README.split(/\r?\n/).filter((line) =>
      /\b(?:wrangler\s+(?:pages\s+)?deploy|pnpm\s+--filter\s+@coach\/(?:api|web)\s+(?:exec\s+wrangler\s+)?deploy)\b/i.test(
        line,
      ),
    );
    for (const line of deployLines) {
      assert.match(line, /--dry-run\b/, `README must not document a real deploy command: ${line}`);
    }
    assert.doesNotMatch(README, /\bwrangler\s+pages\s+deploy\b/i);
  });
});
