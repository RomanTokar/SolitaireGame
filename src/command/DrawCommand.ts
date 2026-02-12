import { Command } from './Command.ts';
import { GameState } from '../model/GameState.ts';

export class DrawCommand implements Command {
  private state: GameState;

  constructor(state: GameState) {
    this.state = state;
  }

  execute(): void {
    const card = this.state.stock.pop()!;
    card.faceUp = true;
    this.state.waste.push(card);
  }

  undo(): void {
    const card = this.state.waste.pop()!;
    card.faceUp = false;
    this.state.stock.push(card);
  }
}
