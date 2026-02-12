import { Command } from './Command.ts';
import { GameState } from '../model/GameState.ts';

export class ResetStockCommand implements Command {
  private state: GameState;
  private wasteCount: number = 0;

  constructor(state: GameState) {
    this.state = state;
  }

  execute(): void {
    this.wasteCount = this.state.waste.length;
    // Reverse waste back to stock, all face-down
    while (this.state.waste.length > 0) {
      const card = this.state.waste.pop()!;
      card.faceUp = false;
      this.state.stock.push(card);
    }
  }

  undo(): void {
    // Move cards back from stock to waste
    for (let i = 0; i < this.wasteCount; i++) {
      const card = this.state.stock.pop()!;
      card.faceUp = true;
      this.state.waste.push(card);
    }
  }
}
