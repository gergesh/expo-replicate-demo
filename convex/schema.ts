import { defineSchema } from 'convex/server';
import { v } from 'convex/values';
import { table } from '@trestleinc/replicate/server';

export default defineSchema({
  tasks: table(
    {
      id: v.string(),
      text: v.string(),
      isCompleted: v.boolean(),
    },
    (t) => t
      .index('by_task_id', ['id'])
      .index('by_timestamp', ['timestamp'])
  ),
});
