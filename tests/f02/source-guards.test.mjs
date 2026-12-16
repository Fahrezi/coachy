import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { apiSrcDir, walkFiles } from './helpers.mjs';

const allTsFiles = walkFiles(apiSrcDir, '.ts');
const nonTestTsFiles = allTsFiles.filter((file) => !/\.test\.ts$/.test(file));

describe('F02 source guards (AC-F02-9, REQ-F02-7/9/10)', () => {
  test('there is production source to inspect', () => {
    assert.ok(nonTestTsFiles.length > 0, 'expected .ts source files under apps/api/src');
  });

  test('no console.* calls anywhere under apps/api/src', () => {
    for (const file of allTsFiles) {
      const text = readFileSync(file, 'utf8');
      assert.equal(
        /console\./.test(text),
        false,
        `console.* usage found in ${path.relative(apiSrcDir, file)}`,
      );
    }
  });

  test('no logger() middleware or logging imports in production source', () => {
    for (const file of nonTestTsFiles) {
      const text = readFileSync(file, 'utf8');
      assert.equal(/\blogger\s*\(/.test(text), false, `logger() found in ${file}`);
      assert.equal(/\bfrom ['"]hono\/logger['"]/.test(text), false, `hono/logger in ${file}`);
    }
  });

  test('no `any` type usage in production source', () => {
    for (const file of nonTestTsFiles) {
      const text = readFileSync(file, 'utf8');
      for (const pattern of [/:\s*any\b/, /\bas\s+any\b/, /<any>/]) {
        assert.equal(
          pattern.test(text),
          false,
          `\`any\` type usage found in ${path.relative(apiSrcDir, file)}`,
        );
      }
    }
  });

  test('no CORS headers or middleware in production source', () => {
    for (const file of nonTestTsFiles) {
      const text = readFileSync(file, 'utf8');
      assert.equal(/access-control/i.test(text), false, `CORS header in ${file}`);
      assert.equal(/\bcors\b/i.test(text), false, `CORS reference in ${file}`);
    }
  });

  test('request bodies and headers are never read in production source', () => {
    const forbidden = [
      /\.req\.json\s*\(/,
      /\.req\.text\s*\(/,
      /\.req\.formData\s*\(/,
      /\.req\.arrayBuffer\s*\(/,
      /\.req\.blob\s*\(/,
      /\.req\.header\s*\(/,
      /\.req\.raw\.headers/,
      /\.req\.query\s*\(/,
      /\.req\.parseBody\s*\(/,
    ];
    for (const file of nonTestTsFiles) {
      const text = readFileSync(file, 'utf8');
      for (const pattern of forbidden) {
        assert.equal(pattern.test(text), false, `${pattern} used in ${file}`);
      }
    }
  });

  test('no outbound fetch/HTTP calls in production source', () => {
    for (const file of nonTestTsFiles) {
      const text = readFileSync(file, 'utf8');
      assert.equal(
        /(^|[^.\w])fetch\s*\(/.test(text),
        false,
        `fetch() found in ${path.relative(apiSrcDir, file)}`,
      );
    }
  });

  test('no auth or token handling and no static assets binding in production source', () => {
    for (const file of nonTestTsFiles) {
      const text = readFileSync(file, 'utf8');
      assert.equal(/\bauthorization\b/i.test(text), false, `auth header usage in ${file}`);
      assert.equal(/\bASSETS\b/.test(text), false, `ASSETS binding in ${file}`);
    }
  });

  test('env.ts declares Env with DB: D1Database', () => {
    const envFile = path.join(apiSrcDir, 'env.ts');
    const text = readFileSync(envFile, 'utf8');
    assert.match(text, /export\s+type\s+Env\s*=\s*\{[^}]*\bDB\s*:\s*D1Database\b[^}]*\}/s);
  });

  test('health route registers only GET /api/health', () => {
    const healthFile = path.join(apiSrcDir, 'routes/health.ts');
    const text = readFileSync(healthFile, 'utf8');
    assert.match(text, /['"]\/api\/health['"]/);
    const methodCalls = text.match(/\.(get|post|put|delete|patch|options|all|on)\s*\(/g) ?? [];
    assert.ok(methodCalls.length >= 1, 'health route must register a handler');
    for (const call of methodCalls) {
      assert.equal(
        /\.(get)\s*\(/.test(call),
        true,
        `health route must only register GET handlers, found ${call}`,
      );
    }
  });
});
