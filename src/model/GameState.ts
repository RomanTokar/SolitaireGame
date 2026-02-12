import { Card } from './Card.ts';
import { Deck } from './Deck.ts';

export class GameState {
  stock: Card[] = [];
  waste: Card[] = [];
  foundations: Card[][] = [[], [], [], []];
  tableau: Card[][] = [[], [], [], [], [], [], []];

  deal(): void {
    this.stock = [];
    this.waste = [];
    this.foundations = [[], [], [], []];
    this.tableau = [[], [], [], [], [], [], []];

    const cards = Deck.createShuffled();
    let cardIndex = 0;

    // Deal to tableau: column i gets i+1 cards, last card face-up
    for (let col = 0; col < 7; col++) {
      for (let row = 0; row <= col; row++) {
        const card = cards[cardIndex++];
        card.faceUp = row === col;
        this.tableau[col].push(card);
      }
    }

    // Remaining 24 cards go to stock (face-down)
    while (cardIndex < cards.length) {
      const card = cards[cardIndex++];
      card.faceUp = false;
      this.stock.push(card);
    }
  }

  isWon(): boolean {
    return this.foundations.every(f => f.length === 13);
  }

  getTableauFaceUpIndex(col: number): number {
    const column = this.tableau[col];
    for (let i = 0; i < column.length; i++) {
      if (column[i].faceUp) return i;
    }
    return column.length;
  }

  findCard(cardId: string): { pileType: string; pileIndex: number; position: number } | null {
    for (let i = 0; i < this.tableau.length; i++) {
      const pos = this.tableau[i].findIndex(c => c.id === cardId);
      if (pos !== -1) return { pileType: 'tableau', pileIndex: i, position: pos };
    }
    for (let i = 0; i < this.foundations.length; i++) {
      const pos = this.foundations[i].findIndex(c => c.id === cardId);
      if (pos !== -1) return { pileType: 'foundation', pileIndex: i, position: pos };
    }
    const wastePos = this.waste.findIndex(c => c.id === cardId);
    if (wastePos !== -1) return { pileType: 'waste', pileIndex: 0, position: wastePos };
    const stockPos = this.stock.findIndex(c => c.id === cardId);
    if (stockPos !== -1) return { pileType: 'stock', pileIndex: 0, position: stockPos };
    return null;
  }

  getPile(pileType: string, pileIndex: number): Card[] {
    switch (pileType) {
      case 'stock': return this.stock;
      case 'waste': return this.waste;
      case 'foundation': return this.foundations[pileIndex];
      case 'tableau': return this.tableau[pileIndex];
      default: return [];
    }
  }
}
