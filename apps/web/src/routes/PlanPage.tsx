import type { ReactElement } from 'react';

export default function PlanPage(): ReactElement {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">Plan</h1>
      <p className="text-base text-slate-700">
        Your training plan arrives in a later phase. No plan is generated yet.
      </p>
    </section>
  );
}
