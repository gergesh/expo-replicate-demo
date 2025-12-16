/**
 * IndexedDB polyfill for React Native using expo-sqlite
 *
 * This module provides IndexedDB support by:
 * 1. Creating a WebSQL-compatible wrapper around expo-sqlite
 * 2. Using IndexedDBShim to provide the IndexedDB API on top of WebSQL
 *
 * Import this module BEFORE any code that uses IndexedDB (like y-indexeddb or idb-keyval)
 */
import { Platform } from "react-native";
import { openDatabase as expoOpenDatabase } from "./websql-expo";
// Use the pre-bundled CommonJS version to avoid Node.js module dependencies
// @ts-ignore - IndexedDBShim types may not be complete
const setGlobalVars = require("indexeddbshim/dist/indexeddbshim-noninvasive.js");

// Only apply polyfill on native platforms (not web)
if (Platform.OS !== "web") {
  // Set up global window if it doesn't exist
  if (typeof globalThis.window === "undefined") {
    (globalThis as any).window = globalThis;
  }

  // Polyfill navigator.userAgent if needed (IndexedDBShim checks this)
  if (
    typeof globalThis.navigator === "undefined" ||
    !globalThis.navigator.userAgent
  ) {
    (globalThis as any).navigator = {
      ...(globalThis as any).navigator,
      userAgent: "React Native",
    };
  }

  // Create a win object with openDatabase for IndexedDBShim
  const win = {
    openDatabase: expoOpenDatabase,
  };

  // Configure and install the shim
  setGlobalVars(globalThis, {
    win: win as any,
    checkOrigin: false, // Disable origin checks for React Native
    DEBUG: false,
    addSQLiteExtension: false, // Don't add .sqlite extension to database names
  });

  // Activate the shim
  if ((globalThis as any).shimIndexedDB) {
    (globalThis as any).shimIndexedDB.__useShim();
    console.log("[IndexedDB Polyfill] IndexedDB polyfill installed successfully");

    // Test that IndexedDB is working
    setTimeout(async () => {
      try {
        const testDB = (globalThis as any).indexedDB;
        if (testDB) {
          console.log("[IndexedDB Polyfill] indexedDB global is available:", typeof testDB);
          // Try to open a test database
          const request = testDB.open("__polyfill_test__", 1);
          request.onerror = (event: any) => {
            console.error("[IndexedDB Polyfill] Test DB open error:", event.target?.error?.message || event);
          };
          request.onsuccess = (event: any) => {
            console.log("[IndexedDB Polyfill] Test DB opened successfully");
            event.target.result.close();
          };
          request.onupgradeneeded = (event: any) => {
            console.log("[IndexedDB Polyfill] Test DB upgrade needed (first open)");
          };
        } else {
          console.error("[IndexedDB Polyfill] indexedDB global is NOT available after polyfill");
        }
      } catch (e) {
        console.error("[IndexedDB Polyfill] Test error:", e);
      }
    }, 100);
  } else {
    console.warn("[IndexedDB Polyfill] shimIndexedDB not available - openDatabase may not be set up correctly");
  }
}

export {};
