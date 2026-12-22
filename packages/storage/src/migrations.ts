import type { Transaction } from 'dexie';

/**
 * Upgrade function for schema version 2: the five review tables
 * (`runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`, `drafts`) are
 * created by the version-2 `.stores(...)` declaration, so no row has to be
 * rewritten. The function is registered anyway (`DR-67`) so the v1 → v2 step
 * runs through a real `.upgrade(...)` call and every future data migration has
 * a tested seam.
 *
 * The whole upgrade runs inside Dexie's upgrade transaction; a no-op needs no
 * table access, so it must not touch `tx`.
 */
function upgradeToV2(tx: Transaction): void {
  void tx;
}

/**
 * Version-keyed registry of upgrade functions. A key is the version the
 * migration migrates **to**; `applySchema` chains it onto
 * `db.version(n).stores(...)`, validates the keys and is the only consumer of
 * this record. Keys are integers `> 1` and `<= STORAGE_SCHEMA_VERSION`.
 */
export const STORAGE_MIGRATIONS: Readonly<
  Record<number, (tx: Transaction) => void | Promise<void>>
> = Object.freeze({
  2: upgradeToV2,
} as Record<number, (tx: Transaction) => void | Promise<void>>) as Readonly<
  Record<number, (tx: Transaction) => void | Promise<void>>
>;
