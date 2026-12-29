import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  activitySchema,
  planSchema,
  runReviewSchema,
  strengthReviewSchema,
  type Plan,
} from '@coach/shared';

import { matchActivities } from '../import/match';
import { formatFriendlyDate } from '../ui/formatters';
import { PlanView } from './PlanView';
import { sid } from './fixtures';

const NOW = '2026-12-06T05:00:00.000Z';
const TODAY = '2026-12-06';

const RUN_SESSION_ID = sid(1);
const STRENGTH_SESSION_ID = sid(2);

const PLAN: Plan = planSchema.parse({
  id: sid(3),
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  templateId: 'marathon-2day-v1',
  version: 1,
  inputHash: 'hash',
  weeks: [
    {
      weekNo: 1,
      phase: 'build',
      startDate: '2026-11-30',
      plannedKm: 30,
      isRecovery: true,
      sessions: [
        {
          id: RUN_SESSION_ID,
          weekNo: 1,
          day: 'sun',
          date: TODAY,
          slot: 'long',
          kind: 'long',
          title: 'Long run',
          plannedDistanceM: 12_000,
          targets: [
            { label: 'easy', paceSecPerKm: 360 },
            { label: 'current_race', paceSecPerKm: null },
          ],
          strengthTemplate: null,
          templateSessionId: null,
        },
        {
          id: STRENGTH_SESSION_ID,
          weekNo: 1,
          day: 'sat',
          date: '2026-12-05',
          slot: 'strength',
          kind: 'strength',
          title: 'Strength A',
          plannedDistanceM: 0,
          targets: [],
          strengthTemplate: 'A',
          templateSessionId: null,
        },
      ],
    },
  ],
});

const ACTIVITY = activitySchema.parse({
  id: sid(4),
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  source: 'manual',
  startTime: '2026-12-06T00:00:00.000Z',
  localDate: TODAY,
  distanceM: 12_000,
  movingTimeS: 4_320,
  avgHr: 140,
  maxHr: 155,
  cadence: null,
  elevationGainM: null,
  rpe: null,
  painFlag: false,
  note: null,
  plannedSessionId: RUN_SESSION_ID,
  fileSha256: null,
  laps: [],
});

const RUN_REVIEW = runReviewSchema.parse({
  id: sid(5),
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  plannedSessionId: RUN_SESSION_ID,
  activityId: ACTIVITY.id,
  sessionDate: TODAY,
  reviewedAt: NOW,
  lateByHours: 0,
  feltStrength: 4,
  rpe: 7,
  painLabel: 'pain',
  painLevel: 'pain',
  pain: [{ area: 'knee', side: 'left', severity: 5, effect: 'none' }],
  challenges: ['legs_heavy', 'heat_humidity'],
  note: 'Felt strong',
});

const STRENGTH_REVIEW = strengthReviewSchema.parse({
  id: sid(6),
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  plannedSessionId: STRENGTH_SESSION_ID,
  date: '2026-12-05',
  template: 'A',
  exercises: [],
  strengthFeel: 3,
  rpe: 6,
  challenges: ['low_energy'],
  painLabel: 'none',
  pain: [],
  painLevel: 'none',
  reviewedAt: NOW,
  lateByHours: 0,
});

const MATCHES = matchActivities({
  plan: PLAN,
  activities: [ACTIVITY],
  today: TODAY,
});

afterEach(() => {
  cleanup();
});

function renderView(overrides: Partial<Parameters<typeof PlanView>[0]> = {}) {
  return render(
    <PlanView
      plan={PLAN}
      matches={MATCHES}
      activities={[ACTIVITY]}
      runReviews={[RUN_REVIEW]}
      strengthReviews={[STRENGTH_REVIEW]}
      skipped={0}
      {...overrides}
    />,
  );
}

