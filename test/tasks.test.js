import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, test } from "node:test";
import { addTask, completeTask, deleteTask, listTasks } from "../dist/tasks.js";
import { saveTasks } from "../dist/storage.js";

beforeEach(async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "tasks-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  t.file = join(folder, "tasks.json");
  t.folder = folder;
});

test("listing before the first add leaves the folder empty", async (t) => {
  assert.deepEqual(await listTasks(t.file), []);
  assert.deepEqual(await readdir(t.folder), []);
});

test("adding tasks trims titles and saves them in order as readable JSON", async (t) => {
  await addTask("  Learn TypeScript  ", t.file);
  await addTask("Buy café supplies", t.file);
  const expected = [
    { id: 1, title: "Learn TypeScript", completed: false },
    { id: 2, title: "Buy café supplies", completed: false },
  ];
  assert.deepEqual(JSON.parse(await readFile(t.file, "utf8")), expected);
  assert.deepEqual(await listTasks(t.file), expected);
});

test("a blank title is rejected before creating a file", async (t) => {
  await assert.rejects(addTask("  \t ", t.file), /empty/);
  assert.deepEqual(await readdir(t.folder), []);
});

test("completing the same task twice leaves the other task alone", async (t) => {
  const first = await addTask("Read", t.file);
  const other = await addTask("Write", t.file);
  const done = { ...first, completed: true };
  assert.deepEqual(await completeTask(first.id, t.file), done);
  assert.deepEqual(await completeTask(first.id, t.file), done);
  assert.deepEqual(await listTasks(t.file), [done, other]);
});

test("deleting a middle task preserves IDs and the next add avoids collisions", async (t) => {
  const first = await addTask("A", t.file);
  const second = await addTask("B", t.file);
  const third = await addTask("C", t.file);
  assert.deepEqual(await deleteTask(second.id, t.file), second);
  const fourth = await addTask("D", t.file);
  assert.equal(fourth.id, 4);
  assert.deepEqual(await listTasks(t.file), [first, third, fourth]);
});

test("invalid and missing IDs leave the saved file unchanged", async (t) => {
  await addTask("Keep me", t.file);
  const original = await readFile(t.file, "utf8");
  for (const action of [completeTask, deleteTask]) {
    await assert.rejects(action(0, t.file), /positive integer/);
    await assert.rejects(action(22, t.file), /not found/);
  }
  assert.equal(await readFile(t.file, "utf8"), original);
});

test("malformed JSON and invalid task records survive failed updates intact", async (t) => {
  const task = { id: 1, title: "Read", completed: false };
  for (const text of [
    "{", "{}", "[null]", JSON.stringify([task, task]),
    JSON.stringify([{ ...task, completed: "false" }]),
  ]) {
    await writeFile(t.file, text);
    await assert.rejects(addTask("New task", t.file));
    assert.equal(await readFile(t.file, "utf8"), text);
  }
});

test("saving duplicate IDs cannot overwrite an existing list", async (t) => {
  const task = await addTask("Keep this task", t.file);
  await assert.rejects(saveTasks([task, task], t.file), /Duplicate/);
  assert.deepEqual(await listTasks(t.file), [task]);
});
