import { trainingPaces } from '../../../../packages/fitness/src/index';

/**
 * QA negative control for the F03 barrel/type probe (compiled by
 * `f03-package-contract.test.mjs`, which REQUIRES this file to fail).
 *
 * A string argument can never satisfy `trainingPaces(vdot: number)`, so a
 * clean `tsc` exit here would mean the positive probe is not actually compiled.
 */
export const bad: string = trainingPaces('29.7');
