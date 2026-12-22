import { ImportError } from './errors';
import { asNode, asNodes, asText, readXmlDocument, type XmlNode } from './gpx';
import {
  averageRounded,
  elevationGainFromAltitudes,
  formatInstant,
  haversineMetres,
  maxOrNull,
  numberFromText,
  parseInstant,
  resolveSplits,
  roundOrNull,
  roundToInteger,
  type RawLap,
  type SplitPoint,
} from './normalize';
import { validateParsedActivity, type ParsedActivity } from './schema';

/**
 * TCX import over the same strict XML subset as GPX (REQ-F02-4, REQ-F02-5, REQ-F02-6).
 *
 * The shared reader (`gpx.ts`) owns the guard and the parser configuration, so both XML formats
 * refuse a `<!DOCTYPE`/`<!ENTITY`, never process entities, and strip namespace prefixes to local
 * names. This module owns only the TCX mapping:
 *
 *  - `Activity/Lap` elements are the device laps (distance, total time, average HR) and the summary
 *    totals, summed across laps;
 *  - when a lap does not report a total, the activity falls back to the `Trackpoint` stream
 *    (distance, HR, cadence, altitude) and to the start-to-end span;
 *  - heart rate and cadence come only from `HeartRateBpm/Value`, `MaximumHeartRateBpm/Value`,
 *    `Cadence`, their local-name forms and — because a Garmin export carries them only there — the
 *    `Extensions` activity extension (`ns3:hr` / `ns3:cad`, prefix stripped to `hr`/`cad`);
 *    nothing is inferred from an unknown element.
 */

/** One TCX track point, already coerced; `null` means "the file does not say". */
interface TcxPoint {
  readonly timeMs: number | null;
  readonly distanceM: number | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly altitudeM: number | null;
  readonly heartRate: number | null;
  readonly cadence: number | null;
}

/**
 * Parse TCX bytes into a validated `ParsedActivity`.
 *
 * Throws `ImportError('no-records')` when there is no activity, no start instant or no distance,
 * and lets the strict schema turn an out-of-bounds measurement into `ImportError('corrupt')`.
 */
export function parseTcxActivity(bytes: Uint8Array): ParsedActivity {
  const root = readXmlDocument(bytes, 'TrainingCenterDatabase');
  const activity = firstActivityOf(root);

  if (activity === null) {
    throw new ImportError('no-records');
  }

  const laps = asNodes(activity.Lap).map(asNode).filter(isNode);
  const points = trackPointsOf(laps);
  const startEpochMs = startInstantOf(activity, laps, points);

  if (startEpochMs === null) {
    throw new ImportError('no-records');
  }

  const rawLaps: RawLap[] = laps.map((lap) => ({
    distanceM: numberFromText(lap.DistanceMeters) ?? Number.NaN,
    durationS: numberFromText(lap.TotalTimeSeconds) ?? Number.NaN,
    avgHr: heartRateOf(lap.AverageHeartRateBpm),
  }));

  const distanceM =
    sumOf(rawLaps.map((lap) => lap.distanceM)) ??
    lastFinite(points.map((point) => point.distanceM)) ??
    positionDistanceOf(points);

  if (distanceM === null) {
    throw new ImportError('no-records');
  }

  const lapDurationS = sumOf(rawLaps.map((lap) => lap.durationS));
  const spanS = spanOf(points);
  const movingTimeS = lapDurationS ?? spanS ?? 0;
  const elapsedTimeS = spanS ?? lapDurationS;

  const pointHeartRates = finiteValues(points.map((point) => point.heartRate));
  const pointCadences = finiteValues(points.map((point) => point.cadence));
  const lapHeartRates = laps
    .map((lap) => ({
      value: heartRateOf(lap.AverageHeartRateBpm),
      weight: numberFromText(lap.TotalTimeSeconds),
    }))
    .filter(
      (entry): entry is { value: number; weight: number } =>
        entry.value !== null && entry.weight !== null,
    );

  const splitPoints: SplitPoint[] = [];
  for (const point of points) {
    if (point.timeMs !== null && point.distanceM !== null) {
      splitPoints.push({
        distanceM: point.distanceM,
        timeS: (point.timeMs - startEpochMs) / 1_000,
      });
    }
  }

  const { laps: activityLaps, splitSource } = resolveSplits(rawLaps, splitPoints);

  return validateParsedActivity({
    source: 'tcx',
    startTime: formatInstant(startEpochMs),
    distanceM: roundToInteger(distanceM),
    movingTimeS: roundToInteger(movingTimeS),
    elapsedTimeS: elapsedTimeS === null ? null : roundToInteger(elapsedTimeS),
    avgHr: roundOrNull(weightedAverage(lapHeartRates) ?? averageRounded(pointHeartRates)),
    maxHr: roundOrNull(
      maxOrNull(laps.map((lap) => heartRateOf(lap.MaximumHeartRateBpm) ?? Number.NaN)) ??
        maxOrNull(pointHeartRates),
    ),
    cadence: roundOrNull(firstCadenceOf(laps) ?? averageRounded(pointCadences)),
    elevationGainM: elevationGainFromAltitudes(
      points.map((point) => point.altitudeM ?? Number.NaN),
    ),
    laps: activityLaps,
    splitSource,
  });
}

