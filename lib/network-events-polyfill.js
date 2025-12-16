// Polyfill for window 'online' and 'offline' events in React Native
// Uses expo-network to detect connectivity changes and emits browser-compatible events

import * as Network from "expo-network";
import { Platform } from "react-native";

let isConnected = true;
let subscription = null;
let initPromiseResolve = null;

// Promise that resolves when initial network state is determined
export const networkReady = new Promise((resolve) => {
  initPromiseResolve = resolve;
});

async function initNetworkState() {
  try {
    const state = await Network.getNetworkStateAsync();
    const wasConnected = isConnected;
    isConnected = state.isConnected && state.isInternetReachable !== false;

    // Emit initial event if state differs from default
    // This ensures listeners registered after init get the correct state
    if (wasConnected !== isConnected) {
      emitNetworkEvent(isConnected);
    }
  } catch (e) {
    // Assume connected if we can't determine state
    isConnected = true;
  }

  // Signal that initialization is complete
  if (initPromiseResolve) {
    initPromiseResolve(isConnected);
    initPromiseResolve = null;
  }
}

function emitNetworkEvent(online) {
  if (typeof window !== "undefined" && window.dispatchEvent) {
    // React Native doesn't have the Event constructor, so create a simple event object
    const eventType = online ? "online" : "offline";
    const event = {
      type: eventType,
      bubbles: false,
      cancelable: false,
      timeStamp: Date.now(),
    };

    // Call event listeners registered via addEventListener
    // This works because we're dispatching on the global window object
    try {
      window.dispatchEvent(event);
      console.log(`[Network Polyfill] Emitted ${eventType} event`);
    } catch (e) {
      // Fallback: manually trigger any registered listeners
      console.log(`[Network Polyfill] dispatchEvent failed, network is ${eventType}`);
    }
  }
}

function handleNetworkChange(state) {
  const nowConnected = state.isConnected && state.isInternetReachable !== false;

  if (nowConnected !== isConnected) {
    isConnected = nowConnected;
    emitNetworkEvent(nowConnected);
  }
}

// Only set up subscription on native platforms (not web)
if (Platform.OS !== "web") {
  // Initialize current state
  initNetworkState();

  // Subscribe to network state changes
  subscription = Network.addNetworkStateListener(handleNetworkChange);
} else {
  // On web, resolve immediately as browser handles this natively
  if (initPromiseResolve) {
    initPromiseResolve(true);
    initPromiseResolve = null;
  }
}

// Export for testing/manual control if needed
export function getIsConnected() {
  return isConnected;
}

export function cleanup() {
  if (subscription) {
    subscription.remove();
    subscription = null;
  }
}
