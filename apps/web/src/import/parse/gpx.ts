import { XMLParser, XMLValidator } from 'fast-xml-parser';

import { ImportError } from './errors';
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
  type SplitPoint,
} from './normalize';
import { validateParsedActivity, type ParsedActivity } from './schema';

/**
 * GPX import over a strict XML subset (REQ-F02-4, REQ-F02-5; DR-74 item A2).
 *
 * `fast-xml-parser` reads the document in one pinned configuration — attributes kept, tag values
 * left as text, values trimmed, the repeated element names listed explicitly, and **no** entity
 * processing at all. The guards run before the parser sees the text:
 *
 *  - any `<!DOCTYPE` or `<!ENTITY` (case-insensitive) is refused, so an entity bomb or a custom
 *    entity is never declared, let alone expanded;
 *  - the whole decoded text is proven well-formed first (R-01): the reader itself is lenient, so a
 *    truncated upload would otherwise import as a complete activity;
 *  - the document must start with `<?xml` or the expected root element;
 *  - namespace prefixes are stripped to their local name, which is how `ns3:hr` and `gpxtpx:cad`
 *    are matched while every unknown element is ignored rather than guessed.
 *
 * The module also owns the shared XML reader (this is the one place the parser configuration
 * lives); `tcx.ts` imports it, so GPX and TCX can never drift apart on entity or namespace rules.
 *
 * GPX carries no distance and no summary, so distance is derived from consecutive track points
 * (haversine) and elapsed time from the first and last timed point. Moving time has no better
 * source in this format and equals elapsed time (recorded as a contract default in the dev report).
 */

/** A parsed XML element: the object `fast-xml-parser` produces for a node with children. */
export type XmlNode = Record<string, unknown>;

/** The two XML roots this layer reads. Footer elements live under one of them. */
export type XmlRootName = 'gpx' | 'TrainingCenterDatabase';

/**
 * One shared parser configuration for both XML formats (REQ-F02-4). No option here is derived from
 * the file, so two runs on the same bytes always produce the same tree.
 */
const ARRAY_ELEMENTS: readonly string[] = [
  'trk',
  'trkseg',
  'trkpt',
  'rte',
  'rtept',
  'wpt',
  'extensions',
  'Activities',
  'Activity',
  'Lap',
  'Track',
  'Trackpoint',
  'Sessions',
  'Session',
  'Courses',
  'Course',
];

/** Any document type or entity declaration is refused before the parser runs (REQ-F02-4). */
const FORBIDDEN_DECLARATION = /<!\s*(?:DOCTYPE|ENTITY)/i;

/**
 * Whether the text declares a document type or an entity (case-insensitive, whitespace-tolerant).
 *
 * One definition, exported so the format detection in `index.ts` refuses the same documents during
 * detection instead of reporting a root-name mismatch: otherwise the first element of such a file
 * sniffs as `!DOCTYPE` and the user sees `unsupported-format` for a corrupt file (R-02).
 */
export function hasForbiddenDeclaration(text: string): boolean {
  return FORBIDDEN_DECLARATION.test(text);
}

const BOM_CODE = 0xfeff;
const ROOT_NAME_WINDOW = 256;

/**
 * Decode UTF-8 bytes to text. Invalid sequences become the replacement character instead of
 * throwing (the structure check that follows is the real gate), and a BOM is dropped.
 */
export function decodeText(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } catch {
    throw new ImportError('corrupt');
  }
}

/**
 * The local name of the document's root element, skipping a BOM, whitespace, the XML declaration,
 * processing instructions and comments. `null` when the document does not start with a usable
 * element (the caller decides whether that is "wrong format" or "corrupt").
 */
export function xmlRootName(text: string): string | null {
  let position = text.charCodeAt(0) === BOM_CODE ? 1 : 0;
  position = skipSpace(text, position);

  while (position < text.length) {
    if (text.startsWith('<?', position)) {
      const end = text.indexOf('?>', position + 2);
      if (end < 0) {
        return null;
      }
      position = skipSpace(text, end + 2);
      continue;
    }

    if (text.startsWith('<!--', position)) {
      const end = text.indexOf('-->', position + 4);
      if (end < 0) {
        return null;
      }
      position = skipSpace(text, end + 3);
      continue;
    }

    if (text[position] !== '<') {
      return null;
    }

    const match = /^<([^\s/>]+)/.exec(text.slice(position, position + ROOT_NAME_WINDOW));
    if (match === null) {
      return null;
    }

    const name = match[1];
    const colon = name.lastIndexOf(':');

    return colon >= 0 ? name.slice(colon + 1) : name;
  }

  return null;
}

