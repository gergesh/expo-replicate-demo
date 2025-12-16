import { createCollection } from "@tanstack/react-db";
import {
  convexCollectionOptions,
  handleReconnect,
  genericPersistence,
  type ConvexCollection,
} from "@trestleinc/replicate/client";
import { api } from "../convex/_generated/api";
import { convexClient } from "./convex";
import { useMemo } from "react";
import { mmkvStorageAdapter } from "./storage/offline-transactions";

export interface Task {
  id: string;
  text: string;
  isCompleted: boolean;
}

// Module-level singleton to prevent multiple collection instances
// This ensures only one sync process runs, even across component remounts
let tasksCollection: ConvexCollection<Task>;

export function useTasks() {
  return useMemo(() => {
    if (!tasksCollection) {
      tasksCollection = handleReconnect(
        createCollection(
          convexCollectionOptions<Task>({
            convexClient,
            api: api.tasks,
            collection: "tasks",
            getKey: (task: Task) => task.id,
            prose: [], // No prose fields for Task
            persistence: genericPersistence(mmkvStorageAdapter),
            storageAdapter: mmkvStorageAdapter,
          })
        )
      );
    }
    return tasksCollection;
  }, []);
}
