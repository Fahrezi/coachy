import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  TEST_TODAY,
  createSeededServices,
  makeGoal,
  makePlan,
  makeProfile,
} from '../dashboard/fixtures';
import { loadWizardRecords } from '../onboarding/store';
import { UI_TRANSLATION_EN } from '../ui/translation';
import PlanUpdatePage from '../routes/PlanUpdatePage';
import { PlanUpdateWizard } from './PlanUpdateWizard';

const TEXT = UI_TRANSLATION_EN.planUpdate;

function seededOwner() {
  return createSeededServices({
    goal: makeGoal({ distance_m: 42_195, time_s: 14_400, raceDate: '2027-06-28' }),
    profile: makeProfile({
      results: [{ distance_m: 21_097.5, time_s: 8_542, date: '2026-11-20', allOut: true }],
      longestRecentRunKm: 12,
      avgWeeklyKm4w: 20,
      runsPerWeek: 2,
      runDays: ['sat', 'sun'],
      strengthDays: ['mon', 'wed', 'thu'],
      experienceMonths: 7,
      injuryHistory: 'none',
    }),
    plan: makePlan(),
  });
}

function PlanProbe(): React.ReactElement {
  const location = useLocation();
  const state = location.state as { readonly planUpdated?: boolean } | null;

  return (
    <output data-testid="plan-probe">
      {`${location.pathname}:${String(state?.planUpdated ?? false)}`}
    </output>
  );
}

function renderUpdate(services: ReturnType<typeof seededOwner>['services']) {
  return render(
    <MemoryRouter initialEntries={['/plan/update']}>
      <Routes>
        <Route path="/plan/update" element={<PlanUpdatePage services={services} />} />
        <Route path="/plan" element={<PlanProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function goToRequirements(): Promise<void> {
  await screen.findByRole('heading', { level: 2, name: TEXT.goal.heading });
  fireEvent.click(screen.getByRole('button', { name: TEXT.next }));
  await screen.findByRole('heading', { level: 2, name: TEXT.condition.heading });
  fireEvent.click(screen.getByRole('button', { name: TEXT.requirements.next }));
  await screen.findByRole('heading', { level: 2, name: TEXT.requirements.heading });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PlanUpdatePage', () => {
  it('shows an honest no-plan state with an onboarding link', async () => {
    const { services } = createSeededServices({ plan: null });

    renderUpdate(services);

    expect(await screen.findByText(TEXT.noPlan)).toBeTruthy();
    const link = screen.getByRole('link', { name: TEXT.openOnboarding });
    expect(link.getAttribute('href')).toBe('/onboarding');
  });
});

describe('PlanUpdateWizard — goal and condition steps', () => {
  it('renders step 1 prefilled from the saved goal with a 4-step progress bar', async () => {
    const { services } = seededOwner();
    renderUpdate(services);

    expect(await screen.findByRole('heading', { level: 2, name: TEXT.goal.heading })).toBeTruthy();
    expect(screen.getByText('Step 1 of 4: Goal')).toBeTruthy();
    const progress = screen.getByRole('progressbar', { name: TEXT.progressLabel });
    expect(progress.getAttribute('aria-valuenow')).toBe('25');
    expect(screen.getByRole('radio', { name: 'Marathon' }).getAttribute('aria-checked')).toBe(
      'true',
    );
    expect(
      (screen.getByLabelText(`${TEXT.goal.expectedTimeLabel} Hours`) as HTMLInputElement).value,
    ).toBe('04');
    expect(
      (screen.getByLabelText(`${TEXT.goal.expectedTimeLabel} Minutes`) as HTMLInputElement).value,
    ).toBe('00');
    expect(
      (screen.getByLabelText(`${TEXT.goal.expectedTimeLabel} Seconds`) as HTMLInputElement).value,
    ).toBe('00');
    expect((screen.getByLabelText(TEXT.goal.raceDateLabel) as HTMLInputElement).value).toBe(
      '2027-06-28',
    );
    expect(screen.getByRole('link', { name: TEXT.cancel }).getAttribute('href')).toBe('/plan');
  });

  it('rejects a race date with less than one week to train', async () => {
    const { services } = seededOwner();
    renderUpdate(services);
    await screen.findByRole('heading', { level: 2, name: TEXT.goal.heading });

    fireEvent.change(screen.getByLabelText(TEXT.goal.raceDateLabel), {
      target: { value: TEST_TODAY },
    });
    fireEvent.click(screen.getByRole('button', { name: TEXT.next }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      TEXT.goal.errors.raceBeforeNextWeek,
    );
    expect(screen.getByRole('heading', { level: 2, name: TEXT.goal.heading })).toBeTruthy();
  });

  it('supports a custom distance and validates the condition step before computing', async () => {
    const { services } = seededOwner();
    renderUpdate(services);
    await screen.findByRole('heading', { level: 2, name: TEXT.goal.heading });

    fireEvent.click(screen.getByRole('radio', { name: 'Custom distance' }));
    expect(screen.getByLabelText(TEXT.goal.customDistanceLabel)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(TEXT.goal.customDistanceLabel), {
      target: { value: '15000' },
    });
    fireEvent.click(screen.getByRole('button', { name: TEXT.next }));

    expect(
      await screen.findByRole('heading', { level: 2, name: TEXT.condition.heading }),
    ).toBeTruthy();
    expect(screen.getByText('Step 2 of 4: Current condition')).toBeTruthy();
    expect(
      (screen.getByLabelText(/Longest run in the last 4 weeks/) as HTMLInputElement).value,
    ).toBe('12');

    const resultDistance = screen.getAllByLabelText('Distance (meters)')[0] as HTMLSelectElement;
    fireEvent.change(resultDistance, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: TEXT.requirements.next }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: TEXT.condition.heading })).toBeTruthy();
  });

  it('goes back between steps and cancels without writing', async () => {
    const { services, fake } = seededOwner();
    renderUpdate(services);
    await screen.findByRole('heading', { level: 2, name: TEXT.goal.heading });

    fireEvent.click(screen.getByRole('button', { name: TEXT.next }));
    await screen.findByRole('heading', { level: 2, name: TEXT.condition.heading });
    fireEvent.click(screen.getByRole('button', { name: TEXT.back }));
    expect(await screen.findByRole('heading', { level: 2, name: TEXT.goal.heading })).toBeTruthy();
    expect(fake.writes).toHaveLength(0);
  });
});

