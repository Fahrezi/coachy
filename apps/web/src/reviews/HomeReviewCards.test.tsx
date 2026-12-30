import type { Plan, PlannedSession, RunReview, StrengthReview } from '@coach/shared';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HomeReviewCards } from './HomeReviewCards';
import { ReviewServicesProvider, type ReviewServices } from './services';
import type { ReviewStore } from './store';
import { REVIEW_UI_EN, formatReviewUi } from './translation';

const cardTitle = (title: string): string => formatReviewUi(REVIEW_UI_EN.homeCard.title, { title });
const badge = (count: number): string =>
  formatReviewUi(REVIEW_UI_EN.homeCard.pendingBadge, { count: String(count) });

const NOW = '2026-12-06T05:00:00.000Z';
const TIME_ZONE = 'Asia/Jakarta';

const SESSION_TODAY = '01J000000000000000000000A1';
const SESSION_YESTERDAY = '01J000000000000000000000A2';
const SESSION_STRENGTH = '01J000000000000000000000A3';

/** 2026-12-06 (a Sunday) so both the today and yesterday sessions fall in the window. */
const PLAN_ID = '01J000000000000000000000P1';

function session(
  id: string,
  date: string,
  title: string,
  overrides: Partial<PlannedSession> = {},
): PlannedSession {
  return {
    id,
    weekNo: 1,
    day: 'sun',
    date,
    slot: 'quality',
    kind: 'interval',
    title,
    plannedDistanceM: 8_000,
    targets: [],
    strengthTemplate: null,
    templateSessionId: null,
    ...overrides,
  };
}

const PLAN: Plan = {
  id: PLAN_ID,
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  templateId: 'template',
  version: 1,
  inputHash: 'hash',
  weeks: [
    {
      weekNo: 1,
      phase: 'build',
      startDate: '2026-11-30',
      plannedKm: 20,
      isRecovery: false,
      sessions: [
        session(SESSION_TODAY, '2026-12-06', 'Intervals'),
        session(SESSION_YESTERDAY, '2026-12-05', 'Easy 8 km', { slot: 'long', kind: 'easy' }),
        session(SESSION_STRENGTH, '2026-12-06', 'Strength A', {
          slot: 'strength',
          kind: 'strength',
          strengthTemplate: 'A',
        }),
      ],
    },
  ],
};

interface FakePlan {
  plans?: Plan[];
  runReviews?: RunReview[];
  strengthReviews?: StrengthReview[];
  failure?: Error;
}

