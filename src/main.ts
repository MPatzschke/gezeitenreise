import Phaser from 'phaser';
import { synth } from './audio/synth';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { initAnalytics } from './services/Analytics';
import { BootScene } from './scenes/BootScene';
import { CharacterSelectScene } from './scenes/CharacterSelectScene';
import { LevelScene } from './scenes/LevelScene';
import { PauseScene } from './scenes/PauseScene';
import { ResultScene } from './scenes/ResultScene';
import { TitleScene } from './scenes/TitleScene';
import { WorldMapScene } from './scenes/WorldMapScene';

initAnalytics();
// Ton darf erst nach einer Nutzeraktion starten (Browser-Regel).
const unlock = () => synth.unlock();
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#04283f',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
  input: { gamepad: true, activePointers: 3 },
  scene: [
    BootScene,
    TitleScene,
    CharacterSelectScene,
    WorldMapScene,
    LevelScene,
    PauseScene,
    ResultScene,
  ],
});

// Nur im Entwicklungsmodus: Zugriff fuer Debugging und manuelle Tests.
if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
