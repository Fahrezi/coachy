import { useEffect, useState, type ReactElement } from 'react';

import { fetchHealth, type HealthResult } from '../api/health';

/**
 * The same-origin `GET /api/health` probe (Phase 01 F04).
 *
 * Renders one `role="status"` line: pending, ok (with the service name), or error with one of
 * the four contract reason codes. Every value is untrusted text: control characters are
 * stripped, long values are capped and everything is rendered as React text. The request is
 * aborted on unmount; nothing is logged and no data is sent.
 */

/** Upper bound for the rendered `service` value. */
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

/** Status text for the health probe: pending, ok (with the service name) or error. */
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

export function HealthProbe(): ReactElement {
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
    <div
      role="status"
      aria-live="polite"
      className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
    >
      <HealthStatus health={health} />
    </div>
  );
}
