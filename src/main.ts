import Phaser from 'phaser';
import { synth } from './audio/synth';
import { GAME_HEIGHT, GAME_WIDTH, isTouchDevice } from './config';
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
// iOS entsperrt Ton nur bei touchend/click, nicht bei pointerdown.
window.addEventListener('touchend', unlock);
window.addEventListener('click', unlock);
// Langes Druecken oeffnet sonst das Kontextmenue.
window.addEventListener('contextmenu', (e) => e.preventDefault());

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

// Seite im Hintergrund, Handy im Hochformat oder Bildschirm gesperrt: Spiel pausieren statt weiterlaufen.
const autoPause = () => (game.scene.getScene('Level') as LevelScene | null)?.autoPause();
game.events.on(Phaser.Core.Events.HIDDEN, autoPause);
window
  .matchMedia('(orientation: portrait) and (max-width: 820px) and (pointer: coarse)')
  .addEventListener('change', (e) => {
    if (e.matches) autoPause();
  });

// Handy im Hochformat gestartet und dann gedreht: die breite Bildflaeche kennt das Spiel erst nach einem Neuladen.
// Nur im Menue (nicht mitten im Level) und nur bei Touch-Geraeten, damit Fenstergroessen am Rechner nichts ausloesen.
let resizeTimer: number | undefined;
window.addEventListener('resize', () => {
  if (!isTouchDevice) return;
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    const want = Math.round(
      GAME_HEIGHT * Math.min(2.2, Math.max(16 / 9, innerWidth / innerHeight)),
    );
    const inLevel = game.scene
      .getScenes(true)
      .some((sc) => ['Level', 'Pause'].includes(sc.scene.key));
    if (innerWidth > innerHeight && Math.abs(want - GAME_WIDTH) > 60 && !inLevel) location.reload();
  }, 500);
});

// Nur im Entwicklungsmodus: Zugriff fuer Debugging und manuelle Tests.
if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
