import type { ReactElement } from 'react';

export default function ReviewsPage(): ReactElement {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold">Reviews</h1>
      <p className="text-base text-slate-700">
        Run and strength reviews arrive in a later phase. No review is recorded yet.
      </p>
    </section>
  );
}
