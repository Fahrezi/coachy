/**
 * Hard limits for the activity-file import (REQ-F02-2, REQ-F02-6, REQ-F02-8; DR-75 items 7 and 9).
 *
 * Every number here is a *gate*, never a formatting preference: a file over the byte cap is
 * refused before a single byte is parsed, and a measurement outside a bound fails closed with
 * `ImportError('corrupt')` instead of being clamped or ignored.
 */

/** Largest accepted upload: 10 MiB. Checked before any parsing (REQ-F02-2). */
export const MAX_IMPORT_BYTES = 10 * 1024 * 1024;

/** Most laps an activity may carry: device laps or 1 km auto-splits (REQ-F02-6). */
export const MAX_LAPS = 500;

/** Auto-split width in meters: the "laps or 1 km auto-splits" fallback (DR-75 item 7). */
export const AUTO_SPLIT_DISTANCE_M = 1_000;

/** Longest activity distance accepted, in meters (500 km) — the shared `Activity` bound. */
export const MAX_DISTANCE_M = 500_000;

/** Longest duration accepted, in seconds (7 days) — the shared `Activity` bound. */
export const MAX_DURATION_S = 604_800;

/** Lowest heart rate accepted as a measurement, in beats per minute. */
export const MIN_HR = 25;

/** Highest heart rate accepted as a measurement, in beats per minute. */
export const MAX_HR = 250;

/** Highest cadence accepted, in steps per minute (never doubled from bike cadence). */
export const MAX_CADENCE = 300;

/** Highest elevation gain accepted, in meters. */
export const MAX_ELEVATION_GAIN_M = 10_000;

/** Hard bound on an `ImportError` message, in characters (REQ-F02-9). */
export const MAX_ERROR_MESSAGE_LENGTH = 200;

/**
 * Bytes inspected when the format is sniffed. A FIT header is 12-14 bytes and an XML prolog plus
 * root element is a few hundred at most, so a small window keeps detection cheap on a 10 MiB file.
 */
export const MAX_FORMAT_SNIFF_BYTES = 4_096;
