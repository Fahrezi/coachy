/**
 * QA type-level probe for AC-F05-8 / REQ-F05-1 / REQ-F05-7 (compiled by
 * `f05-package-contract.test.mjs` with `tsc --strict --noEmit`).
 *
 * Only the barrel is imported, so a missing `export { feasibility }` or any of
 * the three `export type` lines makes this file fail to compile. The label
 * union is exactly `'realistic' | 'ambitious' | 'unlikely'`, the config
 * parameter is trailing and optional, and a modified config typechecks.
 */
import type {
  BGoalRow,
  Feasibility,
  FeasibilityLabel,
} from '../../../../packages/fitness/src/index';
import { FITNESS_CONFIG, feasibility } from '../../../../packages/fitness/src/index';

const labels: readonly FeasibilityLabel[] = ['realistic', 'ambitious', 'unlikely'];
const defaultResult: Feasibility = feasibility(29.72, 42_195, 14_400, 30);
const overrideResult: Feasibility = feasibility(29.72, 42_195, 14_400, 30, {
  ...FITNESS_CONFIG,
  ambitiousMaxRate: 0.2,
  bGoalRates: [0.1, 0.2],
});
const rows: readonly BGoalRow[] = overrideResult.bGoalTable;
const rate: number = rows[0]?.ratePerWeek ?? 0;
const label: FeasibilityLabel = defaultResult.label;
const resultKeys: ReadonlyArray<keyof Feasibility> = [
  'goalVdot',
  'neededGain',
  'neededRate',
  'label',
  'bGoalTable',
];

export { label, labels, rate, resultKeys, rows };
