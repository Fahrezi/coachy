/**
 * F03 — the canonical form and the checksum (AC-F03-2, REQ-F03-2, DR-68).
 *
 * Written from the card before reading the implementation:
 *   - `checksumOf(blob)` is `'sha256:' + 64 lowercase hex` of the UTF-8 SHA-256 of
 *     `canonicalExportJson(blob)`;
 *   - the canonical form is `JSON.stringify({ schemaVersion, collections })` with
 *     object keys sorted **recursively**, arrays kept in stored order and no
 *     whitespace;
 *   - `exportedAt` and `checksum` are excluded, so re-exporting equal data is
 *     meaningful;
 *   - the value is identical for equal data regardless of insertion order,
 *     object key order or platform, and changes when any record, field or
 *     `schemaVersion` changes.
 *
 * The cross-implementation check (Node's `node:crypto` in the fixtures, the
 * module's `crypto.subtle` under test) is the platform-independence proxy and
 * the bite control: a checksum over the wrong bytes, the wrong key order or a
 * non-SHA-256 digest cannot agree with it.
 */
import { afterEach, describe, expect, it } from 'vitest';

import {
  canonicalExportJson,
  checksumOf,
  exportAll,
} from '../../../packages/storage/src/file-export';
import {
  CHECKSUM_PATTERN,
  clone,
  createDexieHarnessRegistry,
  EXPORT_SCHEMA_VERSION,
  FIXED_NOW,
  LATER_NOW,
  independentCanonicalJson,
  independentChecksum,
  makeBlob,
  makeIdSeries,
  makeRecord,
  seedDb,
} from './f03-fixtures';

const registry = createDexieHarnessRegistry();

afterEach(async () => {
  await registry.disposeAll();
});

describe('AC-F03-2 — checksum shape', () => {
  it('is sha256: followed by exactly 64 lowercase hex characters', async () => {
    const blob = makeBlob({ activities: [makeRecord('REC-0001')] });

    const checksum = await checksumOf(blob);

    expect(checksum).toMatch(CHECKSUM_PATTERN);
    expect(checksum).toHaveLength('sha256:'.length + 64);
    expect(checksum.slice('sha256:'.length)).toBe(checksum.slice('sha256:'.length).toLowerCase());
    expect(checksum.startsWith('sha256:')).toBe(true);
  });

  it('describes the whole blob type it is typed with: no exportedAt or checksum required', async () => {
    const blob = makeBlob({ activities: [makeRecord('REC-0001')] });

    const fromFull = await checksumOf(blob);
    const fromSlice = await checksumOf({
      schemaVersion: blob.schemaVersion,
      collections: blob.collections,
    });

    expect(fromSlice).toBe(fromFull);
  });
});

describe('AC-F03-2 — independent SHA-256 agreement (bite control)', () => {
  it('matches the SHA-256 of the canonical JSON computed with node:crypto', async () => {
    const blob = makeBlob({
      activities: [makeRecord('REC-0002'), makeRecord('REC-0001')],
      runReviews: [makeRecord('REC-0003', { note: '<script>alert(1)</script>' })],
    });

    await expect(checksumOf(blob)).resolves.toBe(independentChecksum(blob));
  });

  it('matches on an empty database and on every collection being populated', async () => {
    const { db } = registry.create();

    const empty = await exportAll(db, FIXED_NOW);
    expect(empty.checksum).toBe(independentChecksum(empty));

    const filled = makeBlob({
      profile: [makeRecord('REC-p')],
      plans: [makeRecord('REC-pl')],
      activities: [makeRecord('REC-a')],
      laps: [makeRecord('REC-l')],
      strength: [makeRecord('REC-s')],
      advice: [makeRecord('REC-ad')],
      adjustments: [makeRecord('REC-aj')],
      settings: [makeRecord('REC-se')],
      syncQueue: [makeRecord('REC-sq')],
      runReviews: [makeRecord('REC-rr')],
      strengthReviews: [makeRecord('REC-sr')],
      followUps: [makeRecord('REC-fu')],
      weeklyReviews: [makeRecord('REC-wr')],
      drafts: [makeRecord('REC-dr')],
    });
    await expect(checksumOf(filled)).resolves.toBe(independentChecksum(filled));
  });

  it('canonicalExportJson equals the independently built canonical string', () => {
    const blob = makeBlob({ activities: [makeRecord('REC-0001', { zeta: 1, alpha: 2 })] });

    expect(canonicalExportJson(blob)).toBe(independentCanonicalJson(blob));
  });
});

