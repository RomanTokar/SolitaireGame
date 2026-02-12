import { GameState } from '../model/GameState.ts';
import { Rules } from '../model/Rules.ts';
import { GameView } from '../view/GameView.ts';
import { AnimationManager } from '../view/AnimationManager.ts';
import { CommandHistory } from '../command/CommandHistory.ts';
import { DrawCommand } from '../command/DrawCommand.ts';
import { ResetStockCommand } from '../command/ResetStockCommand.ts';
import { MoveToTableauCommand } from '../command/MoveToTableauCommand.ts';
import { MoveToFoundationCommand } from '../command/MoveToFoundationCommand.ts';
import { DragManager, DragData } from './DragManager.ts';

export class GameController {
  private state: GameState;
  private view: GameView;
  private animationManager: AnimationManager;
  private commandHistory: CommandHistory;
  private dragManager: DragManager;
  private autoCompleting = false;

  constructor(
    state: GameState,
    view: GameView,
    animationManager: AnimationManager,
  ) {
    this.state = state;
    this.view = view;
    this.animationManager = animationManager;
    this.commandHistory = new CommandHistory();
    this.dragManager = new DragManager(state, view, animationManager);

    this.dragManager.setDropHandler(this.handleDrop.bind(this));
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    // Stock click
    this.view.getStockElement().addEventListener('click', () => {
      if (this.animationManager.locked) return;
      this.handleStockClick();
    });

    // Waste double-click
    this.view.getWasteElement().addEventListener('dblclick', (e) => {
      if (this.animationManager.locked) return;
      const cardEl = (e.target as HTMLElement).closest('.card') as HTMLElement | null;
      if (cardEl) {
        this.handleDoubleClick(cardEl.dataset.cardId!);
      }
    });

    // Tableau double-click
    for (const tabEl of this.view.getTableauElements()) {
      tabEl.addEventListener('dblclick', (e) => {
        if (this.animationManager.locked) return;
        const cardEl = (e.target as HTMLElement).closest('.card') as HTMLElement | null;
        if (cardEl) {
          this.handleDoubleClick(cardEl.dataset.cardId!);
        }
      });
    }

    // New Game button
    document.getElementById('new-game-btn')!.addEventListener('click', () => {
      this.newGame();
    });

    // Undo button
    document.getElementById('undo-btn')!.addEventListener('click', () => {
      this.undo();
    });

    // Resize handler
    window.addEventListener('resize', () => {
      this.view.render(this.state);
    });
  }

  async newGame(): Promise<void> {
    this.autoCompleting = false;
    this.animationManager.forceUnlock();
    this.commandHistory.clear();
    this.view.clearCardViews();

    // Remove win overlay if exists
    const overlay = document.querySelector('.win-overlay');
    if (overlay) overlay.remove();

    this.state.deal();
    this.view.render(this.state);

    // Deal animation
    const cardElements: HTMLElement[][] = [];
    for (let col = 0; col < 7; col++) {
      const colCards: HTMLElement[] = [];
      for (const card of this.state.tableau[col]) {
        const cv = this.view.getCardView(card.id);
        if (cv) colCards.push(cv.element);
      }
      cardElements.push(colCards);
    }
    await this.animationManager.dealAnimation(cardElements);

    this.dragManager.enable();
  }

  private handleStockClick(): void {
    if (Rules.canDrawFromStock(this.state.stock)) {
      // Capture position of top stock card before the command moves it
      const topStock = this.state.stock[this.state.stock.length - 1];
      const stockCv = this.view.getCardView(topStock.id);
      const stockRect = stockCv
        ? stockCv.element.getBoundingClientRect()
        : this.view.getStockElement().getBoundingClientRect();

      this.commandHistory.push(new DrawCommand(this.state));
      this.view.render(this.state);

      // Animate slide from stock to waste, then flip
      const topWaste = this.state.waste[this.state.waste.length - 1];
      const cv = this.view.getCardView(topWaste.id);
      if (cv) {
        this.animationManager.drawCardAnimation(
          cv.element,
          stockRect,
          this.view.getWasteElement(),
        );
      }
    } else if (Rules.canResetStock(this.state.stock, this.state.waste)) {
      this.commandHistory.push(new ResetStockCommand(this.state));
      this.view.render(this.state);
    }
  }

