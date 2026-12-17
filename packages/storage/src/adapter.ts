import type {
  CollectionName,
  ExportBlob,
  ImportResult,
  ListQuery,
  StorageChange,
  SyncableRecord,
} from './types';

/**
 * The storage contract every adapter (Local/Dexie, Drive, FileExport)
 * implements. Exactly the seven operations the build plan fixes; onChange is
 * the only synchronous member and returns an unsubscribe function.
 */
export interface StorageAdapter {
  read(collection: CollectionName, id: string): Promise<SyncableRecord | null>;
  read(collection: CollectionName): Promise<SyncableRecord[]>;
  write(collection: CollectionName, record: SyncableRecord): Promise<void>;
  list(collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]>;
  delete(collection: CollectionName, id: string): Promise<void>;
  export(): Promise<ExportBlob>;
  import(blob: ExportBlob): Promise<ImportResult>;
  onChange(cb: (change: StorageChange) => void): () => void;
}
