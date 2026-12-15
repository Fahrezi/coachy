import type { ReactElement } from 'react';

export default function NotFoundPage(): ReactElement {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">Not found</h1>
      <p className="text-base text-slate-700">
        This page does not exist. Use the navigation to open Home, Plan, Reviews, or Settings. More
        screens arrive in a later phase.
      </p>
    </section>
  );
}
