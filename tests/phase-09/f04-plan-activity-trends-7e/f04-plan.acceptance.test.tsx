/**
 * F04 — Plan: every week with its status word, session detail, review markers and the
 * preserved Phase 6 ImportPanel (AC-F04-1, AC-F04-2, AC-F04-7; REQ-F04-1, REQ-F04-2,
 * REQ-F04-7; DR-110 D, DR-111 C).
 *
 * The status expectations are the `matchActivities` oracle on the same plan, activities
 * and local `TODAY`; every review marker word comes from `REVIEW_TRANSLATION_EN`.
 */
/** @vitest-environment jsdom */
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { matchActivities } from '../../../apps/web/src/import/match';
import { formatFriendlyDate } from '../../../apps/web/src/ui/formatters';
import { formatPace, REVIEW_TRANSLATION_EN } from '@coach/shared';

import {
  ALL_SESSION_TITLES,
  PAIN_KNEE_LEFT_5,
  SESSION_W1_LONG,
  SESSION_W1_QUALITY,
  SESSION_W1_STRENGTH,
  TODAY,
  NOW,
  XSS_PAYLOAD,
  makePainRunReview,
  makeTestServices,
  createMemoryAdapter,
  seedCoreOwner,
  type CoreSeed,
  type TestServices,
} from './f04-fixtures';
import {
  clean,
  h1s,
  kmPattern,
  labelPattern,
  linkHrefs,
  mainEl,
  mainText,
  buttonsMatching,
  openSession,
  renderAppAt,
  rowForText,
  rowHasStatus,
  stubFetch,
  waitForCondition,
  waitForMainText,
  type FetchDouble,
} from './f04-dom';

let fetchDouble: FetchDouble | null = null;

/**
 * Status words sit in their own element inside the row: `textContent` joins it straight onto the
 * next element ("DoneFelt strength: ..."), so the word end is a non-lowercase character or the
 * end of the text, never a `\b` word boundary.
 */
const STATUS_WORD_PATTERNS: Readonly<Record<string, RegExp>> = {
  done: /(?<![A-Za-z])[Dd]one(?![a-z])/,
  partial: /(?<![A-Za-z])[Pp]artial(?![a-z])/,
  missed: /(?<![A-Za-z])[Mm]issed(?![a-z])/,
  pending: /(?<![A-Za-z])(?:[Pp]lanned|[Pp]ending)(?![a-z])/,
};

function installFetch(): FetchDouble {
  fetchDouble ??= stubFetch();
  return fetchDouble;
}

interface PlanCase extends CoreSeed {
  readonly review: ReturnType<typeof makePainRunReview>;
}

function seedPlanCase(): PlanCase {
  const seed = seedCoreOwner();
  const review = makePainRunReview(1, SESSION_W1_LONG.date, [PAIN_KNEE_LEFT_5], {
    plannedSessionId: SESSION_W1_LONG.id,
    activityId: seed.activities[0]?.id ?? null,
    feltStrength: 5,
    rpe: 8,
    challenges: ['legs_heavy', 'mental', 'heat_humidity', 'sleep_stress'],
    note: `${XSS_PAYLOAD} review note`,
  });
  seed.adapter.seed('runReviews', review);

  return { ...seed, review };
}

