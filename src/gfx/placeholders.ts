import Phaser from 'phaser';
import type { Character, Episode } from '../content/schemas';

const num = (hex: string): number => parseInt(hex.slice(1), 16);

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
  make(scene, 'tiles-tex', 128, 32, (g) => {
    const tile = (i: number, base: number, dark: number) => {
      g.fillStyle(base, 1).fillRect(i * 32, 0, 32, 32);
      g.fillStyle(dark, 1);
      for (let k = 0; k < 6; k++)
        g.fillRect(i * 32 + ((k * 11 + i * 5) % 28), (k * 7 + 3) % 28, 4, 3);
      g.lineStyle(1, dark, 0.8).strokeRect(i * 32 + 0.5, 0.5, 31, 31);
    };
    tile(0, 0x5b6e86, 0x3e4d63); // 1 Fels
    tile(1, 0xe0c58f, 0xc4a468); // 2 Sand
    tile(2, 0xbfe9f5, 0x8fcfe3); // 3 Eis
    tile(3, 0x9a6b3f, 0x6b4526); // 4 Holz
    g.lineStyle(2, 0x6b4526, 1);
    for (let y = 8; y < 32; y += 8) g.lineBetween(96, y, 128, y);
  });
}

/** Figuren-Textur je nach Form und Farben aus den Daten. */
export function createCharacterTexture(scene: Phaser.Scene, c: Character): string {
  const key = `char-${c.id}`;
  const body = num(c.colors.body);
  const accent = num(c.colors.accent);
  make(scene, key, 64, 40, (g) => {
    switch (c.shape) {
      case 'turtle':
        g.fillStyle(0x9bd18b, 1).fillEllipse(14, 34, 16, 8).fillEllipse(42, 34, 16, 8);
        g.fillStyle(body, 1).fillEllipse(30, 22, 44, 28);
        g.fillStyle(accent, 1).fillCircle(22, 20, 5).fillCircle(34, 20, 5).fillCircle(28, 28, 4);
        g.fillStyle(0x9bd18b, 1).fillCircle(54, 20, 8);
        g.fillStyle(0xffffff, 1).fillCircle(57, 18, 3);
        g.fillStyle(0x10222f, 1).fillCircle(58, 18, 1.5);
        break;
      case 'shark':
        g.fillStyle(body, 1).fillEllipse(30, 22, 54, 20);
        g.fillTriangle(48, 22, 62, 8, 62, 36).fillTriangle(24, 14, 34, 2, 36, 14);
        g.fillStyle(accent, 1).fillEllipse(26, 26, 36, 8);
        g.fillStyle(0xffffff, 1).fillCircle(14, 18, 3);
        g.fillStyle(0x10222f, 1).fillCircle(13, 18, 1.5);
        break;
      default:
        g.fillStyle(body, 1).fillEllipse(28, 22, 44, 28);
        g.fillTriangle(46, 22, 62, 8, 62, 36);
        g.fillStyle(accent, 1).fillEllipse(26, 30, 28, 8);
        g.fillStyle(0xffffff, 1).fillCircle(14, 18, 4);
        g.fillStyle(0x10222f, 1).fillCircle(13, 18, 2);
    }
  });
  return key;
}

/** Parallax-Ebene: wiederholbare Huegelsilhouette (Periode = Texturbreite). */
function parallax(
  scene: Phaser.Scene,
  key: string,
  color: string,
  baseY: number,
  amp: number,
  alpha: number,
  seed: number,
): void {
  const W = 480;
  const H = 540;
  make(scene, key, W, H, (g) => {
    const pts: Phaser.Math.Vector2[] = [];
    for (let x = 0; x <= W; x += 8) {
      const a = (x / W) * Math.PI * 2;
      const y =
        baseY -
        amp *
          (0.6 * Math.sin(a * 2 + seed) +
            0.3 * Math.sin(a * 5 + seed * 2) +
            0.1 * Math.sin(a * 11));
      pts.push(new Phaser.Math.Vector2(x, y));
    }
    pts.push(new Phaser.Math.Vector2(W, H), new Phaser.Math.Vector2(0, H));
    g.fillStyle(num(color), alpha).fillPoints(pts, true);
  });
}

export function createEpisodeTextures(scene: Phaser.Scene, e: Episode): void {
  parallax(scene, `bg-far-${e.id}`, e.theme.far, 360, 70, 0.55, 1);
  parallax(scene, `bg-mid-${e.id}`, e.theme.mid, 420, 60, 0.6, 2.2);
  parallax(scene, `bg-near-${e.id}`, e.theme.near, 500, 40, 0.7, 4.1);
}
