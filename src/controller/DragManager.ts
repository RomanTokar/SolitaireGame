import gsap from 'gsap';
import { GameState } from '../model/GameState.ts';
import { GameView } from '../view/GameView.ts';
import { AnimationManager } from '../view/AnimationManager.ts';

export interface DragData {
  cardIds: string[];
  elements: HTMLElement[];
  sourcePileType: string;
  sourcePileIndex: number;
  startPositions: { left: number; top: number }[];
  startZIndices: string[];
  startParent: HTMLElement;
  offsetX: number;
  offsetY: number;
}

export type DropHandler = (dragData: DragData, targetPileType: string, targetPileIndex: number) => boolean;

export class DragManager {
  private state: GameState;
  private view: GameView;
  private animationManager: AnimationManager;
  private dragData: DragData | null = null;
  private onDrop: DropHandler | null = null;
  private tableEl: HTMLElement;

  constructor(state: GameState, view: GameView, animationManager: AnimationManager) {
    this.state = state;
    this.view = view;
    this.animationManager = animationManager;
    this.tableEl = document.getElementById('table')!;

    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
  }

  setDropHandler(handler: DropHandler): void {
    this.onDrop = handler;
  }

  enable(): void {
    this.tableEl.addEventListener('pointerdown', this.onPointerDown);
  }

  disable(): void {
    this.tableEl.removeEventListener('pointerdown', this.onPointerDown);
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.animationManager.locked) return;
    if (this.dragData) return;

    const cardEl = (e.target as HTMLElement).closest('.card') as HTMLElement | null;
    if (!cardEl) return;

    const cardId = cardEl.dataset.cardId;
    if (!cardId) return;

    const loc = this.state.findCard(cardId);
    if (!loc) return;

    const pile = this.state.getPile(loc.pileType, loc.pileIndex);
    const card = pile[loc.position];
    if (!card.faceUp) return;

    // Determine which cards to pick up
    let cardIds: string[];
    let elements: HTMLElement[];

    if (loc.pileType === 'waste') {
      if (loc.position !== pile.length - 1) return;
      cardIds = [cardId];
      elements = [cardEl];
    } else if (loc.pileType === 'foundation') {
      if (loc.position !== pile.length - 1) return;
      cardIds = [cardId];
      elements = [cardEl];
    } else if (loc.pileType === 'tableau') {
      const cardsToGrab = pile.slice(loc.position);
      cardIds = cardsToGrab.map(c => c.id);
      elements = cardIds.map(id => this.view.getCardView(id)!.element);
    } else {
      return;
    }

    const parentEl = cardEl.parentElement!;

    // Save current positions and z-indices relative to parent pile
    const startPositions = elements.map(el => ({
      left: parseFloat(el.style.left) || 0,
      top: parseFloat(el.style.top) || 0,
    }));
    const startZIndices = elements.map(el => el.style.zIndex);

    const cardRect = cardEl.getBoundingClientRect();
    const tableRect = this.tableEl.getBoundingClientRect();

    this.dragData = {
      cardIds,
      elements,
      sourcePileType: loc.pileType,
      sourcePileIndex: loc.pileIndex,
      startPositions,
      startZIndices,
      startParent: parentEl,
      offsetX: e.clientX - cardRect.left,
      offsetY: e.clientY - cardRect.top,
    };

    // Reparent all elements to the table for absolute positioning
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      const rect = el.getBoundingClientRect();
      el.classList.add('dragging');
      this.tableEl.appendChild(el);
      el.style.left = `${rect.left - tableRect.left}px`;
      el.style.top = `${rect.top - tableRect.top}px`;
      el.style.zIndex = `${1000 + i}`;
    }

    cardEl.setPointerCapture(e.pointerId);
    document.addEventListener('pointermove', this.onPointerMove);
    document.addEventListener('pointerup', this.onPointerUp);
    e.preventDefault();
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.dragData) return;

    const tableRect = this.tableEl.getBoundingClientRect();
    const baseX = e.clientX - tableRect.left - this.dragData.offsetX;
    const baseY = e.clientY - tableRect.top - this.dragData.offsetY;

    for (let i = 0; i < this.dragData.elements.length; i++) {
      const el = this.dragData.elements[i];
      const yOff = this.dragData.startPositions[i].top - this.dragData.startPositions[0].top;
      gsap.set(el, { left: baseX, top: baseY + yOff });
    }
  }

  private onPointerUp(e: PointerEvent): void {
    document.removeEventListener('pointermove', this.onPointerMove);
    document.removeEventListener('pointerup', this.onPointerUp);

    if (!this.dragData) return;
    const dragData = this.dragData;
    this.dragData = null;

    for (const el of dragData.elements) {
      el.classList.remove('dragging');
    }

    const target = this.view.getDropTargetAtPoint(e.clientX, e.clientY);

    let handled = false;
    if (target && this.onDrop) {
      handled = this.onDrop(dragData, target.pileType, target.pileIndex);
    }

    if (!handled) {
      this.snapBack(dragData);
    }
  }

  private snapBack(dragData: DragData): void {
    const tableRect = this.tableEl.getBoundingClientRect();
    const pileRect = dragData.startParent.getBoundingClientRect();
    const pileOffsetX = pileRect.left - tableRect.left;
    const pileOffsetY = pileRect.top - tableRect.top;

    const targets = dragData.startPositions.map(pos => ({
      left: pileOffsetX + pos.left,
      top: pileOffsetY + pos.top,
    }));

    this.animationManager.snapBack(dragData.elements, targets).then(() => {
      // Reparent back to pile and restore original z-indices
      for (let i = 0; i < dragData.elements.length; i++) {
        const el = dragData.elements[i];
        dragData.startParent.appendChild(el);
        el.style.left = `${dragData.startPositions[i].left}px`;
        el.style.top = `${dragData.startPositions[i].top}px`;
        el.style.zIndex = dragData.startZIndices[i];
      }
    });
  }
}
