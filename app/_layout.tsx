// Polyfills must be imported FIRST
import "../lib/polyfills";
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