/**
 * Read an XML document into its root node, enforcing the import guards first.
 *
 * The order is part of the contract: decode, refuse a `<!DOCTYPE`/`<!ENTITY`, prove well-formedness,
 * check the root, then parse. Throws `ImportError('corrupt')` for a forbidden declaration, a
 * malformed (truncated, mismatched or otherwise not well-formed) document, a root of the wrong type,
 * or a parser failure. A well-formed root with no children is an empty node — the format module then
 * decides between `no-records` and a real activity.
 */
export function readXmlDocument(bytes: Uint8Array, expectedRoot: XmlRootName): XmlNode {
  const text = decodeText(bytes);

  if (hasForbiddenDeclaration(text)) {
    throw new ImportError('corrupt');
  }

  assertWellFormed(text);

  if (xmlRootName(text) !== expectedRoot) {
    throw new ImportError('corrupt');
  }

  let parsed: unknown;
  try {
    parsed = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      parseTagValue: false,
      parseAttributeValue: false,
      trimValues: true,
      removeNSPrefix: true,
      processEntities: false,
      htmlEntities: false,
      ignoreDeclaration: false,
      isArray: (name: string) => ARRAY_ELEMENTS.includes(name),
    }).parse(text);
  } catch {
    throw new ImportError('corrupt');
  }

  return asNode(asNode(parsed)?.[expectedRoot]) ?? {};
}

/**
 * Prove that the decoded text is well-formed XML before the parser reads it (R-01).
 *
 * `XMLParser` is a lenient reader: it returns whatever elements it could match, so a file cut off in
 * the middle of a track would otherwise become a complete-looking activity with plausible numbers —
 * the worst failure class for an import. `XMLValidator` proves the structure instead, and every
 * violation (unterminated tag or declaration, mismatched or stray closing tag, ...) becomes
 * `ImportError('corrupt')`.
 *
 * The validator's error object carries its own text, code, line and column, and is deliberately
 * dropped: the thrown error keeps the plain bounded message, so nothing from the file reaches the
 * caller (REQ-F02-9).
 */
function assertWellFormed(text: string): void {
  let verdict: true | { readonly err: unknown };

  try {
    verdict = XMLValidator.validate(text);
  } catch {
    throw new ImportError('corrupt');
  }

  if (verdict !== true) {
    throw new ImportError('corrupt');
  }
}

/** The element an unknown parser value holds, or `null` when it is not an element. */
export function asNode(value: unknown): XmlNode | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }

  // Values come from `fast-xml-parser`, which builds plain objects for elements with children.
  return value as XmlNode;
}

