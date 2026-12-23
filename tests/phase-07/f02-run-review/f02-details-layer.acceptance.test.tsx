/**
 * F02 — the "Add details" layer and the pain block (AC-F02-3, AC-F02-5;
 * REQ-F02-3, REQ-F02-4; Review §2.1, §2.2, §2.3).
 *
 * Contract under test:
 * - `completion` offers the five Review §2.1 values and `completionReason` is
 *   offered only when the completion is not `as_planned` (and is then required,
 *   which the screen enforces through the Save gate);
 * - `legSoreness` 0-3, `tank` (three answers), `sleepQuality` 1-5 and `note`
 *   (max 200, rendered as text) are all editable and land in the form state;
 * - `challenges` chips cap at **4**: the fifth is refused **and announced**;
 * - the pain block asks none / slight niggle / pain, opens an entry with area,
 *   side, severity 0-10 and effect, holds at most 3 entries, and choosing "Pain"
 *   without at least one complete entry **blocks Save** and writes nothing —
 *   while `painLevel` stays derived, never typed.
 *
 * The details layer is exercised both as the controlled component the card names
 * (`<RunReviewDetails value onChange />`), so a field's stored value is
 * observable without a save, and through `RunReviewScreen` for the Save gate.
 * Options are resolved by their translated label and picked through whatever
 * widget carries them (chip, radio, `<select>`), because the card fixes the value
 * and its label, not the tag.
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';
import {
  CHALLENGE_IDS,
  REVIEW_TRANSLATION_EN,
  runReviewSchema,
  type RunReview,
} from '@coach/shared';

import {
  CHALLENGE_LABELS,
  chooseOption,
  chooseScaleValue,
  controlName,
  controlsNamed,
  exactName,
  ensureDetailsOpen,
  feltStrengthButton,
  groupFor,
  interactiveElements,
  isDisabled,
  nameHasNumber,
  optionOffered,
  renderDetails,
  renderScreen,
  rpeButton,
  saveButton,
  waitForQuickLayer,
  waitForText,
} from './f02-dom';
import {
  createHarness,
  makeForm,
  makePainEntry,
  makePlan,
  runToday,
  type ReviewServices,
} from './f02-fixtures';

/** Injected services over the plan that holds the session under review. */
function detailsHarness(): ReviewServices {
  return createHarness({ plans: [makePlan([runToday()])] }).services;
}

describe('REQ-F02-3 — completion and its reason', () => {
  it('offers the five completion values and shows the reason only when not as_planned', async () => {
    const probe = renderDetails(detailsHarness(), makeForm({ completion: 'as_planned' }));
    const { container } = probe.result;

    for (const label of Object.values(REVIEW_TRANSLATION_EN.completionValues)) {
      expect(optionOffered(container, label), `completion value "${label}"`).toBe(true);
    }

    expect(optionOffered(container, 'Tired'), 'no reason while as_planned').toBe(false);

    chooseOption(container, 'Shortened');
    await waitForText(container, /tired/i);
    expect(optionOffered(container, 'Tired'), 'the reason list opens').toBe(true);
    expect(optionOffered(container, 'Schedule conflict')).toBe(true);

    chooseOption(container, 'As planned');
    await waitFor(() => {
      expect(optionOffered(container, 'Tired'), 'reason hidden again').toBe(false);
    });
  });
});

