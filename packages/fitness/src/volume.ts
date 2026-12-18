/**
 * Volume and long-run readiness (F06, `COACH_APP_BUILD_PLAN_V2.md` §3.3).
 *
 * §3.3: "Also check volume and long-run readiness: starting from the current weekly distance and
 * longest run, with at most +10% weekly volume, can the user reach the template's peak weeks in
 * the time available? If not, flag it and say how many weeks are missing. With only 2 runs per
 * week, the long run is a large share of the weekly distance; the planner must allow this
 * explicitly (a template flag), not silently break the 10% rule."
 *
 * The weekly volume ramp compounds at the template's own `maxWeeklyIncreasePct`:
 * `ceil(ln(peakWeeklyKm / avgWeeklyKm4w) / ln(1 + maxWeeklyIncreasePct / 100))`, and 0 weeks when
 * the peak week is no longer than the current week. The long-run ramp is linear in km per week
 * (the template's `longRunStepKm`, ~1 km/week per Appendix B):
 * `ceil((peakLongRunKm - longestRecentRunKm) / longRunStepKm)`, and 0 weeks when the peak long run
 * is no longer than the longest recent run. The +10 % rule governs the weekly total, never the
 * long run itself.
 *
 * `peakLongRunShare` is the peak long run's share of the peak week, rounded half-up to 3 decimals.
 * `longRunShareExceedsLimit` is the strict `share > allowLongRunShareAbove`, and `longRunRampAllowed`
 * mirrors it: the §3.3 "explicit template flag" that the template authorises the long-run ramp
 * above its declared allowance. It is **reported, never applied** — `ready` is unaffected by the
 * flag, and a volume ramp that does not fit stays `volumeReady: false` with its missing weeks even
 * when the flag is set, so the 10 % rule is never silently relaxed.
 *
 * All thresholds come from the caller's template constraints; this module repeats no threshold
 * literal and imports nothing (DR-37, DR-38 item 4). Units: kilometres in and whole weeks and a
 * 3-decimal share out (AGENTS.md). Pure: no clock, no randomness, no I/O, no storage, no ambient
 * environment read, no `any`; inputs are numbers only, so no untrusted text reaches the arithmetic
 * and nothing is rendered, parsed or executed. The input objects are never mutated.
 */

/** The structural profile input (REQ-F06-1): a real `FitnessProfile` satisfies it without a cast. */
export interface VolumeReadinessProfile {
  /** Average weekly distance over the last 4 weeks, km. */
  avgWeeklyKm4w: number;
  /** Longest run in the last 4 weeks, km. */
  longestRecentRunKm: number;
}

/**
 * The structural template constraints (REQ-F06-1): the three `Template.constraints` fields §3.3
 * names, plus the peak week the Phase 4 caller resolves (DR-38 item 4).
 */
export interface VolumeReadinessConstraints {
  /** `Template.constraints.maxWeeklyIncreasePct` (percent per week, 10 in §4.1). */
  maxWeeklyIncreasePct: number;
  /** `Template.constraints.allowLongRunShareAbove` (0.6 in §4.1). */
  allowLongRunShareAbove: number;
  /** `Template.constraints.maxLongRunKm` (30 in §4.1). */
  maxLongRunKm: number;
  /** Peak-week volume the caller resolved from the template (44 km for §4.1). */
  peakWeeklyKm: number;
  /** `Template.progression.long.peakKm` (30 in §4.1). */
  peakLongRunKm: number;
  /** `Template.progression.long.stepKm` (1 km/week in §4.1/Appendix B). */
  longRunStepKm: number;
}

/** The readiness result (REQ-F06-5/6): readiness booleans, whole weeks, share and flag. */
export interface VolumeReadiness {
  /** `volumeReady && longRunReady`; unaffected by the long-run share flag. */
  ready: boolean;
  /** `weeksNeededVolume <= weeksAvailable`. */
  volumeReady: boolean;
  /** `weeksNeededLongRun <= weeksAvailable`. */
  longRunReady: boolean;
  /** Whole weeks needed to reach the peak week at the +10 % rule; `>= 0`. */
  weeksNeededVolume: number;
  /** Whole weeks needed to reach the peak long run at the template's step; `>= 0`. */
  weeksNeededLongRun: number;
  /** `max(0, weeksNeededVolume - weeksAvailable)`; `>= 0`. */
  volumeMissingWeeks: number;
  /** `max(0, weeksNeededLongRun - weeksAvailable)`; `>= 0`. */
  longRunMissingWeeks: number;
  /** `max(volumeMissingWeeks, longRunMissingWeeks)`; `>= 0`. */
  missingWeeks: number;
  /** `peakLongRunKm / peakWeeklyKm`, rounded half-up to 3 decimals. */
  peakLongRunShare: number;
  /** Strict `peakLongRunShare > allowLongRunShareAbove`. */
  longRunShareExceedsLimit: boolean;
  /** The §3.3 template flag — identical to `longRunShareExceedsLimit` (reported, never applied). */
  longRunRampAllowed: boolean;
}

