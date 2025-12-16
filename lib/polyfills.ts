/**
 * React Native polyfills for @trestleinc/replicate
 *
 * Import this FIRST in your app entry (_layout.tsx).
 *
 * Provides:
 * 1. Random values - required by Yjs for client IDs
 * 2. Browser APIs - window.addEventListener, document, etc.
 * 3. Network events - required for online/offline detection
 * 4. Webcrypto - required by lib0 (Yjs dependency)
 */

// 1. Random values - must be imported before anything that uses crypto
import "react-native-get-random-values";
import "react-native-random-uuid"; // Polyfills crypto.randomUUID()

// 2. Browser APIs - provides window.addEventListener, document, etc.
import "@expo/browser-polyfill";

// 3. Network events - polyfill online/offline events for TanStack offline-transactions
import * as Network from "expo-network";

// React Native doesn't have Event constructor, create a minimal polyfill
function createEvent(type: string): Event {
  return {
    type: type,
    bubbles: false,
    cancelable: false,
    defaultPrevented: false,
    timeStamp: Date.now(),
  } as Event;
}

// Polyfill globalThis.dispatchEvent and addEventListener if missing
const eventListeners: Map<string, Set<EventListener>> = new Map();

if (typeof globalThis.addEventListener !== "function") {
  (globalThis as any).addEventListener = (type: string, listener: EventListener) => {
    if (!eventListeners.has(type)) {
      eventListeners.set(type, new Set());
    }
    eventListeners.get(type)!.add(listener);
  };
}

if (typeof globalThis.removeEventListener !== "function") {
  (globalThis as any).removeEventListener = (type: string, listener: EventListener) => {
    eventListeners.get(type)?.delete(listener);
  };
}

if (typeof globalThis.dispatchEvent !== "function") {
  (globalThis as any).dispatchEvent = (event: Event) => {
    const listeners = eventListeners.get(event.type);
    if (listeners) {
      listeners.forEach((listener) => listener(event));
    }
    return true;
  };
}

let lastOnlineState: boolean | null = null;

Network.getNetworkStateAsync().then((state) => {
  lastOnlineState = (state.isConnected && state.isInternetReachable) ?? false;
});

Network.addNetworkStateListener((state) => {
  const isOnline = (state.isConnected && state.isInternetReachable) ?? false;
  if (lastOnlineState !== null && lastOnlineState !== isOnline) {
    globalThis.dispatchEvent(createEvent(isOnline ? "online" : "offline"));
  }
  lastOnlineState = isOnline;
});

// 4. Webcrypto - required by lib0 for hashing
import * as ExpoCrypto from "expo-crypto";

function setupWebCrypto() {
  // Ensure crypto object exists
  if (typeof globalThis.crypto === "undefined") {
    (globalThis as any).crypto = {};
  }

  // Add subtle.digest if missing (used by lib0)
  if (!globalThis.crypto.subtle) {
    (globalThis.crypto as any).subtle = {
      digest: async (_algorithm: string, data: Uint8Array): Promise<ArrayBuffer> => {
        // Convert Uint8Array to string for expo-crypto
        const str = String.fromCharCode(...data);
        const hash = await ExpoCrypto.digestStringAsync(
          ExpoCrypto.CryptoDigestAlgorithm.SHA256,
          str,
          { encoding: ExpoCrypto.CryptoEncoding.BASE64 }
        );
        // Convert base64 back to ArrayBuffer
        const binary = atob(hash);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        return bytes.buffer;
      },
    };
  }

  // Add getRandomValues if missing (backup, usually provided by react-native-get-random-values)
  if (!globalThis.crypto.getRandomValues) {
    (globalThis.crypto as any).getRandomValues = <T extends ArrayBufferView>(array: T): T => {
      if (array instanceof Uint8Array) {
        const randomBytes = ExpoCrypto.getRandomBytes(array.length);
        array.set(randomBytes);
      }
      return array;
    };
  }
}

setupWebCrypto();

// Export empty object to make this a module
export {};
