/**
 * F01 — file-digest helper (AC-F01-6; REQ-F01-5).
 *
 * Contract under test: `sha256Hex(bytes)` returns the lowercase 64-hex SHA-256 of
 * the bytes via `crypto.subtle.digest`, and it is the only `crypto.subtle` call
 * site in `apps/web/src` (the call-site pin is a source scan, see
 * `f01-source-scan.test.mjs`). The independent oracle here is `node:crypto`,
 * which shares no code with the module under test.
 */
import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { sha256Hex } from '../../../apps/web/src/import/duplicates';
import { SHA256_ABC, SHA256_EMPTY } from './f01-fixtures';

const HEX_64 = /^[0-9a-f]{64}$/;

describe('AC-F01-6 — sha256Hex matches the known vectors', () => {
  it('hashes the empty input and the ASCII bytes abc to the published digests', async () => {
    expect(await sha256Hex(new Uint8Array(0))).toBe(SHA256_EMPTY);
    expect(await sha256Hex(new TextEncoder().encode('abc'))).toBe(SHA256_ABC);

    for (const digest of [SHA256_EMPTY, SHA256_ABC]) {
      expect(digest).toMatch(HEX_64);
      expect(digest).toBe(digest.toLowerCase());
    }
  });
});

describe('AC-F01-6 — sha256Hex matches an independent node:crypto digest', () => {
  it('hashes a deterministic 1 MiB buffer to the same digest and never mutates the input', async () => {
    const bytes = new Uint8Array(1024 * 1024);
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = (index * 31 + 7) % 256;
    }

    const snapshot = Uint8Array.from(bytes);
    const oracle = createHash('sha256').update(bytes).digest('hex');
    const digest = await sha256Hex(bytes);

    expect(digest).toBe(oracle);
    expect(digest).toMatch(HEX_64);
    expect(Array.from(bytes)).toEqual(Array.from(snapshot));

    // Same bytes, same digest; a one-byte change is a different digest.
    expect(await sha256Hex(bytes)).toBe(digest);
    const changed = Uint8Array.from(bytes);
    changed[0] = (changed[0] + 1) % 256;
    expect(await sha256Hex(changed)).not.toBe(digest);
  });
});