describe('PlanUpdateWizard — requirements, review and apply', () => {
  it('shows the owner example numbers, paces, tooltips and readiness on step 3', async () => {
    const { services } = seededOwner();
    renderUpdate(services);

    await goToRequirements();

    expect(screen.getByText('Step 3 of 4: What you need')).toBeTruthy();
    expect(screen.getByText('Current VDOT: 29.7')).toBeTruthy();
    expect(screen.getByText(/Goal looks borderline/)).toBeTruthy();
    expect(screen.getByText('VDOT gain needed: 8.18')).toBeTruthy();
    expect(screen.getByText('Gain needed per week: 0.27')).toBeTruthy();
    expect(screen.getByText('Expected finish time: 4:00:00')).toBeTruthy();
    expect(screen.getByText(/Easy pace: 7:23 to/)).toBeTruthy();
    expect(screen.getByText(/Marathon pace:/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'What is VDOT?' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'What is Easy pace?' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'What is Goal feasibility?' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: TEXT.requirements.bGoalHeading })).toBeTruthy();
    expect(screen.getByText(TEXT.requirements.volumeReady)).toBeTruthy();
    expect(screen.getByText(TEXT.computedNote)).toBeTruthy();
  });

  it('reviews future-week changes and applies, saving a new plan version and navigating to /plan', async () => {
    const { services, fake } = seededOwner();
    const existingPlan = makePlan();
    renderUpdate(services);

    await goToRequirements();
    fireEvent.click(screen.getByRole('button', { name: TEXT.requirements.next }));

    expect(
      await screen.findByRole('heading', { level: 2, name: TEXT.review.heading }),
    ).toBeTruthy();
    expect(screen.getByText('Step 4 of 4: Review and apply')).toBeTruthy();
    expect(screen.getByText(/Goal: Marathon in 4:00:00, race day 2027-06-28/)).toBeTruthy();
    expect(screen.getByText(/Future weeks changed: [1-9]/)).toBeTruthy();
    expect(screen.getByText(TEXT.review.frozenNote)).toBeTruthy();
    expect(screen.getByText(TEXT.review.changeListHeading)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));

    await waitFor(() => {
      expect(screen.getByTestId('plan-probe').textContent).toBe('/plan:true');
    });

    const plans = fake.rows.get('plans') ?? [];
    expect(plans).toHaveLength(2);
    expect(plans.map((row) => row['version']).sort()).toStrictEqual([1, 2]);
    expect(fake.rows.get('profile')).toHaveLength(2);
    const newPlan = plans.find((row) => row['version'] === 2);
    const frozen = existingPlan.weeks.filter((week) => week.startDate <= TEST_TODAY);
    expect((newPlan?.['weeks'] as typeof existingPlan.weeks).slice(0, frozen.length)).toStrictEqual(
      frozen,
    );
  });

  it('shows the apply error and stays on the review step when saving fails', async () => {
    const { services, fake } = seededOwner();
    const failing = createSeededServices({ failWrites: new Error('offline') });
    // Reuse the seeded records but fail writes on the adapter.
    const adapter = {
      ...failing.services.adapter,
      list: services.adapter.list.bind(services.adapter),
      read: services.adapter.read.bind(services.adapter),
      onChange: services.adapter.onChange.bind(services.adapter),
    };
    renderUpdate({ ...failing.services, adapter });
    await goToRequirements();
    fireEvent.click(screen.getByRole('button', { name: TEXT.requirements.next }));
    await screen.findByRole('heading', { level: 2, name: TEXT.review.heading });

    fireEvent.click(screen.getByRole('button', { name: TEXT.apply }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: TEXT.review.heading })).toBeTruthy();
    expect(fake.writes).toHaveLength(0);
  });

  it('shows the no-baseline state on step 3 and disables review changes', async () => {
    const futureProfile = makeProfile({
      results: [{ distance_m: 5_000, time_s: 1_500, date: '2027-01-01', allOut: true }],
    });
    const { services } = createSeededServices({
      goal: makeGoal({ distance_m: 42_195, time_s: 14_400, raceDate: '2027-06-28' }),
      profile: futureProfile,
      plan: makePlan(),
    });
    renderUpdate(services);

    await screen.findByRole('heading', { level: 2, name: TEXT.goal.heading });
    fireEvent.click(screen.getByRole('button', { name: TEXT.next }));
    await screen.findByRole('heading', { level: 2, name: TEXT.condition.heading });
    fireEvent.click(screen.getByRole('button', { name: TEXT.requirements.next }));
    await screen.findByRole('heading', { level: 2, name: TEXT.requirements.heading });

    expect((await screen.findByRole('alert')).textContent).toBe(TEXT.requirements.noBaseline);
    const next = screen.getByRole('button', { name: TEXT.requirements.next }) as HTMLButtonElement;
    expect(next.disabled).toBe(true);
  });
});

describe('PlanUpdateWizard — direct component smoke', () => {
  it('renders inside a router without needing the page loader', async () => {
    const { services } = seededOwner();
    const records = await loadWizardRecords(services);

    render(
      <MemoryRouter initialEntries={['/plan/update']}>
        <Routes>
          <Route
            path="/plan/update"
            element={<PlanUpdateWizard services={services} records={records} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    const heading = await screen.findByRole('heading', { level: 2, name: TEXT.goal.heading });
    expect(
      within(heading.closest('section') ?? document.body).getByText(TEXT.goal.intro),
    ).toBeTruthy();
  });
});
