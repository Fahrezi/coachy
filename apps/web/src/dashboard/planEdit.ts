import { createUlid, planSchema, type Plan } from '@coach/shared';

import type { AppServices } from '../app/services';
import { writePlanRecord } from '../onboarding/store';

function newPlanId(nowIso: string): string {
  return createUlid(Date.parse(nowIso), (count) =>
    globalThis.crypto.getRandomValues(new Uint8Array(count)),
  );
}

/** Persist a manually edited plan as a new plan version, keeping the previous row for undo. */
export async function saveEditedPlan(services: AppServices, nextPlan: Plan): Promise<Plan> {
  const nowIso = services.now();
  const record = planSchema.parse({
    ...nextPlan,
    id: newPlanId(nowIso),
    createdAt: nowIso,
    updatedAt: nowIso,
    deletedAt: null,
  });

  return writePlanRecord(services, record);
}

/** A fresh ULID for a manually added planned session, built from the injected clock. */
export function newSessionId(services: AppServices): string {
  return createUlid(Date.parse(services.now()), (count) =>
    globalThis.crypto.getRandomValues(new Uint8Array(count)),
  );
}
