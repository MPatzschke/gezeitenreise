import Phaser from 'phaser';
import type { Character, Episode } from '../content/schemas';
import { drawCharacter, drawCommonArt, drawDot, drawParallax, drawTiles } from './art';

function make(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (g: Phaser.GameObjects.Graphics) => void,
) {
  if (scene.textures.exists(key)) return; // echte Assets (assets.json) haben Vorrang
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

/** Platzhalter-Texturen zur Laufzeit, keine Binaerdateien noetig. */
export function createCommonTextures(scene: Phaser.Scene): void {
  drawCommonArt(scene);
  drawDot(scene);
  make(scene, 'bubble', 16, 16, (g) => {
    g.fillStyle(0xffffff, 0.3).fillCircle(8, 8, 7);
    g.lineStyle(1, 0xffffff, 0.7).strokeCircle(8, 8, 7);
  });
  make(scene, 'pearl', 16, 16, (g) => {
    g.fillStyle(0xf4f1e8, 1).fillCircle(8, 8, 7);
    g.fillStyle(0xffffff, 0.9).fillCircle(5, 5, 2);
  });
  make(scene, 'shell', 28, 24, (g) => {
    g.fillStyle(0xff7eb6, 1).fillTriangle(14, 2, 2, 22, 26, 22);
    g.fillStyle(0xffc2dd, 1).fillTriangle(14, 6, 8, 22, 20, 22);
    g.lineStyle(2, 0xc2487f, 1).strokeTriangle(14, 2, 2, 22, 26, 22);
  });
  make(scene, 'heart', 24, 22, (g) => {
    g.fillStyle(0xff4d6d, 1)
      .fillCircle(7, 8, 6)
      .fillCircle(17, 8, 6)
      .fillTriangle(1, 11, 23, 11, 12, 21);
  });
  make(scene, 'shield', 24, 24, (g) => {
    g.fillStyle(0x7ee8ff, 0.5).fillCircle(12, 12, 11);
    g.lineStyle(2, 0xffffff, 0.9).strokeCircle(12, 12, 11);
  });
  make(scene, 'turbo', 24, 24, (g) => {
    g.fillStyle(0xffd23f, 1).fillCircle(12, 12, 11);
    g.fillStyle(0xe8590c, 1)
      .fillTriangle(14, 3, 6, 14, 12, 14)
      .fillTriangle(10, 21, 18, 10, 12, 10);
  });
  make(scene, 'glow', 24, 24, (g) => {
    g.fillStyle(0xfff3a3, 0.4).fillCircle(12, 12, 11);
    g.fillStyle(0xffffff, 1).fillCircle(12, 12, 5);
  });
  make(scene, 'crab', 36, 26, (g) => {
    g.fillStyle(0xe5484d, 1).fillEllipse(18, 16, 28, 16);
    g.fillRect(2, 4, 6, 8).fillRect(28, 4, 6, 8);
    g.fillStyle(0xffffff, 1).fillCircle(13, 8, 3).fillCircle(23, 8, 3);
    g.fillStyle(0x10222f, 1).fillCircle(13, 8, 1.5).fillCircle(23, 8, 1.5);
  });
  make(scene, 'urchin', 34, 34, (g) => {
    g.fillStyle(0x3b2a5a, 1);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillTriangle(
        17 + Math.cos(a - 0.15) * 9,
        17 + Math.sin(a - 0.15) * 9,
        17 + Math.cos(a + 0.15) * 9,
        17 + Math.sin(a + 0.15) * 9,
        17 + Math.cos(a) * 17,
        17 + Math.sin(a) * 17,
      );
    }
    g.fillCircle(17, 17, 10);
  });
  make(scene, 'jelly', 32, 40, (g) => {
    g.fillStyle(0xc77dff, 0.9).fillEllipse(16, 12, 28, 22);
    g.lineStyle(2, 0xe0aaff, 0.9);
    for (let i = 0; i < 4; i++) g.lineBetween(7 + i * 6, 20, 7 + i * 6, 38);
  });
  make(scene, 'flag', 24, 48, (g) => {
    g.fillStyle(0x6c757d, 1).fillRect(10, 4, 4, 44);
    g.fillStyle(0xadb5bd, 1).fillTriangle(14, 4, 14, 20, 28, 12);
  });
  make(scene, 'flag-on', 24, 48, (g) => {
    g.fillStyle(0x6c757d, 1).fillRect(10, 4, 4, 44);
    g.fillStyle(0xffd23f, 1).fillTriangle(14, 4, 14, 20, 28, 12);
  });
  make(scene, 'goal', 64, 96, (g) => {
    g.lineStyle(6, 0x7ee8ff, 1).strokeEllipse(32, 48, 48, 88);
    g.lineStyle(3, 0xffffff, 0.8).strokeEllipse(32, 48, 32, 70);
    g.fillStyle(0x7ee8ff, 0.25).fillEllipse(32, 48, 44, 84);
  });
}

