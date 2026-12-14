import { loadTasks, saveTasks } from "./storage.js";
import type { Task } from "./task.js";

export async function addTask(title: string, file?: string): Promise<Task> {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    throw new Error("Task title cannot be empty.");
  }

  const tasks = await loadTasks(file);
  // IDs can have gaps, so counting the tasks could produce a duplicate ID.
  let highestId = 0;
  for (const task of tasks) {
    highestId = Math.max(highestId, task.id);
  }

  const newTask: Task = {
    id: highestId + 1,
    title: trimmedTitle,
    completed: false,
  };
  tasks.push(newTask);
  await saveTasks(tasks, file);
  return newTask;
}

export async function listTasks(file?: string): Promise<Task[]> {
  return loadTasks(file);
}

function findTask(tasks: Task[], id: number): Task {
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error("Task ID must be a positive integer.");
  }

  const task = tasks.find((item) => item.id === id);
  if (!task) {
    throw new Error(`Task ${id} not found.`);
  }
  return task;
}

export async function completeTask(id: number, file?: string): Promise<Task> {
  const tasks = await loadTasks(file);
  const task = findTask(tasks, id);
  if (!task.completed) {
    task.completed = true;
    await saveTasks(tasks, file);
  }
  return task;
}

export async function deleteTask(id: number, file?: string): Promise<Task> {
  const tasks = await loadTasks(file);
  const task = findTask(tasks, id);
  const remaining = tasks.filter((item) => item.id !== id);
  await saveTasks(remaining, file);
  return task;
}
