/**
 * F04 — Strength log: templates A/B/C with planned sets/reps/weight, planned strength
 * sessions from the newest plan linked into the existing StrengthSessionScreen, recent
 * sessions' strengthFeel/RPE, and no second strength form (AC-F04-4; REQ-F04-4).
 */
/** @vitest-environment jsdom */
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { REVIEW_TRANSLATION_EN } from '@coach/shared';

import {
  STRENGTH_TEMPLATE_IDS,
  templateExercises,
} from '../../../apps/web/src/reviews/strength/templates';

import {
  NOW,
  OLD_STRENGTH_ID,
  SESSION_W1_STRENGTH,
  SESSION_W2_STRENGTH,
  makeOldPlanWithExtraStrength,
  makeStrengthReview,
  makeSyntheticPlan,
  makeTestServices,
  seedOwnerRecords,
  createMemoryAdapter,
  type MemoryAdapterDouble,
  type TestServices,
} from './f04-fixtures';
import {
  clean,
  h1s,
  linkHrefs,
  mainEl,
  mainText,
  nestedContainerWith,
  numberPattern,
  renderAppAt,
  stubFetch,
  waitForCondition,
  waitForMainText,
  type FetchDouble,
} from './f04-dom';

let fetchDouble: FetchDouble | null = null;

function installFetch(): FetchDouble {
  fetchDouble ??= stubFetch();
  return fetchDouble;
}

interface StrengthCase {
  readonly adapter: MemoryAdapterDouble;
  readonly services: TestServices;
}

function seedStrengthCase(withOldPlan = false): StrengthCase {
  const adapter = createMemoryAdapter();

  if (withOldPlan) {
    adapter.seed('plans', makeOldPlanWithExtraStrength());
  }

  // Newest plan has a later updatedAt than the old version above.
  seedOwnerRecords(adapter, {
    plan: makeSyntheticPlan({ updatedAt: '2026-11-25T05:00:00.000Z' }),
  });

  return { adapter, services: makeTestServices(adapter.adapter, NOW) };
}

afterEach(() => {
  cleanup();
  fetchDouble?.restore();
  fetchDouble = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F04-4 — templates A/B/C and planned strength sessions', () => {
  it('lists templates A/B/C with every exercise’s planned sets, reps and no invented weight', async () => {
    installFetch();
    const seed = seedStrengthCase();
    renderAppAt('/strength', seed.services);

    const firstExercise = templateExercises('A')[0];
    expect(firstExercise, 'QA fixture problem: template A has no exercise').toBeDefined();
    await waitForMainText(firstExercise?.name ?? '', 'the strength templates did not load');

    const headings = Array.from(mainEl().querySelectorAll('h3')).map((heading) =>
      clean(heading.textContent),
    );
    for (const template of STRENGTH_TEMPLATE_IDS) {
      expect(
        headings.some((heading) => new RegExp(`^Template\\s+${template}$`).test(heading)),
        `template ${template} heading (headings: ${headings.join(' | ')})`,
      ).toBe(true);
      const exercises = templateExercises(template);
      expect(exercises.length).toBeGreaterThan(0);

      for (const exercise of exercises) {
        const container = nestedContainerWith([
          exercise.name,
          String(exercise.plannedSets),
          String(exercise.plannedReps),
        ]);
        expect(
          container,
          `${template}: ${exercise.name} shows its planned sets and reps`,
        ).not.toBeNull();
        const rowText = clean(container?.textContent);
        expect(rowText, `${exercise.name} sets`).toMatch(numberPattern(exercise.plannedSets));
        expect(rowText, `${exercise.name} reps`).toMatch(numberPattern(exercise.plannedReps));
        expect(
          rowText,
          `${exercise.name} must not invent a planned kg weight (plannedWeightKg is null)`,
        ).not.toMatch(/\d+(?:\.\d+)?\s*kg/i);
      }
    }

    expect(seed.adapter.writes).toHaveLength(0);
  });

  it('lists planned strength sessions from the newest plan and links into /reviews?strength=<id>', async () => {
    installFetch();
    const seed = seedStrengthCase(true);
    renderAppAt('/strength', seed.services);

    await waitForCondition(
      () =>
        linkHrefs().includes(`/reviews?strength=${SESSION_W1_STRENGTH.id}`) &&
        linkHrefs().includes(`/reviews?strength=${SESSION_W2_STRENGTH.id}`),
      'the newest plan’s strength session links did not appear',
    );

    expect(mainText()).toContain(SESSION_W1_STRENGTH.title);
    expect(mainText()).toContain(SESSION_W2_STRENGTH.title);
    expect(
      linkHrefs(),
      'an older plan version’s strength session must never be listed',
    ).not.toContain(`/reviews?strength=${OLD_STRENGTH_ID}`);
    expect(mainText()).not.toContain('Old plan strength');
    expect(seed.adapter.writes).toHaveLength(0);
  });
});

describe('AC-F04-4 — recent strength sessions, empty state and no second form', () => {
  it('shows the strengthFeel word/value and the RPE of recent strength reviews', async () => {
    installFetch();
    const seed = seedStrengthCase();
    seed.adapter.seed(
      'strengthReviews',
      makeStrengthReview(1, '2026-12-05', { template: 'A', strengthFeel: 2, rpe: 8 }),
    );
    seed.adapter.seed(
      'strengthReviews',
      makeStrengthReview(2, '2026-12-10', { template: 'B', strengthFeel: 5, rpe: 5 }),
    );

    renderAppAt('/strength', seed.services);
    await waitForCondition(
      () => mainText().includes('2026-12-05') && mainText().includes('2026-12-10'),
      'the recent strength reviews did not appear',
    );

    const text = mainText();
    const showsFeel = (word: string, value: number): boolean =>
      text.includes(word) || new RegExp(`feel[^0-9]{0,16}${value}`, 'i').test(text);
    expect(showsFeel(REVIEW_TRANSLATION_EN.feltStrength.weak, 2), 'strengthFeel 2').toBe(true);
    expect(showsFeel(REVIEW_TRANSLATION_EN.feltStrength.very_strong, 5), 'strengthFeel 5').toBe(
      true,
    );
    expect(text, 'RPE 8').toMatch(/rpe\D{0,14}8/i);
    expect(text, 'RPE 5').toMatch(/rpe\D{0,14}5/i);
    expect(seed.adapter.writes).toHaveLength(0);
  });

  it('shows an honest empty state with no strength form controls and writes nothing', async () => {
    installFetch();
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, NOW);
    renderAppAt('/strength', services);

    await waitForCondition(
      () => mainText().length > 0 && !/loading/i.test(mainText()),
      'the empty Strength log did not settle',
    );

    expect(h1s()).toHaveLength(1);
    expect(mainText()).toMatch(
      /no .*(?:strength|session|plan|recent)|nothing|not recorded|none yet/i,
    );
    const controls = Array.from(
      mainEl().querySelectorAll<HTMLElement>('input, textarea, select'),
    ).filter((control) => control.getAttribute('type') !== 'hidden');
    expect(controls, 'the strength log is read-only; no second strength form exists').toHaveLength(
      0,
    );
    expect(adapter.writes).toHaveLength(0);
  });
});
