import gsap from 'gsap';
import { Flip } from 'gsap/all';
import { ANIM_MOVE_DURATION, ANIM_FLIP_DURATION, ANIM_DEAL_STAGGER, ANIM_SNAP_DURATION } from '../util/constants.ts';

gsap.registerPlugin(Flip);

export class AnimationManager {
  private _locked = false;

  get locked(): boolean {
    return this._locked;
  }

  async moveCards(elements: HTMLElement[], targetPile: HTMLElement, positions: { left: string; top: string; zIndex: string }[]): Promise<void> {
    if (elements.length === 0) return;
    this._locked = true;

    const state = Flip.getState(elements);

    // Reparent to target pile
    for (let i = 0; i < elements.length; i++) {
      targetPile.appendChild(elements[i]);
      elements[i].style.left = positions[i].left;
      elements[i].style.top = positions[i].top;
      elements[i].style.zIndex = positions[i].zIndex;
    }

    await Flip.from(state, {
      duration: ANIM_MOVE_DURATION,
      ease: 'power2.out',
      absolute: true,
      onComplete: () => {
        this._locked = false;
      },
    });
  }

  async flipCard(element: HTMLElement, toFaceUp: boolean): Promise<void> {
    this._locked = true;
    const halfDuration = ANIM_FLIP_DURATION / 2;

    return new Promise<void>((resolve) => {
      gsap.to(element, {
        scaleX: 0,
        duration: halfDuration,
        ease: 'power1.in',
        onComplete: () => {
          // Toggle face state
          if (toFaceUp) {
            element.classList.remove('face-down');
            element.classList.add('face-up');
          } else {
            element.classList.remove('face-up');
            element.classList.add('face-down');
          }

          gsap.to(element, {
            scaleX: 1,
            duration: halfDuration,
            ease: 'power1.out',
            onComplete: () => {
              this._locked = false;
              resolve();
            },
          });
        },
      });
    });
  }

  async dealAnimation(cardElements: HTMLElement[][]): Promise<void> {
    this._locked = true;

    const allAnims: gsap.core.Tween[] = [];
    let delay = 0;

    for (let col = 0; col < cardElements.length; col++) {
      for (let row = 0; row < cardElements[col].length; row++) {
        const el = cardElements[col][row];
        const targetLeft = el.style.left;
        const targetTop = el.style.top;

        // Start from stock position offset
        gsap.set(el, { left: 0, top: 0, opacity: 0 });

        const tween = gsap.to(el, {
          left: targetLeft,
          top: targetTop,
          opacity: 1,
          duration: 0.2,
          delay,
          ease: 'power2.out',
        });

        allAnims.push(tween);
        delay += ANIM_DEAL_STAGGER;
      }
    }

    return new Promise<void>((resolve) => {
      if (allAnims.length === 0) {
        this._locked = false;
        resolve();
        return;
      }
      const lastAnim = allAnims[allAnims.length - 1];
      lastAnim.eventCallback('onComplete', () => {
        this._locked = false;
        resolve();
      });
    });
  }

  async snapBack(elements: HTMLElement[], originalPositions: { left: number; top: number }[]): Promise<void> {
    this._locked = true;

    const anims = elements.map((el, i) =>
      gsap.to(el, {
        left: originalPositions[i].left,
        top: originalPositions[i].top,
        duration: ANIM_SNAP_DURATION,
        ease: 'back.out(2)',
      })
    );

    return new Promise<void>((resolve) => {
      if (anims.length === 0) {
        this._locked = false;
        resolve();
        return;
      }
      anims[anims.length - 1].eventCallback('onComplete', () => {
        this._locked = false;
        resolve();
      });
    });
  }

  async drawCardAnimation(element: HTMLElement, stockRect: DOMRect, wastePile: HTMLElement): Promise<void> {
    this._locked = true;

    // Card is already in waste pile after render(); compute its destination
    const wasteRect = wastePile.getBoundingClientRect();
    const destX = parseFloat(element.style.left) || 0;
    const destY = parseFloat(element.style.top) || 0;

    // Compute where stock was relative to waste pile
    const fromX = stockRect.left - wasteRect.left;
    const fromY = stockRect.top - wasteRect.top;

    // Ensure face-down for the slide
    element.classList.remove('face-up');
    element.classList.add('face-down');

    // Animate from stock position to waste position
    gsap.set(element, { left: fromX, top: fromY });
    await gsap.to(element, {
      left: destX,
      top: destY,
      duration: ANIM_MOVE_DURATION,
      ease: 'power2.out',
    });

    // Now flip face-up at the destination
    this._locked = false;
    await this.flipCard(element, true);
  }

  async winAnimation(overlay: HTMLElement): Promise<void> {
    return new Promise<void>((resolve) => {
      gsap.to(overlay, {
        opacity: 1,
        duration: 0.5,
        ease: 'power2.out',
      });

      const text = overlay.querySelector('.win-text');
      if (text) {
        gsap.fromTo(text, {
          scale: 0.3,
          rotation: -10,
        }, {
          scale: 1,
          rotation: 0,
          duration: 0.8,
          ease: 'elastic.out(1, 0.5)',
          delay: 0.2,
          onComplete: () => resolve(),
        });
      } else {
        resolve();
      }
    });
  }

  forceUnlock(): void {
    this._locked = false;
  }
}
