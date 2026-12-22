import { describe, expect, it } from 'vitest';

import { ImportError } from './errors';
import {
  detectFormat,
  MAX_IMPORT_BYTES,
  MAX_LAPS,
  parseActivityFile,
  parsedActivitySchema,
  type ParsedActivity,
} from './index';

const GPX = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1"><trk><trkseg><trkpt lat="0" lon="0"><ele>100</ele><time>2026-01-02T07:03:04.000Z</time></trkpt><trkpt lat="0" lon="0.01"><ele>110</ele><time>2026-01-02T07:08:04.000Z</time></trkpt></trkseg></trk></gpx>`;

const TCX = `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase><Activities><Activity Sport="Running"><Id>2026-01-02T07:03:04.000Z</Id><Lap StartTime="2026-01-02T07:03:04.000Z"><TotalTimeSeconds>600</TotalTimeSeconds><DistanceMeters>2000</DistanceMeters><Track><Trackpoint><Time>2026-01-02T07:03:04.000Z</Time><DistanceMeters>0</DistanceMeters></Trackpoint><Trackpoint><Time>2026-01-02T07:13:04.000Z</Time><DistanceMeters>2000</DistanceMeters></Trackpoint></Track></Lap></Activity></Activities></TrainingCenterDatabase>`;

/** A 14-byte FIT header with the `.FIT` magic; enough for format detection, not for a parse. */
const FIT_HEADER = new Uint8Array([
  0x0e, 0x20, 0x54, 0x08, 0x00, 0x00, 0x00, 0x00, 0x2e, 0x46, 0x49, 0x54, 0x00, 0x00,
]);

function encode(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

/** Run a call and report the `ImportError` code it threw, failing on any other outcome. */
function codeOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(ImportError);
    return (error as ImportError).code;
  }

  throw new Error('expected the call to throw an ImportError');
}

describe('detectFormat', () => {
  it('accepts the three supported extensions with matching content', () => {
    expect(detectFormat('run.fit', FIT_HEADER)).toBe('fit');
    expect(detectFormat('RUN.FIT', FIT_HEADER)).toBe('fit');
    expect(detectFormat('2026-01-02-morning.gpx', encode(GPX))).toBe('gpx');
    expect(detectFormat('activity.tcx', encode(TCX))).toBe('tcx');
  });

  it('rejects an unknown or missing extension', () => {
    expect(codeOf(() => detectFormat('run.txt', encode(GPX)))).toBe('unsupported-format');
    expect(codeOf(() => detectFormat('run', encode(GPX)))).toBe('unsupported-format');
    expect(codeOf(() => detectFormat('run.', encode(GPX)))).toBe('unsupported-format');
    expect(codeOf(() => detectFormat('', encode(GPX)))).toBe('unsupported-format');
    expect(codeOf(() => detectFormat('archive.gpx.zip', encode(GPX)))).toBe('unsupported-format');
  });

  it('rejects an extension/content mismatch in every direction', () => {
    expect(codeOf(() => detectFormat('run.gpx', encode(TCX)))).toBe('unsupported-format');
    expect(codeOf(() => detectFormat('run.tcx', encode(GPX)))).toBe('unsupported-format');
    expect(codeOf(() => detectFormat('run.fit', encode(GPX)))).toBe('unsupported-format');
    expect(codeOf(() => detectFormat('run.gpx', FIT_HEADER))).toBe('unsupported-format');
    expect(codeOf(() => detectFormat('run.gpx', encode('not xml at all')))).toBe(
      'unsupported-format',
    );
  });

  it('rejects a file that only looks like XML but has an unknown root element', () => {
    expect(codeOf(() => detectFormat('run.gpx', encode('<foo/>')))).toBe('unsupported-format');
    expect(codeOf(() => detectFormat('run.tcx', encode('<gpx/>')))).toBe('unsupported-format');
  });

  it('reports an empty file as no-records instead of guessing a format', () => {
    expect(codeOf(() => detectFormat('run.fit', new Uint8Array()))).toBe('no-records');
    expect(codeOf(() => detectFormat('run.gpx', new Uint8Array()))).toBe('no-records');
    expect(codeOf(() => detectFormat('run.tcx', new Uint8Array()))).toBe('no-records');
    expect(codeOf(() => detectFormat('run.txt', new Uint8Array()))).toBe('unsupported-format');
  });
});

