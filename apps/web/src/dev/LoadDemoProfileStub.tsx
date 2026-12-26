import type { ReactElement } from 'react';
import { useState } from 'react';

/**
 * Dev-only DR-01 placeholder: writes a single marker and shows an honest
 * placeholder message. It loads or generates no real training data.
 */
export default function LoadDemoProfileStub(): ReactElement {
  const [loaded, setLoaded] = useState(false);

  function handleClick(): void {
    try {
      localStorage.setItem('coach.dev.demoProfileStub', '1');
      setLoaded(true);
    } catch {
      // Storage can be unavailable (quota or privacy mode). Never crash the
      // page and never surface raw error text.
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 text-sm font-medium"
      >
        Load demo profile
      </button>
      {loaded ? (
        <p role="status" className="text-sm text-[var(--muted-foreground)]">
          Demo profile stub loaded. Placeholder only, no training data.
        </p>
      ) : null}
    </div>
  );
}
