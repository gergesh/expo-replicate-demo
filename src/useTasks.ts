import { createCollection } from '@tanstack/react-db';
import {
  convexCollectionOptions,
  indexeddbPersistence,
  type ConvexCollection,
} from '@trestleinc/replicate/client';
import { api } from '../convex/_generated/api';
import { convexClient } from './convex';
import { useMemo } from 'react';

export interface Task {
  id: string;
  text: string;
  isCompleted: boolean;
}

let tasksCollection: ConvexCollection<Task>;

export function useTasks(
  initialData?: { documents: Task[], checkpoint?: any, count?: number, crdtBytes?: Uint8Array }
) {
  return useMemo(() => {
    if (!tasksCollection) {
      tasksCollection = createCollection(
        convexCollectionOptions<Task>({
          convexClient,
          api: api.tasks,
          collection: 'tasks',
          getKey: (task) => task.id,
          material: initialData,
          prose: [], // No rich text fields
          persistence: indexeddbPersistence(),
        })
      ) as ConvexCollection<Task>;
    }
    return tasksCollection;
  }, [initialData]);
}
