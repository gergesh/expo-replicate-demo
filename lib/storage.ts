/**
 * AsyncStorage-based StorageAdapter for React Native.
 *
 * Works with Expo Go (no native modules required).
 *
 * Used by both:
 * - genericPersistence() for Y.Doc storage
 * - TanStack offline-transactions for transaction queue
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { StorageAdapter } from "@trestleinc/replicate/client";

const PREFIX = "@replicate:";

export const asyncStorageAdapter: StorageAdapter = {
  get: async (key: string): Promise<string | null> => {
    return AsyncStorage.getItem(PREFIX + key);
  },

  set: async (key: string, value: string): Promise<void> => {
    await AsyncStorage.setItem(PREFIX + key, value);
  },

  delete: async (key: string): Promise<void> => {
    await AsyncStorage.removeItem(PREFIX + key);
  },

  keys: async (): Promise<string[]> => {
    const allKeys = await AsyncStorage.getAllKeys();
    return allKeys
      .filter((k) => k.startsWith(PREFIX))
      .map((k) => k.slice(PREFIX.length));
  },

  clear: async (): Promise<void> => {
    const keys = await AsyncStorage.getAllKeys();
    const prefixedKeys = keys.filter((k) => k.startsWith(PREFIX));
    await AsyncStorage.multiRemove(prefixedKeys);
  },
};
