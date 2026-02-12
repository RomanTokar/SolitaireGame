import { Command } from './Command.ts';
import { GameState } from '../model/GameState.ts';
import { Card } from '../model/Card.ts';

export class MoveToFoundationCommand implements Command {
  private state: GameState;
  private sourcePileType: string;
  private sourcePileIndex: number;
  private foundationIndex: number;
  private didFlipCard: boolean = false;
  private movedCard: Card | null = null;

  constructor(
    state: GameState,
    sourcePileType: string,
    sourcePileIndex: number,
    foundationIndex: number,
  ) {
    this.state = state;
    this.sourcePileType = sourcePileType;
    this.sourcePileIndex = sourcePileIndex;
    this.foundationIndex = foundationIndex;
  }

  execute(): void {
    const source = this.state.getPile(this.sourcePileType, this.sourcePileIndex);
    const foundation = this.state.foundations[this.foundationIndex];

    this.movedCard = source.pop()!;
    foundation.push(this.movedCard);

    // Auto-flip revealed card in source (only for tableau)
    this.didFlipCard = false;
    if (this.sourcePileType === 'tableau' && source.length > 0) {
      const newTop = source[source.length - 1];
      if (!newTop.faceUp) {
        newTop.faceUp = true;
        this.didFlipCard = true;
      }
    }
  }

  undo(): void {
    const source = this.state.getPile(this.sourcePileType, this.sourcePileIndex);
    const foundation = this.state.foundations[this.foundationIndex];

    // Reverse auto-flip
    if (this.didFlipCard && source.length > 0) {
      source[source.length - 1].faceUp = false;
    }

    // Move card back
    const card = foundation.pop()!;
    source.push(card);
  }
}