/** The first `Activities/Activity` element; `Activities` may itself be a repeated element. */
function firstActivityOf(root: XmlNode): XmlNode | null {
  for (const group of asNodes(root.Activities)) {
    const groupNode = asNode(group);
    if (groupNode === null) {
      continue;
    }

    for (const activity of asNodes(groupNode.Activity)) {
      const activityNode = asNode(activity);
      if (activityNode !== null) {
        return activityNode;
      }
    }
  }

  return null;
}

/** Every `Trackpoint` in document order, across all laps and tracks. */
function trackPointsOf(laps: readonly XmlNode[]): TcxPoint[] {
  const points: TcxPoint[] = [];

  for (const lap of laps) {
    for (const track of asNodes(lap.Track)) {
      const trackNode = asNode(track);
      if (trackNode === null) {
        continue;
      }

      for (const point of asNodes(trackNode.Trackpoint)) {
        const pointNode = asNode(point);
        if (pointNode !== null) {
          points.push(trackPointOf(pointNode));
        }
      }
    }
  }

  return points;
}

/** Coerce one `<Trackpoint>` element; only the elements REQ-F02-5 names are read. */
function trackPointOf(node: XmlNode): TcxPoint {
  const timeText = asText(node.Time);
  const position = asNode(node.Position);

  return {
    timeMs: timeText === null ? null : parseInstant(timeText),
    distanceM: numberFromText(node.DistanceMeters),
    latitude: numberFromText(position?.LatitudeDegrees),
    longitude: numberFromText(position?.LongitudeDegrees),
    altitudeM: numberFromText(node.AltitudeMeters),
    // Resolution order per measurement: the TCX element, then the point-level local name, then the
    // Garmin activity extension (REQ-F02-5). The first finite value wins.
    heartRate:
      heartRateOf(node.HeartRateBpm) ??
      numberFromText(node.hr) ??
      extensionMeasurementOf(node, 'hr'),
    cadence:
      numberFromText(node.Cadence) ??
      numberFromText(node.cad) ??
      extensionMeasurementOf(node, 'cad'),
  };
}

/**
 * A measurement carried in the Garmin activity extension:
 * `<Extensions><ns3:TPX><ns3:hr>152</ns3:hr><ns3:cad>176</ns3:cad></ns3:TPX></Extensions>`.
 *
 * Exactly one level below `Extensions` is read — the child element (`TPX`, any name) and then the
 * scalar whose **local name** is the measurement's. Nothing deeper is descended, and an element with
 * another name is ignored rather than guessed at (REQ-F02-5); a missing `Extensions` stays `null`.
 */
function extensionMeasurementOf(node: XmlNode, localName: string): number | null {
  for (const extension of asNodes(node.Extensions)) {
    const extensionNode = asNode(extension);
    if (extensionNode === null) {
      continue;
    }

    for (const child of Object.values(extensionNode)) {
      for (const entry of asNodes(child)) {
        const childNode = asNode(entry);
        if (childNode === null) {
          continue;
        }

        const measurement = numberFromText(childNode[localName]);
        if (measurement !== null) {
          return measurement;
        }
      }
    }
  }

  return null;
}