/** A value that may be one element or a list of elements, as a list. */
export function asNodes(value: unknown): unknown[] {
  if (value === undefined || value === null) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

/** Element text, or `null` when the element is empty or holds children instead of text. */
export function asText(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

/** One GPX track point, already coerced; `null` means "the file does not say". */
interface GpxPoint {
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly elevationM: number | null;
  readonly timeMs: number | null;
  readonly heartRate: number | null;
  readonly cadence: number | null;
}

/**
 * Parse GPX bytes into a validated `ParsedActivity`.
 *
 * Throws `ImportError('no-records')` when the file has no track points or no timed point (without
 * a time there is no start instant), and lets the strict schema turn a zero distance or an
 * out-of-bounds measurement into `ImportError('corrupt')`.
 */
export function parseGpxActivity(bytes: Uint8Array): ParsedActivity {
  const root = readXmlDocument(bytes, 'gpx');
  const points: GpxPoint[] = [];

  for (const track of asNodes(root.trk)) {
    const trackNode = asNode(track);
    if (trackNode === null) {
      continue;
    }

    for (const segment of asNodes(trackNode.trkseg)) {
      const segmentNode = asNode(segment);
      if (segmentNode === null) {
        continue;
      }

      for (const point of asNodes(segmentNode.trkpt)) {
        const pointNode = asNode(point);
        if (pointNode !== null) {
          points.push(gpxPointOf(pointNode));
        }
      }
    }
  }

  if (points.length === 0) {
    throw new ImportError('no-records');
  }

  const distanceAt: number[] = [];
  const splitPoints: SplitPoint[] = [];
  let cumulativeDistanceM = 0;
  let previous: { latitude: number; longitude: number } | null = null;
  let startEpochMs: number | null = null;
  let endEpochMs: number | null = null;

  for (const [index, point] of points.entries()) {
    if (point.latitude !== null && point.longitude !== null) {
      if (previous !== null) {
        const segment = haversineMetres(
          previous.latitude,
          previous.longitude,
          point.latitude,
          point.longitude,
        );
        if (segment !== null) {
          cumulativeDistanceM += segment;
        }
      }
      previous = { latitude: point.latitude, longitude: point.longitude };
    }

    distanceAt.push(cumulativeDistanceM);

    if (point.timeMs !== null) {
      startEpochMs ??= point.timeMs;
      endEpochMs = point.timeMs;
      splitPoints.push({
        distanceM: distanceAt[index],
        timeS: (point.timeMs - startEpochMs) / 1_000,
      });
    }
  }

  if (startEpochMs === null || endEpochMs === null) {
    throw new ImportError('no-records');
  }

  const heartRates = finiteValues(points.map((point) => point.heartRate));
  const cadences = finiteValues(points.map((point) => point.cadence));
  const elapsedTimeS = Math.max(0, (endEpochMs - startEpochMs) / 1_000);
  const { laps, splitSource } = resolveSplits([], splitPoints);

  return validateParsedActivity({
    source: 'gpx',
    startTime: formatInstant(startEpochMs),
    distanceM: roundToInteger(cumulativeDistanceM),
    movingTimeS: roundToInteger(elapsedTimeS),
    elapsedTimeS: roundToInteger(elapsedTimeS),
    avgHr: averageRounded(heartRates),
    maxHr: roundOrNull(maxOrNull(heartRates)),
    cadence: averageRounded(cadences),
    elevationGainM: elevationGainFromAltitudes(
      points.map((point) => point.elevationM ?? Number.NaN),
    ),
    laps,
    splitSource,
  });
}

/** Coerce one `<trkpt>` element into numbers, ignoring everything the card does not name. */
function gpxPointOf(node: XmlNode): GpxPoint {
  const timeText = asText(node.time);

  return {
    latitude: numberFromText(node['@_lat']),
    longitude: numberFromText(node['@_lon']),
    elevationM: numberFromText(node.ele),
    timeMs: timeText === null ? null : parseInstant(timeText),
    heartRate: measurementOf(node, 'hr'),
    cadence: measurementOf(node, 'cad'),
  };
}

/**
 * A measured value by its known local name: the point's own element (`hr`), an extension element,
 * or a `TrackPointExtension` child (`gpxtpx:hr`, prefix already stripped). Nothing else is read, so
 * an unknown element is ignored instead of being guessed at (REQ-F02-5).
 */
function measurementOf(node: XmlNode, name: string): number | null {
  const direct = numberFromText(node[name]);
  if (direct !== null) {
    return direct;
  }

  for (const extension of asNodes(node.extensions)) {
    const extensionNode = asNode(extension);
    if (extensionNode === null) {
      continue;
    }

    const own = numberFromText(extensionNode[name]);
    if (own !== null) {
      return own;
    }

    for (const nested of asNodes(extensionNode.TrackPointExtension)) {
      const nestedNode = asNode(nested);
      if (nestedNode === null) {
        continue;
      }

      const value = numberFromText(nestedNode[name]);
      if (value !== null) {
        return value;
      }
    }
  }

  return null;
}

function finiteValues(values: readonly (number | null)[]): number[] {
  return values.filter((value): value is number => value !== null && Number.isFinite(value));
}

function skipSpace(text: string, position: number): number {
  let index = position;

  while (index < text.length) {
    const code = text.charCodeAt(index);
    if (code !== 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) {
      break;
    }
    index += 1;
  }

  return index;
}
