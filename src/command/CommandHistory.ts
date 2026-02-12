import { Command } from './Command.ts';

export class CommandHistory {
  private stack: Command[] = [];

  push(command: Command): void {
    command.execute();
    this.stack.push(command);
  }

  undo(): Command | undefined {
    const command = this.stack.pop();
    if (command) {
      command.undo();
    }
    return command;
  }

  canUndo(): boolean {
    return this.stack.length > 0;
  }

  clear(): void {
    this.stack = [];
  }
}
