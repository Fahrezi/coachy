import { describe, expect, it } from 'vitest';

import { ImportError, IMPORT_ERROR_MESSAGES } from './errors';
import { parseGpxActivity } from './gpx';
import { haversineMetres } from './normalize';

const START_TIME = '2026-01-02T07:03:04.000Z';

interface FixturePoint {
  readonly latitude: number;
  readonly longitude: number;
  readonly elevationM: number;
  /** Seconds after `START_TIME`, or `null` for a point without a `<time>` element. */
  readonly seconds: number | null;
  readonly heartRate: number;
  readonly cadence: number;
  readonly heartRateElement?: 'trackPointExtension' | 'localName';
}

/** `START_TIME` plus a whole number of seconds, built as text (no clock is read). */
function instantAt(seconds: number): string {
  const totalSeconds = 7 * 3_600 + 3 * 60 + 4 + seconds;
  const pad = (value: number): string => String(value).padStart(2, '0');

  return `2026-01-02T${pad(Math.floor(totalSeconds / 3_600))}:${pad(
    Math.floor((totalSeconds % 3_600) / 60),
  )}:${pad(totalSeconds % 60)}.000Z`;
}

function gpxDocument(points: readonly FixturePoint[]): string {
  const trackPoints = points
    .map((point) => {
      const heartRate =
        point.heartRateElement === 'localName'
          ? `<ns3:hr>${point.heartRate}</ns3:hr>`
          : `<extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>${point.heartRate}</gpxtpx:hr><gpxtpx:cad>${point.cadence}</gpxtpx:cad></gpxtpx:TrackPointExtension></extensions>`;
      const time = point.seconds === null ? '' : `<time>${instantAt(point.seconds)}</time>`;

      return `<trkpt lat="${point.latitude}" lon="${point.longitude}"><ele>${point.elevationM}</ele>${time}${heartRate}</trkpt>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="synthetic" xmlns:gpxtpx="urn:gpxx:TrackPointExtension:v2" xmlns:ns3="urn:synthetic">
<trk><trkseg>${trackPoints}</trkseg></trk></gpx>`;
}

const DEFAULT_POINTS: readonly FixturePoint[] = [
  { latitude: 0, longitude: 0, elevationM: 100, seconds: 0, heartRate: 140, cadence: 80 },
  { latitude: 0, longitude: 0.01, elevationM: 110, seconds: 300, heartRate: 150, cadence: 84 },
  { latitude: 0, longitude: 0.02, elevationM: 105, seconds: 600, heartRate: 160, cadence: 88 },
];

function encode(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function parse(text: string) {
  return parseGpxActivity(encode(text));
}

/** Run a parse and report the `ImportError` code it threw, failing on any other outcome. */
function codeOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(ImportError);
    return (error as ImportError).code;
  }

  throw new Error('expected the parse to throw an ImportError');
}

describe('parseGpxActivity — happy path', () => {
  it('derives distance, times, heart rate, cadence and elevation from the track', () => {
    const parsed = parse(gpxDocument(DEFAULT_POINTS));
    const expectedDistance = 2 * (haversineMetres(0, 0, 0, 0.01) as number);

    expect(parsed.source).toBe('gpx');
    expect(parsed.startTime).toBe(START_TIME);
    // The card's 1 % band, measured against an independently computed great-circle distance.
    expect(parsed.distanceM).toBeGreaterThanOrEqual(expectedDistance * 0.99);
    expect(parsed.distanceM).toBeLessThanOrEqual(expectedDistance * 1.01);
    expect(parsed.movingTimeS).toBe(600);
    expect(parsed.elapsedTimeS).toBe(600);
    expect(parsed.avgHr).toBe(150);
    expect(parsed.maxHr).toBe(160);
    expect(parsed.cadence).toBe(84);
    expect(parsed.elevationGainM).toBe(10);
  });

  it('reads a prefixed extension local name and a direct local name identically', () => {
    const viaExtension = parse(gpxDocument(DEFAULT_POINTS));
    const viaLocalName = parse(
      gpxDocument(DEFAULT_POINTS.map((point) => ({ ...point, heartRateElement: 'localName' }))),
    );

    expect(viaLocalName.avgHr).toBe(viaExtension.avgHr);
    expect(viaLocalName.maxHr).toBe(viaExtension.maxHr);
    expect(viaLocalName.distanceM).toBe(viaExtension.distanceM);
  });

  it('builds 1 km auto-splits including the final partial split', () => {
    const parsed = parse(gpxDocument(DEFAULT_POINTS));
    const lapDistance = parsed.laps.reduce((total, lap) => total + lap.distanceM, 0);
    const lapDuration = parsed.laps.reduce((total, lap) => total + lap.durationS, 0);

    expect(parsed.splitSource).toBe('auto-1km');
    expect(parsed.laps.map((lap) => lap.index)).toStrictEqual([1, 2, 3]);
    expect(parsed.laps[0]?.distanceM).toBe(1_000);
    expect(parsed.laps[1]?.distanceM).toBe(1_000);
    expect(parsed.laps[2]?.distanceM).toBeGreaterThan(0);
    expect(lapDistance).toBe(parsed.distanceM);
    // Interpolation keeps the split durations inside the one-second rounding of the total.
    expect(Math.abs(lapDuration - parsed.movingTimeS)).toBeLessThanOrEqual(1);
  });

  it('reports no laps when fewer than two points carry a time', () => {
    const parsed = parse(
      gpxDocument([
        { latitude: 0, longitude: 0, elevationM: 100, seconds: 0, heartRate: 140, cadence: 80 },
        {
          latitude: 0,
          longitude: 0.01,
          elevationM: 110,
          seconds: null,
          heartRate: 150,
          cadence: 84,
        },
      ]),
    );

    expect(parsed.distanceM).toBeGreaterThan(0);
    expect(parsed.laps).toStrictEqual([]);
    expect(parsed.splitSource).toBe('none');
  });
});

describe('parseGpxActivity — strict XML subset', () => {
  it('refuses a DOCTYPE, in any case', () => {
    for (const doctype of ['<!DOCTYPE gpx>', '<!doctype gpx>', '<! DocType gpx>']) {
      const text = gpxDocument(DEFAULT_POINTS).replace('<gpx ', `${doctype}<gpx `);

      expect(codeOf(() => parse(text))).toBe('corrupt');
    }
  });

  it('refuses an ENTITY declaration (entity-bomb attempt)', () => {
    const bomb = `<?xml version="1.0"?><!DOCTYPE gpx [<!ENTITY a "aaaa">${'<!ENTITY b "&a;&a;">'.repeat(3)}]><gpx><trk><trkseg/></trk></gpx>`;

    expect(codeOf(() => parse(bomb))).toBe('corrupt');
    expect(codeOf(() => parse('<gpx><!ENTITY x "y"></gpx>'))).toBe('corrupt');
  });

  it('never expands an entity reference: the text stays inert data', () => {
    const text = gpxDocument(DEFAULT_POINTS).replace(
      '<trk>',
      '<trk><name>&amp;&lt;&gt;</name><metadata>&nbsp;</metadata>',
    );

    // No entity processing runs, so `&nbsp;` is never expanded and the name is ignored data: the
    // activity still parses with the same distance.
    expect(parse(text).distanceM).toBe(parse(gpxDocument(DEFAULT_POINTS)).distanceM);
  });

  it('refuses a document that does not start with the declaration or the root element', () => {
    expect(codeOf(() => parse(`not xml${gpxDocument(DEFAULT_POINTS)}`))).toBe('corrupt');
    expect(codeOf(() => parse('<TrainingCenterDatabase/>'))).toBe('corrupt');
    expect(codeOf(() => parse('<foo/>'))).toBe('corrupt');
    expect(codeOf(() => parse(''))).toBe('corrupt');
  });

  it('rejects malformed XML with a typed error', () => {
    expect(() => parse('<gpx><trk><trkseg><trkpt lat="1></trkpt></trkseg></trk></gpx>')).toThrow(
      ImportError,
    );
    // A lenient reader may accept an unclosed element; the only acceptable outcomes are a typed
    // error or an inert, record-less document — never an unhandled crash.
    expect(['corrupt', 'no-records']).toContain(
      codeOf(() => parse('<gpx><trk><trkseg></trk></gpx>')),
    );
  });

  it('rejects an XML document whose root is TCX', () => {
    const tcx =
      '<?xml version="1.0"?><TrainingCenterDatabase><Activities/></TrainingCenterDatabase>';

    expect(codeOf(() => parse(tcx))).toBe('corrupt');
  });
});

describe('parseGpxActivity — well-formedness proof (R-01)', () => {
  /**
   * Assert the parse failed closed as `corrupt` with the **plain** message: the validator's own
   * error text, line and column must never reach the caller (REQ-F02-9).
   */
  function expectCorrupt(text: string, label = 'document'): ImportError {
    let thrown: unknown;
    let returned: unknown;
    let threw = false;

    try {
      returned = parse(text);
    } catch (error) {
      threw = true;
      thrown = error;
    }

    expect(
      threw,
      `${label}: expected ImportError('corrupt'), received ${
        JSON.stringify(returned) ?? 'no value'
      }`,
    ).toBe(true);
    expect(thrown).toBeInstanceOf(ImportError);

    const failure = thrown as ImportError;
    expect(failure.code).toBe('corrupt');
    expect(failure.message).toBe(IMPORT_ERROR_MESSAGES.corrupt);

    return failure;
  }

  const WELL_FORMED = gpxDocument(DEFAULT_POINTS);

  const MALFORMED_DOCUMENTS: readonly (readonly [string, string])[] = [
    ['cut off before any closing tag', WELL_FORMED.slice(0, WELL_FORMED.indexOf('<trkpt'))],
    [
      'two track points and no closing tags',
      WELL_FORMED.slice(0, WELL_FORMED.indexOf('</trkseg>')),
    ],
    ['an unterminated <gpx start tag', '<?xml version="1.0"?><gpx'],
    ['a truncated XML declaration', '<?xm'],
    ['a mismatched closing tag', WELL_FORMED.replace('</trkseg>', '</trk>')],
    ['a stray extra closing tag', `${WELL_FORMED}</gpx>`],
    ['an unterminated element around the track', WELL_FORMED.replace('</trk>', '')],
    ['a closing tag that was never opened', WELL_FORMED.replace('<trkseg>', '<trkseg></trkpt>')],
  ];

  it('refuses every malformed document as corrupt instead of returning numbers', () => {
    for (const [label, text] of MALFORMED_DOCUMENTS) {
      const failure = expectCorrupt(text, label);

      expect({ label, code: failure.code }).toStrictEqual({ label, code: 'corrupt' });
      expect(failure.message.length).toBeLessThanOrEqual(200);
    }
  });

  it('keeps the plain bounded message: no validator text, line or column is echoed', () => {
    const failure = expectCorrupt(MALFORMED_DOCUMENTS[0]?.[1] ?? '');

    // The validator reports e.g. `Invalid '[ "gpx", "trk" ]' found.` at a line and column; none of
    // that may become part of the message, and neither may any file content.
    expect(failure.message).not.toMatch(/invalid|line|col|tag|xml/iu);
    expect(failure.message).not.toContain('gpx');
    expect(failure.message).not.toContain('trk');
  });

  it('still accepts a well-formed document with no records and refuses a wrong root', () => {
    // The well-formedness proof must not swallow the documented outcomes (R-01 "must not change").
    expect(codeOf(() => parse('<gpx><trk><trkseg/></trk></gpx>'))).toBe('no-records');
    expect(codeOf(() => parse('<gpx/>'))).toBe('no-records');
    expect(codeOf(() => parse('<TrainingCenterDatabase/>'))).toBe('corrupt');
  });
});

describe('parseGpxActivity — hostile text stays data', () => {
  it('never executes or echoes a script payload', () => {
    const text = gpxDocument(DEFAULT_POINTS).replace(
      '<trk>',
      '<trk><name>&lt;script&gt;alert(1)&lt;/script&gt;</name><desc><![CDATA[<script>alert(1)</script>]]></desc>',
    );
    const parsed = parse(text);

    expect(parsed.distanceM).toBeGreaterThan(0);
    expect(JSON.stringify(parsed)).not.toContain('script');
    expect(JSON.stringify(parsed)).not.toContain('alert');
  });

  it('ignores a 10 000-character name and control characters in the text', () => {
    const text = gpxDocument(DEFAULT_POINTS).replace(
      '<trk>',
      `<trk><name>${'x'.repeat(10_000)}</name><desc>a&#9;b</desc>`,
    );

    expect(parse(text).distanceM).toBeGreaterThan(0);
  });

  it('rejects or ignores control characters instead of throwing anything else', () => {
    const text = gpxDocument(DEFAULT_POINTS).replace('<trk>', '<trk><name>a\u0000b</name>');

    try {
      const parsed = parse(text);
      expect(JSON.stringify(parsed)).not.toContain('\u0000');
    } catch (error) {
      expect(error).toBeInstanceOf(ImportError);
      expect((error as ImportError).message.length).toBeLessThanOrEqual(200);
    }
  });
});

describe('parseGpxActivity — bounds fail closed', () => {
  it('rejects a track with no usable point as no-records', () => {
    expect(codeOf(() => parse('<gpx><trk><trkseg/></trk></gpx>'))).toBe('no-records');
    expect(codeOf(() => parse('<gpx/>'))).toBe('no-records');
  });

  it('rejects a zero-distance track as corrupt', () => {
    const text = gpxDocument([
      { latitude: 1, longitude: 1, elevationM: 100, seconds: 0, heartRate: 140, cadence: 80 },
      { latitude: 1, longitude: 1, elevationM: 100, seconds: 60, heartRate: 141, cadence: 80 },
    ]);

    expect(codeOf(() => parse(text))).toBe('corrupt');
  });

  it('rejects a heart rate of 300 and a cadence of 400 as corrupt', () => {
    const highHeartRate = gpxDocument(
      DEFAULT_POINTS.map((point) => ({ ...point, heartRate: 300 })),
    );
    const highCadence = gpxDocument(DEFAULT_POINTS.map((point) => ({ ...point, cadence: 400 })));

    expect(codeOf(() => parse(highHeartRate))).toBe('corrupt');
    expect(codeOf(() => parse(highCadence))).toBe('corrupt');
  });

  it('rejects an elevation gain of 20 000 m and a distance beyond 500 km as corrupt', () => {
    const climbing = gpxDocument([
      { latitude: 0, longitude: 0, elevationM: 0, seconds: 0, heartRate: 140, cadence: 80 },
      {
        latitude: 0,
        longitude: 0.01,
        elevationM: 10_000,
        seconds: 300,
        heartRate: 140,
        cadence: 80,
      },
      { latitude: 0, longitude: 0.02, elevationM: 0, seconds: 600, heartRate: 140, cadence: 80 },
      {
        latitude: 0,
        longitude: 0.03,
        elevationM: 10_000,
        seconds: 900,
        heartRate: 140,
        cadence: 80,
      },
    ]);
    const far = gpxDocument([
      { latitude: 0, longitude: 0, elevationM: 100, seconds: 0, heartRate: 140, cadence: 80 },
      { latitude: 0, longitude: 5, elevationM: 100, seconds: 300, heartRate: 140, cadence: 80 },
      { latitude: 0, longitude: 10, elevationM: 100, seconds: 600, heartRate: 140, cadence: 80 },
    ]);

    expect(codeOf(() => parse(climbing))).toBe('corrupt');
    expect(codeOf(() => parse(far))).toBe('corrupt');
  });
});

describe('parseGpxActivity — determinism', () => {
  it('returns the same result three times for the same bytes', () => {
    const bytes = encode(gpxDocument(DEFAULT_POINTS));

    const first = parseGpxActivity(bytes);
    const second = parseGpxActivity(bytes);
    const third = parseGpxActivity(bytes);

    expect(second).toStrictEqual(first);
    expect(third).toStrictEqual(first);
  });
});
