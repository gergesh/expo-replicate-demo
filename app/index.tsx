import { Text, View, TouchableOpacity, StyleSheet } from "react-native";
import { useLiveQuery } from '@tanstack/react-db';
import { useTasks, type Task } from '../lib/useTasks';

export default function TaskList() {
  const collection = useTasks();
  const { data: tasks, isLoading, isError } = useLiveQuery(collection);

  const handleCreate = () => {
    collection.insert({
      id: crypto.randomUUID(),
      text: 'New task',
      isCompleted: false,
    });
  };

  const handleToggle = (id: string, isCompleted: boolean) => {
    collection.update(id, (draft: Task) => {
      draft.isCompleted = !isCompleted;
    });
  };

  const handleDelete = (id: string) => {
    collection.delete(id);
  };

  if (isError) {
    return (
      <View style={styles.container}>
        <Text>Error loading tasks. Please refresh.</Text>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Text>Loading tasks...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tasks</Text>

      <TouchableOpacity style={styles.addButton} onPress={handleCreate}>
        <Text style={styles.addButtonText}>Add Task</Text>
      </TouchableOpacity>

      {tasks?.map((task) => (
        <View key={task.id} style={styles.taskRow}>
          <TouchableOpacity onPress={() => handleToggle(task.id, task.isCompleted)}>
            <Text style={styles.checkbox}>
              {task.isCompleted ? '[x]' : '[ ]'}
            </Text>
          </TouchableOpacity>
          <Text style={[styles.taskText, task.isCompleted && styles.completedTask]}>
            {task.text}
          </Text>
          <TouchableOpacity onPress={() => handleDelete(task.id)}>
            <Text style={styles.deleteButton}>Delete</Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  addButton: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  addButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: '600',
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  checkbox: {
    fontSize: 18,
    marginRight: 12,
  },
  taskText: {
    flex: 1,
    fontSize: 16,
  },
  completedTask: {
    textDecorationLine: 'line-through',
    color: '#888',
  },
  deleteButton: {
    color: 'red',
    marginLeft: 12,
  },
});