describe('detectFormat — forbidden declarations are corrupt, never unsupported-format (R-02)', () => {
  /** Insert a prolog-level declaration after the XML declaration, as a real device file has it. */
  function withDeclaration(document: string, declaration: string): Uint8Array {
    const prologEnd = document.indexOf('?>') + 2;

    return encode(`${document.slice(0, prologEnd)}\n${declaration}\n${document.slice(prologEnd)}`);
  }

  const DECLARATIONS: readonly (readonly [string, string])[] = [
    ['a DOCTYPE', '<!DOCTYPE gpx SYSTEM "synthetic.dtd">'],
    ['a lowercase doctype', '<!doctype gpx SYSTEM "synthetic.dtd">'],
    ['a spaced DocType mixed case', '<!  DocType gpx>'],
    ['an ENTITY declaration only', '<!ENTITY xxe "synthetic">'],
    ['a spaced entity mixed case', '<!  EnTiTy lol "lol">'],
  ];

  it('reports a DOCTYPE or ENTITY before the root as corrupt', () => {
    for (const [label, declaration] of DECLARATIONS) {
      const bytes = withDeclaration(GPX, declaration);

      // Detection itself must classify the document as corrupt, not as a format mismatch: the
      // extension already said "gpx", so the bytes are XML for this extension (R-02).
      expect({ label, code: codeOf(() => detectFormat('run.gpx', bytes)) }).toStrictEqual({
        label,
        code: 'corrupt',
      });
      expect({ label, code: codeOf(() => parseActivityFile('run.gpx', bytes)) }).toStrictEqual({
        label,
        code: 'corrupt',
      });

      const tcxBytes = withDeclaration(TCX, declaration);

      expect({ label, code: codeOf(() => detectFormat('run.tcx', tcxBytes)) }).toStrictEqual({
        label,
        code: 'corrupt',
      });
    }
  });

  it('reports an entity-bomb DOCTYPE with an internal subset as corrupt', () => {
    const bomb = withDeclaration(
      GPX,
      '<!DOCTYPE gpx [<!ENTITY lol "lol"><!ENTITY lol2 "&lol;&lol;">]>',
    );

    expect(codeOf(() => parseActivityFile('run.gpx', bomb))).toBe('corrupt');
  });

  it('keeps the extension gate and the empty-file gate first', () => {
    const doctypeGpx = withDeclaration(GPX, '<!DOCTYPE gpx>');

    // The extension is decided first: a `.txt` file is unsupported whatever it contains.
    expect(codeOf(() => detectFormat('run.txt', doctypeGpx))).toBe('unsupported-format');
    expect(codeOf(() => detectFormat('archive.gpx.zip', doctypeGpx))).toBe('unsupported-format');
    // An empty file has no content to classify.
    expect(codeOf(() => detectFormat('empty.gpx', new Uint8Array()))).toBe('no-records');
    expect(codeOf(() => detectFormat('empty.tcx', new Uint8Array()))).toBe('no-records');
    expect(codeOf(() => detectFormat('empty.txt', new Uint8Array()))).toBe('unsupported-format');
  });

  it('also refuses a DOCTYPE inside the root and one beyond the sniff window', () => {
    // Inside the root: the shared reader refuses it (the document is not well-formed either).
    expect(codeOf(() => detectFormat('run.gpx', encode('<gpx><!DOCTYPE gpx></gpx>')))).toBe(
      'corrupt',
    );

    // Beyond the 4096-byte sniff window: detection sees no declaration, the parser still refuses the
    // whole document, so no DOCTYPE input can reach `unsupported-format` through either guard.
    const farDeclaration = withDeclaration(
      GPX,
      `<!--${'x'.repeat(5_000)}-->\n<!DOCTYPE gpx SYSTEM "synthetic.dtd">`,
    );
    expect(detectFormat('run.gpx', farDeclaration)).toBe('gpx');
    expect(codeOf(() => parseActivityFile('run.gpx', farDeclaration))).toBe('corrupt');
  });

  it('still reports a well-formed wrong root as unsupported-format', () => {
    expect(codeOf(() => detectFormat('run.gpx', encode(TCX)))).toBe('unsupported-format');
    expect(codeOf(() => detectFormat('run.tcx', encode(GPX)))).toBe('unsupported-format');
    expect(codeOf(() => detectFormat('run.gpx', encode('<foo/>')))).toBe('unsupported-format');
  });
});

