import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { RULES } from '@coach/coach-engine';

import { loadPlanRows } from '../advice/context';
import { clearAppliedInSession } from '../advice/engine';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { AdviceScreen } from './AdviceScreen';
import { createSeededServices, makeAdvice, makeMatchedActivity, sid } from './fixtures';

const TEXT = UI_TRANSLATION_EN;

afterEach(() => {
  cleanup();
  clearAppliedInSession();
});

function whyOf(ruleId: string): string {
  return RULES.find((rule) => rule.id === ruleId)?.why ?? '';
}

function cardOf(text: string): HTMLElement {
  const node = screen.getByText(text).closest('li');
  if (node === null) {
    throw new Error(`no card for ${text}`);
  }
  return node;
}

describe('AdviceScreen empty states (REQ-F03-7, AC-F03-9)', () => {
  it('explains that onboarding comes first when the engine has no context', async () => {
    const { services } = createSeededServices({
      profile: null,
      goal: null,
      plan: null,
      activities: [],
    });

    render(<AdviceScreen services={services} />);

    expect(await screen.findByText(TEXT.advice.emptyOnboarding)).toBeTruthy();
    expect(screen.getByText(TEXT.advice.adjustmentsEmpty)).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('explains that advice appears after sessions and reviews when there is nothing to say', async () => {
    const { services } = createSeededServices({ activities: [makeMatchedActivity()] });

    render(<AdviceScreen services={services} />);

    expect(await screen.findByText(TEXT.advice.empty)).toBeTruthy();
    expect(screen.getByText(TEXT.advice.adjustmentsEmpty)).toBeTruthy();
  });
});

describe('AdviceScreen rule advice list (REQ-F03-7, AC-F03-7)', () => {
  it('lists every advice record newest first, grouped by date, with severity, rule id, why and links', async () => {
    const { services } = createSeededServices();

    const { container } = render(<AdviceScreen services={services} />);

    expect((await screen.findAllByText('Rule R01')).length).toBeGreaterThanOrEqual(2);

    const text = container.textContent ?? '';
    const order = [
      TEXT.advice.dateGroup.replace('{date}', '2026-12-06'),
      '2026-12-05',
      '2026-12-02',
    ].map((needle) => text.indexOf(needle));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((left, right) => left - right)).toStrictEqual(order);

    // Severity is a word plus an icon, never colour alone.
    expect(screen.getAllByText('Warning').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Info').length).toBeGreaterThanOrEqual(1);

    // The `why` comes from the engine's RULES registry, not from the UI.
    expect(screen.getByText(`Why: ${whyOf('R02')}`)).toBeTruthy();
    expect(screen.getByText(`Why: ${whyOf('R09')}`)).toBeTruthy();

    // Linked session title and activity label when the record names one.
    expect(screen.getByText('Session: Intervals')).toBeTruthy();
    expect(screen.getByText('Activity: 25 km on 2026-12-02')).toBeTruthy();

    expect(
      screen.getByRole('heading', { level: 2, name: TEXT.advice.adjustmentsHeading }),
    ).toBeTruthy();
  });

  it('renders an advice record whose ruleId is missing from the registry without crashing', async () => {
    const { services } = createSeededServices({
      activities: [makeMatchedActivity()],
      advice: [
        makeAdvice({
          id: sid(450),
          ruleId: 'R99',
          severity: 'alert',
          message: 'Advice from a rule this build does not know.',
        }),
      ],
    });

    render(<AdviceScreen services={services} />);

    expect(await screen.findByText('Advice from a rule this build does not know.')).toBeTruthy();
    expect(screen.getByText('Alert')).toBeTruthy();
    expect(screen.getByText('Rule R99')).toBeTruthy();
    expect(screen.queryByText(/^Why:/)).toBeNull();
  });

  it('renders markup in an advice message as literal text', async () => {
    const payload = '<img src=x onerror=alert(1)>';
    const { services } = createSeededServices({
      activities: [makeMatchedActivity()],
      advice: [makeAdvice({ id: sid(451), message: payload })],
    });

    const { container } = render(<AdviceScreen services={services} />);

    expect(await screen.findByText(payload)).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
  });
});

describe('AdviceScreen adjustments (REQ-F03-4..7, AC-F03-7)', () => {
  it('offers Accept and Reject with the diff, then blocks the second Accept with weekly_limit', async () => {
    const { services } = createSeededServices();

    render(<AdviceScreen services={services} />);
    await screen.findByText('Reduce the planned volume by 10%');
    const reduceCard = cardOf('Reduce the planned volume by 10%');
    const repeatCard = cardOf('Repeat week 6');

    expect(within(reduceCard).getByText('Planned km: 20 km → 18 km')).toBeTruthy();
    expect(within(reduceCard).getByRole('button', { name: TEXT.engine.accept })).toBeTruthy();
    expect(within(reduceCard).getByRole('button', { name: TEXT.engine.reject })).toBeTruthy();

    fireEvent.click(within(reduceCard).getByRole('button', { name: TEXT.engine.accept }));

    await waitFor(() => {
      expect(within(reduceCard).getByText(TEXT.engine.acceptedNotice)).toBeTruthy();
    });
    expect((await loadPlanRows(services)).map((plan) => plan.version)).toStrictEqual([2, 1]);

    // A second change in the same 7 days is blocked by the engine's weekly limit.
    await waitFor(() => {
      expect(within(repeatCard).getByText('weekly_limit')).toBeTruthy();
    });
    const blocked = within(repeatCard).getByRole('button', {
      name: TEXT.engine.accept,
    }) as HTMLButtonElement;
    expect(blocked.disabled).toBe(true);
    expect(within(repeatCard).getByText(TEXT.engine.acceptBlocked)).toBeTruthy();
  });

  it('offers Undo for the most recent accepted adjustment and shows the restored diff', async () => {
    const { services } = createSeededServices();

    render(<AdviceScreen services={services} />);
    await screen.findByText('Reduce the planned volume by 10%');
    const reduceCard = cardOf('Reduce the planned volume by 10%');

    fireEvent.click(within(reduceCard).getByRole('button', { name: TEXT.engine.accept }));
    await waitFor(() => {
      expect(within(reduceCard).getByRole('button', { name: TEXT.engine.undo })).toBeTruthy();
    });

    fireEvent.click(within(reduceCard).getByRole('button', { name: TEXT.engine.undo }));

    await waitFor(() => {
      expect(within(reduceCard).getByText(TEXT.engine.undoneNotice)).toBeTruthy();
    });
    expect(within(reduceCard).getByText('Planned km: 18 km → 20 km')).toBeTruthy();
    const plans = await loadPlanRows(services);
    expect(plans.map((plan) => plan.version)).toStrictEqual([3, 2, 1]);
    expect(plans[0]?.weeks).toStrictEqual(plans[2]?.weeks);
  });

  it('rejects an adjustment from the Advice tab without touching the plan', async () => {
    const { services, fake } = createSeededServices();

    render(<AdviceScreen services={services} />);
    await screen.findByText('Reduce the planned volume by 10%');
    const reduceCard = cardOf('Reduce the planned volume by 10%');
    const planWrites = fake.writes.filter((entry) => entry.collection === 'plans').length;

    fireEvent.click(within(reduceCard).getByRole('button', { name: TEXT.engine.reject }));

    await waitFor(() => {
      expect(within(reduceCard).getByText(TEXT.engine.rejectedNotice)).toBeTruthy();
    });
    expect(fake.writes.filter((entry) => entry.collection === 'plans').length).toBe(planWrites);
    await waitFor(() => {
      expect(within(reduceCard).getByText(TEXT.engine.statuses.rejected)).toBeTruthy();
    });
  });
});
