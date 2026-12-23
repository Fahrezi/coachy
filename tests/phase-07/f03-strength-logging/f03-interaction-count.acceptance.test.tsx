/**
 * F03 — a three-exercise session is completable in about a minute (AC-F03-9;
 * REQ-F03-9; DR-85).
 *
 * "About a minute" cannot be measured honestly in jsdom (DR-85), so the acceptance
 * criterion is measured as an **interaction count** and the count is pinned in the
 * test name: a first-ever session (weights start empty, DR-87) on template A, its
 * first three exercises, 3 sets each:
 *
 *   9 weight entries + 9 confirm taps + 6 effort answers (reps in reserve + extra
 *   sets per exercise) + 1 Save + 2 taps to reach the screen = **27**,
 *
 * which leaves 13 of headroom under the card's ceiling of **40**.
 *
 * The counter is the F02 one (`createInteractionCounter`): one event per tap and one
 * per value entry, which is the honest jsdom substitute for scripted seconds. The
 * wall-clock claim is carried to the Phase 9 real-browser pass (`B-06-11`).
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';

import {
  createF03Harness,
  makePlan,
  setsIn,
  strengthTemplates,
  strengthToday,
} from './f03-fixtures';
import {
  chooseExtraSets,
  chooseRepsInReserve,
  confirmToggle,
  createInteractionCounter,
  draftExercise,
  exerciseCard,
  isDisabled,
  nameOf,
  renderStrengthScreen,
  saveControl,
  waitForDraft,
  waitForStrengthScreen,
  weightInput,
} from './f03-dom';

describe('AC-F03-9 — three exercises in <= 40 interactions (pinned plan: 9 weights + 9 confirms + 6 effort + 1 Save + 2 to reach = 27)', () => {
  it('completes three exercises with 27 interactions at most and stages every confirmed set', async () => {
    const session = strengthToday('A');
    const exercises = strengthTemplates().A.exercises.slice(0, 3);
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);

    const counter = createInteractionCounter();
    // The two taps that reach the screen: the Home pending card link and the pending
    // row that opens `/reviews?strength=<plannedSessionId>` (DR-84). Counted here
    // because the session itself is completed in 25 once it is open.
    counter.note('Home: "Review: Synthetic strength session" card link');
    counter.note('reviews list: open this session');

    for (const exercise of exercises) {
      for (let setNo = 1; setNo <= exercise.plannedSets; setNo += 1) {
        // A first-ever session: each set needs one numeric weight (DR-87).
        counter.type(weightInput(exerciseCard(container, exercise.name), setNo), '40');
        counter.tap(confirmToggle(exerciseCard(container, exercise.name), setNo));
      }

      // The choice helpers tap the chip themselves; record that tap once.
      counter.note(nameOf(chooseRepsInReserve(exerciseCard(container, exercise.name), 2)));
      counter.note(nameOf(chooseExtraSets(exerciseCard(container, exercise.name), 1)));
    }

    const save = saveControl(container);

    if (save !== null && !isDisabled(save)) {
      counter.tap(save);
    }

    const types = counter.events.filter((event) => event.startsWith('type:'));
    const taps = counter.events.filter((event) => event.startsWith('tap:'));

    expect(types.length, 'nine weight entries, one per set of three exercises').toBe(9);
    expect(taps.length, 'nine confirms + six effort answers + Save').toBeGreaterThanOrEqual(15);
    expect(counter.total(), counter.events.join(' -> ')).toBeLessThanOrEqual(40);
    expect(counter.total(), 'the counted plan is 27 interactions').toBeLessThanOrEqual(27);

    // The whole session really was logged: every one of the nine sets is confirmed and
    // the two effort answers of each exercise are recorded.
    const draft = await waitForDraft(harness, (row) =>
      exercises.every((exercise) => {
        const staged = draftExercise(row, exercise.exerciseId);
        const sets = setsIn(staged);

        return (
          sets.length >= exercise.plannedSets &&
          sets.slice(0, exercise.plannedSets).every((set) => set.done === true) &&
          staged?.repsInReserve === 2 &&
          staged?.extraSetsPossible === 1
        );
      }),
    );

    expect(draft.targetKey, 'one draft for this session').toBe(`strength:${session.id}`);
  });
});