/** `maxWeeklyIncreasePct` is a percentage: one whole is this many. */
const PERCENT_SCALE = 100;

/** REQ-F06-6: the share is reported to 3 decimal places, so it is scaled by one thousand. */
const SHARE_SCALE = 1_000;

/** Half-up rounding offset for a positive value. */
const HALF_UNIT = 0.5;

/** The floor of every whole-week and missing-week count. */
const NO_WEEKS = 0;

/**
 * Volume and long-run readiness from the athlete's profile, the template constraints and the
 * whole weeks available (REQ-F06-2/3/4/5/6/7).
 *
 * @param profile current weekly distance (`avgWeeklyKm4w`) and `longestRecentRunKm`, km
 * @param templateConstraints template limits and resolved peak week / long run, km
 * @param weeksAvailable whole non-negative weeks from now to the race
 *
 * @throws {RangeError} naming the argument and the offending value when any input is non-finite,
 * negative (or non-positive where it must name a real distance), when `peakLongRunKm` exceeds
 * `peakWeeklyKm`, when `avgWeeklyKm4w` is 0 while `peakWeeklyKm` rises, when
 * `maxWeeklyIncreasePct` is not positive or its compounded growth factor collapses to 1 while
 * `peakWeeklyKm` rises, when `peakWeeklyKm / avgWeeklyKm4w` is not finite while `peakWeeklyKm`
 * rises, when `longRunStepKm` is not positive or the long-run quotient is not finite while
 * `peakLongRunKm` rises, or when `weeksAvailable` is not a non-negative integer.
 * No `NaN`, `Infinity` or negative week count ever escapes.
 */
export function volumeReadiness(
  profile: VolumeReadinessProfile,
  templateConstraints: VolumeReadinessConstraints,
  weeksAvailable: number,
): VolumeReadiness {
  assertFiniteNonNegative('avgWeeklyKm4w', profile.avgWeeklyKm4w);
  assertFiniteNonNegative('longestRecentRunKm', profile.longestRecentRunKm);
  assertFiniteNonNegative('maxLongRunKm', templateConstraints.maxLongRunKm);
  assertFiniteNonNegative('allowLongRunShareAbove', templateConstraints.allowLongRunShareAbove);
  assertPositiveFinite('peakWeeklyKm', templateConstraints.peakWeeklyKm);
  assertPositiveFinite('peakLongRunKm', templateConstraints.peakLongRunKm);
  assertFiniteNumber('maxWeeklyIncreasePct', templateConstraints.maxWeeklyIncreasePct);
  assertFiniteNumber('longRunStepKm', templateConstraints.longRunStepKm);
  assertWeeksAvailable(weeksAvailable);

  if (templateConstraints.peakLongRunKm > templateConstraints.peakWeeklyKm) {
    throw new RangeError(
      `Expected peakLongRunKm to be no greater than peakWeeklyKm, received peakLongRunKm ` +
        `${templateConstraints.peakLongRunKm} and peakWeeklyKm ${templateConstraints.peakWeeklyKm}`,
    );
  }

  if (templateConstraints.peakWeeklyKm > profile.avgWeeklyKm4w) {
    if (profile.avgWeeklyKm4w <= 0) {
      throw new RangeError(
        `Expected avgWeeklyKm4w to be greater than 0 when peakWeeklyKm exceeds it, received ` +
          `${profile.avgWeeklyKm4w}`,
      );
    }
    if (templateConstraints.maxWeeklyIncreasePct <= 0) {
      throw new RangeError(
        `Expected maxWeeklyIncreasePct to be greater than 0 when peakWeeklyKm exceeds ` +
          `avgWeeklyKm4w, received ${templateConstraints.maxWeeklyIncreasePct}`,
      );
    }
  }

  if (
    templateConstraints.peakLongRunKm > profile.longestRecentRunKm &&
    templateConstraints.longRunStepKm <= 0
  ) {
    throw new RangeError(
      `Expected longRunStepKm to be greater than 0 when peakLongRunKm exceeds ` +
        `longestRecentRunKm, received ${templateConstraints.longRunStepKm}`,
    );
  }

  const weeksNeededVolume = weeksForVolume(profile, templateConstraints);
  const weeksNeededLongRun = weeksForLongRun(profile, templateConstraints);

  if (!Number.isFinite(weeksNeededVolume)) {
    throw new RangeError(
      `Expected weeksNeededVolume to be a finite whole-week count, received ${weeksNeededVolume}`,
    );
  }
  if (!Number.isFinite(weeksNeededLongRun)) {
    throw new RangeError(
      `Expected weeksNeededLongRun to be a finite whole-week count, received ` +
        `${weeksNeededLongRun}`,
    );
  }

  const volumeReady = weeksNeededVolume <= weeksAvailable;
  const longRunReady = weeksNeededLongRun <= weeksAvailable;

  const volumeMissingWeeks = Math.max(NO_WEEKS, weeksNeededVolume - weeksAvailable);
  const longRunMissingWeeks = Math.max(NO_WEEKS, weeksNeededLongRun - weeksAvailable);

  const peakLongRunShare = roundShare(
    templateConstraints.peakLongRunKm / templateConstraints.peakWeeklyKm,
  );
  const longRunShareExceedsLimit = peakLongRunShare > templateConstraints.allowLongRunShareAbove;

  return {
    ready: volumeReady && longRunReady,
    volumeReady,
    longRunReady,
    weeksNeededVolume,
    weeksNeededLongRun,
    volumeMissingWeeks,
    longRunMissingWeeks,
    missingWeeks: Math.max(volumeMissingWeeks, longRunMissingWeeks),
    peakLongRunShare,
    longRunShareExceedsLimit,
    longRunRampAllowed: longRunShareExceedsLimit,
  };
}

