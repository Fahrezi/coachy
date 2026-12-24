import { describe, expect, it } from 'vitest';

import {
  barRects,
  histogramRects,
  lineCoordinates,
  linePath,
  niceDomain,
  timelineGeometry,
} from './charts';

const BOX = { width: 300, height: 160, padding: 16 } as const;

describe('chart geometry helpers (REQ-F04-9)', () => {
  it('niceDomain pads a flat series and ignores null values', () => {
    expect(niceDomain([5, null, 5])).toStrictEqual({ min: 4, max: 6 });
    expect(niceDomain([2, 8])).toStrictEqual({ min: 2, max: 8 });
    expect(niceDomain([null, null])).toStrictEqual({ min: 0, max: 1 });
  });

  it('lineCoordinates keeps gaps and puts a single point in the middle', () => {
    const coords = lineCoordinates([2, null, 4], BOX, { min: 0, max: 4 });

    expect(coords[0]).not.toBeNull();
    expect(coords[1]).toBeNull();
    expect(coords[2]?.x).toBeCloseTo(284, 5);
    expect(coords[0]?.y).toBeCloseTo(160 - 16 - ((2 - 0) / 4) * (160 - 32), 5);

    const single = lineCoordinates([7], BOX, { min: 0, max: 10 });
    expect(single[0]?.x).toBe(150);
  });

  it('linePath breaks at a null instead of drawing through zero', () => {
    const path = linePath([1, 2, null, 4], BOX, { min: 0, max: 4 });

    expect(path.match(/M/g)).toHaveLength(2);
    expect(path.match(/L/g)).toHaveLength(1);
  });

  it('barRects draws nothing for null or non-positive values and groups series', () => {
    const rects = barRects(
      [
        [4, 0, null],
        [2, 3, -1],
      ],
      BOX,
      { min: 0, max: 4 },
    );

    expect(rects.map((rect) => [rect.series, rect.index, rect.value])).toStrictEqual([
      [0, 0, 4],
      [1, 0, 2],
      [1, 1, 3],
    ]);
    expect(rects.every((rect) => rect.height >= 0)).toBe(true);
    expect(histogramRects([1, 2, 3], BOX)[2]?.value).toBe(3);
  });

  it('timelineGeometry spaces entries by real date and severity', () => {
    const points = timelineGeometry(
      [
        { date: '2026-01-01', value: 2 },
        { date: '2026-01-11', value: 8 },
      ],
      BOX,
    );

    expect(points[0]?.x).toBeCloseTo(16, 5);
    expect(points[1]?.x).toBeCloseTo(284, 5);
    expect(points[0]!.y).toBeGreaterThan(points[1]!.y);
    expect(timelineGeometry([], BOX)).toStrictEqual([]);
  });
});
