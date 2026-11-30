import Phaser from 'phaser';
import BootScene from './scenes/BootScene.js';
import GameScene from './scenes/GameScene.js';
import MenuScene from './scenes/MenuScene.js';
import LobbyScene from './scenes/LobbyScene.js';
import IntroScene from './scenes/IntroScene.js';
import ComicScene from './scenes/ComicScene.js';
import SettingsScene from './scenes/SettingsScene.js';
import { CRAZYGAMES } from './data/platform.js';

// CrazyGames: no text selection or magnifier on the page.
if (CRAZYGAMES) {
  const css = document.createElement('style');
  css.textContent = 'body { -webkit-user-select: none; -moz-user-select: none; -ms-user-select: none; user-select: none; -webkit-touch-callout: none; }';
  document.head.appendChild(css);
}

const config = {
  type: Phaser.AUTO,          // WebGL if available, else Canvas
  parent: 'game',             // the <div id="game"> in index.html
  width: 1280,
  height: 720,
  backgroundColor: '#1a1a2e',
  scale: {
    mode: Phaser.Scale.FIT,   // scale to fit the window, keep 16:9
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 800 },    // placeholder, tuned in Phase 1
      debug: false,
    },
  },
  scene: [BootScene, MenuScene, LobbyScene, GameScene, IntroScene, ComicScene, SettingsScene], // first in the list starts first
};

const game = new Phaser.Game(config);
// Test builds only (npm run build:test): the browser tests drive the game
// through this. Never in the itch.io or CrazyGames builds.
if (import.meta.env.MODE === 'test') window.__game = game;
export default game;