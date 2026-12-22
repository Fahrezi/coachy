/**
 * The web-local English chrome of the review UI (REQ-F01-7, DR-87).
 *
 * Option labels, descriptors and tips are **not** here: they come from the shared
 * `REVIEW_TRANSLATION_EN` keyed by enum id, so no enum label is ever copied twice. This module
 * holds only the screen chrome (card copy, badge, empty-state line) so the shipped UI has one
 * English file and a later `REVIEW_UI_ID` can be added beside it without touching a component.
 *
 * A value that carries data carries a `{placeholder}` (`Review: {title}`, `{count} pending`), so
 * the sentence itself still comes from the translation file and every rendered label has one
 * source. Values are plain strings rendered as React text; there is no markup.
 */
export interface ReviewUiEn {
  readonly locale: 'en';
  readonly homeCard: {
    /** The Review §4 card line: `Review: <session title>`. */
    readonly title: string;
    /** The `late` text label (Review §1.4, §4): a word, never a colour. */
    readonly late: string;
    /** The honest empty state of the Home card. */
    readonly empty: string;
    /** The honest read-failure line: one sentence, no error detail, no review invented. */
    readonly unavailable: string;
    /** The pending badge, with the count as a placeholder so it is always announced. */
    readonly pendingBadge: string;
  };
}

/** The English review chrome. Frozen: a consumer cannot mutate shared copy. */
export const REVIEW_UI_EN: ReviewUiEn = Object.freeze({
  locale: 'en',
  homeCard: Object.freeze({
    title: 'Review: {title}',
    late: 'late',
    empty: 'No reviews pending',
    unavailable: 'Reviews are unavailable right now',
    pendingBadge: '{count} pending',
  }),
});

/**
 * Fill the `{placeholder}` slots of a review UI string (`Review: {title}`,
 * `{count} pending`). A missing value leaves its placeholder in place, so a wiring mistake shows
 * as visible text instead of an empty label.
 */
export function formatReviewUi(template: string, values: Readonly<Record<string, string>>): string {
  let text = template;

  for (const [key, value] of Object.entries(values)) {
    text = text.split(`{${key}}`).join(value);
  }

  return text;
}
