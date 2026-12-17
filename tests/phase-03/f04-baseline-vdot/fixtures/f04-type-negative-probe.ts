import type { BaselineConfidence } from '../../../../packages/fitness/src/index';
import { smoothVdot } from '../../../../packages/fitness/src/index';

/**
 * QA negative control for the F04 barrel/type probe (compiled by
 * `f04-package-contract.test.mjs`, which REQUIRES this file to fail).
 *
 * `'estimated'` is not in the contracted `BaselineConfidence` union and a
 * string can never satisfy `smoothVdot(oldVdot: number, ...)`, so a clean
 * `tsc` exit here would mean the positive probe is not actually compiled.
 */
export const badConfidence: BaselineConfidence = 'estimated';
export const badSmooth: number = smoothVdot('30', 33, false);
