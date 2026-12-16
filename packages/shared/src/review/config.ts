/**
 * The one owner-editable review threshold object (Review §6.3, F08; DR-19).
 *
 * Every review threshold the engine uses lives here, so changing a number is a single edit and
 * the derived pain level (`./pain`) and the late-review clock (`./late`) follow. The object, its
 * nested objects and the `reduceWeightPct` pair are frozen: a consumer cannot mutate a shared
 * constant. Pure data: no I/O, no clock, no randomness.
 *
 * `lateReviewMaxDays` is exported as configuration only; the 7-day pending window is enforced by
 * the review UI (Phase 7B) and the rules (Phase 8), not here.
 */

/** The Review §6.3 configuration object, frozen at every level. */
export const REVIEW_CONFIG = Object.freeze({
  lateReviewMaxDays: 7,
  lateAfterHours: 12,
  pain: Object.freeze({ painSeverityMin: 4, niggleMax: 3, sameAreaDays: 14 } as const),
  challenge: Object.freeze({ repeatCount: 3, window: 6, tipCooldownDays: 14 } as const),
  strength: Object.freeze({
    rirProgressMin: 2,
    extraSetsMin: 2,
    rirAddSetMin: 3,
    maxSetsDefault: 4,
    upperStepKg: 2.5,
    lowerStepKg: 5,
    reduceWeightPct: Object.freeze([5, 10] as const),
  } as const),
  readiness: Object.freeze({ lowFeel: 2, soreRed: 3, loadRatioAmber: 1.3 } as const),
} as const);

/** The shape of `REVIEW_CONFIG`; `isLateReview` takes any config of this shape. */
export type ReviewConfig = typeof REVIEW_CONFIG;
