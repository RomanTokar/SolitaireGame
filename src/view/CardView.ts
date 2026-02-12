import { Card } from '../model/Card.ts';

// Standard pip positions for ranks 2-10.
// Each pip: [xPercent, yPercent, inverted?]
const PIP_LAYOUTS: Record<number, [number, number, boolean][]> = {
  2: [
    [50, 15, false],
    [50, 85, true],
  ],
  3: [
    [50, 15, false],
    [50, 50, false],
    [50, 85, true],
  ],
  4: [
    [30, 15, false],
    [70, 15, false],
    [30, 85, true],
    [70, 85, true],
  ],
  5: [
    [30, 15, false],
    [70, 15, false],
    [50, 50, false],
    [30, 85, true],
    [70, 85, true],
  ],
  6: [
    [30, 15, false],
    [70, 15, false],
    [30, 50, false],
    [70, 50, false],
    [30, 85, true],
    [70, 85, true],
  ],
  7: [
    [30, 15, false],
    [70, 15, false],
    [50, 33, false],
    [30, 50, false],
    [70, 50, false],
    [30, 85, true],
    [70, 85, true],
  ],
  8: [
    [30, 15, false],
    [70, 15, false],
    [50, 33, false],
    [30, 50, false],
    [70, 50, false],
    [50, 67, true],
    [30, 85, true],
    [70, 85, true],
  ],
  9: [
    [30, 12, false],
    [70, 12, false],
    [30, 37, false],
    [70, 37, false],
    [50, 50, false],
    [30, 63, true],
    [70, 63, true],
    [30, 88, true],
    [70, 88, true],
  ],
  10: [
    [30, 12, false],
    [70, 12, false],
    [50, 25, false],
    [30, 37, false],
    [70, 37, false],
    [30, 63, true],
    [70, 63, true],
    [50, 75, true],
    [30, 88, true],
    [70, 88, true],
  ],
};

export class CardView {
  readonly element: HTMLElement;
  readonly card: Card;

  constructor(card: Card) {
    this.card = card;
    this.element = document.createElement('div');
    this.element.className = `card ${card.faceUp ? 'face-up' : 'face-down'} ${card.color}`;
    this.element.dataset.cardId = card.id;

    const inner = document.createElement('div');
    inner.className = 'card-inner';

    inner.appendChild(this.createFront(card));
    inner.appendChild(this.createBack());

    this.element.appendChild(inner);
  }

  private createFront(card: Card): HTMLElement {
    const front = document.createElement('div');
    front.className = 'card-front';

    // Top-left corner
    const tlCorner = document.createElement('div');
    tlCorner.className = 'card-corner card-corner-tl';
    tlCorner.innerHTML = `<span class="corner-rank">${card.displayRank}</span><span class="corner-suit">${card.suitSymbol}</span>`;
    front.appendChild(tlCorner);

    // Bottom-right corner
    const brCorner = document.createElement('div');
    brCorner.className = 'card-corner card-corner-br';
    brCorner.innerHTML = `<span class="corner-rank">${card.displayRank}</span><span class="corner-suit">${card.suitSymbol}</span>`;
    front.appendChild(brCorner);

    // Center content
    if (card.rank === 1) {
      // Ace: large centered pip
      const ace = document.createElement('div');
      ace.className = 'card-ace-center';
      ace.textContent = card.suitSymbol;
      front.appendChild(ace);
    } else if (card.rank >= 11) {
      // Face cards: large centered symbol
      const face = document.createElement('div');
      face.className = 'card-face-center';
      face.textContent = card.suitSymbol;
      front.appendChild(face);
    } else {
      // Number cards: pip layout
      const pipsContainer = document.createElement('div');
      pipsContainer.className = 'card-pips';
      const layout = PIP_LAYOUTS[card.rank];
      if (layout) {
        for (const [x, y, inverted] of layout) {
          const pip = document.createElement('span');
          pip.className = 'pip';
          pip.textContent = card.suitSymbol;
          pip.style.left = `${x}%`;
          pip.style.top = `${y}%`;
          pip.style.transform = `translate(-50%, -50%)${inverted ? ' rotate(180deg)' : ''}`;
          pipsContainer.appendChild(pip);
        }
      }
      front.appendChild(pipsContainer);
    }

    return front;
  }

  private createBack(): HTMLElement {
    const back = document.createElement('div');
    back.className = 'card-back';
    return back;
  }

  updateFaceState(): void {
    if (this.card.faceUp) {
      this.element.classList.remove('face-down');
      this.element.classList.add('face-up');
    } else {
      this.element.classList.remove('face-up');
      this.element.classList.add('face-down');
    }
  }
}
