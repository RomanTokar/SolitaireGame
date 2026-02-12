# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Dev Commands

- `npm run dev` — Start Vite dev server with HMR
- `npm run build` — Type-check with `tsc` then bundle with Vite
- `npm run preview` — Serve the production build locally
- No test runner or linter is configured

## Architecture

Klondike Solitaire built with Vite (vanilla-ts), GSAP animations, and pure DOM rendering (no framework). Cards are rendered as HTML elements with Unicode suit symbols.

### MVC + Command Pattern

**Model** (`src/model/`) — Pure game state, no DOM references:
- `GameState` holds mutable arrays: `stock`, `waste`, `foundations[4]`, `tableau[7]`
- `Card` has readonly `suit`/`rank`/`id` and mutable `faceUp`. ID format: `{rank}-{suit}`
- `Rules` contains static validation methods (all pure functions)

**View** (`src/view/`) — DOM rendering and animation:
- `GameView` owns a `Map<string, CardView>` keyed by card ID. `render(state)` rebuilds layout and reparents card elements into pile containers
- `CardView` creates the DOM element once in constructor (front with pip layout, back). `updateFaceState()` toggles CSS classes only
- `AnimationManager` wraps GSAP. Uses a `locked` flag to block user interaction during animations

**Controller** (`src/controller/`):
- `GameController` orchestrates game logic, wires up event listeners, and manages auto-complete
- `DragManager` handles pointer events for drag-and-drop. Reparents cards to `#table` during drag, `render()` reparents them back after drop

**Commands** (`src/command/`) — Undo support via Command pattern:
- `CommandHistory.push(cmd)` calls `execute()` then stores it. `undo()` pops and calls `undo()`
- Each command stores enough state to reverse itself (e.g., `didFlipCard`, `movedCards`)
- Commands directly mutate `GameState` arrays via `splice`/`push`/`pop`

### Data Flow

1. User action → Controller creates Command → `CommandHistory.push()` executes it
2. Command mutates `GameState` arrays (auto-flips revealed tableau cards)
3. Controller calls `view.render(state)` which repositions all card DOM elements
4. DragManager drop handler returns `boolean`: `true` = move accepted, `false` = snap back animation

### Key Implementation Details

- GSAP Flip plugin must be imported from `gsap/all` (not `gsap/Flip`) due to macOS case sensitivity
- Card dimensions come from CSS custom properties `--card-width` / `--card-height`, read at runtime via `getComputedStyle`
- Drop target hit testing: foundations use bounding rect; tableau extends to bottom of last card element
- Auto-complete triggers when stock and waste are empty and all tableau cards are face-up
