/**
 * Phase 10 F01 — ical.js parse helpers (DR-121 B, DR-123 A).
 *
 * `ical.js` (2.2.1, Mozilla, MPL-2.0, root devDependency, test-only) is the
 * independent iCalendar parser the build plan requires: "the ICS output parses
 * with an iCalendar parser". Every structural assertion in this suite reads the
 * builder's output through ical.js — nothing here re-implements its framing,
 * folding or escaping. The small type surface is declared locally so the suite
 * does not depend on ical.js's JSDoc-generated typings.
 */
import ICAL from 'ical.js';

/** A jCal property: `[name, params, type, value]`. */
export type JCalProperty = [string, Record<string, string | string[]>, string, string];

export interface IcalProperty {
  readonly name: string;
  readonly type: string;
  toJSON(): JCalProperty;
  getFirstParameter(name: string): string | undefined;
  getFirstValue(): unknown;
}

export interface IcalComponent {
  readonly name: string;
  getAllSubcomponents(name?: string): IcalComponent[];
  getFirstSubcomponent(name?: string): IcalComponent | null;
  getFirstProperty(name: string): IcalProperty | null;
  getFirstPropertyValue(name: string): unknown;
  getAllProperties(name: string): IcalProperty[];
  hasProperty(name: string): boolean;
}

const Ical = ICAL as unknown as {
  parse(input: string): unknown;
  Component: new (jcal: unknown) => IcalComponent;
};

/** Parse a whole file with ical.js. Throws when the content is not valid iCalendar. */
export function parseCalendar(content: string): IcalComponent {
  return new Ical.Component(Ical.parse(content));
}

/** Every `VEVENT` of the calendar, in file order. */
export function eventsOf(root: IcalComponent): IcalComponent[] {
  return root.getAllSubcomponents('vevent');
}

/** Every `VTIMEZONE` of the calendar, in file order. */
export function zonesOf(root: IcalComponent): IcalComponent[] {
  return root.getAllSubcomponents('vtimezone');
}

/** One property, or a readable failure when the contract requires it and it is absent. */
export function propertyOf(component: IcalComponent, name: string): IcalProperty {
  const property = component.getFirstProperty(name);
  if (property === null) {
    throw new Error(`expected ${name} on ${component.name}`);
  }
  return property;
}

/**
 * The raw jCal value as ical.js normalised it: for a date-time that is
 * `YYYY-MM-DDTHH:MM:SS(Z)`, for a UTC offset `±HH:MM(:SS)`, for a duration the
 * RFC 5545 form. It carries the wall-clock fields exactly as written.
 */
export function rawValue(component: IcalComponent, name: string): string {
  const value = propertyOf(component, name).toJSON()[3];
  if (typeof value !== 'string') {
    throw new Error(`${name} on ${component.name} is not a single string value`);
  }
  return value;
}

/** A decoded TEXT value (ical.js unescapes `\\`, `\;`, `\,` and `\n`). */
export function textValue(component: IcalComponent, name: string): string {
  const value = component.getFirstPropertyValue(name);
  if (typeof value !== 'string') {
    throw new Error(`${name} on ${component.name} is not a text value`);
  }
  return value;
}

/** The `TZID` parameter of a property, or `undefined` when it carries none. */
export function tzidOf(component: IcalComponent, name: string): string | undefined {
  return propertyOf(component, name).getFirstParameter('tzid') ?? undefined;
}

/** A local wall-clock value: `YYYY-MM-DD` and `HH:MM:SS`, never a zone. */
export interface WallTime {
  readonly date: string;
  readonly time: string;
}

/** Split an ical.js local date-time value (`YYYY-MM-DDTHH:MM:SS`) into date and time. */
export function wallOf(isoLocal: string): WallTime {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})$/.exec(isoLocal);
  if (match === null) {
    throw new Error(`not a local date-time value: ${isoLocal}`);
  }
  return { date: match[1], time: match[2] };
}

/** `DTSTART` wall time plus its `TZID` parameter. */
export function dtstart(component: IcalComponent): { tzid: string | undefined; wall: WallTime } {
  return { tzid: tzidOf(component, 'dtstart'), wall: wallOf(rawValue(component, 'dtstart')) };
}

/** `DTEND` wall time plus its `TZID` parameter. */
export function dtend(component: IcalComponent): { tzid: string | undefined; wall: WallTime } {
  return { tzid: tzidOf(component, 'dtend'), wall: wallOf(rawValue(component, 'dtend')) };
}

