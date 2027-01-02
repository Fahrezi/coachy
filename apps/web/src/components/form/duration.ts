/**
 * Pure duration helpers for form inputs that use separate hours / minutes / seconds fields.
 *
 * Values live as strings while the user types; parsing returns whole seconds. The stored goal
 * format stays seconds, so callers convert at the boundary only.
 */
export interface DurationParts {
  readonly hours: string;
  readonly minutes: string;
  readonly seconds: string;
}

export const MAX_DURATION_SECONDS = 604_800;
const MAX_HOURS = 168;

export function isDurationPartsBlank(parts: DurationParts): boolean {
  return (
    parts.hours.trim() === '' && parts.minutes.trim() === '' && parts.seconds.trim() === ''
  );
}

export function emptyDurationParts(): DurationParts {
  return { hours: '', minutes: '', seconds: '' };
}

function parsePart(raw: string, max: number): number | null {
  const trimmed = raw.trim();

  if (trimmed === '') {
    return 0;
  }

  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const value = Number(trimmed);

  if (!Number.isSafeInteger(value) || value < 0 || value > max) {
    return null;
  }

  return value;
}

/** Parse fields to whole seconds. Blank fields count as zero; all-blank or out-of-range is null. */
export function parseDurationParts(parts: DurationParts): number | null {
  if (isDurationPartsBlank(parts)) {
    return null;
  }

  const hours = parsePart(parts.hours, MAX_HOURS);
  const minutes = parsePart(parts.minutes, 59);
  const seconds = parsePart(parts.seconds, 59);

  if (hours === null || minutes === null || seconds === null) {
    return null;
  }

  const total = hours * 3600 + minutes * 60 + seconds;

  if (total <= 0 || total > MAX_DURATION_SECONDS) {
    return null;
  }

  return total;
}

function pad(value: number, width = 2): string {
  return String(value).padStart(width, '0');
}

export function durationPartsFromSeconds(seconds: number): DurationParts {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return emptyDurationParts();
  }

  const whole = Math.round(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;

  return { hours: pad(hours), minutes: pad(minutes), seconds: pad(secs) };
}

/** Format valid parts as canonical `HH:MM:SS`; invalid/empty parts return an empty string. */
export function durationPartsToText(parts: DurationParts): string {
  const total = parseDurationParts(parts);

  if (total === null) {
    return '';
  }

  const formatted = durationPartsFromSeconds(total);

  return `${formatted.hours}:${formatted.minutes}:${formatted.seconds}`;
}

/** Split a canonical `HH:MM:SS` (or `HH:MM`) string into editable fields. */
export function durationPartsFromText(text: string): DurationParts {
  const trimmed = text.trim();

  if (trimmed === '') {
    return emptyDurationParts();
  }

  const match = /^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/.exec(trimmed);

  if (match === null) {
    return emptyDurationParts();
  }

  return {
    hours: pad(Number(match[1])),
    minutes: match[2] ?? '00',
    seconds: match[3] ?? '00',
  };
}
