import type { TrainingPaces } from '../../../../packages/fitness/src/index';
import { trainingPaces } from '../../../../packages/fitness/src/index';

/**
 * QA type-level probe for AC-F03-8 / REQ-F03-7 (compiled by
 * `f03-package-contract.test.mjs` with `tsc --strict --noEmit`).
 *
 * Only the barrel is imported, so a missing `export type { TrainingPaces }`
 * or a missing `export { trainingPaces }` makes this file fail to compile.
 */
const paces: TrainingPaces = trainingPaces(29.7);

const keys: ReadonlyArray<keyof TrainingPaces> = [
  'easySlow',
  'easyFast',
  'marathon',
  'threshold',
  'interval',
  'repetition',
];

const values: number[] = keys.map((key) => paces[key]);

export { keys, paces, values };
