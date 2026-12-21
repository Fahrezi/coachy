import { useEffect, useState, type ReactElement } from 'react';

import LoadDemoProfileStub from '../dev/LoadDemoProfileStub';
import { requestPersistentStorage } from '../storage/persist';

/**
 * Fixed warning shown when the browser refuses persistent storage (`DR-67`).
 * Static text only: it carries no user data and needs no interpolation.
 */
const PERSISTENCE_DENIED_MESSAGE =
  'Storage permission was denied. Your data stays on this device, but the browser may clear it.';

export default function SettingsPage(): ReactElement {
  const [persistenceDenied, setPersistenceDenied] = useState(false);

  // Ask once per mount. The helper never throws; only a denial changes state, so
  // the page renders nothing at all for 'granted'/'unavailable' (and under
  // jsdom, where navigator.storage does not exist).
  useEffect(() => {
    let active = true;
    void requestPersistentStorage().then((result) => {
      if (active && result === 'denied') {
        setPersistenceDenied(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <p className="text-base text-slate-700">
        Settings arrive in a later phase. Nothing is loaded or stored yet.
      </p>
      {persistenceDenied ? (
        <p role="status" className="text-base text-amber-700">
          {PERSISTENCE_DENIED_MESSAGE}
        </p>
      ) : null}
      {import.meta.env.DEV ? <LoadDemoProfileStub /> : null}
    </section>
  );
}
