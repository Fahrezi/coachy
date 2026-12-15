import { describe, expect, it } from 'vitest';

import wranglerToml from '../wrangler.toml?raw';

const PLACEHOLDER_DATABASE_ID = '00000000-0000-0000-0000-000000000000';

describe('wrangler.toml', () => {
  it('declares the contract name, entrypoint, and a compatibility date', () => {
    expect(wranglerToml).toMatch(/^name = "coach-app-api"$/m);
    expect(wranglerToml).toMatch(/^main = "src\/index\.ts"$/m);
    expect(wranglerToml).toMatch(/^compatibility_date = "\d{4}-\d{2}-\d{2}"$/m);
  });

  it('declares exactly one D1 database with the DB binding and placeholder id', () => {
    expect(wranglerToml.match(/^\[\[d1_databases\]\]$/gm)).toHaveLength(1);
    expect(wranglerToml).toMatch(/^binding = "DB"$/m);
    expect(wranglerToml).toMatch(/^database_name = "coach-app-db"$/m);
    expect(wranglerToml).toMatch(new RegExp(`^database_id = "${PLACEHOLDER_DATABASE_ID}"`, 'm'));
  });

  it('comments that the database_id is a placeholder the owner replaces', () => {
    const line = wranglerToml
      .split('\n')
      .find((candidate) => candidate.startsWith('database_id ='));

    expect(line).toBeDefined();
    expect(line).toMatch(/#.*placeholder/i);
    expect(line).toMatch(/#.*owner/i);
  });

  it('carries no account id, routes, vars, secrets, assets, or observability config', () => {
    const lower = wranglerToml.toLowerCase();

    for (const forbidden of [
      'account_id',
      'routes',
      'vars',
      'observability',
      'logpush',
      'secret',
      'assets',
      '[env.',
      'zone',
      'token',
      'password',
      'api_key',
    ]) {
      expect(lower).not.toContain(forbidden);
    }
  });
});