describe('parseActivityFile — happy path per format', () => {
  it('parses a GPX file and validates the result', () => {
    const parsed = parseActivityFile('run.gpx', encode(GPX));

    expect(parsed.source).toBe('gpx');
    expect(parsedActivitySchema.safeParse(parsed).success).toBe(true);
    expect(parsed.distanceM).toBeGreaterThan(0);
  });

  it('parses a TCX file and validates the result', () => {
    const parsed = parseActivityFile('run.tcx', encode(TCX));

    expect(parsed.source).toBe('tcx');
    expect(parsedActivitySchema.safeParse(parsed).success).toBe(true);
    expect(parsed.distanceM).toBe(2_000);
    expect(parsed.movingTimeS).toBe(600);
  });

  it('reports a header-only FIT file as corrupt (no CRC and no messages)', () => {
    expect(codeOf(() => parseActivityFile('run.fit', FIT_HEADER))).toBe('corrupt');
  });
});

describe('parseActivityFile — 10 MiB gate', () => {
  it('accepts exactly 10 MiB for the size gate (the content then decides)', () => {
    const exactly = new Uint8Array(MAX_IMPORT_BYTES);

    // The gate lets the bytes through and detection fails on content, never on size.
    expect(codeOf(() => parseActivityFile('run.fit', exactly))).toBe('unsupported-format');
  });

  it('refuses one byte more before any parsing', () => {
    const tooLarge = new Uint8Array(MAX_IMPORT_BYTES + 1);

    expect(codeOf(() => parseActivityFile('run.gpx', tooLarge))).toBe('too-large');
    expect(codeOf(() => parseActivityFile('not-an-activity', tooLarge))).toBe('too-large');
  });
});

describe('parseActivityFile — only ImportError escapes', () => {
  /** A tiny deterministic xorshift generator: the corpus is the same on every run. */
  function seededBytes(seed: number, length: number): Uint8Array {
    let state = seed === 0 ? 0x9e3779b9 : seed;
    const bytes = new Uint8Array(length);

    for (let index = 0; index < length; index += 1) {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      state >>>= 0;
      bytes[index] = state & 0xff;
    }

    return bytes;
  }

  it('fails closed on a 200-input seeded corpus (random, truncated and mutated bytes)', () => {
    const extensions = ['fit', 'gpx', 'tcx', 'txt', ''];
    const validPairs = [
      { fileName: 'run.gpx', bytes: encode(GPX) },
      { fileName: 'run.tcx', bytes: encode(TCX) },
    ];
    let accepted = 0;

    for (let index = 0; index < 200; index += 1) {
      const pair = validPairs[Math.floor(index / 4) % validPairs.length] as {
        fileName: string;
        bytes: Uint8Array;
      };
      const extension = extensions[(index * 3 + 1) % extensions.length] as string;
      const randomName = extension === '' ? 'file' : `file.${extension}`;

      let fileName: string;
      let bytes: Uint8Array;

      if (index % 4 === 0) {
        // The untouched fixture with its own extension: the corpus must exercise the happy path.
        fileName = pair.fileName;
        bytes = pair.bytes;
      } else if (index % 4 === 1) {
        fileName = randomName;
        bytes = seededBytes(index + 1, index % 400);
      } else if (index % 4 === 2) {
        fileName = pair.fileName;
        bytes = pair.bytes.subarray(0, Math.max(0, pair.bytes.length - (index % 40)));
      } else {
        fileName = pair.fileName;
        const mutated = new Uint8Array(pair.bytes);
        mutated[index % mutated.length] = ((mutated[index % mutated.length] as number) + 1) % 256;
        bytes = mutated;
      }

      const startedAt = performance.now();

      try {
        const parsed: ParsedActivity = parseActivityFile(fileName, bytes);
        accepted += 1;
        expect(parsedActivitySchema.safeParse(parsed).success).toBe(true);
      } catch (error) {
        expect(error).toBeInstanceOf(ImportError);
        const failure = error as ImportError;
        expect(failure.message.length).toBeGreaterThan(0);
        expect(failure.message.length).toBeLessThanOrEqual(200);
        // eslint-disable-next-line no-control-regex
        expect(failure.message).not.toMatch(/[\u0000-\u001f\u007f]/);
      }

      expect(performance.now() - startedAt).toBeLessThan(1_000);
    }

    expect(accepted).toBeGreaterThan(0);
  });

  it('keeps the report bounded and value-free for a hostile file name', () => {
    const hostileName = `<script>alert(1)</script>${'.fit'.repeat(200)}`;

    try {
      parseActivityFile(hostileName, encode(GPX));
      expect.unreachable('a mismatched extension must be refused');
    } catch (error) {
      const failure = error as ImportError;

      expect(failure).toBeInstanceOf(ImportError);
      expect(failure.code).toBe('unsupported-format');
      expect(failure.message).not.toContain('script');
      expect(failure.message).not.toContain('.fit');
    }
  });
});

