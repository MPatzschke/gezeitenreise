import Phaser from 'phaser';

/** Platzhalter-Texturen zur Laufzeit, keine Binaerdateien noetig. */
export function createPlaceholderTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);

  g.clear();
  g.fillStyle(0xff9f43, 1).fillEllipse(24, 16, 40, 24);
  g.fillTriangle(40, 16, 54, 4, 54, 28);
  g.fillStyle(0xffffff, 1).fillCircle(14, 12, 4);
  g.fillStyle(0x10222f, 1).fillCircle(15, 12, 2);
  g.generateTexture('player-fish', 56, 32);

  g.clear();
  g.fillStyle(0xffffff, 0.35).fillCircle(8, 8, 7);
  g.lineStyle(1, 0xffffff, 0.6).strokeCircle(8, 8, 7);
  g.generateTexture('bubble', 16, 16);

  g.clear();
  g.fillStyle(0xf4f1e8, 1).fillCircle(8, 8, 7);
  g.fillStyle(0xffffff, 0.8).fillCircle(5, 5, 2);
  g.generateTexture('pearl', 16, 16);

  g.destroy();
}