afterEach(() => {
  cleanup();
  fetchDouble?.restore();
  fetchDouble = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F04-1 — Plan weeks, phases, km, recovery and status words', () => {
  it('renders every week with phase, planned km, recovery marker and the matchActivities status word per session', async () => {
    installFetch();
    const seed = seedPlanCase();
    const matches = matchActivities({
      plan: seed.plan,
      activities: seed.activities,
      today: TODAY,
    });
    const statusOf = new Map(matches.map((match) => [match.plannedSessionId, match.status]));
    expect([...statusOf.values()].filter((status) => status === 'done')).toHaveLength(1);
    expect([...statusOf.values()].filter((status) => status === 'partial')).toHaveLength(1);
    expect([...statusOf.values()].filter((status) => status === 'missed')).toHaveLength(2);
    expect([...statusOf.values()].filter((status) => status === 'pending')).toHaveLength(4);

    renderAppAt('/plan', seed.services);
    await waitForCondition(
      () =>
        mainText().includes(SESSION_W1_LONG.title) && STATUS_WORD_PATTERNS.done.test(mainText()),
      'Plan did not render the weeks and the done session',
    );

    expect(h1s()).toHaveLength(1);
    const text = mainText();

    for (const week of seed.plan.weeks) {
      expect(text, `week ${week.weekNo} number`).toMatch(
        new RegExp(`(?:^|[^0-9])week\\s*${week.weekNo}(?:[^0-9]|$)`, 'i'),
      );
      expect(text.toLowerCase(), `week ${week.weekNo} phase ${week.phase}`).toContain(
        week.phase.toLowerCase(),
      );
      expect(text, `week ${week.weekNo} planned ${week.plannedKm} km`).toMatch(
        new RegExp(`(?:^|[^0-9])${week.plannedKm}(?:\\.0+)?(?:[^0-9]|$)`, 'm'),
      );
      if (week.isRecovery) {
        expect(text, 'the recovery marker').toMatch(/recovery/i);
      }

      for (const session of week.sessions) {
        expect(text, `session title ${session.title}`).toContain(session.title);
        if (session.plannedDistanceM > 0) {
          expect(
            kmPattern(session.plannedDistanceM).test(text),
            `session ${session.title} distance`,
          ).toBe(true);
        }
      }
    }

    for (const match of matches) {
      const pattern = STATUS_WORD_PATTERNS[match.status];
      if (pattern === undefined) continue;
      expect(
        rowHasStatus(match.title, pattern, ALL_SESSION_TITLES),
        `the ${match.status} status word of ${match.title} in its row`,
      ).toBe(true);
    }

    expect(seed.adapter.writes, 'the Plan read screens write nothing').toHaveLength(0);
  });

  it('renders a clear empty state with the onboarding link when no plan is stored', async () => {
    installFetch();
    const adapter = createMemoryAdapter();
    const services: TestServices = makeTestServices(adapter.adapter, NOW);
    renderAppAt('/plan', services);

    await waitForCondition(
      () => mainText().length > 0 && !/loading/i.test(mainText()),
      'the Plan empty state did not settle',
    );

    expect(h1s()).toHaveLength(1);
    expect(mainText()).toMatch(/no plan|finish onboarding|onboarding/i);
    expect(linkHrefs()).toContain('/onboarding');
    expect(adapter.writes).toHaveLength(0);
  });
});

describe('AC-F04-2 — ImportPanel stays on /plan and the session detail', () => {
  it('keeps the Phase 6 ImportPanel mounted in the labelled “Import an activity” section', async () => {
    installFetch();
    const seed = seedPlanCase();
    renderAppAt('/plan', seed.services);
    await waitForMainText(SESSION_W1_LONG.title, 'Plan did not load');

    expect(mainText()).toMatch(/import an activity/i);
    const fileInput = mainEl().querySelector<HTMLInputElement>('input[type="file"]');
    expect(fileInput, 'the ImportPanel file input is still mounted').not.toBeNull();
    expect(buttonsMatching(/run manually/i).length).toBeGreaterThan(0);
  });

  it('opens a run session detail with targets, linked activity and review summary links', async () => {
    installFetch();
    const seed = seedPlanCase();
    renderAppAt('/plan', seed.services);
    await waitForMainText(SESSION_W1_LONG.title, 'Plan did not load');

    openSession(SESSION_W1_LONG.title);
    await waitForCondition(
      () => mainText().includes(formatPace(420)) && mainText().includes(formatPace(380)),
      'the session detail target paces did not appear',
    );

    const text = mainText();
    expect(text).toContain(SESSION_W1_LONG.title);
    expect(text).toContain(formatFriendlyDate(SESSION_W1_LONG.date));
    expect(text.toLowerCase()).toContain(SESSION_W1_LONG.kind.toLowerCase());
    expect(kmPattern(SESSION_W1_LONG.plannedDistanceM).test(text)).toBe(true);

    for (const target of SESSION_W1_LONG.targets) {
      if (target.paceSecPerKm === null) continue;
      expect(text, `target pace ${target.label}`).toContain(formatPace(target.paceSecPerKm));
      const pattern = labelPattern(target.label);
      if (pattern !== null) {
        expect(pattern.test(text), `target label ${target.label}`).toBe(true);
      }
    }

    const firstActivityId = seed.activities[0]?.id ?? '';
    expect(linkHrefs(), 'the linked activity link').toContain(`/activity/${firstActivityId}`);
    expect(
      linkHrefs().some((href) => href === `/reviews?review=${SESSION_W1_LONG.id}`),
      `the review link for the session; links: ${linkHrefs().join(', ')}`,
    ).toBe(true);

    expect(text).toContain(REVIEW_TRANSLATION_EN.feltStrength.very_strong);
    expect(text).toMatch(/rpe\D{0,12}8/i);
  });

  it('opens a strength session detail with its strength template and the existing strength review link', async () => {
    installFetch();
    const seed = seedPlanCase();
    renderAppAt('/plan', seed.services);
    await waitForMainText(SESSION_W1_STRENGTH.title, 'Plan did not load');

    openSession(SESSION_W1_STRENGTH.title);
    await waitForCondition(
      () => /template/i.test(mainText()) || linkHrefs().some((href) => href.includes('?strength=')),
      'the strength session detail did not appear',
    );

    const text = mainText();
    expect(text, 'the strength template A').toMatch(/template[^a-zA-Z0-9]{0,8}A/i);
    expect(text).toContain(SESSION_W1_STRENGTH.title);
    expect(text).toContain(formatFriendlyDate(SESSION_W1_STRENGTH.date));
    expect(
      linkHrefs().some((href) => href === `/reviews?strength=${SESSION_W1_STRENGTH.id}`),
      `the strength review link; links: ${linkHrefs().join(', ')}`,
    ).toBe(true);
  });
});

