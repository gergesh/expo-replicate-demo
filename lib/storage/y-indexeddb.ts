/**
 * Drop-in replacement for y-indexeddb using MMKV
 * Provides Yjs document persistence without IndexedDB
 */
import { createMMKV, type MMKV } from "react-native-mmkv";
import * as Y from "yjs";
import { Observable } from "lib0/observable";

// Cache for MMKV instances to avoid creating duplicates
const mmkvInstances = new Map<string, MMKV>();
function getMMKVInstance(name: string): MMKV {
  let instance = mmkvInstances.get(name);
  if (!instance) {
    instance = createMMKV({ id: `y-indexeddb-${name}` });
    mmkvInstances.set(name, instance);
  }
  return instance;
}

export const PREFERRED_TRIM_SIZE = 500;

// Helper to convert Uint8Array to base64 and back
function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Fetch and apply all stored updates to the document
 */
export const fetchUpdates = (
  persistence: IndexeddbPersistence,
  beforeApplyUpdatesCallback: () => void = () => {},
  afterApplyUpdatesCallback: () => void = () => {}
): Promise<void> => {
  return new Promise((resolve) => {
    if (persistence._destroyed) {
      resolve();
      return;
    }

    const storage = persistence._storage;
    const updatesJson = storage.getString("updates");
    const updates: string[] = updatesJson ? JSON.parse(updatesJson) : [];
    console.log(`[y-indexeddb] fetchUpdates for "${persistence.name}": ${updates.length} updates found`);

    beforeApplyUpdatesCallback();

    Y.transact(
      persistence.doc,
      () => {
        for (const updateBase64 of updates) {
          const update = base64ToUint8Array(updateBase64);
          Y.applyUpdate(persistence.doc, update);
        }
      },
      persistence,
      false
    );

    afterApplyUpdatesCallback();

    persistence._dbref = updates.length;
    persistence._dbsize = updates.length;

    resolve();
  });
};

/**
 * Store the current document state, optionally compacting updates
 */
export const storeState = (
  persistence: IndexeddbPersistence,
  forceStore = true
): Promise<void> => {
  return fetchUpdates(persistence).then(() => {
    if (forceStore || persistence._dbsize >= PREFERRED_TRIM_SIZE) {
      // Compact: replace all updates with a single state snapshot
      const stateUpdate = Y.encodeStateAsUpdate(persistence.doc);
      const updates = [uint8ArrayToBase64(stateUpdate)];
      persistence._storage.set("updates", JSON.stringify(updates));
      persistence._dbsize = 1;
      persistence._dbref = 1;
    }
  });
};

/**
 * Clear a document's persisted data
 */
export const clearDocument = (name: string): Promise<void> => {
  const storage = getMMKVInstance(name);
  storage.clearAll();
  return Promise.resolve();
};

/**
 * MMKV-backed persistence for Yjs documents
 * Drop-in replacement for y-indexeddb's IndexeddbPersistence
 */
export class IndexeddbPersistence extends Observable<string> {
  doc: Y.Doc;
  name: string;
  _dbref: number = 0;
  _dbsize: number = 0;
  _destroyed: boolean = false;
  _storage: MMKV;
  synced: boolean = false;
  whenSynced: Promise<IndexeddbPersistence>;

  private _storeTimeout: number = 1000;
  private _storeTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private _storeUpdate: (update: Uint8Array, origin: any) => void;

  constructor(name: string, doc: Y.Doc) {
    super();
    this.doc = doc;
    this.name = name;
    this._storage = getMMKVInstance(name);

    // Create whenSynced promise
    this.whenSynced = new Promise((resolve) => {
      this.on("synced", () => resolve(this));
    });

    // Initial sync - only store state if we have no existing updates
    const beforeApplyUpdatesCallback = () => {
      // Only store initial state if this is the first time (no existing updates)
      const existingUpdates = this._storage.getString("updates");
      if (!existingUpdates || existingUpdates === "[]") {
        const stateUpdate = Y.encodeStateAsUpdate(doc);
        this._addUpdate(stateUpdate);
      }
    };

    const afterApplyUpdatesCallback = () => {
      if (this._destroyed || this.synced) return; // Prevent double-firing
      this.synced = true;
      this.emit("synced", [this]);
    };

    // Fetch existing updates async
    setTimeout(() => {
      fetchUpdates(this, beforeApplyUpdatesCallback, afterApplyUpdatesCallback);
    }, 0);

    // Listen for document updates
    this._storeUpdate = (update: Uint8Array, origin: any) => {
      if (origin !== this) {
        this._addUpdate(update);

        if (++this._dbsize >= PREFERRED_TRIM_SIZE) {
          // Debounce compaction
          if (this._storeTimeoutId !== null) {
            clearTimeout(this._storeTimeoutId);
          }
          this._storeTimeoutId = setTimeout(() => {
            storeState(this, false);
            this._storeTimeoutId = null;
          }, this._storeTimeout);
        }
      }
    };

    doc.on("update", this._storeUpdate);
    this.destroy = this.destroy.bind(this);
    doc.on("destroy", this.destroy);
  }

  private _addUpdate(update: Uint8Array): void {
    const updatesJson = this._storage.getString("updates");
    const updates: string[] = updatesJson ? JSON.parse(updatesJson) : [];
    updates.push(uint8ArrayToBase64(update));
    this._storage.set("updates", JSON.stringify(updates));
    this._dbref = updates.length;
    this._dbsize = updates.length;
    console.log(`[y-indexeddb] _addUpdate for "${this.name}": now ${updates.length} updates stored`);
  }

  destroy(): Promise<void> {
    if (this._storeTimeoutId) {
      clearTimeout(this._storeTimeoutId);
    }
    this.doc.off("update", this._storeUpdate);
    this.doc.off("destroy", this.destroy);
    this._destroyed = true;
    return Promise.resolve();
  }

  /**
   * Destroys this instance and removes all data.
   */
  clearData(): Promise<void> {
    return this.destroy().then(() => {
      this._storage.clearAll();
    });
  }

  /**
   * Get a custom value by key
   */
  get(key: string | number | ArrayBuffer | Date): Promise<any> {
    const stringKey = `custom:${String(key)}`;
    const value = this._storage.getString(stringKey);
    if (value === undefined) return Promise.resolve(undefined);
    try {
      return Promise.resolve(JSON.parse(value));
    } catch {
      return Promise.resolve(value);
    }
  }

  /**
   * Set a custom value
   */
  set(
    key: string | number | ArrayBuffer | Date,
    value: string | number | ArrayBuffer | Date
  ): Promise<any> {
    const stringKey = `custom:${String(key)}`;
    this._storage.set(stringKey, JSON.stringify(value));
    return Promise.resolve(value);
  }

  /**
   * Delete a custom value
   */
  del(key: string | number | ArrayBuffer | Date): Promise<void> {
    const stringKey = `custom:${String(key)}`;
    this._storage.delete(stringKey);
    return Promise.resolve();
  }
}
