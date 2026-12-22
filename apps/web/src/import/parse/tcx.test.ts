import { describe, expect, it } from 'vitest';

import { ImportError } from './errors';
import { parseTcxActivity } from './tcx';

const START_TIME = '2026-01-02T07:03:04.000Z';

interface FixtureTrackPoint {
  readonly seconds: number | null;
  readonly distanceM: number | null;
  readonly altitudeM: number | null;
  readonly heartRate: number | null;
  readonly cadence: number | null;
  readonly latitude?: number;
  readonly longitude?: number;
  /** Raw markup appended inside the `<Trackpoint>` (an `<Extensions>` block or a local name). */
  readonly rawXml?: string;
}

interface FixtureLap {
  readonly startSeconds: number;
  readonly totalTimeSeconds: number | null;
  readonly distanceM: number | null;
  readonly heartRate: number | null;
  readonly maxHeartRate: number | null;
  readonly cadence: number | null;
  readonly points: readonly FixtureTrackPoint[];
}

function instantAt(seconds: number): string {
  const totalSeconds = 7 * 3_600 + 3 * 60 + 4 + seconds;
  const pad = (value: number): string => String(value).padStart(2, '0');

  return `2026-01-02T${pad(Math.floor(totalSeconds / 3_600))}:${pad(
    Math.floor((totalSeconds % 3_600) / 60),
  )}:${pad(totalSeconds % 60)}.000Z`;
}

function optional(value: number | null, render: (value: number) => string): string {
  return value === null ? '' : render(value);
}

function trackPointOf(point: FixtureTrackPoint): string {
  const time = point.seconds === null ? '' : `<Time>${instantAt(point.seconds)}</Time>`;
  const distance = optional(
    point.distanceM,
    (value) => `<DistanceMeters>${value}</DistanceMeters>`,
  );
  const altitude = optional(
    point.altitudeM,
    (value) => `<AltitudeMeters>${value}</AltitudeMeters>`,
  );
  const heartRate = optional(
    point.heartRate,
    (value) => `<HeartRateBpm><Value>${value}</Value></HeartRateBpm>`,
  );
  const cadence = optional(point.cadence, (value) => `<Cadence>${value}</Cadence>`);
  const position =
    point.latitude === undefined || point.longitude === undefined
      ? ''
      : `<Position><LatitudeDegrees>${point.latitude}</LatitudeDegrees><LongitudeDegrees>${point.longitude}</LongitudeDegrees></Position>`;

  return `<Trackpoint>${time}${position}${distance}${altitude}${heartRate}${cadence}${point.rawXml ?? ''}</Trackpoint>`;
}

function lapOf(lap: FixtureLap): string {
  const totalTime = optional(
    lap.totalTimeSeconds,
    (value) => `<TotalTimeSeconds>${value}</TotalTimeSeconds>`,
  );
  const distance = optional(lap.distanceM, (value) => `<DistanceMeters>${value}</DistanceMeters>`);
  const average = optional(
    lap.heartRate,
    (value) => `<AverageHeartRateBpm><Value>${value}</Value></AverageHeartRateBpm>`,
  );
  const maximum = optional(
    lap.maxHeartRate,
    (value) => `<MaximumHeartRateBpm><Value>${value}</Value></MaximumHeartRateBpm>`,
  );
  const cadence = optional(lap.cadence, (value) => `<Cadence>${value}</Cadence>`);
  const track =
    lap.points.length === 0
      ? ''
      : `<Track>${lap.points.map((point) => trackPointOf(point)).join('')}</Track>`;

  return `<Lap StartTime="${instantAt(lap.startSeconds)}">${totalTime}${distance}${average}${maximum}${cadence}${track}</Lap>`;
}

