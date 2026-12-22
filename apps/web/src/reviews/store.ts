import type { Activity, NextDayFollowUp, Plan, RunReview, StrengthReview } from '@coach/shared';
import type { StorageAdapter } from '@coach/storage';

import { parseReviewDraft, type ReviewDraft } from './draft';

/**
 * The review store: the one seam between the review UI and the local database (REQ-F01-2, DR-86).
 *
 * It is a thin, dependency-injected wrapper over the Phase 5 `StorageAdapter`, exactly like the
 * import `ActivityStore`: every method is **one** adapter call on the matching collection, and an
 * adapter rejection propagates unchanged — nothing is swallowed, retried or logged, so the caller
 * always sees the real storage error.
 *
 * The plan and the activities are read-only here (the review forms match them, never write them).
 * Draft rows are validated on read with the web-local strict schema, so a malformed draft fails
 * closed (it is dropped) instead of reaching a form.
 */
export interface ReviewStore {
  listRunReviews(): Promise<RunReview[]>;
  saveRunReview(review: RunReview): Promise<void>;
  listStrengthReviews(): Promise<StrengthReview[]>;
  saveStrengthReview(review: StrengthReview): Promise<void>;
  listFollowUps(): Promise<NextDayFollowUp[]>;
  saveFollowUp(followUp: NextDayFollowUp): Promise<void>;
  listDrafts(): Promise<ReviewDraft[]>;
  saveDraft(draft: ReviewDraft): Promise<void>;
  deleteDraft(id: string): Promise<void>;
  listPlans(): Promise<Plan[]>;
  listActivities(): Promise<Activity[]>;
}

/** Build the review store over any `StorageAdapter` (the browser one or a test double). */
export function createReviewStore(adapter: StorageAdapter): ReviewStore {
  return {
    async listRunReviews(): Promise<RunReview[]> {
      // The adapter returns `SyncableRecord[]`; the collection only ever holds `RunReview` rows.
      return (await adapter.list('runReviews')) as RunReview[];
    },

    async saveRunReview(review: RunReview): Promise<void> {
      // Exactly one write per review; the adapter upserts by `id`.
      await adapter.write('runReviews', review);
    },

    async listStrengthReviews(): Promise<StrengthReview[]> {
      return (await adapter.list('strengthReviews')) as StrengthReview[];
    },

    async saveStrengthReview(review: StrengthReview): Promise<void> {
      await adapter.write('strengthReviews', review);
    },

    async listFollowUps(): Promise<NextDayFollowUp[]> {
      return (await adapter.list('followUps')) as NextDayFollowUp[];
    },

    async saveFollowUp(followUp: NextDayFollowUp): Promise<void> {
      await adapter.write('followUps', followUp);
    },

    async listDrafts(): Promise<ReviewDraft[]> {
      const rows = await adapter.list('drafts');
      const drafts: ReviewDraft[] = [];

      for (const row of rows) {
        const draft = parseReviewDraft(row);

        if (draft !== null) {
          drafts.push(draft);
        }
      }

      return drafts;
    },

    async saveDraft(draft: ReviewDraft): Promise<void> {
      // One row per `targetKey` is the caller's job (it scans `listDrafts` first, see
      // `findReviewDraft`); the store never issues a second call to tidy up.
      await adapter.write('drafts', draft);
    },

    async deleteDraft(id: string): Promise<void> {
      // The adapter soft-deletes (`deletedAt`), which takes the draft out of every later scan.
      await adapter.delete('drafts', id);
    },

    async listPlans(): Promise<Plan[]> {
      // Read-only: session status is derived on read and never stored (DR-75 item 4).
      return (await adapter.list('plans')) as Plan[];
    },

    async listActivities(): Promise<Activity[]> {
      return (await adapter.list('activities')) as Activity[];
    },
  };
}
