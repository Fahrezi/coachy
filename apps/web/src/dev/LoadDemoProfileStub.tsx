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
        className="min-h-11 rounded border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-100"
      >
        Load demo profile
      </button>
      {loaded ? (
        <p role="status" className="text-sm text-slate-700">
          Demo profile stub loaded — placeholder only, no training data
        </p>
      ) : null}
    </div>
  );
}