describe('REQ-F02-3 — leg soreness, tank and sleep', () => {
  it('records leg soreness 0 and 3 from the four labelled steps', () => {
    const probe = renderDetails(detailsHarness(), makeForm());
    const { container } = probe.result;

    const soreness = groupFor(container, /sore/i);
    expect(soreness, 'the leg soreness row must be labelled').not.toBeNull();

    const sorenessNames = interactiveElements(soreness as HTMLElement).map((element) =>
      controlName(element),
    );

    for (const step of [
      [0, 'None'],
      [1, 'Mild'],
      [2, 'Moderate'],
      [3, 'Heavy'],
    ] as const) {
      const [value, description] = step;
      expect(
        sorenessNames.some(
          (name) =>
            nameHasNumber(name, value) && name.toLowerCase().includes(description.toLowerCase()),
        ),
        `leg soreness step ${String(value)} (${description}): ${sorenessNames.join(' | ')}`,
      ).toBe(true);
    }

    chooseScaleValue(container, /sore/i, 3);
    expect(probe.latest().legSoreness).toBe(3);

    chooseScaleValue(container, /sore/i, 0);
    expect(probe.latest().legSoreness).toBe(0);
  });

  it('records the three tank answers', () => {
    const probe = renderDetails(detailsHarness(), makeForm());
    const { container } = probe.result;

    chooseOption(container, REVIEW_TRANSLATION_EN.tank.plenty);
    expect(probe.latest().tank).toBe('plenty');

    chooseOption(container, REVIEW_TRANSLATION_EN.tank.little);
    expect(probe.latest().tank).toBe('little');

    chooseOption(container, REVIEW_TRANSLATION_EN.tank.empty);
    expect(probe.latest().tank).toBe('empty');
  });

  it('records sleep quality at both ends of the 1-5 scale', () => {
    const probe = renderDetails(detailsHarness(), makeForm());
    const { container } = probe.result;

    chooseScaleValue(container, /sleep/i, 5);
    expect(probe.latest().sleepQuality).toBe(5);

    chooseScaleValue(container, /sleep/i, 1);
    expect(probe.latest().sleepQuality).toBe(1);
  });
});

describe('AC-F02-6 — the note field is bounded untrusted text', () => {
  it('accepts 200 characters, refuses or truncates the 201st, and never renders markup', () => {
    const probe = renderDetails(detailsHarness(), makeForm());
    const { container } = probe.result;

    const note = container.querySelector<HTMLTextAreaElement | HTMLInputElement>(
      'textarea, input[type="text"], input:not([type])',
    );
    expect(note, 'the details layer must offer a note field').not.toBeNull();

    const field = note as HTMLTextAreaElement;
    const twoHundred = 'n'.repeat(200);

    fireEvent.change(field, { target: { value: twoHundred } });
    expect(probe.latest().note).toBe(twoHundred);

    fireEvent.change(field, { target: { value: 'n'.repeat(201) } });
    const stored = probe.latest().note ?? '';
    const bounded =
      stored.length <= 200 ||
      field.maxLength === 200 ||
      field.getAttribute('maxlength') === '200' ||
      field.getAttribute('aria-invalid') === 'true' ||
      /at most 200/i.test(container.textContent ?? '');
    expect(
      bounded,
      `a 201-character note must be capped or flagged, got length ${String(stored.length)}`,
    ).toBe(true);

    fireEvent.change(field, { target: { value: '<script>alert(1)</script>' } });
    expect(probe.latest().note).toBe('<script>alert(1)</script>');
    expect(container.querySelectorAll('script, img, svg, iframe')).toHaveLength(0);
  });
});

