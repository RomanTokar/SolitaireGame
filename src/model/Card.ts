import { Suit, Rank, Color } from '../util/types.ts';
import { SUIT_SYMBOLS, RANK_DISPLAY } from '../util/constants.ts';

export class Card {
  readonly suit: Suit;
  readonly rank: Rank;
  readonly id: string;
  faceUp: boolean;

  constructor(suit: Suit, rank: Rank) {
    this.suit = suit;
    this.rank = rank;
    this.id = `${rank}-${suit}`;
    this.faceUp = false;
  }

  get color(): Color {
    return this.suit === Suit.Hearts || this.suit === Suit.Diamonds
      ? Color.Red
      : Color.Black;
  }

  get displayRank(): string {
    return RANK_DISPLAY[this.rank];
  }

  get suitSymbol(): string {
    return SUIT_SYMBOLS[this.suit];
  }
}
