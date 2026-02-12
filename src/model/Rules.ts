import { Card } from './Card.ts';
import { Rank } from '../util/types.ts';

export class Rules {
  static canMoveToFoundation(card: Card, foundation: Card[]): boolean {
    if (foundation.length === 0) {
      return card.rank === Rank.Ace;
    }
    const top = foundation[foundation.length - 1];
    return card.suit === top.suit && card.rank === top.rank + 1;
  }

  static canMoveToTableau(cards: Card[], column: Card[]): boolean {
    if (cards.length === 0) return false;
    const bottomCard = cards[0];

    if (column.length === 0) {
      return bottomCard.rank === Rank.King;
    }

    const top = column[column.length - 1];
    if (!top.faceUp) return false;
    return bottomCard.color !== top.color && bottomCard.rank === top.rank - 1;
  }

  static isValidTableauSequence(cards: Card[]): boolean {
    if (cards.length === 0) return false;
    if (!cards[0].faceUp) return false;

    for (let i = 1; i < cards.length; i++) {
      if (!cards[i].faceUp) return false;
      if (cards[i].color === cards[i - 1].color) return false;
      if (cards[i].rank !== cards[i - 1].rank - 1) return false;
    }
    return true;
  }

  static canDrawFromStock(stock: Card[]): boolean {
    return stock.length > 0;
  }

  static canResetStock(stock: Card[], waste: Card[]): boolean {
    return stock.length === 0 && waste.length > 0;
  }
}
