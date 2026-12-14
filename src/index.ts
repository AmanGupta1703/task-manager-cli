import { addTask, completeTask, deleteTask, listTasks } from "./tasks.js";

const help = `Task manager

  task add "Buy groceries"   Add a task
  task list                  Show tasks and their IDs
  task complete <id>         Mark a task as done
  task delete <id>           Remove a task
  task --help                Show this guide

From the project folder, you can also use ./bin/task or npm start -- in place of task.`;

async function main(args: string[]): Promise<void> {
  const [command, ...values] = args;

  switch (command) {
    case undefined:
    case "help":
    case "-h":
    case "--help":
      console.log(help);
      return;

    case "add": {
      const title = values.join(" ").trim();
      if (!title) {
        throw new Error('Provide a title, e.g. task add "Buy groceries".');
      }
      const task = await addTask(title);
      console.log(`Added #${task.id}  ${task.title}`);
      return;
    }

    case "list": {
      if (values.length > 0) {
        throw new Error("The list command takes no arguments.");
      }
      const tasks = await listTasks();
      if (tasks.length === 0) {
        console.log('No tasks yet. Try task add "Buy groceries".');
        return;
      }
      for (const task of tasks) {
        const status = task.completed ? "[x]" : "[ ]";
        console.log(`${status} #${task.id}  ${task.title}`);
      }
      return;
    }

    case "complete":
    case "delete": {
      // Reject partial IDs such as "2abc" before changing any data.
      const id = Number(values[0]);
      if (values.length !== 1 || !/^\d+$/.test(values[0]) ||
          !Number.isSafeInteger(id) || id < 1) {
        throw new Error(`Use task ${command} <id> with one positive integer ID.`);
      }
      if (command === "complete") {
        const task = await completeTask(id);
        console.log(`Completed #${task.id}  ${task.title}`);
      } else {
        const task = await deleteTask(id);
        console.log(`Deleted #${task.id}  ${task.title}`);
      }
      return;
    }

    default:
      throw new Error(`Unknown command "${command}". Run task --help for usage.`);
  }
}

try {
  // Skip the Node executable and the script path.
  await main(process.argv.slice(2));
} catch (error) {
  const message = error instanceof SyntaxError
    ? "Invalid JSON in tasks.json. Check the file before trying again."
    : error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exitCode = 1;
}
