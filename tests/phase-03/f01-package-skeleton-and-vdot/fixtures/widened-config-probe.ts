import type { FitnessConfig } from '../../../../packages/fitness/src/config';
import { FITNESS_CONFIG } from '../../../../packages/fitness/src/config';

/**
 * QA type-level probe for REQ-F01-2 / DR-37 (compiled by
 * `f01-package-contract.test.mjs` with `tsc --strict --noEmit`).
 *
 * The declared types are widened on purpose (`number`, `readonly number[]`) so
 * `feasibility` and the QA suites can pass a modified config such as
 * `{ ...FITNESS_CONFIG, ambitiousMaxRate: 0.2 }` and still typecheck. If the
 * interface were narrowed to the literal values (`as const`), the assignments
 * below would be `TS2322` errors, so this file is the widening proof.
 */
export const overridden: FitnessConfig = {
  ...FITNESS_CONFIG,
  ambitiousMaxRate: 0.2,
  realisticMaxRate: 0.1,
  baselineWindowWeeks: 4,
  bGoalRates: [0.05, 0.1, 0.15],
  predictionDistancesM: [1609.344, 42_195],
};

/** A `readonly number[]` (not a tuple) is what the contract declares. */
const extraRates: readonly number[] = [...FITNESS_CONFIG.bGoalRates, 0.35];

export const rates: readonly number[] = extraRates;
