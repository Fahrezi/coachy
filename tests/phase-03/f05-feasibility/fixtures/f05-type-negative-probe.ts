import type { FeasibilityLabel } from '../../../../packages/fitness/src/index';
import { feasibility } from '../../../../packages/fitness/src/index';

/**
 * QA negative control for the F05 barrel/type probe (compiled by
 * `f05-package-contract.test.mjs`, which REQUIRES this file to fail).
 *
 * `'easy'` is not in the contracted `FeasibilityLabel` union and a string can
 * never satisfy `weeksAvailable: number`, so a clean `tsc` exit here would mean
 * the positive probe is not actually compiled.
 */
export const badLabel: FeasibilityLabel = 'easy';
export const badWeeks: number = feasibility(29.72, 42_195, 14_400, '30').neededRate;