/** Figuren-Textur je nach Form und Farben aus den Daten. */
export function createCharacterTexture(scene: Phaser.Scene, c: Character): string {
  return drawCharacter(scene, c);
}

export function createEpisodeTextures(scene: Phaser.Scene, e: Episode): void {
  drawParallax(scene, `bg-far-${e.id}`, e.theme.far, 360, 70, 0.6, 1, 'spires');
  drawParallax(scene, `bg-mid-${e.id}`, e.theme.mid, 420, 60, 0.7, 2.2, 'coral');
  drawParallax(scene, `bg-near-${e.id}`, e.theme.near, 500, 40, 0.85, 4.1, 'kelp');
}

/** Kachelsatz je Episode (8 Kacheln): Fels, Boden, Eis, Holz, Muell, Schlot, Koralle, Tor. */
export function createTilesTexture(scene: Phaser.Scene, e: Episode): string {
  return drawTiles(scene, `tiles-${e.id}`, e.theme.rock ?? '#5b6e86', e.theme.ground ?? '#e0c58f');
}

export function createFeatureTextures(scene: Phaser.Scene): void {
  make(scene, 'kelp', 32, 64, (g) => {
    g.lineStyle(5, 0x2f9e44, 1);
    for (const x of [6, 16, 26]) {
      g.beginPath()
        .moveTo(x, 64)
        .lineTo(x + 6, 40)
        .lineTo(x - 4, 20)
        .lineTo(x + 3, 0)
        .strokePath();
    }
  });
  make(scene, 'clam-closed', 64, 30, (g) => {
    g.fillStyle(0x8a6a8f, 1)
      .fillEllipse(32, 20, 60, 22)
      .fillStyle(0x5e4663, 1)
      .fillRect(2, 18, 60, 3);
  });
  make(scene, 'clam-open', 64, 40, (g) => {
    g.fillStyle(0xff7eb6, 1).fillEllipse(32, 30, 60, 14);
    g.fillStyle(0xc2487f, 1).fillTriangle(2, 28, 12, 4, 32, 26).fillTriangle(62, 28, 52, 4, 32, 26);
    g.fillStyle(0xf4f1e8, 1).fillCircle(32, 24, 7);
  });
  make(scene, 'ink', 128, 128, (g) => {
    for (let r = 60; r > 0; r -= 6) g.fillStyle(0x2a1055, 0.1).fillCircle(64, 64, r);
  });
  make(scene, 'hook', 24, 30, (g) => {
    g.lineStyle(5, 0xb8c0cc, 1)
      .beginPath()
      .arc(12, 16, 8, Math.PI * 0.1, Math.PI * 1.1)
      .strokePath();
    g.fillStyle(0xb8c0cc, 1).fillRect(10, 0, 4, 10).fillTriangle(2, 20, 10, 30, 8, 18);
  });
  make(scene, 'hunter', 54, 28, (g) => {
    g.fillStyle(0x7a2e5a, 1).fillEllipse(24, 14, 44, 22).fillTriangle(40, 14, 54, 2, 54, 26);
    g.fillStyle(0xffe08a, 1).fillCircle(11, 11, 4);
    g.fillStyle(0x10222f, 1).fillCircle(10, 11, 2);
    g.fillStyle(0xffffff, 1).fillTriangle(2, 17, 8, 17, 5, 23).fillTriangle(10, 18, 16, 18, 13, 24);
  });
  make(scene, 'gull', 48, 26, (g) => {
    g.fillStyle(0xf4f4f4, 1).fillEllipse(24, 16, 30, 14);
    g.fillTriangle(8, 12, 24, 0, 26, 14).fillTriangle(40, 12, 24, 0, 22, 14);
    g.fillStyle(0xffb703, 1).fillTriangle(2, 14, 10, 12, 10, 18);
    g.fillStyle(0x10222f, 1).fillCircle(11, 12, 1.5);
  });
  make(scene, 'lamp-off', 28, 34, (g) => {
    g.fillStyle(0x4a5a78, 1).fillRect(12, 14, 4, 20).fillCircle(14, 10, 9);
  });
  make(scene, 'lamp-on', 28, 34, (g) => {
    g.fillStyle(0x4a5a78, 1).fillRect(12, 14, 4, 20);
    g.fillStyle(0xfff3a3, 0.5).fillCircle(14, 10, 13).fillStyle(0xffffff, 1).fillCircle(14, 10, 8);
  });
  make(scene, 'light', 256, 256, (g) => {
    for (let r = 128; r > 0; r -= 4) g.fillStyle(0xffffff, 0.06).fillCircle(128, 128, r);
  });
  make(scene, 'orb', 22, 22, (g) => {
    g.fillStyle(0xe0aaff, 0.5).fillCircle(11, 11, 10).fillStyle(0xffffff, 1).fillCircle(11, 11, 5);
  });
  make(scene, 'net-shot', 30, 30, (g) => {
    g.lineStyle(2, 0xd9c9a3, 1).strokeCircle(15, 15, 13);
    g.lineBetween(2, 15, 28, 15)
      .lineBetween(15, 2, 15, 28)
      .lineBetween(6, 6, 24, 24)
      .lineBetween(24, 6, 6, 24);
  });
  make(scene, 'debris', 34, 30, (g) => {
    g.fillStyle(0x6d6a55, 1).fillRect(2, 6, 30, 22).fillStyle(0x9aa5b1, 1).fillRect(6, 10, 10, 6);
    g.fillStyle(0xd9a441, 1).fillRect(18, 16, 10, 8);
  });
  make(scene, 'net', 32, 32, (g) => {
    g.lineStyle(2, 0xd9c9a3, 0.9);
    g.lineBetween(0, 0, 32, 32).lineBetween(32, 0, 0, 32).strokeRect(0, 0, 32, 32);
  });
  make(scene, 'whirl', 128, 128, (g) => {
    g.lineStyle(6, 0xffffff, 0.5);
    for (let arm = 0; arm < 3; arm++) {
      g.beginPath();
      for (let i = 0; i < 40; i++) {
        const a = arm * 2.094 + i * 0.16;
        const r = 4 + i * 1.5;
        const x = 64 + Math.cos(a) * r;
        const y = 64 + Math.sin(a) * r;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
    }
  });
  make(scene, 'vent', 40, 24, (g) => {
    g.fillStyle(0x3a1818, 1)
      .fillTriangle(0, 24, 40, 24, 20, 2)
      .fillStyle(0xff7b3a, 1)
      .fillEllipse(20, 5, 14, 5);
  });
  const boss = (key: string, body: number, accent: number, eye: number) =>
    make(scene, key, 170, 130, (g) => {
      g.fillStyle(body, 1).fillEllipse(85, 70, 150, 100);
      g.fillStyle(accent, 1)
        .fillEllipse(85, 96, 120, 36)
        .fillTriangle(50, 25, 62, 0, 74, 25)
        .fillTriangle(96, 25, 108, 0, 120, 25);
      g.fillStyle(0xffffff, 1).fillCircle(60, 60, 16).fillCircle(110, 60, 16);
      g.fillStyle(eye, 1).fillCircle(64, 62, 8).fillCircle(106, 62, 8);
      g.lineStyle(4, 0x10222f, 1).lineBetween(58, 100, 112, 100);
    });
  boss('boss-netmaster', 0x8c8f99, 0xe8590c, 0x10222f);
  boss('boss-lightqueen', 0x9d4edd, 0xffd166, 0x10222f);
  boss('boss-trashgiant', 0x6d6a55, 0x4f772d, 0xe5484d);
  boss('boss-greatsuck', 0x1d3b6e, 0x7ee8ff, 0xffffff);
}
