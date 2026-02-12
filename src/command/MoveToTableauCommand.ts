import { Command } from './Command.ts';
import { GameState } from '../model/GameState.ts';
import { Card } from '../model/Card.ts';

export class MoveToTableauCommand implements Command {
  private state: GameState;
  private sourcePileType: string;
  private sourcePileIndex: number;
  private destColIndex: number;
  private cardCount: number;
  private didFlipCard: boolean = false;
  private movedCards: Card[] = [];

  constructor(
    state: GameState,
    sourcePileType: string,
    sourcePileIndex: number,
    destColIndex: number,
    cardCount: number,
  ) {
    this.state = state;
    this.sourcePileType = sourcePileType;
    this.sourcePileIndex = sourcePileIndex;
    this.destColIndex = destColIndex;
    this.cardCount = cardCount;
  }

  execute(): void {
    const source = this.state.getPile(this.sourcePileType, this.sourcePileIndex);
    const dest = this.state.tableau[this.destColIndex];

    // Remove cards from source
    this.movedCards = source.splice(source.length - this.cardCount, this.cardCount);

    // Add to destination
    dest.push(...this.movedCards);

    // Auto-flip revealed card
    this.didFlipCard = false;
    if (source.length > 0) {
      const newTop = source[source.length - 1];
      if (!newTop.faceUp) {
        newTop.faceUp = true;
        this.didFlipCard = true;
      }
    }
  }

  undo(): void {
    const source = this.state.getPile(this.sourcePileType, this.sourcePileIndex);
    const dest = this.state.tableau[this.destColIndex];

    // Reverse auto-flip
    if (this.didFlipCard && source.length > 0) {
      source[source.length - 1].faceUp = false;
    }

    // Move cards back
    const cards = dest.splice(dest.length - this.cardCount, this.cardCount);
    source.push(...cards);
  }
}
