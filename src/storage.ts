import { randomUUID } from "node:crypto";
import { readFile, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Task } from "./task.js";

// Both src/ and dist/ are one level below the project folder.
const defaultFile = join(import.meta.dirname, "..", "tasks.json");

// TypeScript cannot check the contents of a file at compile time.
function validateTasks(data: unknown): asserts data is Task[] {
  if (!Array.isArray(data)) {
    throw new Error("Expected a JSON array of tasks.");
  }

  const ids = new Set<number>();
  for (const [index, task] of data.entries()) {
    if (
      !Number.isSafeInteger(task?.id) || task.id < 1 ||
      typeof task.title !== "string" || !task.title.trim() ||
      typeof task.completed !== "boolean"
    ) {
      throw new Error(`Invalid task at position ${index + 1}.`);
    }
    if (ids.has(task.id)) {
      throw new Error(`Duplicate task ID ${task.id}.`);
    }
    ids.add(task.id);
  }
}

export async function loadTasks(file = defaultFile): Promise<Task[]> {
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch (error) {
    // The first run has no file yet. Other read failures need attention.
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return [];
    }
    throw error;
  }

  const data: unknown = JSON.parse(text);
  validateTasks(data);
  return data;
}

export async function saveTasks(tasks: Task[], file = defaultFile): Promise<void> {
  validateTasks(tasks);
  const json = JSON.stringify(tasks, null, 2) + "\n";
  // Replace the old file only after the new contents are fully written.
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, json, { mode: 0o600 });
    await rename(temporary, file);
  } catch (error) {
    await unlink(temporary).catch(() => {});
    throw error;
  }
}
