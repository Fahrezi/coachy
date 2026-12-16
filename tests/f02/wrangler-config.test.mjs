import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { apiDir, stripTomlComments } from './helpers.mjs';

const wranglerPath = path.join(apiDir, 'wrangler.toml');

describe('F02 wrangler.toml contract (AC-F02-7)', () => {
  test('wrangler.toml exists', () => {
    assert.equal(existsSync(wranglerPath), true, 'apps/api/wrangler.toml must exist');
  });

  test('name, main and compatibility_date match the contract', () => {
    const raw = readFileSync(wranglerPath, 'utf8');
    const text = stripTomlComments(raw);
    assert.match(text, /^\s*name\s*=\s*"coach-app-api"\s*$/m);
    assert.match(text, /^\s*main\s*=\s*"src\/index\.ts"\s*$/m);
    const dateMatch = text.match(/^\s*compatibility_date\s*=\s*"(\d{4}-\d{2}-\d{2})"\s*$/m);
    assert.ok(dateMatch, 'compatibility_date must be a quoted YYYY-MM-DD value');
    const parsedDate = new Date(`${dateMatch[1]}T00:00:00Z`);
    assert.equal(Number.isNaN(parsedDate.getTime()), false, 'compatibility_date must be valid');
    assert.ok(
      parsedDate >= new Date('2024-01-01T00:00:00Z') &&
        parsedDate <= new Date('2027-12-31T00:00:00Z'),
      `compatibility_date ${dateMatch[1]} must be a current date`,
    );
  });

  test('exactly one [[d1_databases]] binding with contract values', () => {
    const raw = readFileSync(wranglerPath, 'utf8');
    const text = stripTomlComments(raw);
    const headers = text.match(/^\s*\[\[d1_databases\]\]\s*$/gm) ?? [];
    assert.equal(headers.length, 1, 'must declare exactly one [[d1_databases]] table');
    assert.match(text, /^\s*binding\s*=\s*"DB"\s*$/m);
    assert.match(text, /^\s*database_name\s*=\s*"coach-app-db"\s*$/m);
    assert.match(
      text,
      /^\s*database_id\s*=\s*"00000000-0000-0000-0000-000000000000"\s*$/m,
      'database_id must be the all-zero placeholder UUID',
    );
  });

  test('database_id line carries an inline comment that it is a placeholder the owner replaces', () => {
    const raw = readFileSync(wranglerPath, 'utf8');
    const line = raw.split('\n').find((entry) => /^\s*database_id\s*=/.test(entry));
    assert.ok(line, 'database_id line must exist');
    assert.ok(line.includes('#'), 'database_id must have an inline comment on the same line');
    const comment = line.slice(line.indexOf('#'));
    assert.match(comment, /placeholder/i);
    assert.match(comment, /owner/i);
    assert.match(comment, /replace/i);
  });

  test('no account_id, routes, vars, secrets, assets, or observability config', () => {
    const raw = readFileSync(wranglerPath, 'utf8');
    const text = stripTomlComments(raw);
    const forbiddenKeys = [
      'account_id',
      'routes',
      'route',
      'workers_dev',
      'zone',
      'vars',
      'env',
      'observability',
      'logpush',
      'secret',
      'secrets',
      'assets',
      'token',
      'password',
      'api_key',
    ];
    for (const key of forbiddenKeys) {
      const keyPattern = new RegExp(`^\\s*${key}\\s*=`, 'm');
      assert.equal(
        keyPattern.test(text),
        false,
        `wrangler.toml must not contain "${key}" assignment`,
      );
      const tablePattern = new RegExp(`^\\s*\\[\\[?${key}[\\].]`, 'm');
      assert.equal(tablePattern.test(text), false, `wrangler.toml must not contain "${key}" table`);
    }
    assert.equal(/\[env\./i.test(text), false, 'no wrangler environments');
    assert.equal(/secret\s+put|wrangler\s+secret/i.test(raw), false, 'no secret commands');
  });
});