/**
 * A heart-rate element: `<HeartRateBpm><Value>145</Value></HeartRateBpm>` or a plain scalar.
 * Returns `null` for anything else, so an unknown element can never become a measurement.
 */
function heartRateOf(value: unknown): number | null {
  const node = asNode(value);
  if (node !== null) {
    const fromValue = numberFromText(asNodes(node.Value)[0]);
    if (fromValue !== null) {
      return fromValue;
    }
  }

  return numberFromText(value);
}

/** The first lap cadence the device reports, or `null` when no lap carries one. */
function firstCadenceOf(laps: readonly XmlNode[]): number | null {
  for (const lap of laps) {
    const cadence = numberFromText(lap.Cadence);
    if (cadence !== null) {
      return cadence;
    }
  }

  return null;
}

/** The activity's start instant: the `Id`, else the first lap's `StartTime`, else a point time. */
function startInstantOf(
  activity: XmlNode,
  laps: readonly XmlNode[],
  points: readonly TcxPoint[],
): number | null {
  const fromId = asText(activity.Id);
  if (fromId !== null) {
    const instant = parseInstant(fromId);
    if (instant !== null) {
      return instant;
    }
  }

  for (const lap of laps) {
    const startTime = asText(lap['@_StartTime']);
    if (startTime !== null) {
      const instant = parseInstant(startTime);
      if (instant !== null) {
        return instant;
      }
    }
  }

  for (const point of points) {
    if (point.timeMs !== null) {
      return point.timeMs;
    }
  }

  return null;
}

/** Start-to-end seconds over the timed points, or `null` with fewer than two. */
function spanOf(points: readonly TcxPoint[]): number | null {
  const instants = points
    .map((point) => point.timeMs)
    .filter((instant): instant is number => instant !== null);
  if (instants.length < 2) {
    return null;
  }

  return Math.max(0, (instants[instants.length - 1] - instants[0]) / 1_000);
}

/** Total distance from the positions, used only when neither laps nor points report a distance. */
function positionDistanceOf(points: readonly TcxPoint[]): number | null {
  let total = 0;
  let previous: { latitude: number; longitude: number } | null = null;
  let measured = false;

  for (const point of points) {
    if (point.latitude === null || point.longitude === null) {
      continue;
    }

    if (previous !== null) {
      const segment = haversineMetres(
        previous.latitude,
        previous.longitude,
        point.latitude,
        point.longitude,
      );
      if (segment !== null) {
        total += segment;
        measured = true;
      }
    }

    previous = { latitude: point.latitude, longitude: point.longitude };
  }

  return measured ? total : null;
}

/** Sum of `0..n` values, or `null` when the list is empty or any value is unusable. */
function sumOf(values: readonly number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  let total = 0;
  for (const value of values) {
    if (!Number.isFinite(value)) {
      return null;
    }
    total += value;
  }

  return total;
}

/** The last finite value, or `null` when there is none. */
function lastFinite(values: readonly (number | null)[]): number | null {
  let last: number | null = null;

  for (const value of values) {
    if (value !== null && Number.isFinite(value)) {
      last = value;
    }
  }

  return last;
}

/** Mean of the finite values, each weighted by its finite positive weight, rounded half-up. */
function weightedAverage(
  entries: readonly { readonly value: number; readonly weight: number }[],
): number | null {
  let total = 0;
  let weight = 0;

  for (const entry of entries) {
    if (!Number.isFinite(entry.value) || !Number.isFinite(entry.weight) || entry.weight <= 0) {
      continue;
    }

    total += entry.value * entry.weight;
    weight += entry.weight;
  }

  return weight === 0 ? null : Math.round(total / weight);
}

function finiteValues(values: readonly (number | null)[]): number[] {
  return values.filter((value): value is number => value !== null && Number.isFinite(value));
}

function isNode(value: XmlNode | null): value is XmlNode {
  return value !== null;
}