describe('AC-F03-2 — the canonical form', () => {
  it('is JSON with no structural whitespace (data whitespace survives verbatim)', () => {
    const canonical = canonicalExportJson(
      makeBlob({ activities: [makeRecord('REC-0001', { note: 'a b\tc' })] }),
    );

    // REQ-F03-2 asks for "no whitespace" in the canonical *form*. Whitespace
    // inside a JSON string is record data and must survive verbatim, so the
    // no-whitespace check is made outside string literals: every literal is
    // collapsed to a placeholder and the remaining structure must be free of
    // whitespace. The strictest reading (no byte of whitespace anywhere) would
    // forbid storing a note with a space, which contradicts REQ-F03-1
    // ("every record verbatim") and REQ-F03-7 (deep-equal round trip).
    const structureOnly = canonical.replace(/"(?:[^"\\]|\\.)*"/g, '""');

    expect(structureOnly).not.toMatch(/\s/);
    // No pretty-printing survived either: re-stringifying the parsed value
    // reproduces the canonical bytes exactly.
    expect(JSON.stringify(JSON.parse(canonical))).toBe(canonical);
    // The payload's own whitespace is data: present verbatim, JSON-escaped.
    expect(canonical).toContain('"note":"a b\\tc"');
    expect(
      (JSON.parse(canonical) as { collections: { activities: { note: string }[] } }).collections
        .activities[0].note,
    ).toBe('a b\tc');
  });

  it('sorts object keys recursively, including nested payload objects', () => {
    const record = makeRecord('REC-0001', {
      zeta: 'last',
      alpha: 'first',
      nested: { z: 1, a: 2, middle: { y: 3, b: 4 } },
      list: [{ z: 1, a: 2 }],
    });
    const reordered = makeRecord('REC-0001', {
      list: [{ a: 2, z: 1 }],
      nested: { middle: { b: 4, y: 3 }, a: 2, z: 1 },
      alpha: 'first',
      zeta: 'last',
    });

    const canonical = canonicalExportJson(makeBlob({ activities: [record] }));

    // Same values declared in a different order -> byte-identical canonical form.
    expect(canonicalExportJson(makeBlob({ activities: [reordered] }))).toBe(canonical);
    expect(canonical).toBe(independentCanonicalJson(makeBlob({ activities: [record] })));
    // Sorted at depth 2 and 3: record keys list < nested, nested keys
    // a < middle < z, middle keys b < y, array element keys a < z.
    expect(canonical).toContain(
      '"list":[{"a":2,"z":1}],"nested":{"a":2,"middle":{"b":4,"y":3},"z":1}',
    );
  });

  it('puts the blob keys in sorted order too (collections before schemaVersion)', () => {
    const canonical = canonicalExportJson(makeBlob());

    expect(canonical.startsWith('{"collections":')).toBe(true);
    expect(canonical.endsWith(`,"schemaVersion":${EXPORT_SCHEMA_VERSION}}`)).toBe(true);
  });

  it('keeps arrays in stored order', () => {
    const blob = makeBlob({ activities: [makeRecord('REC-0002'), makeRecord('REC-0001')] });
    const around = makeBlob({ activities: [makeRecord('REC-0001'), makeRecord('REC-0002')] });

    // REQ-F03-2: arrays are serialized in stored order, so a caller-supplied
    // order is significant; `export()` supplies the id-sorted order.
    expect(independentCanonicalJson(blob)).not.toBe(independentCanonicalJson(around));
    expect(canonicalExportJson(blob)).toBe(independentCanonicalJson(blob));
    expect(canonicalExportJson(around)).toBe(independentCanonicalJson(around));
  });

  it('excludes exportedAt', () => {
    const early = makeBlob({ activities: [makeRecord('REC-0001')] }, { exportedAt: FIXED_NOW });
    const late = makeBlob({ activities: [makeRecord('REC-0001')] }, { exportedAt: LATER_NOW });

    expect(early.exportedAt).not.toBe(late.exportedAt);
    expect(canonicalExportJson(early)).toBe(canonicalExportJson(late));
  });

  it('excludes the checksum field itself', () => {
    const honest = makeBlob({ activities: [makeRecord('REC-0001')] });
    const stamped = { ...honest, checksum: `sha256:${'0'.repeat(64)}` };

    expect(canonicalExportJson(stamped)).toBe(canonicalExportJson(honest));
  });

  it('does not mutate the blob it is given', () => {
    const blob = makeBlob({ activities: [makeRecord('REC-0001', { zeta: 1, alpha: 2 })] });
    const before = clone(blob);

    canonicalExportJson(blob);

    expect(blob).toEqual(before);
  });
});

