import './style.css';
import { GameState } from './model/GameState.ts';
import { GameView } from './view/GameView.ts';
import { AnimationManager } from './view/AnimationManager.ts';
import { GameController } from './controller/GameController.ts';

const table = document.getElementById('table')!;
const state = new GameState();
const view = new GameView(table);
const animationManager = new AnimationManager();
const controller = new GameController(state, view, animationManager);

controller.newGame();
