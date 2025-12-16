// Polyfills must be imported first
import "react-native-get-random-values";
import "react-native-random-uuid";
import "@expo/browser-polyfill";
// Note: IndexedDB polyfill is no longer needed - using MMKV-based storage via Metro aliases
import "../lib/network-events-polyfill";
import { setupLogging } from "../lib/logging";

setupLogging();

import { Stack } from "expo-router";
import { ConvexProvider } from "convex/react";
import { convexReactClient } from "../lib/convex";

export default function RootLayout() {
  return (
    <ConvexProvider client={convexReactClient}>
      <Stack />
    </ConvexProvider>
  );
}
