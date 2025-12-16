import { replicate } from '@trestleinc/replicate/server';
import { components } from './_generated/api';

export interface Task {
  id: string;
  text: string;
  isCompleted: boolean;
}

const r = replicate(components.replicate);

export const {
  stream,
  material,
  insert,
  update,
  remove,
  versions,
} = r<Task>({ collection: 'tasks' });
