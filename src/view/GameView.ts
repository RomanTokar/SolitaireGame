import { GameState } from '../model/GameState.ts';
import { Card } from '../model/Card.ts';
import { CardView } from './CardView.ts';
import { SUIT_SYMBOLS } from '../util/constants.ts';

const FOUNDATION_SUITS = ['spades', 'hearts', 'clubs', 'diamonds'];

export class GameView {
  private table: HTMLElement;
  private cardViews: Map<string, CardView> = new Map();
  private pileElements: {
    stock: HTMLElement;
    waste: HTMLElement;
    foundations: HTMLElement[];
    tableau: HTMLElement[];
  };

  constructor(table: HTMLElement) {
    this.table = table;
    this.pileElements = this.createPiles();
  }

  private createPiles() {
    // Stock
    const stock = this.createPile('pile-stock');
    const stockPlaceholder = document.createElement('div');
    stockPlaceholder.className = 'pile-placeholder stock-placeholder';
    stock.appendChild(stockPlaceholder);

    // Waste
    const waste = this.createPile('pile-waste');
    const wastePlaceholder = document.createElement('div');
    wastePlaceholder.className = 'pile-placeholder';
    waste.appendChild(wastePlaceholder);

    // Foundations
    const foundations: HTMLElement[] = [];
    for (let i = 0; i < 4; i++) {
      const f = this.createPile(`pile-foundation pile-foundation-${i}`);
      f.dataset.pileType = 'foundation';
      f.dataset.pileIndex = String(i);
      const ph = document.createElement('div');
      ph.className = 'pile-placeholder';
      ph.textContent = SUIT_SYMBOLS[FOUNDATION_SUITS[i]];
      f.appendChild(ph);
      foundations.push(f);
    }

    // Tableau
    const tableau: HTMLElement[] = [];
    for (let i = 0; i < 7; i++) {
      const t = this.createPile(`pile-tableau pile-tableau-${i}`);
      t.dataset.pileType = 'tableau';
      t.dataset.pileIndex = String(i);
      const ph = document.createElement('div');
      ph.className = 'pile-placeholder';
      t.appendChild(ph);
      tableau.push(t);
    }

    stock.dataset.pileType = 'stock';
    stock.dataset.pileIndex = '0';
    waste.dataset.pileType = 'waste';
    waste.dataset.pileIndex = '0';

    return { stock, waste, foundations, tableau };
  }

  private createPile(className: string): HTMLElement {
    const el = document.createElement('div');
    el.className = `pile ${className}`;
    this.table.appendChild(el);
    return el;
  }

  layoutPiles(): void {
    const tableRect = this.table.getBoundingClientRect();
    const cardW = this.getCardWidth();
    const cardH = this.getCardHeight();
    const gap = Math.max(12, cardW * 0.2);

    // Total width of 7 columns + 6 gaps
    const totalWidth = 7 * cardW + 6 * gap;
    const startX = Math.max(20, (tableRect.width - totalWidth) / 2);
    const topRowY = 20;
    const tableauY = topRowY + cardH + 30;

    // Stock
    this.pileElements.stock.style.left = `${startX}px`;
    this.pileElements.stock.style.top = `${topRowY}px`;
    this.pileElements.stock.style.width = `${cardW}px`;
    this.pileElements.stock.style.height = `${cardH}px`;

    // Waste
    this.pileElements.waste.style.left = `${startX + cardW + gap}px`;
    this.pileElements.waste.style.top = `${topRowY}px`;
    this.pileElements.waste.style.width = `${cardW}px`;
    this.pileElements.waste.style.height = `${cardH}px`;

    // Foundations (right side of top row)
    for (let i = 0; i < 4; i++) {
      this.pileElements.foundations[i].style.left = `${startX + (3 + i) * (cardW + gap)}px`;
      this.pileElements.foundations[i].style.top = `${topRowY}px`;
      this.pileElements.foundations[i].style.width = `${cardW}px`;
      this.pileElements.foundations[i].style.height = `${cardH}px`;
    }

    // Tableau
    for (let i = 0; i < 7; i++) {
      this.pileElements.tableau[i].style.left = `${startX + i * (cardW + gap)}px`;
      this.pileElements.tableau[i].style.top = `${tableauY}px`;
      this.pileElements.tableau[i].style.width = `${cardW}px`;
    }
  }

