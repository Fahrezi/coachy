import type { ReactElement } from 'react';

export default function SettingsPage(): ReactElement {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <p className="text-base text-slate-700">
        Settings arrive in a later phase. Nothing is loaded or stored yet.
      </p>
    </section>
  );
}