/** REQ-F06-3: the +10 % weekly volume ramp; 0 weeks when the peak week is not above today's. */
function weeksForVolume(
  profile: VolumeReadinessProfile,
  templateConstraints: VolumeReadinessConstraints,
): number {
  if (templateConstraints.peakWeeklyKm <= profile.avgWeeklyKm4w) {
    return NO_WEEKS;
  }

  const growthFactor = 1 + templateConstraints.maxWeeklyIncreasePct / PERCENT_SCALE;
  if (growthFactor === 1) {
    throw new RangeError(
      `Expected maxWeeklyIncreasePct to lift the weekly growth factor above 1 when the peak ` +
        `week exceeds the current week, received ${templateConstraints.maxWeeklyIncreasePct}`,
    );
  }

  const growthRatio = templateConstraints.peakWeeklyKm / profile.avgWeeklyKm4w;
  if (!Number.isFinite(growthRatio)) {
    throw new RangeError(
      `Expected avgWeeklyKm4w to keep the peak-to-current weekly ratio finite when the peak ` +
        `week exceeds the current week, received ${profile.avgWeeklyKm4w}`,
    );
  }

  return Math.ceil(Math.log(growthRatio) / Math.log(growthFactor));
}

/** REQ-F06-4: the linear long-run ramp; 0 weeks when the peak long run is not above today's. */
function weeksForLongRun(
  profile: VolumeReadinessProfile,
  templateConstraints: VolumeReadinessConstraints,
): number {
  if (templateConstraints.peakLongRunKm <= profile.longestRecentRunKm) {
    return NO_WEEKS;
  }

  const remainingKm = templateConstraints.peakLongRunKm - profile.longestRecentRunKm;
  const weeksNeededLongRun = remainingKm / templateConstraints.longRunStepKm;
  if (!Number.isFinite(weeksNeededLongRun)) {
    throw new RangeError(
      `Expected longRunStepKm to keep the long-run ramp finite when the peak long run exceeds ` +
        `the longest recent run, received ${templateConstraints.longRunStepKm}`,
    );
  }

  return Math.ceil(weeksNeededLongRun);
}

/** REQ-F06-6: round half-up to 3 decimal places; the share is positive. */
function roundShare(share: number): number {
  return Math.floor(share * SHARE_SCALE + HALF_UNIT) / SHARE_SCALE;
}

function assertFiniteNumber(name: string, value: number): void {
  if (!Number.isFinite(value)) {
    throw new RangeError(`Expected ${name} to be a finite number, received ${value}`);
  }
}

function assertFiniteNonNegative(name: string, value: number): void {
  assertFiniteNumber(name, value);
  if (value < 0) {
    throw new RangeError(`Expected ${name} to be zero or greater, received ${value}`);
  }
}

function assertPositiveFinite(name: string, value: number): void {
  assertFiniteNumber(name, value);
  if (value <= 0) {
    throw new RangeError(`Expected ${name} to be greater than 0, received ${value}`);
  }
}

function assertWeeksAvailable(weeksAvailable: number): void {
  if (!Number.isFinite(weeksAvailable) || !Number.isInteger(weeksAvailable) || weeksAvailable < 0) {
    throw new RangeError(
      `Expected weeksAvailable to be a non-negative integer number of weeks, received ` +
        `${weeksAvailable}`,
    );
  }
}