describe('parseActivityFile — determinism', () => {
  it('returns deep-equal results three times for the same bytes', () => {
    const bytes = encode(GPX);

    const first = parseActivityFile('run.gpx', bytes);
    const second = parseActivityFile('run.gpx', bytes);
    const third = parseActivityFile('run.gpx', bytes);

    expect(second).toStrictEqual(first);
    expect(third).toStrictEqual(first);
  });

  it('exposes the contracted constants', () => {
    expect(MAX_IMPORT_BYTES).toBe(10 * 1024 * 1024);
    expect(MAX_LAPS).toBe(500);
  });
});

describe('parse modules are pure', () => {
  const sources = import.meta.glob<string>(['./*.ts', '!./*.test.ts'], {
    query: '?raw',
    import: 'default',
    eager: true,
  });

  const FORBIDDEN: readonly (readonly [string, RegExp])[] = [
    ['network access', /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/],
    ['DOM parser or DOM write', /DOMParser|dangerouslySetInnerHTML|\.innerHTML\b|document\./],
    ['worker global', /\bnew\s+Worker\b|\bpostMessage\b|\bself\./],
    ['clock read', /Date\.now|new Date\(|Date\.parse|performance\.now/],
    ['unseeded randomness', /Math\.random/],
    ['console output', /\bconsole\./],
    ['browser storage', /localStorage|sessionStorage|indexedDB/],
    ['network sink', /https?:\/\//],
  ];

  it('scans every parse module', () => {
    expect(Object.keys(sources).sort()).toStrictEqual([
      './errors.ts',
      './fit.ts',
      './gpx.ts',
      './index.ts',
      './limits.ts',
      './normalize.ts',
      './schema.ts',
      './tcx.ts',
    ]);
  });

  it('uses no network, DOM, worker, clock, randomness or console API', () => {
    for (const [path, source] of Object.entries(sources)) {
      for (const [label, pattern] of FORBIDDEN) {
        expect({ path, label, match: pattern.exec(source)?.[0] ?? null }).toStrictEqual({
          path,
          label,
          match: null,
        });
      }
    }
  });

  it('defines the forbidden-declaration check exactly once, in the shared reader', () => {
    // R-02: `index.ts` must import the one existing declaration check instead of re-declaring the
    // pattern, so detection and the reader can never classify a document differently.
    for (const [path, source] of Object.entries(sources)) {
      const declarations = source.split('(?:DOCTYPE|ENTITY)').length - 1;

      expect({ path, declarations }).toStrictEqual({
        path,
        declarations: path === './gpx.ts' ? 1 : 0,
      });
    }
  });
});
