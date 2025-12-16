import { ConvexClient } from 'convex/browser';

const CONVEX_URL = process.env.EXPO_PUBLIC_CONVEX_URL!;

export const convexClient = new ConvexClient(CONVEX_URL);
