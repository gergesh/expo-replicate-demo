import { ConvexReactClient } from "convex/react";
import { ConvexClient } from "convex/browser";

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL!;

if (!convexUrl) {
  throw new Error(
    "Missing EXPO_PUBLIC_CONVEX_URL environment variable. " +
    "Add it to your .env file or set it in your environment."
  );
}

// ConvexReactClient for React hooks and ConvexProvider
export const convexReactClient = new ConvexReactClient(convexUrl);

// ConvexClient for imperative use (replicate library needs onUpdate method)
export const convexClient = new ConvexClient(convexUrl);
