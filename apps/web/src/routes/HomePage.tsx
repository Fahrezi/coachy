import { House } from 'lucide-react';
import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';

import { useOptionalAppServices, type AppServices } from '../app/services';
import { HomeDashboard } from '../dashboard/HomeDashboard';
import { HomeReviewCards } from '../reviews/HomeReviewCards';
import { WeeklyReviewCard } from '../reviews/WeeklyReviewCard';
import { getBrowserReviewServices, type ReviewServices } from '../reviews/services';

export interface HomePageProps {
  /** Injected review services (tests); the browser wiring is the default (DR-86). */
  services?: ReviewServices;
  /**
   * Injected app services for the Home dashboard (tests). The route tree provides them through
   * `AppServicesGate`; a bare mount without either renders only the review card, never a store,
   * an adapter or a clock built in the render body.
   */
  appServices?: AppServices;
}

/**
 * Resolve the review services without constructing a store in a render body (`B-07-07`, DR-90 C):
 * the prop in tests, the lazily built browser wiring in an effect otherwise. `null` means "not
 * wired yet", which renders no review card for one frame.
 */
function useResolvedReviewServices(provided?: ReviewServices): ReviewServices | null {
  const [browser, setBrowser] = useState<ReviewServices | null>(null);

  useEffect(() => {
    if (provided !== undefined) {
      return;
    }

    setBrowser(getBrowserReviewServices());
  }, [provided]);

  return provided ?? browser;
}

/**
 * The Home page (REQ-F03-6): one `h1`, the review-spec §4 pending-review card, the Sunday weekly
 * review card and the dashboard — today's session with its target paces, the last activity, the
 * advice cards and the proposed adjustments with Accept / Reject / Undo and a diff.
 *
 * The page is the composition root (DR-86): it hands the review card its services and the
 * dashboard the app services from the provider (or the injected test prop). No render body builds
 * a database, a store or a clock. The API health probe lives on Settings now.
 */
export default function HomePage({ services, appServices }: HomePageProps = {}): ReactElement {
  const reviewServices = useResolvedReviewServices(services);
  const providedAppServices = useOptionalAppServices();
  const dashboardServices = appServices ?? providedAppServices;

  return (
    <section className="flex flex-col gap-6">
      <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-[var(--tracking-display)] text-[var(--foreground)]">
        <House aria-hidden="true" className="h-6 w-6 text-[var(--primary-strong)]" />
        Home
      </h1>
      {dashboardServices === null ? null : <HomeDashboard services={dashboardServices} />}
      {reviewServices === null ? null : <HomeReviewCards services={reviewServices} />}
      {dashboardServices === null ? null : <WeeklyReviewCard services={dashboardServices} />}
    </section>
  );
}
