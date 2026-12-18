/**
 * QA type-level probe for AC-F04-8 / REQ-F04-6 (compiled by
 * `f04-package-contract.test.mjs` with `tsc --strict --noEmit`).
 *
 * Only the barrel is imported, so a missing `export { selectBaselineVdot }`,
 * `export { smoothVdot }` or any of the three `export type` lines makes this
 * file fail to compile. The structural input must be usable without a cast and
 * the union must be exactly `'measured' | 'stale'`.
 */
import type {
  BaselineConfidence,
  BaselineVdot,
  RunResultLike,
} from '../../../../packages/fitness/src/index';
import { selectBaselineVdot, smoothVdot } from '../../../../packages/fitness/src/index';

const results: readonly RunResultLike[] = [
  { distance_m: 21_097.5, time_s: 8542, date: '2026-08-23', allOut: true },
];

const selected: BaselineVdot | null = selectBaselineVdot(results, '2026-12-17');
const confidence: BaselineConfidence | null = selected === null ? null : selected.confidence;
const smoothed: number = smoothVdot(30, 33, true);
const keys: ReadonlyArray<keyof BaselineVdot> = ['vdot', 'confidence', 'result'];

export { confidence, keys, results, selected, smoothed };