describe('PlanView — weeks and status words (REQ-F04-1)', () => {
  it('lists every week with phase, planned km, recovery marker and each session status', () => {
    renderView();

    expect(screen.getByRole('heading', { name: 'Week 1' })).toBeTruthy();
    expect(document.body.textContent).toContain('Phase: Build');
    expect(document.body.textContent).toContain('Planned: 30 km');
    expect(document.body.textContent).toContain('Recovery week');
    expect(screen.getByRole('button', { name: /Long run/ }).textContent).toContain('Done');
    expect(screen.getByRole('button', { name: /Strength A/ }).textContent).toContain('Planned');
    expect(screen.getByText('Felt strength: Strong (4)')).toBeTruthy();
    expect(screen.getByText('RPE: 7')).toBeTruthy();
    expect(screen.getByText('Pain marker: Pain — Knee (Left), severity 5')).toBeTruthy();
    expect(screen.getByText('Legs felt heavy')).toBeTruthy();
  });

  it('opens the session detail with targets, strength template, linked activity and review links', () => {
    renderView();

    fireEvent.click(screen.getByRole('button', { name: /Long run/ }));

    expect(screen.getByText(`Date: ${formatFriendlyDate('2026-12-06')}`)).toBeTruthy();
    expect(screen.getByText('Kind: long')).toBeTruthy();
    expect(screen.getByText('Distance: 12 km')).toBeTruthy();
    expect(screen.getByText('easy: 6:00 /km')).toBeTruthy();
    expect(screen.getByText('current race: no target pace')).toBeTruthy();
    expect(screen.getByText('Felt strong')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open activity' }).getAttribute('href')).toBe(
      `/activity/${ACTIVITY.id}`,
    );
    expect(screen.getByRole('link', { name: 'Open review' }).getAttribute('href')).toBe(
      `/reviews?review=${RUN_SESSION_ID}`,
    );

    fireEvent.click(screen.getByRole('button', { name: /Strength A/ }));
    expect(screen.getByText('Strength template: A')).toBeTruthy();
    expect(screen.getByText('Squat or leg press — 3 sets x 8')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open review' }).getAttribute('href')).toBe(
      `/reviews?strength=${STRENGTH_SESSION_ID}`,
    );
  });

  it('shows no markers for a session without a review', () => {
    renderView({ runReviews: [], strengthReviews: [] });

    expect(screen.queryByText(/Felt strength:/)).toBeNull();
    expect(screen.queryByText(/RPE:/)).toBeNull();
    expect(screen.queryByText(/Pain marker/)).toBeNull();
  });

  it('shows the honest empty state with the onboarding link when there is no plan', () => {
    renderView({ plan: null, matches: [], activities: [] });

    expect(screen.getByText('No plan yet. Finish onboarding to generate your plan.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open onboarding' }).getAttribute('href')).toBe(
      '/onboarding',
    );
  });

  it('shows the malformed-records line when rows were skipped', () => {
    renderView({ skipped: 2 });

    expect(screen.getByText('Some records could not be read.')).toBeTruthy();
  });
});

describe('PlanView — Phase B carryover', () => {
  it('lists the current week first with its date range and a This week badge', () => {
    const firstWeek = PLAN.weeks[0];
    if (firstWeek === undefined) {
      throw new Error('fixture problem: plan has no weeks');
    }
    const nextWeek = {
      ...firstWeek,
      weekNo: 2,
      startDate: '2026-12-07',
      isRecovery: false,
      sessions: [
        {
          ...firstWeek.sessions[1]!,
          id: sid(9),
          weekNo: 2,
          date: '2026-12-08',
          day: 'tue' as const,
        },
      ],
    };
    const twoWeekPlan: Plan = { ...PLAN, weeks: [firstWeek, nextWeek] };

    const { container } = render(
      <PlanView
        plan={twoWeekPlan}
        matches={[]}
        activities={[]}
        runReviews={[]}
        strengthReviews={[]}
        skipped={0}
        todayLocalDate="2026-12-08"
      />,
    );

    const headings = screen.getAllByRole('heading', { level: 3 }).map((node) => node.textContent);
    expect(headings).toStrictEqual(['Week 2', 'Week 1']);
    expect(container.textContent).toContain('Mon, 7 Dec 2026 to Sun, 13 Dec 2026');
    expect(screen.getByText('This week')).toBeTruthy();
  });

  it('offers Update for a completed session and Complete for a pending one', () => {
    const onComplete = vi.fn();
    renderView({ todayLocalDate: TODAY, onCompleteSession: onComplete });

    fireEvent.click(screen.getByRole('button', { name: /Long run/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Update' }));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect((onComplete.mock.calls[0]?.[0] as { id: string }).id).toBe(RUN_SESSION_ID);

    fireEvent.click(screen.getByRole('button', { name: /Strength A/ }));
    expect(screen.getByRole('button', { name: 'Complete' })).toBeTruthy();
  });

  it('shows Add session only on weeks that are not in the past and calls the handler', () => {
    const onAdd = vi.fn();
    const { rerender } = renderView({ todayLocalDate: TODAY, onAddSession: onAdd });

    fireEvent.click(screen.getByRole('button', { name: 'Add session' }));
    expect(onAdd).toHaveBeenCalledWith(1);

    rerender(
      <PlanView
        plan={PLAN}
        matches={MATCHES}
        activities={[ACTIVITY]}
        runReviews={[RUN_REVIEW]}
        strengthReviews={[STRENGTH_REVIEW]}
        skipped={0}
        todayLocalDate="2026-12-08"
        onAddSession={onAdd}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Add session' })).toBeNull();
  });
});
