import type { ReactElement } from 'react';

export default function HomePage(): ReactElement {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">Home</h1>
      <p className="text-base text-slate-700">
        Your training overview arrives in a later phase. Nothing is loaded, generated, or stored
        yet.
      </p>
    </section>
  );
}
