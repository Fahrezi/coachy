import type { Transaction } from 'dexie';

/**
 * Version-keyed registry of upgrade functions. A key is the version the
 * migration migrates **to**; `applySchema` chains it onto
 * `db.version(n).stores(...)`.
 *
 * Empty at v1 (there is nothing to upgrade from). F02 adds the `2` entry. This
 * module never runs the registry itself: `applySchema` is the only consumer.
 */
export const STORAGE_MIGRATIONS: Readonly<
  Record<number, (tx: Transaction) => void | Promise<void>>
> = Object.freeze({} as Record<number, (tx: Transaction) => void | Promise<void>>) as Readonly<
  Record<number, (tx: Transaction) => void | Promise<void>>
>;