  render(state: GameState): void {
    this.layoutPiles();

    // Build or retrieve CardViews
    const allCards = this.getAllCards(state);
    for (const card of allCards) {
      if (!this.cardViews.has(card.id)) {
        const cv = new CardView(card);
        this.cardViews.set(card.id, cv);
      }
    }

    // Position cards in piles
    this.renderPile(state.stock, this.pileElements.stock, 'stacked');
    this.renderPile(state.waste, this.pileElements.waste, 'stacked');
    for (let i = 0; i < 4; i++) {
      this.renderPile(state.foundations[i], this.pileElements.foundations[i], 'stacked');
    }
    for (let i = 0; i < 7; i++) {
      this.renderPile(state.tableau[i], this.pileElements.tableau[i], 'cascaded');
    }
  }

  private renderPile(cards: Card[], pileEl: HTMLElement, layout: 'stacked' | 'cascaded'): void {
    const faceDownOffset = this.getCardHeight() * 0.143;
    const faceUpOffset = this.getCardHeight() * 0.214;

    let yOffset = 0;
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const cv = this.cardViews.get(card.id);
      if (!cv) continue;

      cv.card.faceUp = card.faceUp;
      cv.updateFaceState();

      // Append to pile if not already there
      if (cv.element.parentElement !== pileEl) {
        pileEl.appendChild(cv.element);
      }

      cv.element.style.zIndex = String(i + 1);

      if (layout === 'cascaded') {
        cv.element.style.left = '0';
        cv.element.style.top = `${yOffset}px`;
        yOffset += card.faceUp ? faceUpOffset : faceDownOffset;
      } else {
        cv.element.style.left = '0';
        cv.element.style.top = '0';
      }
    }
  }

  private getAllCards(state: GameState): Card[] {
    const cards: Card[] = [];
    cards.push(...state.stock);
    cards.push(...state.waste);
    for (const f of state.foundations) cards.push(...f);
    for (const t of state.tableau) cards.push(...t);
    return cards;
  }

  getCardView(cardId: string): CardView | undefined {
    return this.cardViews.get(cardId);
  }

  getCardWidth(): number {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--card-width'));
  }

  getCardHeight(): number {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--card-height'));
  }

  getPileElement(pileType: string, pileIndex: number): HTMLElement | null {
    switch (pileType) {
      case 'stock': return this.pileElements.stock;
      case 'waste': return this.pileElements.waste;
      case 'foundation': return this.pileElements.foundations[pileIndex];
      case 'tableau': return this.pileElements.tableau[pileIndex];
      default: return null;
    }
  }

  getStockElement(): HTMLElement {
    return this.pileElements.stock;
  }

  getWasteElement(): HTMLElement {
    return this.pileElements.waste;
  }

  getFoundationElements(): HTMLElement[] {
    return this.pileElements.foundations;
  }

  getTableauElements(): HTMLElement[] {
    return this.pileElements.tableau;
  }

  getDropTargetAtPoint(x: number, y: number): { pileType: string; pileIndex: number } | null {
    // Check foundations first
    for (let i = 0; i < 4; i++) {
      const el = this.pileElements.foundations[i];
      const rect = el.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return { pileType: 'foundation', pileIndex: i };
      }
    }

    // Check tableau columns (use expanded rect for cascaded cards)
    const cardH = this.getCardHeight();
    for (let i = 0; i < 7; i++) {
      const el = this.pileElements.tableau[i];
      const rect = el.getBoundingClientRect();
      // Find the bottom of the last card in this column
      const lastCard = el.querySelector('.card:last-of-type') as HTMLElement | null;
      let bottom: number;
      if (lastCard) {
        const lastRect = lastCard.getBoundingClientRect();
        bottom = lastRect.bottom;
      } else {
        bottom = rect.top + cardH;
      }
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= bottom) {
        return { pileType: 'tableau', pileIndex: i };
      }
    }

    return null;
  }

  clearCardViews(): void {
    for (const [, cv] of this.cardViews) {
      cv.element.remove();
    }
    this.cardViews.clear();
  }

  showWin(): HTMLElement {
    const overlay = document.createElement('div');
    overlay.className = 'win-overlay';
    const text = document.createElement('div');
    text.className = 'win-text';
    text.textContent = 'YOU WIN!';
    overlay.appendChild(text);
    this.table.appendChild(overlay);
    return overlay;
  }
}