/** The `VEVENT` carrying the given `UID`, or a readable failure. */
export function eventByUid(root: IcalComponent, uid: string): IcalComponent {
  const found = eventsOf(root).find((event) => textValue(event, 'uid') === uid);
  if (found === undefined) {
    throw new Error(`expected an event with UID ${uid}`);
  }
  return found;
}

/** The `VALARM` sub-components of a `VEVENT`, in file order. */
export function alarmsOf(event: IcalComponent): IcalComponent[] {
  return event.getAllSubcomponents('valarm');
}

/** The raw `TRIGGER` value (`-PT12H`, `-PT1H`, …). */
export function triggerRaw(alarm: IcalComponent): string {
  return rawValue(alarm, 'trigger');
}

/** The parsed `TRIGGER` duration in seconds, negative for a pre-event reminder. */
export function triggerSeconds(alarm: IcalComponent): number {
  const value = alarm.getFirstPropertyValue('trigger');
  if (value === null || typeof value !== 'object' || !('toSeconds' in value)) {
    throw new Error('TRIGGER is not an ical.js duration');
  }
  return (value as { toSeconds(): number }).toSeconds();
}

/** One `STANDARD`/`DAYLIGHT` observance of a `VTIMEZONE`. */
export interface Observance {
  readonly kind: 'standard' | 'daylight';
  readonly dtstart: WallTime;
  readonly offsetFrom: string;
  readonly offsetTo: string;
  readonly tzname: string;
}

/** `±HHMM`, `±HHMMSS` or the jCal `±HH:MM(:SS)` form, normalised to digits only. */
export function normaliseOffset(raw: string): string {
  return raw.split(':').join('');
}

/** Every `STANDARD` and `DAYLIGHT` observance of a `VTIMEZONE`, in file order. */
export function observancesOf(vtimezone: IcalComponent): Observance[] {
  const result: Observance[] = [];
  for (const kind of ['standard', 'daylight'] as const) {
    for (const child of vtimezone.getAllSubcomponents(kind)) {
      result.push({
        kind,
        dtstart: wallOf(rawValue(child, 'dtstart')),
        offsetFrom: normaliseOffset(rawValue(child, 'tzoffsetfrom')),
        offsetTo: normaliseOffset(rawValue(child, 'tzoffsetto')),
        tzname: textValue(child, 'tzname'),
      });
    }
  }
  return result;
}

/** The physical content lines without their CRLF terminator (see `physicalLines`). */
export function physicalLines(content: string): string[] {
  const parts = content.split('\r\n');
  return parts[parts.length - 1] === '' ? parts.slice(0, -1) : parts;
}

/** RFC 5545 unfolding: a CRLF plus one space continues the previous logical line. */
export function logicalLines(content: string): string[] {
  const logical: string[] = [];
  for (const line of physicalLines(content)) {
    if (line.startsWith(' ') && logical.length > 0) {
      logical[logical.length - 1] += line.slice(1);
    } else {
      logical.push(line);
    }
  }
  return logical;
}

/** The logical content lines of the event at `index`, its nested VALARM lines included. */
export function logicalLinesOfEvent(content: string, index: number): string[] {
  const events: string[][] = [];
  let current: string[] | null = null;
  for (const line of logicalLines(content)) {
    if (line === 'BEGIN:VEVENT') {
      current = [line];
      continue;
    }
    if (current === null) {
      continue;
    }
    current.push(line);
    if (line === 'END:VEVENT') {
      events.push(current);
      current = null;
    }
  }
  const found = events[index];
  if (found === undefined) {
    throw new Error(`expected a VEVENT at index ${index}`);
  }
  return found;
}

/** The event's own logical property lines, stopping before its first nested VALARM. */
export function eventPropertyLines(lines: readonly string[]): string[] {
  const nested = lines.findIndex((line) => line.startsWith('BEGIN:VALARM'));
  return nested === -1 ? [...lines] : lines.slice(0, nested);
}

/** One logical property line by property name (e.g. `SUMMARY`), or a readable failure. */
export function rawPropertyLine(lines: readonly string[], name: string): string {
  const prefix = `${name}:`;
  const found = eventPropertyLines(lines).find((line) => line.startsWith(prefix));
  if (found === undefined) {
    throw new Error(`expected a ${name} content line`);
  }
  return found;
}

/** How many logical content lines equal `exact` (e.g. `BEGIN:VEVENT`). */
export function countLogicalLines(content: string, exact: string): number {
  return logicalLines(content).filter((line) => line === exact).length;
}
