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
      case 'puffer':
        g.fillStyle(body, 1).fillCircle(30, 22, 17);
        g.fillStyle(accent, 1).fillEllipse(30, 30, 24, 10);
        g.fillStyle(body, 1).fillTriangle(46, 22, 60, 10, 60, 34);
        g.fillStyle(0xc9a227, 1);
        for (let i = 0; i < 7; i++) g.fillCircle(18 + i * 5, 14 + (i % 2) * 4, 1.8);
        g.fillStyle(0xffffff, 1).fillCircle(21, 18, 5);
        g.fillStyle(0x10222f, 1).fillCircle(20, 18, 2.5);
        break;
      case 'seahorse':
        g.fillStyle(body, 1)
          .fillEllipse(30, 14, 22, 18)
          .fillEllipse(32, 28, 14, 22)
          .fillEllipse(36, 36, 10, 6);
        g.fillStyle(accent, 1).fillRect(16, 12, 12, 5).fillTriangle(24, 4, 34, 0, 36, 8);
        g.fillStyle(0xffffff, 1).fillCircle(28, 10, 3.5);
        g.fillStyle(0x10222f, 1).fillCircle(28, 10, 1.7);
        break;
      case 'octopus':
        g.fillStyle(body, 1);
        for (let i = 0; i < 5; i++) g.fillEllipse(14 + i * 9, 34, 7, 14);
        g.fillEllipse(32, 16, 34, 28);
        g.fillStyle(accent, 1).fillCircle(24, 10, 3).fillCircle(38, 8, 2.5);
        g.fillStyle(0xffffff, 1).fillCircle(25, 18, 5).fillCircle(39, 18, 5);
        g.fillStyle(0x10222f, 1).fillCircle(26, 19, 2.5).fillCircle(40, 19, 2.5);
        break;
      case 'dolphin':
        g.fillStyle(body, 1).fillEllipse(30, 22, 52, 20);
        g.fillTriangle(52, 20, 62, 6, 62, 32).fillTriangle(26, 14, 34, 0, 38, 14);
        g.fillStyle(accent, 1).fillEllipse(24, 27, 36, 8);
        g.fillStyle(body, 1).fillEllipse(8, 24, 14, 6);
        g.fillStyle(0xffffff, 1).fillCircle(15, 17, 3);
        g.fillStyle(0x10222f, 1).fillCircle(14, 17, 1.6);
        break;
      case 'mermaid':
        g.fillStyle(body, 1).fillEllipse(40, 26, 40, 14).fillTriangle(56, 26, 64, 10, 64, 38);
        g.fillStyle(0xffd9c2, 1).fillEllipse(18, 22, 14, 16).fillCircle(12, 12, 8);
        g.fillStyle(accent, 1).fillEllipse(8, 18, 8, 22).fillEllipse(16, 6, 14, 6);
        g.fillStyle(0xffffff, 1).fillCircle(14, 12, 2.2);
        g.fillStyle(0x10222f, 1).fillCircle(14, 12, 1.1);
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

/** Kachelsatz je Episode (8 Kacheln): Fels, Boden, Eis, Holz, Muell, Schlot, Koralle, Tor. */
export function createTilesTexture(scene: Phaser.Scene, e: Episode): string {
  const key = `tiles-${e.id}`;
  const rock = num(e.theme.rock ?? '#5b6e86');
  const ground = num(e.theme.ground ?? '#e0c58f');
  const shade = (c: number, f: number) => {
    const r = Math.min(255, Math.round(((c >> 16) & 255) * f));
    const g = Math.min(255, Math.round(((c >> 8) & 255) * f));
    const b = Math.min(255, Math.round((c & 255) * f));
    return (r << 16) | (g << 8) | b;
  };
  make(scene, key, 256, 32, (g) => {
    const tile = (i: number, base: number, dark: number) => {
      g.fillStyle(base, 1).fillRect(i * 32, 0, 32, 32);
      g.fillStyle(dark, 1);
      for (let k = 0; k < 6; k++)
        g.fillRect(i * 32 + ((k * 11 + i * 5) % 28), (k * 7 + 3) % 28, 4, 3);
      g.lineStyle(1, dark, 0.8).strokeRect(i * 32 + 0.5, 0.5, 31, 31);
    };
    tile(0, rock, shade(rock, 0.7));
    tile(1, ground, shade(ground, 0.82));
    tile(2, 0xbfe9f5, 0x8fcfe3); // Eis
    tile(3, 0x9a6b3f, 0x6b4526); // Holz
    g.lineStyle(2, 0x6b4526, 1);
    for (let y = 8; y < 32; y += 8) g.lineBetween(96, y, 128, y);
    tile(4, 0x6d6a55, 0x4a4838); // Muell
    g.fillStyle(0x9aa5b1, 1)
      .fillRect(128 + 4, 6, 10, 6)
      .fillStyle(0xd9a441, 1)
      .fillRect(128 + 16, 18, 10, 8);
    tile(5, 0x5a2a2a, 0x3a1818); // Schlot-Fels
    g.fillStyle(0xff7b3a, 0.8).fillRect(160 + 6, 24, 20, 4);
    tile(6, 0xd9658a, 0xa8456a); // Koralle
    tile(7, 0x2b3a67, 0x7ee8ff); // Tor (oeffnet sich durch Lampen)
    g.lineStyle(2, 0x7ee8ff, 0.9).strokeRect(224 + 4, 4, 24, 24);
  });
  return key;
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
