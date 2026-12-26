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
  /** The Home inline completion sheet chrome (Phase 13 Tasks 6-7). */
  readonly completeSession: {
    readonly heading: string;
    readonly editHeading: string;
    readonly dateLabel: string;
    readonly distanceLabel: string;
    readonly durationLabel: string;
    readonly avgHrLabel: string;
    readonly save: string;
    readonly saving: string;
    readonly undo: string;
    readonly undoing: string;
    readonly errorInvalid: string;
    readonly errorDuplicate: string;
    readonly errorNotFound: string;
    readonly errorStore: string;
    readonly errorUndo: string;
  };
  /** The 7C strength session logging chrome (REQ-F03-1 … REQ-F03-9). */
  readonly strengthSession: {
    /** Legend of the A/B/C template picker shown when the session carries no template. */
    readonly templateLegend: string;
    /** One template option, `{template}` is `A`, `B` or `C`. */
    readonly templateOption: string;
    /** The chosen template of a session that resolved one, `{template}` placeholder. */
    readonly templateChosen: string;
    readonly save: string;
    readonly saving: string;
    /** Shown after a stored strength review is written (editing a saved review). */
    readonly saved: string;
    /** Shown when the session log is staged: the record write is F04's after-session block. */
    readonly staged: string;
    readonly errorTemplate: string;
    readonly errorSchema: string;
    readonly errorStore: string;
    /** The planned values of an exercise, `{sets}` and `{reps}` placeholders. */
    readonly plannedSet: string;
    /** The planned values when a weight is known, `{sets}`, `{reps}` and `{weight}` placeholders. */
    readonly plannedSetWithWeight: string;
    /** One set row's visible label, `{set}` is the 1-based set number. */
    readonly setLabel: string;
    /** Accessible name of one set's reps input, `{set}` placeholder. */
    readonly repsLabel: string;
    /** Accessible name of one set's weight input, `{set}` placeholder. */
    readonly weightLabel: string;
    /** Accessible name of one set's confirm toggle, `{set}` placeholder. */
    readonly confirmSet: string;
    /** Visible text of a confirm toggle that is not pressed yet. */
    readonly confirm: string;
    /** Visible text of a confirm toggle that is pressed (the set is `done`). */
    readonly confirmed: string;
    /** Accessible name of one set's remove button, `{set}` placeholder. */
    readonly removeSet: string;
    /** Visible text of a remove button. */
    readonly remove: string;
    readonly addSet: string;
    /** Visible reason a set cannot be confirmed yet (empty weight or reps). */
    readonly setBlockedHint: string;
    /** The control that marks an exercise skipped. */
    readonly skipExercise: string;
    /** Legend of the skip-reason chooser. */
    readonly skipReasonsLegend: string;
    /** Announced while an exercise is skipped and no reason has been picked yet. */
    readonly skippedNoReason: string;
    /** The five Review §3.1 skip reasons, keyed by their shared ids. */
    readonly skipReasons: {
      readonly pain: string;
      readonly no_equipment: string;
      readonly time: string;
      readonly tired: string;
      readonly other: string;
    };
    readonly unskip: string;
    /** Notice of a skipped exercise, `{reason}` placeholder. */
    readonly skippedNotice: string;
    readonly effortLegend: string;
    readonly repsInReserveLegend: string;
    readonly repsInReserveHint: string;
    readonly extraSetsLegend: string;
    readonly extraSetsHint: string;
    /** Visible reason the two effort answers are disabled until a set is confirmed. */
    readonly effortDisabledHint: string;
    readonly repsInReserveOrMore: string;
    readonly extraSetsOrMore: string;
    readonly formLegend: string;
    readonly difficultyLegend: string;
    readonly jointLegend: string;
    readonly jointSeverity: string;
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
  /** The 7C after-session block chrome (REQ-F04-1). */
  readonly afterSession: {
    /** Heading of the after-session block on the strength screen. */
    readonly heading: string;
    readonly strengthFeelLegend: string;
    readonly rpeLegend: string;
    readonly rpeHint: string;
    readonly energyBeforeLegend: string;
    readonly challengesLegend: string;
    /** Announced when a fifth challenge chip is refused (`{max}` placeholder). */
    readonly challengesLimit: string;
  };
  /** The next-morning follow-up card chrome (REQ-F04-3, REQ-F04-4). */
  readonly followUp: {
    readonly question: string;
    readonly sorenessLegend: string;
    readonly areasLegend: string;
    /** Announced when the area list is at its cap (`{max}` placeholder). */
    readonly areasLimit: string;
    /** `{date}` placeholder: the reviewed session's local date. */
    readonly sessionDate: string;
    readonly save: string;
    readonly saving: string;
    readonly saved: string;
    readonly dismiss: string;
    readonly errorSchema: string;
    readonly errorStore: string;
  };
  /** Previous-values history of one exercise (REQ-F04-5). */
  readonly strengthHistory: {
    readonly heading: string;
    readonly empty: string;
    /** One set line, `{set}`, `{reps}` and `{weight}` placeholders. */
    readonly setLine: string;
    /** Reps in reserve, `{value}` placeholder. */
    readonly repsInReserveLine: string;
    /** Extra sets possible, `{value}` placeholder. */
    readonly extraSetsLine: string;
    /** Form answer, `{form}` placeholder. */
    readonly formLine: string;
  };
  /** The per-exercise progress chart chrome (REQ-F04-6). */
  readonly exerciseChart: {
    /** Chart title, `{exercise}` placeholder. */
    readonly title: string;
    readonly weightSeries: string;
    readonly repsSeries: string;
    readonly empty: string;
    /** Accessible summary, `{count}` sessions placeholder. */
    readonly summary: string;
    /** Accessible point summary, `{date}`, `{weight}` and `{reps}` placeholders. */
    readonly pointSummary: string;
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
  completeSession: Object.freeze({
    heading: 'Complete session',
    editHeading: 'Update session',
    dateLabel: 'Date',
    distanceLabel: 'Distance (km)',
    durationLabel: 'Duration (mm:ss or h:mm:ss)',
    avgHrLabel: 'Average heart rate (optional)',
    save: 'Save session',
    saving: 'Saving…',
    undo: 'Undo completion',
    undoing: 'Undoing…',
    errorInvalid: 'Check the session fields before saving.',
    errorDuplicate: 'This session is already logged on this device.',
    errorNotFound: 'That session could not be found. Nothing was changed.',
    errorStore: 'The session could not be saved on this device. Nothing was changed.',
    errorUndo: 'The completion could not be undone. Nothing was changed.',
  }),
  strengthSession: Object.freeze({
    templateLegend: 'Strength template',
    templateOption: 'Template {template}',
    templateChosen: 'Template {template}',
    save: 'Save',
    saving: 'Saving…',
    saved: 'Review saved',
    staged: 'Session log kept on this device.',
    errorTemplate: 'Pick a template before saving.',
    errorSchema: 'This session could not be saved. Check the answers and try again.',
    errorStore: 'The session could not be saved on this device. Your draft is kept.',
    plannedSet: 'planned {sets} x {reps}',
    plannedSetWithWeight: 'planned {sets} x {reps} @ {weight} kg',
    setLabel: 'Set {set}',
    repsLabel: 'Set {set} reps',
    weightLabel: 'Set {set} weight (kg)',
    confirmSet: 'Confirm set {set}',
    confirm: 'Confirm',
    confirmed: 'Confirmed',
    removeSet: 'Remove set {set}',
    remove: 'Remove',
    addSet: 'Add a set',
    setBlockedHint: 'Type reps and a weight (kg) before confirming a set.',
    skipExercise: 'Skip exercise',
    skipReasonsLegend: 'Skip reason',
    skippedNoReason: 'This exercise is skipped. Pick a reason.',
    skipReasons: Object.freeze({
      pain: 'Pain or injury',
      no_equipment: 'No equipment',
      time: 'Not enough time',
      tired: 'Too tired',
      other: 'Other reason',
    }),
    unskip: 'Un-skip exercise',
    skippedNotice: 'Skipped this exercise: {reason}',
    effortLegend: 'After your last set',
    repsInReserveLegend: 'Reps in reserve',
    repsInReserveHint:
      'After your last set, how many more reps could you have done with good form?',
    extraSetsLegend: 'Extra sets possible',
    extraSetsHint: 'How many more sets could you still do at this weight with good form?',
    effortDisabledHint: 'Confirm at least one set to answer this.',
    repsInReserveOrMore: '4 or more',
    extraSetsOrMore: '3 or more',
    formLegend: 'How was your form?',
    difficultyLegend: 'Compared with what you expected',
    jointLegend: 'Joint discomfort (optional)',
    jointSeverity: 'Joint severity (0-10)',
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
  afterSession: Object.freeze({
    heading: 'After this session',
    strengthFeelLegend: 'How strong did you feel during the session?',
    rpeLegend: 'How hard was the session? (RPE)',
    rpeHint: 'Tap the number that matches the effort',
    energyBeforeLegend: 'Energy before the session',
    challengesLegend: 'What felt difficult?',
    challengesLimit: 'You can pick up to {max}',
  }),
  followUp: Object.freeze({
    question: 'How do your legs feel today?',
    sorenessLegend: 'Leg soreness today',
    areasLegend: 'Where is it sore? (optional)',
    areasLimit: 'You can pick up to {max}',
    sessionDate: 'Session of {date}',
    save: 'Save',
    saving: 'Saving…',
    saved: 'Follow-up saved',
    dismiss: 'Dismiss',
    errorSchema: 'This follow-up could not be saved. Check the answer and try again.',
    errorStore: 'The follow-up could not be saved on this device.',
  }),
  strengthHistory: Object.freeze({
    heading: 'Previous sessions',
    empty: 'No history yet',
    setLine: 'Set {set}: {reps} x {weight} kg',
    repsInReserveLine: 'Reps in reserve: {value}',
    extraSetsLine: 'Extra sets possible: {value}',
    formLine: 'Form: {form}',
  }),
  exerciseChart: Object.freeze({
    title: 'Progress: {exercise}',
    weightSeries: 'Weight (kg)',
    repsSeries: 'Reps',
    empty: 'No history yet',
    summary: 'Weight (kg) and reps over {count} sessions.',
    pointSummary: 'On {date}: weight {weight} kg, reps {reps}.',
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
