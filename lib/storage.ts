/**
 * MMKV-based StorageAdapter for React Native.
 *
 * Used by both:
 * - genericPersistence() for Y.Doc storage
 * - TanStack offline-transactions for transaction queue
 */
import { MMKV } from "react-native-mmkv";
import type { StorageAdapter } from "@trestleinc/replicate/client";

const storage = new MMKV({ id: "replicate" });

export const mmkvStorageAdapter: StorageAdapter = {
  get: async (key: string): Promise<string | null> => {
    return storage.getString(key) ?? null;
  },

  set: async (key: string, value: string): Promise<void> => {
    storage.set(key, value);
  },

  delete: async (key: string): Promise<void> => {
    storage.delete(key);
  },

  keys: async (): Promise<string[]> => {
    return storage.getAllKeys();
  },

  clear: async (): Promise<void> => {
    storage.clearAll();
  },
};
