/**
 * MMKV-based storage adapter for @tanstack/offline-transactions
 * Implements the StorageAdapter interface expected by startOfflineExecutor
 */
import { createMMKV, type MMKV } from "react-native-mmkv";
import type { StorageAdapter } from "@trestleinc/replicate/client";

// Lazy initialization to avoid issues with module load order
let _storage: MMKV | null = null;
function getStorage(): MMKV {
  if (!_storage) {
    _storage = createMMKV({ id: "offline-transactions" });
  }
  return _storage;
}

/**
 * MMKV-based storage adapter for offline transactions.
 * Use this when creating collections with convexCollectionOptions on React Native.
 *
 * @example
 * ```typescript
 * import { mmkvStorageAdapter } from '../lib/storage/offline-transactions';
 *
 * const options = convexCollectionOptions<Task>({
 *   convexClient,
 *   api: api.tasks,
 *   collection: 'tasks',
 *   getKey: (task) => task.id,
 *   storage: mmkvStorageAdapter,
 * });
 * ```
 */
export const mmkvStorageAdapter: StorageAdapter = {
  get: (key: string): Promise<string | null> => {
    const value = getStorage().getString(key);
    return Promise.resolve(value ?? null);
  },

  set: (key: string, value: string): Promise<void> => {
    getStorage().set(key, value);
    return Promise.resolve();
  },

  delete: (key: string): Promise<void> => {
    getStorage().delete(key);
    return Promise.resolve();
  },

  keys: (): Promise<Array<string>> => {
    return Promise.resolve(getStorage().getAllKeys());
  },

  clear: (): Promise<void> => {
    getStorage().clearAll();
    return Promise.resolve();
  },
};
