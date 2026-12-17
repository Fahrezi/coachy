/**
 * F03 QA acceptance — AC-F03-3: the §3.3b composition.
 *
 * `vdotFromResult(21097.5, 8542)` is the measured owner VDOT (29.72 ±0.05);
 * trainingPaces at that VDOT must give the §3.3b easy range `7:23-8:46 /km`
 * (443-526 s/km), marathon `6:55` (415) and threshold `6:27` (387), each within
 * ±2 s/km, and the range must not be inverted (`easyFast < easySlow`).
 *
 * Also composes §3.3b's sub-4:00 block: `vdotFromResult(42195, 14400)` is
 * 37.90; its marathon 5:41 (341), threshold 5:19 (319) and interval 4:53 (293)
 * are checked ±2 s/km.
 */
import { describe, expect, it } from 'vitest';

import { trainingPaces } from '../../../packages/fitness/src/paces';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

describe('AC-F03-3 — §3.3b owner composition (half 2:22:22)', () => {
  const vdot = vdotFromResult(21_097.5, 8542);

  it('the measured owner VDOT is 29.72 ±0.05', () => {
    expect(Math.abs(vdot - 29.72)).toBeLessThanOrEqual(0.05);
  });

  it('gives easy 7:23-8:46 (443-526), marathon 6:55 (415) and threshold 6:27 (387) ±2 s/km', () => {
    const paces = trainingPaces(vdot);

    expect(Math.abs(paces.easyFast - 443), `easyFast: ${paces.easyFast}`).toBeLessThanOrEqual(2);
    expect(Math.abs(paces.easySlow - 526), `easySlow: ${paces.easySlow}`).toBeLessThanOrEqual(2);
    expect(Math.abs(paces.marathon - 415), `marathon: ${paces.marathon}`).toBeLessThanOrEqual(2);
    expect(Math.abs(paces.threshold - 387), `threshold: ${paces.threshold}`).toBeLessThanOrEqual(2);
  });

  it('does not invert the easy range (easyFast < easySlow) and keeps the full ordering', () => {
    const paces = trainingPaces(vdot);

    expect(paces.easyFast).toBeLessThan(paces.easySlow);
    expect(paces.easySlow).toBeGreaterThan(paces.easyFast);
    expect(paces.easyFast).toBeGreaterThan(paces.marathon);
    expect(paces.marathon).toBeGreaterThan(paces.threshold);
    expect(paces.threshold).toBeGreaterThan(paces.interval);
    expect(paces.interval).toBeGreaterThan(paces.repetition);
  });
});

describe('AC-F03-3 — §3.3b sub-4:00 composition (marathon 4:00:00)', () => {
  const vdot = vdotFromResult(42_195, 14_400);

  it('the measured VDOT is 37.90 ±0.05', () => {
    expect(Math.abs(vdot - 37.9)).toBeLessThanOrEqual(0.05);
  });

  it('gives marathon 5:41 (341), threshold 5:19 (319), interval 4:53 (293) ±2 s/km', () => {
    const paces = trainingPaces(vdot);

    expect(Math.abs(paces.marathon - 341), `marathon: ${paces.marathon}`).toBeLessThanOrEqual(2);
    expect(Math.abs(paces.threshold - 319), `threshold: ${paces.threshold}`).toBeLessThanOrEqual(2);
    expect(Math.abs(paces.interval - 293), `interval: ${paces.interval}`).toBeLessThanOrEqual(2);
    expect(paces.easyFast).toBeLessThan(paces.easySlow);
  });
});
