import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';

import { fetchHealth } from '../api/health';
import type { HealthResult } from '../api/health';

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

export default function HomePage(): ReactElement {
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
        Your training overview arrives in a later phase. Nothing is loaded, generated, or stored
        yet.
      </p>
      <div role="status" aria-live="polite" className="text-sm text-slate-700">
        <HealthStatus health={health} />
      </div>
    </section>
  );
}