describe('AC-F03-2 — permutation invariance', () => {
  it('object key order does not change the checksum', async () => {
    const first = makeRecord('REC-0001', { alpha: 1, beta: 2, nested: { x: 1, y: 2 } });
    const second = makeRecord('REC-0001', { nested: { y: 2, x: 1 }, beta: 2, alpha: 1 });

    expect(await checksumOf(makeBlob({ activities: [first] }))).toBe(
      await checksumOf(makeBlob({ activities: [second] })),
    );
  });

  it('database insertion order does not change the exported checksum', async () => {
    const ascending = registry.create();
    const descending = registry.create();
    const ids = makeIdSeries(25);

    await seedDb(ascending.db, { activities: ids.map((id) => makeRecord(id)) });
    await seedDb(descending.db, {
      activities: [...ids].reverse().map((id) => makeRecord(id)),
    });

    const first = await exportAll(ascending.db, FIXED_NOW);
    const second = await exportAll(descending.db, LATER_NOW);

    expect(second.collections).toEqual(first.collections);
    expect(second.checksum).toBe(first.checksum);
    expect(first.checksum).toBe(independentChecksum(first));
    expect(second.checksum).toBe(independentChecksum(second));
  });

  it('collection declaration order does not change the checksum', async () => {
    const record = makeRecord('REC-0001');
    const forward = makeBlob({ activities: [record], plans: [record] });
    const backward = {
      ...forward,
      collections: Object.fromEntries(
        Object.entries(forward.collections).reverse(),
      ) as typeof forward.collections,
    };

    expect(await checksumOf(backward)).toBe(await checksumOf(forward));
  });
});

describe('AC-F03-2 — the checksum changes with the data', () => {
  const base = makeBlob({ activities: [makeRecord('REC-0001', { note: 'steady' })] });

  it('changes when a field value changes', async () => {
    const changed = makeBlob({ activities: [makeRecord('REC-0001', { note: 'hard' })] });

    expect(await checksumOf(changed)).not.toBe(await checksumOf(base));
  });

  it('changes when a record is added or removed', async () => {
    const added = makeBlob({
      activities: [makeRecord('REC-0001', { note: 'steady' }), makeRecord('REC-0002')],
    });

    expect(await checksumOf(added)).not.toBe(await checksumOf(base));
    expect(await checksumOf(makeBlob())).not.toBe(await checksumOf(base));
  });

  it('changes when a record becomes a tombstone', async () => {
    const tombstone = makeBlob({
      activities: [
        makeRecord('REC-0001', { note: 'steady', deletedAt: '2026-12-06T10:00:00.000Z' }),
      ],
    });

    expect(await checksumOf(tombstone)).not.toBe(await checksumOf(base));
  });

  it('changes when schemaVersion changes', async () => {
    const other = makeBlob(
      { activities: [makeRecord('REC-0001', { note: 'steady' })] },
      {
        schemaVersion: 1,
      },
    );

    expect(await checksumOf(other)).not.toBe(await checksumOf(base));
  });

  it('changes when the record moves to another collection', async () => {
    const moved = makeBlob({ plans: [makeRecord('REC-0001', { note: 'steady' })] });

    expect(await checksumOf(moved)).not.toBe(await checksumOf(base));
  });

  it('is stable for repeated calls on equal data (pure, no clock, no randomness)', async () => {
    const repeat = makeBlob({ activities: [makeRecord('REC-0001', { note: 'steady' })] });

    expect(await checksumOf(repeat)).toBe(await checksumOf(base));
    expect(await checksumOf(base)).toBe(await checksumOf(base));
  });
});
