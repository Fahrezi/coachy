import { describe, expect, it } from 'vitest';

import { REVIEW_UI_EN, formatReviewUi } from './translation';

describe('REVIEW_UI_EN (REQ-F01-7)', () => {
  it('AC-F01-7: carries the Home card chrome and nothing empty', () => {
    expect(REVIEW_UI_EN.locale).toBe('en');
    expect(REVIEW_UI_EN.homeCard.title).toMatch(/^Review: \{title\}$/);
    expect(REVIEW_UI_EN.homeCard.pendingBadge).toBe('{count} pending');
    expect(REVIEW_UI_EN.homeCard.late).toBe('late');
    expect(REVIEW_UI_EN.homeCard.empty).toBe('No reviews pending');

    for (const value of Object.values(REVIEW_UI_EN.homeCard)) {
      expect(value.trim()).not.toBe('');
    }
  });

  it('AC-F01-7: is frozen, so a consumer cannot rewrite the copy', () => {
    expect(Object.isFrozen(REVIEW_UI_EN)).toBe(true);
    expect(Object.isFrozen(REVIEW_UI_EN.homeCard)).toBe(true);
  });

  it('AC-F01-7: carries no enum option label (those live in the shared translation file)', () => {
    const values = Object.values(REVIEW_UI_EN.homeCard).join(' ');

    for (const label of ['Very strong', 'No pain', 'As planned', 'Very hard', 'Clean']) {
      expect(values).not.toContain(label);
    }
  });
});

describe('formatReviewUi', () => {
  it('fills the placeholders of a copy string', () => {
    expect(formatReviewUi(REVIEW_UI_EN.homeCard.title, { title: 'Intervals' })).toBe(
      'Review: Intervals',
    );
    expect(formatReviewUi(REVIEW_UI_EN.homeCard.pendingBadge, { count: '2' })).toBe('2 pending');
  });

  it('leaves an unknown placeholder visible instead of rendering an empty label', () => {
    expect(formatReviewUi(REVIEW_UI_EN.homeCard.title, {})).toBe(REVIEW_UI_EN.homeCard.title);
  });
});
