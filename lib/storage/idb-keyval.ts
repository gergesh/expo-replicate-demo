/**
 * Drop-in replacement for idb-keyval using MMKV
 * This avoids the need for IndexedDB polyfills on React Native
 */
import { createMMKV, type MMKV } from "react-native-mmkv";

// Lazy initialization to avoid issues with module load order
let _storage: MMKV | null = null;
function getStorage(): MMKV {
  if (!_storage) {
    _storage = createMMKV({ id: "idb-keyval-store" });
  }
  return _storage;
}

// Helper to serialize values (MMKV only stores strings, numbers, booleans, and Uint8Array)
function serialize(value: any): string {
  return JSON.stringify(value);
}

function deserialize<T>(value: string | undefined): T | undefined {
  if (value === undefined) return undefined;
  try {
    return JSON.parse(value) as T;
  } catch {
    return undefined;
  }
}

/**
 * Get a value by its key.
 */
export function get<T = any>(key: IDBValidKey): Promise<T | undefined> {
  try {
    const stringKey = String(key);
    const storage = getStorage();
    const value = storage.getString(stringKey);
    const result = deserialize<T>(value);
    return Promise.resolve(result);
  } catch (error) {
    console.error(`[idb-keyval-mmkv] get() error:`, error);
    return Promise.reject(error);
  }
}

/**
 * Set a value with a key.
 */
export function set(key: IDBValidKey, value: any): Promise<void> {
  const stringKey = String(key);
  getStorage().set(stringKey, serialize(value));
  return Promise.resolve();
}

/**
 * Delete a particular key from the store.
 */
export function del(key: IDBValidKey): Promise<void> {
  const stringKey = String(key);
  getStorage().delete(stringKey);
  return Promise.resolve();
}

/**
 * Clear all values in the store.
 */
export function clear(): Promise<void> {
  getStorage().clearAll();
  return Promise.resolve();
}

/**
 * Get multiple values by their keys
 */
export function getMany<T = any>(keys: IDBValidKey[]): Promise<(T | undefined)[]> {
  return Promise.all(keys.map((key) => get<T>(key)));
}

/**
 * Set multiple values at once.
 */
export function setMany(entries: [IDBValidKey, any][]): Promise<void> {
  const storage = getStorage();
  for (const [key, value] of entries) {
    const stringKey = String(key);
    storage.set(stringKey, serialize(value));
  }
  return Promise.resolve();
}

/**
 * Delete multiple keys at once.
 */
export function delMany(keys: IDBValidKey[]): Promise<void> {
  const storage = getStorage();
  for (const key of keys) {
    storage.delete(String(key));
  }
  return Promise.resolve();
}

/**
 * Update a value atomically.
 */
export function update<T = any>(
  key: IDBValidKey,
  updater: (oldValue: T | undefined) => T
): Promise<void> {
  const storage = getStorage();
  const stringKey = String(key);
  const oldValue = deserialize<T>(storage.getString(stringKey));
  const newValue = updater(oldValue);
  storage.set(stringKey, serialize(newValue));
  return Promise.resolve();
}

/**
 * Get all keys in the store.
 */
export function keys(): Promise<IDBValidKey[]> {
  return Promise.resolve(getStorage().getAllKeys());
}

/**
 * Get all values in the store.
 */
export function values<T = any>(): Promise<T[]> {
  const storage = getStorage();
  const allKeys = storage.getAllKeys();
  const result: T[] = [];
  for (const key of allKeys) {
    const value = deserialize<T>(storage.getString(key));
    if (value !== undefined) {
      result.push(value);
    }
  }
  return Promise.resolve(result);
}

/**
 * Get all entries in the store.
 */
export function entries<T = any>(): Promise<[IDBValidKey, T][]> {
  const storage = getStorage();
  const allKeys = storage.getAllKeys();
  const result: [IDBValidKey, T][] = [];
  for (const key of allKeys) {
    const value = deserialize<T>(storage.getString(key));
    if (value !== undefined) {
      result.push([key, value]);
    }
  }
  return Promise.resolve(result);
}

/**
 * Create a custom store (for API compatibility)
 * In the MMKV implementation, we use namespaced keys instead
 */
export function createStore(
  dbName: string,
  storeName: string
): <T>(
  txMode: IDBTransactionMode,
  callback: (store: any) => T | PromiseLike<T>
) => Promise<T> {
  // Lazy initialization of namespaced MMKV instance
  let customStorage: MMKV | null = null;
  const getCustomStorage = () => {
    if (!customStorage) {
      customStorage = createMMKV({ id: `${dbName}-${storeName}` });
    }
    return customStorage;
  };

  // Return a function that mimics the store access pattern
  return <T>(
    _txMode: IDBTransactionMode,
    callback: (store: any) => T | PromiseLike<T>
  ): Promise<T> => {
    const storage = getCustomStorage();
    // Create a mock store object with IDB-like methods
    const mockStore = {
      get: (key: IDBValidKey) => {
        const value = storage.getString(String(key));
        return {
          result: deserialize(value),
          onsuccess: null as ((event: any) => void) | null,
        };
      },
      put: (value: any, key: IDBValidKey) => {
        storage.set(String(key), serialize(value));
      },
      delete: (key: IDBValidKey) => {
        storage.delete(String(key));
      },
      clear: () => {
        storage.clearAll();
      },
      transaction: {
        oncomplete: null as (() => void) | null,
        onerror: null as ((error: any) => void) | null,
      },
    };

    try {
      const result = callback(mockStore);
      return Promise.resolve(result);
    } catch (error) {
      return Promise.reject(error);
    }
  };
}

// Re-export promisifyRequest for API compatibility (not really needed with MMKV)
export function promisifyRequest<T>(request: { result: T }): Promise<T> {
  return Promise.resolve(request.result);
}
