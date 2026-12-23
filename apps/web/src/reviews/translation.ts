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
  /** The `/reviews` list chrome (REQ-F02-10, DR-84). */
  readonly reviewsPage: {
    /** One static sentence about where the data lives. */
    readonly intro: string;
    /** Honest placeholder for the strength flow, which a later card adds. */
    readonly strengthPending: string;
    /** A `?review=` id that is not a run session of this device (REQ-F02-10). */
    readonly unknownReview: string;
    /** Heading of the pending list. */
    readonly pendingHeading: string;
  };
  /** The 7B run review flow chrome (REQ-F02-1 … REQ-F02-9). */
  readonly runReview: {
    readonly feltStrengthLegend: string;
    readonly rpeLegend: string;
    readonly rpeHint: string;
    readonly detailsHeading: string;
    readonly addDetails: string;
    readonly hideDetails: string;
    readonly save: string;
    readonly saving: string;
    readonly saved: string;
    readonly completionLegend: string;
    readonly completionReasonLegend: string;
    readonly legSorenessLegend: string;
    readonly challengesLegend: string;
    /** Announced when a fifth challenge chip is refused (`{max}` placeholder). */
    readonly challengesLimit: string;
    readonly tankLegend: string;
    readonly sleepQualityLegend: string;
    /** The skipped-session note: only a reason is asked (REQ-F02-5). */
    readonly skippedNotice: string;
    readonly errorQuick: string;
    readonly errorReason: string;
    readonly errorPain: string;
    readonly errorSchema: string;
    readonly errorStore: string;
    /** Sleep-quality descriptors, keyed by the 1-5 value (Review §2.1). */
    readonly sleepQuality: {
      readonly '1': string;
      readonly '2': string;
      readonly '3': string;
      readonly '4': string;
      readonly '5': string;
    };
  };
  /** The shared §2.2 pain block chrome (used by 7B and 7C). */
  readonly painBlock: {
    readonly labelLegend: string;
    /** Entry legend, with the 1-based index as a placeholder. */
    readonly entryLegend: string;
    readonly area: string;
    readonly side: string;
    readonly severity: string;
    readonly character: string;
    readonly when: string;
    readonly effect: string;
    readonly addEntry: string;
    /** The remove button of one entry, with the 1-based index as a placeholder. */
    readonly removeEntry: string;
    /** The "no answer yet" option of the optional selects. */
    readonly notAnswered: string;
    /** Announced when the third entry is the last one (`{max}` placeholder). */
    readonly limit: string;
    /** Severity descriptors, one per band of the 0-10 slider. */
    readonly severityBands: readonly [string, string, string, string, string];
  };
  /** The shared note field chrome. */
  readonly note: {
    readonly label: string;
    readonly hint: string;
    /** Character counter, `{count}` and `{max}` placeholders. */
    readonly counter: string;
    /** Over-limit message, `{max}` placeholder; the value is refused, never truncated. */
    readonly overLimit: string;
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
  reviewsPage: Object.freeze({
    intro: 'Your run reviews stay on this device. Nothing is uploaded.',
    strengthPending: 'Strength reviews arrive in a later phase.',
    unknownReview: 'That review is not available. Open one from the list.',
    pendingHeading: 'Pending reviews',
  }),
  runReview: Object.freeze({
    feltStrengthLegend: 'How strong did you feel?',
    rpeLegend: 'How hard was it? (RPE)',
    rpeHint: 'Tap the number that matches the effort',
    detailsHeading: 'Details',
    addDetails: 'Add details',
    hideDetails: 'Hide details',
    save: 'Save',
    saving: 'Saving…',
    saved: 'Review saved',
    completionLegend: 'Did you do it as planned?',
    completionReasonLegend: 'What got in the way?',
    legSorenessLegend: 'Leg soreness',
    challengesLegend: 'What felt difficult?',
    challengesLimit: 'You can pick up to {max}',
    tankLegend: 'Could you have kept going?',
    sleepQualityLegend: 'Sleep last night',
    skippedNotice: 'This session was skipped, so only the reason is needed.',
    errorQuick: 'Pick how strong you felt and an RPE before saving.',
    errorReason: 'Pick a reason before saving.',
    errorPain: 'Add the area, side, severity and effect of each pain entry, or pick no pain.',
    errorSchema: 'This review could not be saved. Check the answers and try again.',
    errorStore: 'The review could not be saved on this device. Your draft is kept.',
    sleepQuality: Object.freeze({
      '1': 'Very poor',
      '2': 'Poor',
      '3': 'Fair',
      '4': 'Good',
      '5': 'Very good',
    }),
  }),
  painBlock: Object.freeze({
    labelLegend: 'Any pain?',
    entryLegend: 'Pain entry {index}',
    area: 'Area',
    side: 'Side',
    severity: 'Severity',
    character: 'Character',
    when: 'When',
    effect: 'What it did to your run',
    addEntry: 'Add another pain entry',
    removeEntry: 'Remove pain entry {index}',
    notAnswered: 'Not answered',
    limit: 'Use up to {max} pain entries',
    severityBands: Object.freeze([
      'No discomfort',
      'Slight discomfort',
      'Manageable discomfort',
      'Severe discomfort',
      'Worst imaginable',
    ] as const),
  }),
  note: Object.freeze({
    label: 'Note',
    hint: 'Optional, at most {max} characters',
    counter: '{count}/{max}',
    overLimit: 'Use at most {max} characters',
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
