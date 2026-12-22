/**
 * F02 — invalid-registry guards (AC-F02-3, REQ-F02-3, DR-67).
 *
 * The card says `applySchema` throws `RangeError` naming the key when a
 * registered version exceeds `STORAGE_SCHEMA_VERSION`. The registry is a frozen
 * module singleton with no injection parameter, so the only way to exercise the
 * guard is to mock the `./migrations` module before `schema.ts` is imported
 * (each case re-imports `schema.ts` after `vi.resetModules()`).
 *
 * The other guard — "a version in 2..STORAGE_SCHEMA_VERSION has no store map" —
 * cannot be constructed from outside the module (the store maps live in
 * `schema.ts` itself), so it is pinned by the `f02-source-scan` suite against the
 * source, with the behavioural over-max case below as its live bite control.
 */
import type Dexie from 'dexie';
import { afterEach, describe, expect, it, vi } from 'vitest';

const MIGRATIONS_MODULE = '../../../packages/storage/src/migrations';
const SCHEMA_MODULE = '../../../packages/storage/src/schema';

interface RecordingDexie {
  dexie: Dexie;
  versions: number[];
}

function createRecordingDexie(): RecordingDexie {
  const versions: number[] = [];

  const dexie = {
    version(versionNumber: number): unknown {
      versions.push(versionNumber);
      const api = {
        stores(): unknown {
          return api;
        },
        upgrade(): unknown {
          return api;
        },
      };

      return api;
    },
  };

  return { dexie: dexie as unknown as Dexie, versions };
}

async function schemaWithRegistry(
  registry: Record<number, (tx: unknown) => void>,
): Promise<typeof import('../../../packages/storage/src/schema')> {
  vi.resetModules();
  vi.doMock(MIGRATIONS_MODULE, () => ({ STORAGE_MIGRATIONS: Object.freeze(registry) }));

  return import(SCHEMA_MODULE);
}

afterEach(() => {
  vi.resetModules();
  vi.doUnmock(MIGRATIONS_MODULE);
  vi.restoreAllMocks();
});

describe('AC-F02-3 — a registered version above STORAGE_SCHEMA_VERSION is rejected', () => {
  it('throws a RangeError naming the offending version', async () => {
    const schema = await schemaWithRegistry({ 2: () => undefined, 3: () => undefined });

    let error: unknown;
    try {
      schema.applySchema(createRecordingDexie().dexie);
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(RangeError);
    expect((error as RangeError).message).toContain('3');
  });

  it('rejects a far-future version the same way', async () => {
    const schema = await schemaWithRegistry({ 99: () => undefined });

    let error: unknown;
    try {
      schema.applySchema(createRecordingDexie().dexie);
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(RangeError);
    expect((error as RangeError).message).toContain('99');
  });

  it('names the version, never a record value (fail-closed message)', async () => {
    const schema = await schemaWithRegistry({ 3: () => undefined });

    let error: unknown;
    try {
      schema.applySchema(createRecordingDexie().dexie);
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(RangeError);
    const message = (error as RangeError).message;
    // A version identifier only: no record payload, no serialized object.
    expect(message).toMatch(/\b3\b/);
    expect(message).not.toContain('object Object');
    expect(message).not.toContain('undefined');
  });

  it('accepts the real, valid registry without throwing', async () => {
    vi.resetModules();
    vi.doUnmock(MIGRATIONS_MODULE);

    const schema = await import(SCHEMA_MODULE);
    const recording = createRecordingDexie();

    expect(() => schema.applySchema(recording.dexie)).not.toThrow();
    expect(recording.versions).toEqual([1, 2]);
  });
});
