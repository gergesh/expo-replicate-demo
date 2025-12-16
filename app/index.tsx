import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
} from "react-native";
import { useLiveQuery } from "@tanstack/react-db";
import { useTasks, type Task } from "../lib/useTasks";
import { useState } from "react";

export default function TaskList() {
  const collection = useTasks();
  const result = useLiveQuery(collection);
  const tasks = result.data as unknown as Task[];
  const isLoading = result.isLoading;
  const isError = result.isError;
  const [newTaskText, setNewTaskText] = useState("");

  const handleCreate = () => {
    if (!newTaskText.trim()) return;
    collection.insert({
      id: crypto.randomUUID(),
      text: newTaskText.trim(),
      isCompleted: false,
    });
    setNewTaskText("");
  };

  const handleToggle = (task: Task) => {
    collection.update(task.id, (draft: Task) => {
      draft.isCompleted = !draft.isCompleted;
    });
  };

  const handleDelete = (id: string) => {
    collection.delete(id);
  };

  if (isError) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Error loading tasks. Please refresh.</Text>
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

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Add a new task..."
          value={newTaskText}
          onChangeText={setNewTaskText}
          onSubmitEditing={handleCreate}
        />
        <TouchableOpacity style={styles.addButton} onPress={handleCreate}>
          <Text style={styles.addButtonText}>Add</Text>
        </TouchableOpacity>
      </View>

      <FlatList<Task>
        data={tasks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.taskItem}>
            <TouchableOpacity
              style={styles.checkbox}
              onPress={() => handleToggle(item)}
            >
              <Text style={styles.checkboxText}>
                {item.isCompleted ? "✓" : "○"}
              </Text>
            </TouchableOpacity>
            <Text
              style={[
                styles.taskText,
                item.isCompleted && styles.taskTextCompleted,
              ]}
            >
              {item.text}
            </Text>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handleDelete(item.id)}
            >
              <Text style={styles.deleteButtonText}>×</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No tasks yet. Add one above!</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: "row",
    marginBottom: 20,
    gap: 10,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  addButton: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 20,
    borderRadius: 8,
    justifyContent: "center",
  },
  addButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
  taskItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    gap: 12,
  },
  checkbox: {
    width: 28,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxText: {
    fontSize: 20,
    color: "#007AFF",
  },
  taskText: {
    flex: 1,
    fontSize: 16,
  },
  taskTextCompleted: {
    textDecorationLine: "line-through",
    color: "#999",
  },
  deleteButton: {
    width: 28,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  deleteButtonText: {
    fontSize: 24,
    color: "#FF3B30",
  },
  emptyText: {
    textAlign: "center",
    color: "#999",
    marginTop: 40,
  },
  errorText: {
    color: "#FF3B30",
    textAlign: "center",
  },
});
