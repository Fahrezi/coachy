import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';

import { fetchHealth } from '../api/health';
import type { HealthResult } from '../api/health';
import { HomeReviewCards } from '../reviews/HomeReviewCards';
import { getBrowserReviewServices, type ReviewServices } from '../reviews/services';

/**
 * Upper bound for the rendered `service` value. The field is untrusted text:
 * control characters are stripped and long values are cut so a malformed
 * response cannot flood the page.
 */
const MAX_SERVICE_LENGTH = 200;

function stripControlCharacters(value: string): string {
  let visible = '';

  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0;
    const isControl = codePoint < 0x20 || (codePoint >= 0x7f && codePoint <= 0x9f);
    if (!isControl) {
      visible += character;
    }
  }

  return visible;
}

function displayService(service: string): string {
  const cleaned = stripControlCharacters(service).trim();

  return cleaned.length > MAX_SERVICE_LENGTH ? `${cleaned.slice(0, MAX_SERVICE_LENGTH)}…` : cleaned;
}

/**
 * Status text for the health probe: pending, ok (with the service name) or
 * error (with one of the four contract reason codes). Every value is rendered
 * as React text.
 */
function HealthStatus({ health }: { health: HealthResult | null }): ReactElement {
  if (health === null) {
    return <span>Checking API…</span>;
  }

  if (health.state === 'error') {
    return <span>API: unreachable ({health.reason})</span>;
  }

  const service = displayService(health.service);

  return (
    <>
      <span>API: ok</span>
      {service === '' ? null : (
        <>
          {' '}
          <span className="font-mono">{service}</span>
        </>
      )}
    </>
  );
}

export interface HomePageProps {
  /** Injected review services (tests); the browser wiring is the default (DR-86). */
  services?: ReviewServices;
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
 * The Home page: one `h1`, the health probe and the review-spec §4 pending-review card.
 *
 * The page is the composition root for the review card (DR-86): it resolves the review services
 * once (injected here, lazily built in the browser in an effect) and hands them down, so the card
 * and this render body never construct a store, a clock or a zone.
 */
export default function HomePage({ services }: HomePageProps = {}): ReactElement {
  const reviewServices = useResolvedReviewServices(services);
  const [health, setHealth] = useState<HealthResult | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    void fetchHealth({ signal: controller.signal }).then(
      (result) => {
        if (mounted) {
          setHealth(result);
        }
      },
      () => {
        if (mounted) {
          setHealth({ state: 'error', reason: 'network' });
        }
      },
    );

    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">Home</h1>
      <p className="text-base text-slate-700">
        Your training overview arrives in a later phase. Reviews you log stay on this device.
      </p>
      <div role="status" aria-live="polite" className="text-sm text-slate-700 dark:text-slate-300">
        <HealthStatus health={health} />
      </div>
      {reviewServices === null ? null : <HomeReviewCards services={reviewServices} />}
    </section>
  );
}