function tcxDocument(laps: readonly FixtureLap[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns:ns3="urn:synthetic"><Activities><Activity Sport="Running"><Id>${START_TIME}</Id>${laps
    .map((lap) => lapOf(lap))
    .join('')}</Activity></Activities></TrainingCenterDatabase>`;
}

const DEFAULT_LAPS: readonly FixtureLap[] = [
  {
    startSeconds: 0,
    totalTimeSeconds: 300,
    distanceM: 2_000,
    heartRate: 142,
    maxHeartRate: 150,
    cadence: 84,
    points: [
      { seconds: 0, distanceM: 0, altitudeM: 100, heartRate: 140, cadence: 82 },
      { seconds: 150, distanceM: 1_000, altitudeM: 110, heartRate: 143, cadence: 84 },
      { seconds: 300, distanceM: 2_000, altitudeM: 105, heartRate: 145, cadence: 86 },
    ],
  },
  {
    startSeconds: 300,
    totalTimeSeconds: 300,
    distanceM: 1_000,
    heartRate: 150,
    maxHeartRate: 160,
    cadence: 86,
    points: [
      { seconds: 300, distanceM: 2_000, altitudeM: 105, heartRate: 148, cadence: 88 },
      { seconds: 450, distanceM: 2_500, altitudeM: 125, heartRate: 152, cadence: 90 },
      { seconds: 600, distanceM: 3_000, altitudeM: 120, heartRate: 156, cadence: 92 },
    ],
  },
];

function encode(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function parse(text: string) {
  return parseTcxActivity(encode(text));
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

describe('parseTcxActivity — happy path', () => {
  it('sums the laps for distance and moving time', () => {
    const parsed = parse(tcxDocument(DEFAULT_LAPS));

    expect(parsed.source).toBe('tcx');
    expect(parsed.startTime).toBe(START_TIME);
    expect(parsed.distanceM).toBe(3_000);
    expect(parsed.movingTimeS).toBe(600);
    expect(parsed.elapsedTimeS).toBe(600);
    expect(parsed.splitSource).toBe('laps');
  });

  it('reads average and maximum heart rate from the lap elements', () => {
    const parsed = parse(tcxDocument(DEFAULT_LAPS));

    // (142 * 300 + 150 * 300) / 600 = 146, rounded half-up.
    expect(parsed.avgHr).toBe(146);
    expect(parsed.maxHr).toBe(160);
  });

  it('reads cadence from the lap element, never from a doubled value', () => {
    expect(parse(tcxDocument(DEFAULT_LAPS)).cadence).toBe(84);
  });

  it('sums the positive altitude deltas of the track points', () => {
    expect(parse(tcxDocument(DEFAULT_LAPS)).elevationGainM).toBe(30);
  });

  it('uses the device laps as activity laps, indexed from 1', () => {
    const parsed = parse(tcxDocument(DEFAULT_LAPS));

    expect(parsed.laps).toStrictEqual([
      { index: 1, distanceM: 2_000, durationS: 300, avgHr: 142 },
      { index: 2, distanceM: 1_000, durationS: 300, avgHr: 150 },
    ]);
  });
});

describe('parseTcxActivity — fallbacks', () => {
  it('builds 1 km auto-splits when a lap carries no totals', () => {
    const parsed = parse(
      tcxDocument([
        {
          startSeconds: 0,
          totalTimeSeconds: null,
          distanceM: null,
          heartRate: null,
          maxHeartRate: null,
          cadence: null,
          points: [
            { seconds: 0, distanceM: 0, altitudeM: 100, heartRate: 140, cadence: 80 },
            { seconds: 300, distanceM: 1_500, altitudeM: 110, heartRate: 150, cadence: 84 },
            { seconds: 600, distanceM: 2_500, altitudeM: 105, heartRate: 160, cadence: 88 },
          ],
        },
      ]),
    );

    expect(parsed.splitSource).toBe('auto-1km');
    expect(parsed.laps.map((lap) => lap.distanceM)).toStrictEqual([1_000, 1_000, 500]);
    expect(parsed.distanceM).toBe(2_500);
    expect(parsed.avgHr).toBe(150);
    expect(parsed.maxHr).toBe(160);
    expect(parsed.cadence).toBe(84);
  });

  it('yields no laps for a point-less file that still has a summary distance', () => {
    const parsed = parse(
      tcxDocument([
        {
          startSeconds: 0,
          totalTimeSeconds: null,
          distanceM: 5_000,
          heartRate: null,
          maxHeartRate: null,
          cadence: null,
          points: [],
        },
      ]),
    );

    expect(parsed.distanceM).toBe(5_000);
    expect(parsed.laps).toStrictEqual([]);
    expect(parsed.splitSource).toBe('none');
    expect(parsed.avgHr).toBeNull();
    expect(parsed.elevationGainM).toBeNull();
  });

  it('falls back to the position distance when no element reports a distance', () => {
    const parsed = parse(
      tcxDocument([
        {
          startSeconds: 0,
          totalTimeSeconds: 300,
          distanceM: null,
          heartRate: null,
          maxHeartRate: null,
          cadence: null,
          points: [
            {
              seconds: 0,
              distanceM: null,
              altitudeM: null,
              heartRate: 140,
              cadence: null,
              latitude: 0,
              longitude: 0,
            },
            {
              seconds: 300,
              distanceM: null,
              altitudeM: null,
              heartRate: 150,
              cadence: null,
              latitude: 0,
              longitude: 0.01,
            },
          ],
        },
      ]),
    );

    // One degree of longitude at the equator is ~111.2 km, so 0.01° is ~1112 m.
    expect(parsed.distanceM).toBeGreaterThanOrEqual(1_101);
    expect(parsed.distanceM).toBeLessThanOrEqual(1_123);
  });
});

describe('parseTcxActivity — strict XML subset', () => {
  it('refuses a DOCTYPE and an ENTITY declaration', () => {
    const document = tcxDocument(DEFAULT_LAPS);

    expect(
      codeOf(() =>
        parse(
          document.replace(
            '<TrainingCenterDatabase ',
            '<!DOCTYPE TrainingCenterDatabase><TrainingCenterDatabase ',
          ),
        ),
      ),
    ).toBe('corrupt');
    expect(
      codeOf(() => parse('<TrainingCenterDatabase><!ENTITY a "b"></TrainingCenterDatabase>')),
    ).toBe('corrupt');
  });

  it('refuses a document whose root is GPX and one with no activity', () => {
    expect(codeOf(() => parse('<gpx><trk><trkseg/></trk></gpx>'))).toBe('corrupt');
    expect(
      codeOf(() => parse('<TrainingCenterDatabase><Activities/></TrainingCenterDatabase>')),
    ).toBe('no-records');
  });

  it('rejects malformed XML with a typed error', () => {
    expect(() => parse('<TrainingCenterDatabase><Activities><Activity>')).toThrow(ImportError);
  });
});

describe('parseTcxActivity — hostile text stays data', () => {
  it('keeps a script payload and a 10 000-character note inert', () => {
    const text = tcxDocument(DEFAULT_LAPS).replace(
      '<Activities>',
      `<Activities><Notes>&lt;script&gt;alert(1)&lt;/script&gt;${'x'.repeat(10_000)}</Notes>`,
    );
    const parsed = parse(text);

    expect(parsed.distanceM).toBe(3_000);
    expect(JSON.stringify(parsed)).not.toContain('script');
    expect(JSON.stringify(parsed)).not.toContain('alert');
  });
});

describe('parseTcxActivity — Garmin ActivityExtension HR and cadence (R-03)', () => {
  const ACTIVITY_EXTENSION =
    '<Extensions><ns3:TPX><ns3:hr>152</ns3:hr><ns3:cad>176</ns3:cad></ns3:TPX></Extensions>';

  /** One lap of 1200 m / 360 s whose HR and cadence exist only inside the extension. */
  function extensionLap(rawXml: string): readonly FixtureLap[] {
    return [
      {
        startSeconds: 0,
        totalTimeSeconds: 360,
        distanceM: 1_200,
        heartRate: null,
        maxHeartRate: null,
        cadence: null,
        points: [
          { seconds: 0, distanceM: 0, altitudeM: 300, heartRate: null, cadence: null, rawXml },
          { seconds: 180, distanceM: 600, altitudeM: 303, heartRate: null, cadence: null, rawXml },
          {
            seconds: 360,
            distanceM: 1_200,
            altitudeM: 306,
            heartRate: null,
            cadence: null,
            rawXml,
          },
        ],
      },
    ];
  }

  it('reads ns3:hr (and ns3:cad) from Extensions/TPX, leaving the totals unchanged', () => {
    const parsed = parse(tcxDocument(extensionLap(ACTIVITY_EXTENSION)));

    // REQ-F02-5 names `ns3:hr`: after namespace stripping the local name is `hr`.
    expect(parsed.avgHr).toBe(152);
    expect(parsed.maxHr).toBe(152);
    expect(parsed.cadence).toBe(176);
    // Everything the extension does not carry is unchanged.
    expect(parsed.distanceM).toBe(1_200);
    expect(parsed.movingTimeS).toBe(360);
    expect(parsed.elapsedTimeS).toBe(360);
    expect(parsed.elevationGainM).toBe(6);
    expect(parsed.splitSource).toBe('laps');
    expect(parsed.laps).toStrictEqual([
      { index: 1, distanceM: 1_200, durationS: 360, avgHr: null },
    ]);
  });

  it('prefers HeartRateBpm, then the point-level hr, over the extension value', () => {
    const viaElement = parse(
      tcxDocument(
        extensionLap('<Extensions><ns3:TPX><ns3:hr>200</ns3:hr></ns3:TPX></Extensions>').map(
          (lap) => ({
            ...lap,
            points: lap.points.map((point) => ({ ...point, heartRate: 140 })),
          }),
        ),
      ),
    );
    const viaLocalName = parse(
      tcxDocument(
        extensionLap(
          '<hr>141</hr><Extensions><ns3:TPX><ns3:hr>200</ns3:hr></ns3:TPX></Extensions>',
        ),
      ),
    );

    expect(viaElement.avgHr).toBe(140);
    expect(viaElement.maxHr).toBe(140);
    expect(viaLocalName.avgHr).toBe(141);
    expect(viaLocalName.maxHr).toBe(141);
  });

  it('takes the first finite extension value in document order', () => {
    const parsed = parse(
      tcxDocument(
        extensionLap(
          '<Extensions><ns3:TPX><ns3:hr>150</ns3:hr></ns3:TPX><ns3:Other><ns3:hr>190</ns3:hr></ns3:Other></Extensions>',
        ),
      ),
    );

    expect(parsed.avgHr).toBe(150);
    expect(parsed.maxHr).toBe(150);
  });

  it('never descends deeper and never guesses from another element name', () => {
    const tooDeep = parse(
      tcxDocument(
        extensionLap(
          '<Extensions><ns3:TPX><ns3:Inner><ns3:hr>200</ns3:hr><ns3:cad>200</ns3:cad></ns3:Inner></ns3:TPX></Extensions>',
        ),
      ),
    );
    const wronglyNamed = parse(
      tcxDocument(
        extensionLap(
          '<Extensions><ns3:TPX><ns3:heartrate>200</ns3:heartrate><ns3:cadence>200</ns3:cadence></ns3:TPX></Extensions>',
        ),
      ),
    );

    for (const parsed of [tooDeep, wronglyNamed]) {
      expect(parsed.avgHr).toBeNull();
      expect(parsed.maxHr).toBeNull();
      expect(parsed.cadence).toBeNull();
    }
  });

  it('fails closed when an extension value is out of bounds', () => {
    const heartRateTooHigh = extensionLap(
      '<Extensions><ns3:TPX><ns3:hr>300</ns3:hr></ns3:TPX></Extensions>',
    );
    const cadenceTooHigh = extensionLap(
      '<Extensions><ns3:TPX><ns3:cad>400</ns3:cad></ns3:TPX></Extensions>',
    );

    expect(codeOf(() => parse(tcxDocument(heartRateTooHigh)))).toBe('corrupt');
    expect(codeOf(() => parse(tcxDocument(cadenceTooHigh)))).toBe('corrupt');
  });
});

describe('parseTcxActivity — bounds fail closed', () => {
  it('rejects a heart rate of 300, a cadence of 400 and a distance of 500 001 m', () => {
    const laps = (overrides: Partial<FixtureLap>): readonly FixtureLap[] => [
      { ...(DEFAULT_LAPS[0] as FixtureLap), ...overrides, points: [] },
    ];

    expect(codeOf(() => parse(tcxDocument(laps({ heartRate: 300 }))))).toBe('corrupt');
    expect(codeOf(() => parse(tcxDocument(laps({ cadence: 400 }))))).toBe('corrupt');
    expect(codeOf(() => parse(tcxDocument(laps({ distanceM: 500_001 }))))).toBe('corrupt');
  });

  it('rejects a lap total longer than the shared duration bound as corrupt', () => {
    const laps: readonly FixtureLap[] = [
      { ...(DEFAULT_LAPS[0] as FixtureLap), totalTimeSeconds: 604_801, points: [] },
    ];

    expect(codeOf(() => parse(tcxDocument(laps)))).toBe('corrupt');
  });
});

describe('parseTcxActivity — determinism', () => {
  it('returns the same result three times for the same bytes', () => {
    const bytes = encode(tcxDocument(DEFAULT_LAPS));

    const first = parseTcxActivity(bytes);
    const second = parseTcxActivity(bytes);
    const third = parseTcxActivity(bytes);

    expect(second).toStrictEqual(first);
    expect(third).toStrictEqual(first);
  });
});
