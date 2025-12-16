# React Native Support Plan for @trestleinc/replicate

## Problem Analysis

### What Works (No Changes Needed)

**TanStack's `@tanstack/offline-transactions`** works on React Native because:
- Only uses browser globals (`indexedDB`, `localStorage`), not npm packages
- Has runtime checks: `typeof indexedDB === 'undefined'`
- Falls back gracefully to "online-only" mode if storage unavailable
- Accepts custom `StorageAdapter` which bypasses browser storage entirely

### What's Broken

**Replicate's persistence layer** breaks metro bundling because it imports npm packages:

```typescript
// These imports break React Native bundling
import { IndexeddbPersistence } from 'y-indexeddb';  // Complex dep tree
import { BrowserLevel } from 'browser-level';        // IndexedDB wrapper
import { SqlJsDatabase } from 'sql.js';              // WASM binary
```

These aren't just globals - they're packages with native dependencies, WASM binaries, and complex build requirements that metro can't handle.

---

## Solution

### Part 1: Refactor Replicate Persistence (Library Change)

**Current `persistence/index.ts`** - exports everything, pulling in browser deps:
```typescript
export { indexeddbPersistence } from './indexeddb.js';  // ❌ imports y-indexeddb
export { sqlitePersistence } from './sqlite.js';        // ❌ imports sql.js
export { memoryPersistence } from './memory.js';        // ✅ universal
export { genericPersistence } from './generic.js';      // ✅ universal
```

**New `persistence/index.ts`** - only universal providers:
```typescript
export type { Persistence, PersistenceProvider, KeyValueStore, StorageAdapter } from './types.js';
export { memoryPersistence } from './memory.js';
export { genericPersistence } from './generic.js';
// Browser-only providers moved to separate entry points
```

**New package.json exports**:
```json
{
  "exports": {
    "./client": { ... },
    "./client/persistence/indexeddb": {
      "import": "./dist/client/persistence/indexeddb.js"
    },
    "./client/persistence/sqlite": {
      "import": "./dist/client/persistence/sqlite.js"
    }
  }
}
```

**Move browser deps to optionalDependencies**:
```json
{
  "dependencies": {
    "yjs": "13.6.27",
    "lib0": "0.2.114",
    "effect": "3.19.12",
    "@tanstack/offline-transactions": "1.0.2"
  },
  "optionalDependencies": {
    "y-indexeddb": "9.0.12",
    "browser-level": "3.0.0",
    "sql.js": "1.13.0"
  }
}
```

### Part 2: App Polyfills (App Change)

Only 3 legitimate polyfills needed:

```typescript
// lib/polyfills.ts

// 1. Random values - required by Yjs for client IDs
import "react-native-get-random-values";

// 2. Network events - required for online/offline detection
import * as Network from "expo-network";

let lastOnline: boolean | null = null;
Network.addNetworkStateListener((state) => {
  const isOnline = state.isConnected && state.isInternetReachable;
  if (lastOnline !== null && lastOnline !== isOnline) {
    globalThis.dispatchEvent(new Event(isOnline ? "online" : "offline"));
  }
  lastOnline = isOnline ?? false;
});

// 3. Webcrypto - required by lib0 (Yjs dependency)
import * as ExpoCrypto from "expo-crypto";

if (!globalThis.crypto?.subtle) {
  (globalThis as any).crypto = {
    ...globalThis.crypto,
    subtle: {
      digest: async (_algo: string, data: Uint8Array) => {
        const hash = await ExpoCrypto.digestStringAsync(
          ExpoCrypto.CryptoDigestAlgorithm.SHA256,
          String.fromCharCode(...data),
          { encoding: ExpoCrypto.CryptoEncoding.BASE64 }
        );
        const bytes = Uint8Array.from(atob(hash), c => c.charCodeAt(0));
        return bytes.buffer;
      },
    },
    getRandomValues: (array: Uint8Array) => {
      array.set(ExpoCrypto.getRandomBytes(array.length));
      return array;
    },
  };
}
```

### Part 3: Minimal Metro Config (App Change)

Only source file resolution for local development:

```javascript
// metro.config.js
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);
const replicateSrc = path.resolve(__dirname, "packages/replicate/src");

config.watchFolders = [path.resolve(__dirname, "packages/replicate")];

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Source resolution for local dev
  if (moduleName === "@trestleinc/replicate/client") {
    return { filePath: path.resolve(replicateSrc, "client/index.ts"), type: "sourceFile" };
  }
  if (moduleName === "@trestleinc/replicate/server") {
    return { filePath: path.resolve(replicateSrc, "server/index.ts"), type: "sourceFile" };
  }

  // Handle $/ path alias
  if (moduleName.startsWith("$/")) {
    const tsPath = path.resolve(replicateSrc, moduleName.slice(2).replace(/\.js$/, ".ts"));
    return { filePath: tsPath, type: "sourceFile" };
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
```

**No redirects needed for**: `y-indexeddb`, `browser-level`, `idb-keyval`, `lib0/webcrypto`, etc.

### Part 4: Storage Adapter (Already Done)

```typescript
// lib/storage.ts
import { MMKV } from "react-native-mmkv";
import type { StorageAdapter } from "@trestleinc/replicate/client";

const storage = new MMKV({ id: "replicate" });

export const mmkvStorageAdapter: StorageAdapter = {
  get: async (key) => storage.getString(key) ?? null,
  set: async (key, value) => storage.set(key, value),
  delete: async (key) => storage.delete(key),
  keys: async () => storage.getAllKeys(),
  clear: async () => storage.clearAll(),
};
```

---

## Final App Structure

```
lib/
  polyfills.ts      # 3 polyfills: random, network, crypto
  storage.ts        # MMKV StorageAdapter
  convex.ts         # Convex client
  useTasks.ts       # Collection hook

app/
  _layout.tsx       # import "../lib/polyfills" at top
  index.tsx         # UI
```

## Files to Delete

```
lib/stubs/                      # All stub files
lib/storage/idb-keyval.ts       # Metro redirect hack
lib/storage/y-indexeddb.ts      # Metro redirect hack
lib/indexeddb-polyfill.ts       # Not needed
lib/websql-expo.ts              # Not needed
lib/webcrypto-polyfill.js       # Merged into polyfills.ts
lib/network-events-polyfill.js  # Merged into polyfills.ts
```

---

## Implementation Order

1. **Refactor replicate persistence exports**
   - Update `persistence/index.ts` to only export universal providers
   - Add separate entry points in `package.json` for indexeddb/sqlite
   - Move browser deps to `optionalDependencies`
   - Update build config if needed

2. **Create clean polyfills file**
   - Single `lib/polyfills.ts` with random, network, crypto
   - Import at top of `_layout.tsx`

3. **Simplify metro.config.js**
   - Remove all module redirects (10+ lines gone)
   - Keep only source file resolution

4. **Clean up app**
   - Delete stub files and old polyfills
   - Consolidate storage adapter

5. **Test and commit**