describe('AC-F02-5 — the challenge chips cap at 4 and say so', () => {
  it('refuses and announces the fifth challenge, and accepts a swap after a removal', async () => {
    const probe = renderDetails(detailsHarness(), makeForm());
    const { container } = probe.result;

    for (const label of CHALLENGE_LABELS) {
      expect(optionOffered(container, label), `challenge chip "${label}"`).toBe(true);
    }

    // The form state holds the shared `ChallengeId` ids (REQ-F02-3, DR-86 drafts); the
    // chip labels come from the translation file. Pick by label, assert the stored ids.
    const fourIds = CHALLENGE_IDS.slice(0, 4);
    const fourLabels = fourIds.map((id) => REVIEW_TRANSLATION_EN.challenges[id].label);
    for (const label of fourLabels) {
      chooseOption(container, label);
    }

    expect(probe.latest().challenges).toEqual(fourIds);

    const fifthId = CHALLENGE_IDS[4];
    const fifth = REVIEW_TRANSLATION_EN.challenges[fifthId].label;
    const fifthControl = controlsNamed(container, exactName(fifth))[0];

    expect(fifthControl, 'the fifth chip must exist').not.toBeUndefined();

    // REQ-F02-3: the extra chips are "disabled/announced". A natively `disabled` chip is
    // never clicked (a browser cannot click it); an `aria-disabled` one stays clickable for
    // exactly the purpose of announcing why, and must refuse itself.
    if (fifthControl !== undefined && !fifthControl.hasAttribute('disabled')) {
      chooseOption(container, fifth);
      expect(probe.latest().challenges, 'the fifth challenge is refused').toEqual(fourIds);
    }

    // The refusal is announced in words, never by colour alone (Review §4).
    const announced = [
      ...container.querySelectorAll('[role="alert"], [role="status"], [aria-live]'),
    ]
      .map((element) => (element.textContent ?? '').trim())
      .filter((text) => text !== '')
      .join(' ');
    const text = `${announced} ${(container.textContent ?? '').trim()}`;
    expect(
      /(max|most|limit|up to)[^.]{0,20}4|4[^.]{0,20}(max|chips?)/i.test(text),
      `the 4-chip limit must be announced in text; text: ${text}`,
    ).toBe(true);

    // A removal frees a slot again (the cap is a cap, not a one-way door).
    chooseOption(container, fourLabels[0] as string);
    expect(probe.latest().challenges, 'deselecting one').toHaveLength(3);

    chooseOption(container, fifth);
    expect(probe.latest().challenges, 'the freed slot accepts a new chip').toHaveLength(4);
    expect(probe.latest().challenges).toContain(fifthId);
  });
});

describe('REQ-F02-3 / REQ-F02-4 — the pain block', () => {
  it('offers none / niggle / pain and opens an entry with area, side, severity 0-10, effect', async () => {
    const probe = renderDetails(detailsHarness(), makeForm({ painLabel: 'none' }));
    const { container } = probe.result;

    for (const label of Object.values(REVIEW_TRANSLATION_EN.painLabels)) {
      expect(optionOffered(container, label), `pain label "${label}"`).toBe(true);
    }

    chooseOption(container, REVIEW_TRANSLATION_EN.painLabels.pain);
    await waitFor(() => {
      expect(
        optionOffered(container, REVIEW_TRANSLATION_EN.bodyAreas.calf),
        'an entry editor must open',
      ).toBe(true);
    });

    expect(optionOffered(container, REVIEW_TRANSLATION_EN.painSides.left), 'side is required').toBe(
      true,
    );
    expect(
      optionOffered(container, REVIEW_TRANSLATION_EN.painEffects.none),
      'effect is required',
    ).toBe(true);
    expect(
      optionOffered(container, REVIEW_TRANSLATION_EN.painCharacters.sharp),
      'character is offered',
    ).toBe(true);

    const severity = groupFor(container, /severity/i);
    expect(severity, 'the severity field must be labelled').not.toBeNull();

    const slider = container.querySelector<HTMLInputElement>('input[type="range"]');
    if (slider !== null) {
      expect(slider.min, 'severity minimum').toBe('0');
      expect(slider.max, 'severity maximum').toBe('10');
    } else {
      const names = interactiveElements(severity as HTMLElement).map((element) =>
        controlName(element),
      );
      expect(
        names.some((name) => /(^|\D)0(\D|$)/.test(name)),
        `0 step: ${names.join(', ')}`,
      ).toBe(true);
      expect(
        names.some((name) => /(^|\D)10(\D|$)/.test(name)),
        `10 step: ${names.join(', ')}`,
      ).toBe(true);
    }
  });

  it('holds at most 3 entries and refuses a fourth', () => {
    const three = [makePainEntry(), makePainEntry(), makePainEntry()];
    const probe = renderDetails(
      detailsHarness(),
      makeForm({ painLabel: 'pain', pain: three as unknown as Record<string, unknown>[] }),
    );
    const { container } = probe.result;

    expect(probe.latest().pain).toHaveLength(3);

    // The "add entry" control: at 3 entries it is refused (and announced), never obeyed.
    const adders = interactiveElements(container).filter((element) =>
      /add/i.test(element.textContent ?? controlName(element)),
    );
    expect(adders.length, 'a control to add a pain entry').toBeGreaterThanOrEqual(1);

    for (const adder of adders) {
      if (adder.hasAttribute('disabled')) {
        continue;
      }

      fireEvent.click(adder);
      expect(
        (probe.latest().pain ?? []).length,
        'a fourth pain entry must never be created',
      ).toBeLessThanOrEqual(3);
    }

    const announced = [
      ...container.querySelectorAll('[role="alert"], [role="status"], [aria-live]'),
    ]
      .map((element) => (element.textContent ?? '').trim())
      .filter((text) => text !== '')
      .join(' ');
    expect(
      /(up to|max|most)[^.]{0,20}3|3[^.]{0,20}(entries|max)/i.test(
        `${announced} ${container.textContent ?? ''}`,
      ),
      `the 3-entry limit must be announced; got ${announced}`,
    ).toBe(true);

    // …and the shared schema refuses a fourth entry outright (Review §2.2, §5).
    const fourEntries = {
      id: '01ARZ3NDEKTSV4RRFFQ69G5FC1',
      schemaVersion: 1,
      createdAt: '2026-12-07T06:00:00.000Z',
      updatedAt: '2026-12-07T06:00:00.000Z',
      deletedAt: null,
      plannedSessionId: null,
      activityId: null,
      sessionDate: '2026-12-07',
      reviewedAt: '2026-12-07T06:00:00.000Z',
      lateByHours: 1,
      feltStrength: 3,
      rpe: 6,
      painLabel: 'pain',
      pain: [makePainEntry(), makePainEntry(), makePainEntry(), makePainEntry()],
      painLevel: 'niggle',
      challenges: [],
    } satisfies Partial<RunReview>;

    expect(runReviewSchema.safeParse(fourEntries).success).toBe(false);
  });
});