describe('AC-F04-7 — review markers on Plan rows and detail', () => {
  it('shows feltStrength, RPE, pain and four challenge chips on the reviewed row and detail', async () => {
    installFetch();
    const seed = seedPlanCase();
    renderAppAt('/plan', seed.services);
    await waitForCondition(
      () => mainText().includes(SESSION_W1_LONG.title) && mainText().includes('Very strong'),
      'the reviewed session markers did not appear on Plan',
    );

    const row = rowForText(SESSION_W1_LONG.title);
    expect(row, 'the reviewed session row').not.toBeNull();
    const rowText = clean(row?.textContent);

    expect(rowText).toContain(REVIEW_TRANSLATION_EN.feltStrength.very_strong);
    expect(rowText).toMatch(/rpe\D{0,12}8/i);
    expect(rowText).toContain(REVIEW_TRANSLATION_EN.bodyAreas.knee);
    expect(rowText).toMatch(/(?:^|\D)5(?:\D|$)/);

    const challengeLabels = [
      REVIEW_TRANSLATION_EN.challenges.legs_heavy.label,
      REVIEW_TRANSLATION_EN.challenges.mental.label,
      REVIEW_TRANSLATION_EN.challenges.heat_humidity.label,
      REVIEW_TRANSLATION_EN.challenges.sleep_stress.label,
    ];
    for (const label of challengeLabels) {
      expect(rowText, `challenge chip ${label}`).toContain(label);
    }

    const noReviewRow = rowForText(SESSION_W1_QUALITY.title);
    expect(noReviewRow, 'the unreviewed session row').not.toBeNull();
    const noReviewText = clean(noReviewRow?.textContent);
    expect(noReviewText, 'no review → no RPE marker').not.toMatch(/\brpe\b/i);
    expect(noReviewText, 'no review → no felt-strength word').not.toContain(
      REVIEW_TRANSLATION_EN.feltStrength.very_strong,
    );
    expect(noReviewText, 'no review → never a zero score').not.toMatch(/(?:^|\D)0\s*\/\s*5/);

    openSession(SESSION_W1_LONG.title);
    await waitForCondition(
      () => mainText().includes(REVIEW_TRANSLATION_EN.feltStrength.very_strong),
      'the review markers did not appear in the session detail',
    );
    const detailText = mainText();
    expect(detailText).toContain(REVIEW_TRANSLATION_EN.bodyAreas.knee);
    expect(detailText).toMatch(/rpe\D{0,12}8/i);
    for (const label of challengeLabels) {
      expect(detailText).toContain(label);
    }
  });
});
