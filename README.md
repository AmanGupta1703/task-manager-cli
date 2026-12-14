# Task manager

A command-line task list built with TypeScript and Node.js. Add a task, mark it complete, or delete it. Each command reads the same local `tasks.json` file, so you can close the terminal and pick up where you left off.

## Get started

Use Node.js 24 and npm. Open a terminal in the folder that contains `package.json`. In the original Codex Cloud workspace, run `cd /workspace/task-manager`.

For a fresh copy, install the locked development dependencies and compile the TypeScript.

```sh
npm ci
npm run build
npm start -- --help
```

The `--` after `npm start` passes the remaining arguments to the task manager. If you already built the project, you can start with `npm start -- list`.

## Try a first session

These examples assume an empty list. If you have existing tasks, run `list` first and use the IDs of your new tasks in the commands below.

```sh
npm start -- add "Learn TypeScript"
npm start -- add "Buy groceries"
npm start -- complete 1
npm start -- list
```

The list shows each task's status, ID and title.

```text
[x] #1  Learn TypeScript
[ ] #2  Buy groceries
```

To remove the grocery task, run `npm start -- delete 2`. Deletion is permanent. Check the ID first. Pass the number alone, without the `#`.

### Shorter commands in Bash

From the project folder you can run `./bin/task list` directly. To use the shorter `task` command for the current terminal session, run the following in that folder.

```sh
export PATH="$PWD/bin:$PATH"
task --help
```

| Command | Result |
| --- | --- |
| `task add "Read a book"` | Saves a pending task and prints its ID. Blank titles are rejected. |
| `task list` | Shows all tasks in saved order. `[x]` means complete and `[ ]` means pending. |
| `task complete 1` | Marks task 1 as done. Repeating it leaves the task done. |
| `task delete 1` | Removes task 1 and preserves the IDs of all remaining tasks. |
| `task --help` | Prints a quick command reference. |

## Where the data goes

The first successful add creates `tasks.json` next to `package.json`. Listing an empty project leaves the file absent. The file contains an array of tasks, for example

```json
[
  {
    "id": 1,
    "title": "Learn TypeScript",
    "completed": true
  }
]
```

- Each copy of the project has its own list. In Codex Cloud the file lives on the Cloud computer. Back up the file separately if you want to keep the data when moving the project.
- Run one command at a time. A save writes a temporary file and renames it into place. Two simultaneous changes can still overwrite one another.
- Each new ID is one higher than the largest current ID. Deleting the highest ID can make it available again. Use `list` to check current IDs.
- The list is plain text. Keep sensitive information out of task titles. Git ignores `tasks.json`, temporary saves, `dist/` and `node_modules/`.

## Develop and test

| Command | What it does |
| --- | --- |
| `npm run check` | Checks TypeScript types without writing JavaScript. |
| `npm run build` | Compiles `src/` into `dist/`. Run this after editing TypeScript. |
| `npm test` | Builds the project and runs all tests with Node's built-in test runner. |

The tests use temporary folders and clean them up afterward. The CLI tests run separate processes against a copy of the compiled app so your real list stays untouched.

To follow a command through the code, start in [src/index.ts](src/index.ts). It reads the arguments and calls [src/tasks.ts](src/tasks.ts) to update or list tasks. [src/task.ts](src/task.ts) defines the TypeScript interface. [src/storage.ts](src/storage.ts) checks the data at runtime and handles JSON files. [test/tasks.test.js](test/tasks.test.js) checks task and storage behavior and [test/cli.test.js](test/cli.test.js) exercises the launcher.

## Troubleshooting

- **Command not found** — Run `npm start -- list` from the project folder, or repeat the Bash setup in the new terminal.
- **Missing dist/index.js** — Run `npm ci` on a fresh copy, then `npm run build`.
- **Invalid task ID** — Run `list` and choose a current positive integer ID. Unknown commands and invalid arguments print an error and exit with status 1.
- **Invalid JSON or duplicate IDs** — Make a backup outside the repository before editing. Restore a known good copy or repair the JSON. Each task needs a unique positive integer ID, a nonblank title and a boolean `completed` value.
