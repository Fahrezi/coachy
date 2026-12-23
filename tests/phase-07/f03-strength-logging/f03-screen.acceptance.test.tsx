/**
 * F03 — the strength session screen (AC-F03-2, AC-F03-3 render side, AC-F03-4,
 * AC-F03-5, AC-F03-6, AC-F03-7; REQ-F03-2..REQ-F03-6).
 *
 * Contract under test:
 * - the template is resolved from the planned session's `strengthTemplate`
 *   (`'A' | 'B' | 'C'`), and a visible A/B/C picker appears (and stores the chosen
 *   template) when the session carries none;
 * - every exercise is prefilled from the last review (last completed set's reps and
 *   weight) else the template reps with an **empty** weight; the planned values stay
 *   visible;
 * - a set is confirmed by tapping it (`aria-pressed`), its reps and weight are
 *   editable per set, **an empty or non-numeric weight blocks the confirm**, and add
 *   / remove renumber `setNo` 1..n;
 * - skipping an exercise offers a reason, hides its sets and can be undone;
 * - `repsInReserve` / `extraSetsPossible` are **disabled with a visible reason until
 *   a set is `done`**, then enabled, and the whole effort block (with the optional
 *   joint discomfort, `null` when untouched) reaches the draft.
 *
 * jsdom, not a browser (DR-85): these are structural assertions on the rendered DOM,
 * exactly what a browser test would pin. The store, the clock (`FIXED_NOW` = 1 h past
 * the noon anchor) and the `Asia/Jakarta` zone are injected (DR-86).
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';

import {
  SKIP_REASONS,
  createF03Harness,
  lastReview,
  makeExerciseReview,
  makePlan,
  makeSet,
  setsIn,
  strengthTemplates,
  strengthToday,
  strengthWithoutTemplate,
} from './f03-fixtures';
import {
  addSetControl,
  chooseDifficultyAnswer,
  chooseExtraSets,
  chooseFormAnswer,
  chooseJointArea,
  chooseJointSeverity,
  chooseRepsInReserve,
  chooseSkipReason,
  confirmToggle,
  disabledEffortControls,
  draftExercise,
  draftForm,
  effortControls,
  escapeRegExp,
  exerciseCard,
  isPressed,
  nameHasNumber,
  nameOf,
  normaliseText,
  removeSetControl,
  renderStrengthScreen,
  repsInput,
  setToggles,
  setValue,
  skipControl,
  templateChoices,
  unskipControl,
  visibleText,
  waitForDraft,
  waitForStrengthScreen,
  waitForText,
  weightInput,
  weightInputs,
  type TemplateChoice,
} from './f03-dom';

const TEMPLATE_A = strengthTemplates().A.exercises;

describe('AC-F03-2 — the template comes from the session, else a visible picker', () => {
  it('resolves template A from the session strengthTemplate and renders every exercise with its planned sets and reps', async () => {
    const session = strengthToday('A');
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);
    await waitForText(container, new RegExp(escapeRegExp(TEMPLATE_A[0]?.name ?? ''), 'i'));

    for (const exercise of TEMPLATE_A) {
      const card = exerciseCard(container, exercise.name);

      expect(weightInputs(card).length, `${exercise.exerciseId}: one weight input per set`).toBe(
        exercise.plannedSets,
      );
      expect(repsInput(card, 1).value, `${exercise.exerciseId}: the template planned reps`).toBe(
        String(exercise.plannedReps),
      );
      expect(setToggles(card).length, `${exercise.exerciseId}: one confirm control per set`).toBe(
        exercise.plannedSets,
      );
      expect(
        normaliseText(card.textContent ?? ''),
        `${exercise.exerciseId}: the planned values stay visible (REQ-F03-3)`,
      ).toMatch(/planned/i);
    }

    expect(
      templateChoices(container).length,
      'no A/B/C picker is offered when the session names its template',
    ).toBeLessThan(3);
  });

  it('shows a visible A/B/C picker when the session carries no template and stores the chosen template', async () => {
    const session = strengthWithoutTemplate();
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);

    const choices = templateChoices(container);

    expect(
      choices.map((choice) => choice.letter).sort(),
      `the picker must offer A, B and C; found ${JSON.stringify(choices.map((c) => c.label))}`,
    ).toEqual(['A', 'B', 'C']);

    const picked = choices.find((choice) => choice.letter === 'A') as TemplateChoice;
    picked.pick();

    await waitForText(container, new RegExp(escapeRegExp(TEMPLATE_A[0]?.name ?? ''), 'i'));

    for (const exercise of TEMPLATE_A) {
      expect(visibleText(container), `template A renders ${exercise.exerciseId}`).toContain(
        exercise.name,
      );
    }

    const draft = await waitForDraft(harness, (row) => draftForm(row).template === 'A');
    expect(draftForm(draft).template, 'the chosen template is stored (REQ-F03-2)').toBe('A');
  });
});

describe('AC-F03-3 — prefill on screen: last review first, else the template', () => {
  it('prefills weight and reps from the last completed set and leaves a first-time exercise empty-weighted on template reps', async () => {
    const session = strengthToday('A');
    const [known, fresh] = TEMPLATE_A as [(typeof TEMPLATE_A)[number], (typeof TEMPLATE_A)[number]];
    const review = lastReview([
      makeExerciseReview(known.exerciseId, [
        makeSet({ setNo: 1, reps: 8, weightKg: 40, done: true }),
        makeSet({ setNo: 2, reps: 6, weightKg: 45, done: true }),
        makeSet({ setNo: 3, reps: 10, weightKg: 50, done: false }),
      ]),
    ]);
    const harness = createF03Harness({
      plans: [makePlan([session])],
      strengthReviews: [review],
    });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);

    const knownCard = exerciseCard(container, known.name);

    await waitFor(() => {
      expect(
        Number(weightInput(knownCard, 1).value),
        'the last completed set weight is prefilled (REQ-F03-3)',
      ).toBe(45);
    });
    expect(Number(weightInput(knownCard, 2).value), 'every planned set is prefilled').toBe(45);
    expect(Number(repsInput(knownCard, 1).value), 'the last completed set reps').toBe(6);
    expect(
      Number(weightInput(knownCard, 1).value),
      'the unconfirmed set of the last review (50 kg) is not the prefill',
    ).not.toBe(50);

    const freshCard = exerciseCard(container, fresh.name);
    expect(weightInput(freshCard, 1).value, 'a first-time exercise has an empty weight').toBe('');
    expect(
      Number(repsInput(freshCard, 1).value),
      'a first-time exercise uses the template planned reps',
    ).toBe(fresh.plannedReps);
  });
});

describe('AC-F03-4 — confirm, edit, block and renumber', () => {
  it('blocks the confirm with an empty or non-numeric weight and stores the edited reps and weight of a confirmed set', async () => {
    const session = strengthToday('A');
    const target = TEMPLATE_A[0] as (typeof TEMPLATE_A)[number];
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);

    const card = exerciseCard(container, target.name);

    expect(isPressed(confirmToggle(card, 1)), 'a set starts unconfirmed').toBe(false);

    fireEvent.click(confirmToggle(card, 1));
    expect(
      isPressed(confirmToggle(exerciseCard(container, target.name), 1)),
      'an empty weight blocks the confirm (REQ-F03-4)',
    ).toBe(false);

    setValue(weightInput(exerciseCard(container, target.name), 1), 'not-a-number');
    fireEvent.click(confirmToggle(exerciseCard(container, target.name), 1));
    expect(
      isPressed(confirmToggle(exerciseCard(container, target.name), 1)),
      'a non-numeric weight blocks the confirm',
    ).toBe(false);

    setValue(weightInput(exerciseCard(container, target.name), 1), '60');
    setValue(repsInput(exerciseCard(container, target.name), 1), '10');
    fireEvent.click(confirmToggle(exerciseCard(container, target.name), 1));

    await waitFor(() => {
      expect(
        isPressed(confirmToggle(exerciseCard(container, target.name), 1)),
        'the confirmed set is announced as pressed',
      ).toBe(true);
    });

    const draft = await waitForDraft(harness, (row) => {
      const sets = setsIn(draftExercise(row, target.exerciseId));

      return (
        sets.length >= 1 &&
        sets[0]?.done === true &&
        Number(sets[0]?.reps) === 10 &&
        Number(sets[0]?.weightKg) === 60
      );
    });
    const saved = setsIn(draftExercise(draft, target.exerciseId));

    expect(saved[0]?.done, 'the draft keeps the confirmed state').toBe(true);
    expect(Number(saved[0]?.reps), 'the edited reps persist').toBe(10);
    expect(Number(saved[0]?.weightKg), 'the edited weight persists').toBe(60);

    // Tapping again un-confirms the set.
    fireEvent.click(confirmToggle(exerciseCard(container, target.name), 1));
    await waitFor(() => {
      expect(
        isPressed(confirmToggle(exerciseCard(container, target.name), 1)),
        'tap-to-confirm toggles both ways',
      ).toBe(false);
    });
  });

  it('adds a fourth set and removes one, renumbering setNo 1..n in the draft', async () => {
    const session = strengthToday('A');
    const target = TEMPLATE_A[0] as (typeof TEMPLATE_A)[number];
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);

    // Give every set a distinct weight so a renumber can be read off the values.
    for (let setNo = 1; setNo <= target.plannedSets; setNo += 1) {
      setValue(weightInput(exerciseCard(container, target.name), setNo), String(40 + setNo));
    }

    expect(setToggles(exerciseCard(container, target.name)).length).toBe(target.plannedSets);

    fireEvent.click(addSetControl(exerciseCard(container, target.name)));
    await waitFor(() => {
      expect(
        setToggles(exerciseCard(container, target.name)).length,
        'add set adds one row (REQ-F03-4)',
      ).toBe(target.plannedSets + 1);
    });

    setValue(
      weightInput(exerciseCard(container, target.name), target.plannedSets + 1),
      String(40 + target.plannedSets + 1),
    );

    // Remove set 2: the remaining rows renumber 1..n and keep their own values.
    fireEvent.click(removeSetControl(exerciseCard(container, target.name), 2));
    await waitFor(() => {
      expect(
        setToggles(exerciseCard(container, target.name)).length,
        'remove set drops one row',
      ).toBe(target.plannedSets);
    });

    const shrunk = exerciseCard(container, target.name);
    const expectedWeights = [
      41,
      ...Array.from({ length: target.plannedSets - 1 }, (_u, i) => 43 + i),
    ];

    expect(
      weightInputs(shrunk).map((input) => Number(input.value)),
      'the removed 42 kg set is gone; the others keep their values in order',
    ).toEqual(expectedWeights);

    for (let setNo = 1; setNo <= target.plannedSets; setNo += 1) {
      expect(
        setToggles(shrunk).some((toggle) => nameHasNumber(nameOf(toggle), setNo)),
        `set ${String(setNo)} is numbered after the renumber`,
      ).toBe(true);
    }
    expect(
      setToggles(shrunk).some((toggle) => nameHasNumber(nameOf(toggle), target.plannedSets + 1)),
      'the old last set number is gone',
    ).toBe(false);

    const draft = await waitForDraft(harness, (row) => {
      const sets = setsIn(draftExercise(row, target.exerciseId));

      return (
        sets.length === target.plannedSets && sets.every((set, index) => set.setNo === index + 1)
      );
    });
    const numbered = setsIn(draftExercise(draft, target.exerciseId));

    expect(
      numbered.map((set) => set.setNo),
      'setNo renumbers 1..n after add/remove',
    ).toEqual(Array.from({ length: target.plannedSets }, (_unused, index) => index + 1));
  });
});

describe('AC-F03-5 — skip with a reason, then un-skip', () => {
  it('skips an exercise, hides its sets, stores the reason and un-skips to restore the previous values', async () => {
    const session = strengthToday('A');
    const target = TEMPLATE_A[0] as (typeof TEMPLATE_A)[number];
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);

    setValue(weightInput(exerciseCard(container, target.name), 1), '55');
    fireEvent.click(confirmToggle(exerciseCard(container, target.name), 1));
    await waitFor(() => {
      expect(isPressed(confirmToggle(exerciseCard(container, target.name), 1))).toBe(true);
    });

    fireEvent.click(skipControl(exerciseCard(container, target.name)));
    const chosen = chooseSkipReason(exerciseCard(container, target.name));

    await waitFor(() => {
      expect(
        weightInputs(exerciseCard(container, target.name)).length,
        'a skipped exercise hides its sets (REQ-F03-5)',
      ).toBe(0);
    });

    const draft = await waitForDraft(harness, (row) => {
      const exercise = draftExercise(row, target.exerciseId);

      return exercise?.skipped === true && typeof exercise.skipReason === 'string';
    });
    const skipped = draftExercise(draft, target.exerciseId);

    expect(skipped?.skipped).toBe(true);
    expect(SKIP_REASONS, 'the stored reason is one of the five').toContain(skipped?.skipReason);

    if (chosen !== null) {
      expect(skipped?.skipReason, 'the reason chosen in the select is the one stored').toBe(chosen);
    }

    // Un-skip: the sets and the confirmed set come back (REQ-F03-5).
    unskipControl(exerciseCard(container, target.name));
    await waitFor(() => {
      const restored = exerciseCard(container, target.name);

      expect(
        weightInputs(restored).length,
        'the sets come back after un-skipping',
      ).toBeGreaterThanOrEqual(target.plannedSets);
      expect(Number(weightInput(restored, 1).value), 'the previous weight is restored').toBe(55);
      expect(isPressed(confirmToggle(restored, 1)), 'the previous confirmed set is restored').toBe(
        true,
      );
    });
  });
});

describe('AC-F03-6 — the effort block is disabled with a visible reason until a set is done', () => {
  it('disables repsInReserve and extraSetsPossible with no done set and enables them after one', async () => {
    const session = strengthToday('A');
    const target = TEMPLATE_A[0] as (typeof TEMPLATE_A)[number];
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);

    const card = exerciseCard(container, target.name);
    const disabledBefore = disabledEffortControls(card);

    expect(
      disabledBefore.length,
      'with no done set the effort answers are disabled (REQ-F03-6)',
    ).toBeGreaterThanOrEqual(2);
    expect(effortControls(card).length, 'the effort block is rendered').toBeGreaterThanOrEqual(6);

    const textBefore = normaliseText(card.textContent ?? '');

    setValue(weightInput(exerciseCard(container, target.name), 1), '60');
    fireEvent.click(confirmToggle(exerciseCard(container, target.name), 1));
    await waitFor(() => {
      expect(isPressed(confirmToggle(exerciseCard(container, target.name), 1))).toBe(true);
    });

    const after = exerciseCard(container, target.name);

    expect(
      disabledEffortControls(after).map((element) => nameOf(element)),
      'one done set enables every effort answer',
    ).toEqual([]);
    expect(
      normaliseText(after.textContent ?? ''),
      'the visible reason disappears once it no longer applies',
    ).not.toBe(textBefore);
  });

  it('stores repsInReserve, extraSetsPossible, form, difficulty and the optional joint discomfort from the card', async () => {
    const session = strengthToday('A');
    const target = TEMPLATE_A[0] as (typeof TEMPLATE_A)[number];
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);

    setValue(weightInput(exerciseCard(container, target.name), 1), '60');
    fireEvent.click(confirmToggle(exerciseCard(container, target.name), 1));
    await waitFor(() => {
      expect(isPressed(confirmToggle(exerciseCard(container, target.name), 1))).toBe(true);
    });

    // Untouched joint discomfort is null, never an invented area or severity (AC-F03-7).
    const firstDraft = await waitForDraft(
      harness,
      (row) => draftExercise(row, target.exerciseId) !== null,
    );
    const untouched = draftExercise(firstDraft, target.exerciseId)?.jointDiscomfort;

    expect(untouched ?? null, 'untouched joint discomfort is null (AC-F03-7)').toBeNull();

    const card = exerciseCard(container, target.name);

    chooseRepsInReserve(card, 2);
    chooseExtraSets(exerciseCard(container, target.name), 1);
    chooseFormAnswer(exerciseCard(container, target.name), 'clean');
    chooseDifficultyAnswer(exerciseCard(container, target.name), 'easier');
    chooseJointArea(exerciseCard(container, target.name), 'knee');
    chooseJointSeverity(exerciseCard(container, target.name), 4);

    const draft = await waitForDraft(harness, (row) => {
      const exercise = draftExercise(row, target.exerciseId);
      const joint = exercise?.jointDiscomfort as Record<string, unknown> | null | undefined;

      return (
        exercise?.repsInReserve === 2 &&
        exercise?.extraSetsPossible === 1 &&
        exercise?.form === 'clean' &&
        exercise?.difficulty === 'easier' &&
        joint?.area === 'knee' &&
        joint?.severity === 4
      );
    });
    const exercise = draftExercise(draft, target.exerciseId);

    expect(exercise?.repsInReserve, 'repsInReserve 2').toBe(2);
    expect(exercise?.extraSetsPossible, 'extraSetsPossible 1').toBe(1);
    expect(exercise?.form, 'form clean').toBe('clean');
    expect(exercise?.difficulty, 'difficulty easier').toBe('easier');
    expect(exercise?.jointDiscomfort, 'joint discomfort { area, severity }').toEqual({
      area: 'knee',
      severity: 4,
    });
  });
});
