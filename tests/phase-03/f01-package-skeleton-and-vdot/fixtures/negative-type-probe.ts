import type { FitnessConfig } from '../../../../packages/fitness/src/config';
import { FITNESS_CONFIG } from '../../../../packages/fitness/src/config';

/**
 * QA negative control for the widened-type probe (compiled by
 * `f01-package-contract.test.mjs`, which REQUIRES this file to fail).
 *
 * A string rate can never satisfy the contract, so a clean `tsc` exit here
 * would mean the probe in `widened-config-probe.ts` is not actually compiled.
 */
export const bad: FitnessConfig = { ...FITNESS_CONFIG, ambitiousMaxRate: '0.2' };
