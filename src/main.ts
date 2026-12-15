import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { LevelScene } from './scenes/LevelScene';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#04283f',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { gamepad: true, activePointers: 3 },
  scene: [LevelScene],
});
