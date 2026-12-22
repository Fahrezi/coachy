/**
 * F02 — seeded fuzz corpus and determinism.
 *
 * Criteria: AC-F02-6 (a seeded corpus of >= 200 inputs produces only `ImportError` — no `TypeError`
 * or `RangeError`, no hang, no memory blow-up) and AC-F02-10 (same bytes -> deep-equal result x3,
 * independent of the process `TZ` and `NODE_ENV`).
 *
 * The corpus is built by the deterministic QA generator (mulberry32, fixed seed) from random bytes,
 * header-prefixed garbage, truncations, byte mutations, splices and DOCTYPE/ENTITY injections over
 * the three valid fixtures. "No hang" is pinned with a per-input wall-clock bound and "no memory
 * blow-up" with an input-size bound plus a check that the parser never mutates or grows its input.
 */
import { describe, expect, it } from 'vitest';

import {
  ImportError,
  MAX_IMPORT_BYTES,
  parseActivityFile,
  parsedActivitySchema,
} from '../../../apps/web/src/import/parse/index';

import {
  VALID_FIXTURES,
  fuzzCorpus,
  gpxPaddedToBytes,
} from '../../fixtures/phase-06/activity-files';

import { describeThrown, sameBytes } from './f02-helpers';

/** Per-input wall-clock bound: a corrupt file must fail closed *fast* (AC-F02-6). */
const PER_INPUT_BUDGET_MS = 1_500;

/** The largest corpus input we build, in bytes (the fuzz corpus never approaches the cap). */
const MAX_CORPUS_INPUT_BYTES = 1_000_000;

function checkFuzzInput(input: {
  readonly label: string;
  readonly fileName: string;
  readonly bytes: Uint8Array;
}): string | null {
  const before = Uint8Array.from(input.bytes);
  const startedAt = Date.now();
  let activity: unknown;
  let error: unknown;

  try {
    activity = parseActivityFile(input.fileName, input.bytes);
  } catch (caught) {
    error = caught;
  }

  const elapsedMs = Date.now() - startedAt;

  if (elapsedMs > PER_INPUT_BUDGET_MS) {
    return `${input.label}: took ${elapsedMs} ms (budget ${PER_INPUT_BUDGET_MS} ms)`;
  }

  if (!sameBytes(before, input.bytes)) {
    return `${input.label}: the parser mutated its input buffer`;
  }

  if (error !== undefined) {
    if (!(error instanceof ImportError)) {
      return `${input.label}: threw ${describeThrown(error)} instead of ImportError`;
    }

    if (error.message.length === 0 || error.message.length > 200) {
      return `${input.label}: message length ${error.message.length} is outside 1..200`;
    }

    return null;
  }

  const validation = parsedActivitySchema.safeParse(activity);
  if (!validation.success) {
    return `${input.label}: a parsed result failed parsedActivitySchema`;
  }

  return null;
}

describe('F02 fuzz and determinism (AC-F02-6, AC-F02-10)', () => {
  it('AC-F02-6: the seeded corpus only produces ImportError or a schema-valid activity', () => {
    const corpus = fuzzCorpus();
    expect(corpus.length).toBeGreaterThanOrEqual(200);

    const oversize = corpus.filter((input) => input.bytes.length > MAX_CORPUS_INPUT_BYTES);
    expect(
      oversize.map((input) => input.label),
      'corpus inputs must stay small',
    ).toEqual([]);
    expect(corpus.every((input) => input.bytes.length <= MAX_IMPORT_BYTES)).toBe(true);

    const failures = corpus
      .map((input) => checkFuzzInput(input))
      .filter((failure): failure is string => failure !== null);

    expect(
      failures.slice(0, 20),
      `${failures.length} of ${corpus.length} fuzz inputs violated AC-F02-6`,
    ).toEqual([]);
  });

  it('AC-F02-10: the same bytes produce a deep-equal result three times, across TZ and NODE_ENV', () => {
    const previousTz = process.env.TZ;
    const previousNodeEnv = process.env.NODE_ENV;

    try {
      for (const fixture of VALID_FIXTURES) {
        const baseline = parseActivityFile(fixture.fileName, fixture.bytes);

        for (let run = 0; run < 3; run += 1) {
          expect(
            parseActivityFile(fixture.fileName, fixture.bytes),
            `${fixture.id}: repeat run ${run + 1} must be deep-equal`,
          ).toStrictEqual(baseline);
        }

        process.env.TZ = 'Pacific/Kiritimati';
        expect(
          parseActivityFile(fixture.fileName, fixture.bytes),
          `${fixture.id}: the result must not depend on the process TZ`,
        ).toStrictEqual(baseline);

        process.env.TZ = 'UTC';
        process.env.NODE_ENV = 'production';
        expect(
          parseActivityFile(fixture.fileName, fixture.bytes),
          `${fixture.id}: the result must not depend on NODE_ENV`,
        ).toStrictEqual(baseline);

        process.env.TZ = previousTz;
        process.env.NODE_ENV = previousNodeEnv;
      }

      // The start instant is a UTC ISO-8601 instant with milliseconds (REQ-F02-7), never a local
      // rendering: this is what makes the TZ independence above meaningful.
      for (const fixture of VALID_FIXTURES) {
        const activity = parseActivityFile(fixture.fileName, fixture.bytes);
        expect(activity.startTime).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u);
      }
    } finally {
      if (previousTz === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = previousTz;
      }

      if (previousNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = previousNodeEnv;
      }
    }
  });

  it('AC-F02-6: the fixture generator itself is deterministic and byte-stable', () => {
    const first = fuzzCorpus();
    const second = fuzzCorpus();

    expect(second.length).toBe(first.length);
    first.forEach((input, index) => {
      const twin = second[index];
      expect(twin?.label, `corpus label ${index}`).toBe(input.label);
      expect(twin?.fileName, `corpus file name ${index}`).toBe(input.fileName);
      expect(sameBytes(twin?.bytes ?? new Uint8Array(), input.bytes), `corpus bytes ${index}`).toBe(
        true,
      );
    });

    // The size-gate fixture is regenerated on demand: the same target yields the same bytes.
    // A smaller target keeps this check cheap; the exact 10 MiB boundary is pinned in the
    // format/size suite.
    const determinismTargetBytes = 2 * 1024 * 1024;
    const paddedA = gpxPaddedToBytes(determinismTargetBytes);
    const paddedB = gpxPaddedToBytes(determinismTargetBytes);
    expect(paddedA.bytes.length).toBe(determinismTargetBytes);
    expect(sameBytes(paddedA.bytes, paddedB.bytes)).toBe(true);
  });
});