  private handleDoubleClick(cardId: string): void {
    const loc = this.state.findCard(cardId);
    if (!loc) return;

    const pile = this.state.getPile(loc.pileType, loc.pileIndex);
    const card = pile[loc.position];
    if (!card.faceUp) return;

    // Only allow double-click on top card
    if (loc.position !== pile.length - 1) return;

    // Try to move to foundation
    for (let i = 0; i < 4; i++) {
      if (Rules.canMoveToFoundation(card, this.state.foundations[i])) {
        this.commandHistory.push(
          new MoveToFoundationCommand(this.state, loc.pileType, loc.pileIndex, i)
        );
        this.view.render(this.state);
        this.checkWin();
        this.checkAutoComplete();
        return;
      }
    }

    // Try to move to tableau (single card from waste)
    if (loc.pileType === 'waste') {
      for (let i = 0; i < 7; i++) {
        if (Rules.canMoveToTableau([card], this.state.tableau[i])) {
          this.commandHistory.push(
            new MoveToTableauCommand(this.state, loc.pileType, loc.pileIndex, i, 1)
          );
          this.view.render(this.state);
          return;
        }
      }
    }
  }

  private handleDrop(dragData: DragData, targetPileType: string, targetPileIndex: number): boolean {
    const sourcePile = this.state.getPile(dragData.sourcePileType, dragData.sourcePileIndex);
    const cardCount = dragData.cardIds.length;

    if (targetPileType === 'foundation') {
      if (cardCount !== 1) return false;

      const card = sourcePile[sourcePile.length - 1];
      if (!Rules.canMoveToFoundation(card, this.state.foundations[targetPileIndex])) return false;

      this.commandHistory.push(
        new MoveToFoundationCommand(
          this.state,
          dragData.sourcePileType,
          dragData.sourcePileIndex,
          targetPileIndex,
        )
      );
      this.view.render(this.state);
      this.checkWin();
      this.checkAutoComplete();
      return true;
    }

    if (targetPileType === 'tableau') {
      if (dragData.sourcePileType === 'tableau' && dragData.sourcePileIndex === targetPileIndex) {
        return false;
      }

      const cardsToMove = sourcePile.slice(sourcePile.length - cardCount);
      if (!Rules.canMoveToTableau(cardsToMove, this.state.tableau[targetPileIndex])) return false;

      this.commandHistory.push(
        new MoveToTableauCommand(
          this.state,
          dragData.sourcePileType,
          dragData.sourcePileIndex,
          targetPileIndex,
          cardCount,
        )
      );
      this.view.render(this.state);
      this.checkAutoComplete();
      return true;
    }

    return false;
  }

  private undo(): void {
    if (this.animationManager.locked) return;
    if (!this.commandHistory.canUndo()) return;
    this.autoCompleting = false;
    this.commandHistory.undo();
    this.view.render(this.state);
  }

  private async checkWin(): Promise<void> {
    if (this.state.isWon()) {
      this.dragManager.disable();
      const overlay = this.view.showWin();
      await this.animationManager.winAnimation(overlay);
    }
  }

  private checkAutoComplete(): void {
    if (this.state.stock.length > 0 || this.state.waste.length > 0) return;

    const allFaceUp = this.state.tableau.every(col =>
      col.every(card => card.faceUp)
    );

    if (allFaceUp && !this.autoCompleting) {
      this.autoCompleting = true;
      this.runAutoComplete();
    }
  }

  private async runAutoComplete(): Promise<void> {
    let moved = true;
    while (moved && this.autoCompleting) {
      moved = false;

      for (let col = 0; col < 7; col++) {
        const tableau = this.state.tableau[col];
        if (tableau.length === 0) continue;

        const topCard = tableau[tableau.length - 1];
        for (let f = 0; f < 4; f++) {
          if (Rules.canMoveToFoundation(topCard, this.state.foundations[f])) {
            this.commandHistory.push(
              new MoveToFoundationCommand(this.state, 'tableau', col, f)
            );
            this.view.render(this.state);
            moved = true;
            await new Promise(resolve => setTimeout(resolve, 100));
            break;
          }
        }
      }
    }

    this.checkWin();
  }
}