describe('AC-F02-3 — "Pain" without a complete entry blocks Save and writes nothing', () => {
  it('keeps Save disabled until area + side + severity + effect are set, then derives painLevel', async () => {
    const harness = createHarness({ plans: [makePlan([runToday()])] });
    const { container } = renderScreen(harness.services, runToday());

    await waitForQuickLayer(container);

    fireEvent.click(feltStrengthButton(container, 3));
    fireEvent.click(rpeButton(container, 6));
    await waitFor(() => {
      expect(isDisabled(saveButton(container)), 'quick layer complete').toBe(false);
    });

    await ensureDetailsOpen(container);

    chooseOption(container, REVIEW_TRANSLATION_EN.painLabels.pain);
    await waitFor(() => {
      expect(isDisabled(saveButton(container)), '"Pain" with no complete entry').toBe(true);
    });

    // A partial entry (area and side only) still blocks.
    chooseOption(container, REVIEW_TRANSLATION_EN.bodyAreas.calf);
    chooseOption(container, REVIEW_TRANSLATION_EN.painSides.left);
    await Promise.resolve();
    expect(isDisabled(saveButton(container)), 'no severity and no effect yet').toBe(true);

    // Complete the entry: severity 5 plus an effect of "slowed" escalates the level.
    chooseScaleValue(container, /severity/i, 5);
    chooseOption(container, REVIEW_TRANSLATION_EN.painEffects.slowed);
    await waitFor(() => {
      expect(isDisabled(saveButton(container)), 'one complete entry').toBe(false);
    });

    fireEvent.click(saveButton(container));
    await waitFor(() => {
      expect(harness.rows.runReviews).toHaveLength(1);
    });

    const review = harness.rows.runReviews[0] as RunReview;
    expect(review.pain).toHaveLength(1);
    expect(review.pain[0]?.severity).toBe(5);
    expect(review.painLevel, 'derived from the entry, not typed').toBe('pain');
    expect(runReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
  });
});