function services(fake: FakePlan = {}): ReviewServices {
  const { plans = [PLAN], runReviews = [], strengthReviews = [], failure } = fake;

  async function resolve<T>(value: T): Promise<T> {
    if (failure !== undefined) {
      throw failure;
    }

    return value;
  }

  const store: ReviewStore = {
    listRunReviews: () => resolve(runReviews),
    saveRunReview: async () => undefined,
    listStrengthReviews: () => resolve(strengthReviews),
    saveStrengthReview: async () => undefined,
    listFollowUps: async () => [],
    saveFollowUp: async () => undefined,
    listDrafts: async () => [],
    saveDraft: async () => undefined,
    deleteDraft: async () => undefined,
    listPlans: () => resolve(plans),
    listActivities: async () => [],
  };

  return { store, now: () => NOW, timeZone: TIME_ZONE };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('HomeReviewCards — pending cards and badge (REQ-F01-6)', () => {
  it('AC-F01-6: renders Review: <title>, the badge count and the run link', async () => {
    const { container } = render(
      <HomeReviewCards
        services={services({
          plans: [
            {
              ...PLAN,
              weeks: [
                {
                  ...PLAN.weeks[0]!,
                  sessions: [session(SESSION_TODAY, '2026-12-06', 'Intervals')],
                },
              ],
            },
          ],
        })}
      />,
    );

    expect(await screen.findByText(cardTitle('Intervals'))).toBeTruthy();
    expect(screen.getByText(badge(1))).toBeTruthy();

    const link = container.querySelector('a');
    expect(link?.getAttribute('href')).toBe(`/reviews?review=${SESSION_TODAY}`);
    expect(link?.textContent).toContain(cardTitle('Intervals'));
  });

  it('AC-F01-6: a strength session links into ?strength=<id>', async () => {
    const { container } = render(<HomeReviewCards services={services()} />);

    await waitFor(() => {
      expect(container.querySelectorAll('a')).toHaveLength(3);
    });

    const hrefs = [...container.querySelectorAll('a')].map((link) => link.getAttribute('href'));
    expect(hrefs).toContain(`/reviews?strength=${SESSION_STRENGTH}`);
    expect(hrefs).toContain(`/reviews?review=${SESSION_TODAY}`);
  });

  it('AC-F01-6: labels yesterday late with a text label, never colour alone', async () => {
    render(<HomeReviewCards services={services()} />);

    await screen.findByText(cardTitle('Easy 8 km'));

    const lateLabels = screen.getAllByText(REVIEW_UI_EN.homeCard.late);
    expect(lateLabels).toHaveLength(1);
    const lateLabel = lateLabels[0];
    expect(lateLabel?.tagName).toBe('SPAN');
    // A word, not a colour: the element carries no tone/colour class of its own.
    expect(lateLabel?.className).not.toMatch(/text-(?:red|green|amber|yellow)/);
  });

  it('AC-F01-6: orders newest first and counts every pending session', async () => {
    const { container } = render(<HomeReviewCards services={services()} />);

    await waitFor(() => {
      expect(screen.getByText(badge(3))).toBeTruthy();
    });

    const titles = [...container.querySelectorAll('a')].map((link) => link.textContent ?? '');
    // All three share the same due instant except yesterday, which sorts last.
    expect(titles[titles.length - 1]).toContain('Easy 8 km');
  });

  it('AC-F01-6: renders the honest empty line and no link when nothing is pending', async () => {
    const { container } = render(<HomeReviewCards services={services({ plans: [] })} />);

    expect(await screen.findByText(REVIEW_UI_EN.homeCard.empty)).toBeTruthy();
    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(screen.queryByText(badge(0))).toBeNull();
  });

  it('AC-F01-6: says so honestly when the store cannot be read, without the error or a log', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { container } = render(
      <HomeReviewCards services={services({ failure: new Error('storage offline') })} />,
    );

    await waitFor(() => {
      expect(container.textContent).toBe(REVIEW_UI_EN.homeCard.unavailable);
    });

    expect(container.textContent).not.toContain('storage offline');
    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(consoleError).not.toHaveBeenCalledWith(expect.stringContaining('storage offline'));
    expect(consoleWarn).not.toHaveBeenCalled();
  });

  it('AC-F01-6: every tap target is at least 44 px and no card fixes a width', async () => {
    const { container } = render(<HomeReviewCards services={services()} />);

    await waitFor(() => {
      expect(container.querySelectorAll('a')).toHaveLength(3);
    });

    for (const link of container.querySelectorAll('a')) {
      expect(link.className).toMatch(/min-h-11|min-h-\[44px\]|min-h-\[2\.75rem\]/);
      for (const element of [link, ...link.querySelectorAll('*')]) {
        const className = element.getAttribute('class') ?? '';
        expect(className).not.toMatch(/\b(?:min-|max-)?w-\[/);
        expect(element.getAttribute('style')).toBeNull();
      }
    }
  });

  it('AC-F01-7: the rendered copy comes from REVIEW_UI_EN and no enum label is repeated', async () => {
    render(<HomeReviewCards services={services()} />);

    await screen.findByText(badge(3));
    expect(screen.getByText(REVIEW_UI_EN.homeCard.late)).toBeTruthy();
    // No option label from the shared translation table leaks into the card chrome.
    for (const label of ['Very strong', 'No pain', 'As planned', 'Very hard']) {
      expect(screen.queryByText(label)).toBeNull();
    }
  });
});

describe('HomeReviewCards — next-morning follow-up mount (REQ-F04-4)', () => {
  it('AC-F04-4: mounts the follow-up card below the pending card when a review is due', async () => {
    const followedUp: StrengthReview = {
      id: '01J000000000000000000000R1',
      schemaVersion: 1,
      createdAt: '2026-12-05T05:00:00.000Z',
      updatedAt: '2026-12-05T05:00:00.000Z',
      deletedAt: null,
      plannedSessionId: '01J000000000000000000000S9',
      date: '2026-12-05',
      template: 'A',
      exercises: [],
      strengthFeel: 3,
      rpe: 6,
      challenges: [],
      painLabel: 'none',
      pain: [],
      painLevel: 'none',
      reviewedAt: '2026-12-05T05:00:00.000Z',
      lateByHours: 0,
    };
    const { container } = render(
      <HomeReviewCards services={services({ strengthReviews: [followedUp] })} />,
    );

    expect(await screen.findByText(REVIEW_UI_EN.followUp.question)).toBeTruthy();
    expect(container.textContent).toContain(cardTitle('Intervals'));

    const text = container.textContent ?? '';

    expect(text.indexOf(REVIEW_UI_EN.followUp.question)).toBeGreaterThan(
      text.indexOf(cardTitle('Intervals')),
    );
  });
});

describe('HomeReviewCards — security and offline structure', () => {
  it.each([
    ['<script>alert(1)</script>', 'script'],
    ['<img src=x onerror=alert(1)>', 'img'],
    ['<b>bold</b>', 'b'],
  ])('AC-F01-8: renders the session title %s as text, never as markup', async (title, tag) => {
    const plan: Plan = {
      ...PLAN,
      weeks: [
        {
          ...PLAN.weeks[0]!,
          sessions: [session(SESSION_TODAY, '2026-12-06', title)],
        },
      ],
    };
    const { container } = render(<HomeReviewCards services={services({ plans: [plan] })} />);

    await waitFor(() => {
      expect(container.querySelectorAll('a')).toHaveLength(1);
    });

    expect(container.querySelector(tag)).toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
    expect(container.textContent).toContain(title);
  });

  it('strips control characters from a session title', async () => {
    const plan: Plan = {
      ...PLAN,
      weeks: [
        {
          ...PLAN.weeks[0]!,
          sessions: [session(SESSION_TODAY, '2026-12-06', 'Inter\u0000vals\u001b')],
        },
      ],
    };
    render(<HomeReviewCards services={services({ plans: [plan] })} />);

    expect(await screen.findByText(cardTitle('Intervals'))).toBeTruthy();
  });

  it('AC-F01-8: makes no network call and logs nothing while rendering', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );

    const { unmount } = render(<HomeReviewCards services={services()} />);
    await screen.findByText(badge(3));
    unmount();

    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reads the clock from the injected seam, not from the component', async () => {
    const todayOnly: Plan = {
      ...PLAN,
      weeks: [
        {
          ...PLAN.weeks[0]!,
          sessions: [session(SESSION_TODAY, '2026-12-06', 'Intervals')],
        },
      ],
    };
    const afternoon: ReviewServices = {
      ...services({ plans: [todayOnly] }),
      // 13 h past the noon anchor of 2026-12-06 in Asia/Jakarta.
      now: () => '2026-12-06T18:00:00.000Z',
    };

    const { unmount } = render(<HomeReviewCards services={afternoon} />);
    expect(await screen.findByText(REVIEW_UI_EN.homeCard.late)).toBeTruthy();
    unmount();

    const morning: ReviewServices = {
      ...services({ plans: [todayOnly] }),
      now: () => '2026-12-06T02:00:00.000Z',
    };
    render(<HomeReviewCards services={morning} />);

    await screen.findByText(cardTitle('Intervals'));
    // Before the noon anchor of the only pending session, so nothing is late yet.
    expect(screen.queryByText(REVIEW_UI_EN.homeCard.late)).toBeNull();
  });
});

describe('HomeReviewCards — seam resolution (REQ-F01-1, DR-86)', () => {
  it('AC-F01-1: reads the injected services from the provider when no prop is passed', async () => {
    render(
      <ReviewServicesProvider value={services()}>
        <HomeReviewCards />
      </ReviewServicesProvider>,
    );

    expect(await screen.findByText(badge(3))).toBeTruthy();
  });

  it('AC-F01-1: throws when there is neither a prop nor a provider', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<HomeReviewCards />)).toThrow(/ReviewServices/);

    consoleError.mockRestore();
  });
});
