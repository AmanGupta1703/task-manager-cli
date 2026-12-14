import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

// Storage is relative to the application. Copy the built CLI so each test
// gets its own tasks.json, even when invoked from another directory.
async function setup(t) {
  const folder = await mkdtemp(join(tmpdir(), "task-cli-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const app = join(folder, "app");
  for (const entry of ["bin", "dist", "package.json"]) {
    await cp(join(import.meta.dirname, "..", entry), join(app, entry), { recursive: true });
  }

  function run(args, expectedStatus = 0) {
    const result = spawnSync(process.execPath, [join(app, "bin", "task"), ...args], {
      cwd: folder,
      encoding: "utf8",
    });
    assert.ifError(result.error);
    assert.equal(result.status, expectedStatus, result.stderr || result.stdout);
    if (expectedStatus === 0) {
      assert.equal(result.stderr, "");
      return result.stdout.trim();
    }
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^Error: /);
    return result.stderr.trim();
  }

  return { run, file: join(app, "tasks.json") };
}

test("no arguments and --help show the available commands", async (t) => {
  const { run } = await setup(t);
  const help = run(["--help"]);
  assert.equal(run([]), help);
  for (const command of ["add", "list", "complete", "delete"]) {
    assert.ok(help.includes("task " + command));
  }
});

test("separate CLI processes can add, list, complete and delete tasks", async (t) => {
  const { run, file } = await setup(t);
  assert.match(run(["list"]), /No tasks/);
  assert.match(run(["add", "Read a book"]), /Added #1/);
  assert.match(run(["add", "Buy", "milk"]), /Added #2/);
  assert.match(run(["complete", "1"]), /Completed #1/);
  assert.equal(run(["list"]), "[x] #1  Read a book\n[ ] #2  Buy milk");
  assert.match(run(["delete", "1"]), /Deleted #1/);
  assert.equal(run(["list"]), "[ ] #2  Buy milk");
  run(["delete", "2"]);
  assert.match(run(["list"]), /No tasks/);
  assert.deepEqual(JSON.parse(await readFile(file, "utf8")), []);
});

test("invalid commands exit with status 1 and preserve the list", async (t) => {
  const { run, file } = await setup(t);
  run(["add", "Keep me"]);
  const original = await readFile(file, "utf8");
  for (const args of [
    ["unknown"], ["add"], ["list", "extra"], ["delete", "1abc"],
    ["delete", "1", "2"], ["complete", "1.5"], ["complete", "0"], ["delete", "99"],
  ]) {
    run(args, 1);
  }
  assert.equal(await readFile(file, "utf8"), original);
});

test("the CLI identifies a broken JSON file without replacing it", async (t) => {
  const { run, file } = await setup(t);
  await writeFile(file, "{");
  assert.match(run(["add", "Read"], 1), /Invalid JSON in tasks.json/);
  assert.equal(await readFile(file, "utf8"), "{");
});
