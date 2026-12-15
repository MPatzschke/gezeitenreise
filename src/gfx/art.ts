import Phaser from 'phaser';
import type { Character } from '../content/schemas';

/**
 * Gezeichnete Grafik zur Laufzeit (Canvas 2D): Verlaeufe, Konturen, Glanzlichter.
 * Echte Assets aus assets.json haben Vorrang, weil ihre Texturen schon existieren.
 */

type Ctx = CanvasRenderingContext2D;

function canvasTex(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: Ctx) => void) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, w, h);
  if (!t) return;
  const c = t.getContext();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  draw(c);
  t.refresh();
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** Hex-Farbe heller (f > 1) oder dunkler (f < 1) machen. */
export function shade(hex: string, f: number): string {
  const [r, g, b] = rgb(hex).map((v) =>
    Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f))),
  ) as [number, number, number];
  return `rgb(${r},${g},${b})`;
}

function vgrad(c: Ctx, y0: number, y1: number, top: string, bottom: string): CanvasGradient {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  return g;
}

function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function ell(c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

function eye(c: Ctx, x: number, y: number, r: number): void {
  c.fillStyle = '#fff';
  ell(c, x, y, r, r * 1.05);
  c.fill();
  c.fillStyle = '#10222f';
  ell(c, x + r * 0.25, y + r * 0.05, r * 0.58, r * 0.65);
  c.fill();
  c.fillStyle = '#fff';
  ell(c, x + r * 0.45, y - r * 0.3, r * 0.22, r * 0.22);
  c.fill();
}

function fillStroke(c: Ctx, fill: string | CanvasGradient, line: string, w = 1.4): void {
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = line;
  c.lineWidth = w;
  c.stroke();
}

// ---------------------------------------------------------------- Figuren (64x40, schauen nach rechts)

export function drawCharacter(scene: Phaser.Scene, ch: Character): string {
  const key = `char-${ch.id}`;
  const body = ch.colors.body;
  const accent = ch.colors.accent;
  const line = shade(body, 0.45);
  canvasTex(scene, key, 64, 40, (c) => {
    const bodyFill = vgrad(c, 6, 38, shade(body, 1.25), shade(body, 0.8));
    switch (ch.shape) {
      case 'turtle': {
        const skin = '#8fd16f';
        // Hinterflosse, Schwanz, Vorderflosse
        c.beginPath();
        ell(c, 15, 33, 8, 4, -0.4);
        fillStroke(c, skin, shade(skin, 0.5));
        c.beginPath();
        c.moveTo(8, 24);
        c.lineTo(1, 26);
        c.lineTo(8, 28);
        fillStroke(c, skin, shade(skin, 0.5));
        c.beginPath();
        ell(c, 44, 33, 9, 4, 0.5);
        fillStroke(c, skin, shade(skin, 0.5));
        // Kopf
        c.beginPath();
        ell(c, 54, 20, 8, 7);
        fillStroke(c, vgrad(c, 13, 27, shade(skin, 1.2), shade(skin, 0.85)), shade(skin, 0.5));
        eye(c, 57, 18, 3);
        c.strokeStyle = shade(skin, 0.4);
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(58, 22, 3, 0.2, 1.2);
        c.stroke();
        // Panzer
        c.beginPath();
        c.moveTo(8, 28);
        c.bezierCurveTo(8, 6, 46, 6, 46, 28);
        c.closePath();
        fillStroke(c, bodyFill, line, 1.8);
        c.save();
        c.clip();
        c.strokeStyle = shade(accent, 0.9);
        c.lineWidth = 1.6;
        c.globalAlpha = 0.9;
        for (const [x, y] of [
          [20, 17],
          [34, 17],
          [27, 25],
        ] as const) {
          c.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
            c.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 5);
          }
          c.closePath();
          c.stroke();
        }
        c.restore();
        c.fillStyle = 'rgba(255,255,255,0.28)';
        ell(c, 20, 12, 8, 3, -0.3);
        c.fill();
        c.fillStyle = shade(body, 0.6);
        c.fillRect(7, 27, 40, 3);
        break;
      }
      case 'puffer': {
        // Schwanz
        c.beginPath();
        c.moveTo(14, 21);
        c.lineTo(2, 11);
        c.lineTo(5, 21);
        c.lineTo(2, 31);
        c.closePath();
        fillStroke(c, shade(body, 0.9), line);
        // Stacheln
        c.strokeStyle = shade(body, 0.55);
        c.lineWidth = 1.6;
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          c.beginPath();
          c.moveTo(34 + Math.cos(a) * 15, 21 + Math.sin(a) * 15);
          c.lineTo(34 + Math.cos(a) * 19, 21 + Math.sin(a) * 19);
          c.stroke();
        }
        c.beginPath();
        c.arc(34, 21, 16, 0, Math.PI * 2);
        fillStroke(c, bodyFill, line, 1.8);
        c.save();
        c.clip();
        c.fillStyle = shade(accent, 1);
        ell(c, 34, 36, 15, 11);
        c.fill();
        c.restore();
        c.fillStyle = 'rgba(255,255,255,0.3)';
        ell(c, 28, 11, 7, 3, -0.4);
        c.fill();
        c.beginPath();
        ell(c, 30, 26, 6, 3.5, 0.5);
        fillStroke(c, shade(body, 1.1), line, 1);
        eye(c, 42, 17, 4.6);
        c.strokeStyle = shade(body, 0.4);
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(48, 25, 2.5, 0.3, 2.6);
        c.stroke();
        break;
      }
      case 'shark': {
        c.beginPath();
        c.moveTo(14, 22);
        c.lineTo(1, 6);
        c.quadraticCurveTo(6, 20, 3, 36);
        c.closePath();
        fillStroke(c, shade(body, 0.85), line);
        c.beginPath();
        c.moveTo(28, 13);
        c.lineTo(22, 1);
        c.quadraticCurveTo(36, 5, 42, 14);
        c.closePath();
        fillStroke(c, shade(body, 0.95), line);
        c.beginPath();
        c.moveTo(10, 22);
        c.bezierCurveTo(14, 8, 46, 8, 62, 22);
        c.bezierCurveTo(46, 36, 14, 36, 10, 22);
        fillStroke(c, bodyFill, line, 1.8);
        c.save();
        c.clip();
        c.fillStyle = accent;
        ell(c, 40, 34, 26, 9);
        c.fill();
        c.restore();
        c.beginPath();
        c.moveTo(30, 28);
        c.lineTo(24, 38);
        c.lineTo(38, 30);
        c.closePath();
        fillStroke(c, shade(body, 0.9), line, 1);
        c.strokeStyle = shade(body, 0.55);
        c.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.moveTo(42 + i * 3, 17);
          c.lineTo(41 + i * 3, 23);
          c.stroke();
        }
        eye(c, 53, 19, 3);
        c.strokeStyle = '#fff';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(51, 27);
        c.quadraticCurveTo(57, 29, 61, 25);
        c.stroke();
        break;
      }
      case 'dolphin': {
        c.beginPath();
        c.moveTo(14, 21);
        c.lineTo(1, 9);
        c.quadraticCurveTo(7, 20, 1, 30);
        c.closePath();
        fillStroke(c, shade(body, 0.85), line);
        c.beginPath();
        c.moveTo(26, 14);
        c.quadraticCurveTo(28, 4, 36, 1);
        c.quadraticCurveTo(36, 9, 42, 14);
        c.closePath();
        fillStroke(c, shade(body, 0.95), line);
        c.beginPath();
        c.moveTo(10, 22);
        c.bezierCurveTo(16, 9, 40, 8, 54, 17);
        c.lineTo(63, 21);
        c.lineTo(55, 25);
        c.bezierCurveTo(40, 36, 16, 34, 10, 22);
        fillStroke(c, bodyFill, line, 1.8);
        c.save();
        c.clip();
        c.fillStyle = accent;
        ell(c, 38, 33, 28, 8);
        c.fill();
        c.restore();
        c.beginPath();
        c.moveTo(32, 28);
        c.lineTo(27, 38);
        c.lineTo(40, 30);
        c.closePath();
        fillStroke(c, shade(body, 0.9), line, 1);
        eye(c, 50, 19, 2.9);
        c.strokeStyle = shade(body, 0.4);
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(54, 24);
        c.lineTo(61, 23);
        c.stroke();
        break;
      }
      case 'seahorse': {
        const stroke = (pts: number[][], w: number, col: string | CanvasGradient) => {
          c.strokeStyle = col;
          c.lineWidth = w;
          c.beginPath();
          c.moveTo(pts[0]![0]!, pts[0]![1]!);
          for (let k = 1; k + 2 < pts.length + 0; k += 3) {
            c.bezierCurveTo(
              pts[k]![0]!,
              pts[k]![1]!,
              pts[k + 1]![0]!,
              pts[k + 1]![1]!,
              pts[k + 2]![0]!,
              pts[k + 2]![1]!,
            );
          }
          c.stroke();
        };
        // Schwanz (eingerollt), Bauch, dann Brust
        const tail = [
          [34, 24],
          [34, 31],
          [31, 37],
          [25, 37],
          [20, 37],
          [19, 30],
          [25, 30],
        ];
        stroke(tail, 8, line);
        stroke(tail, 5.5, shade(body, 0.95));
        const mid = [
          [37, 15],
          [40, 20],
          [37, 24],
          [34, 25],
        ];
        stroke(mid, 12, line);
        stroke(mid, 9.5, bodyFill);
        // Rueckenflosse
        c.beginPath();
        c.moveTo(31, 14);
        c.lineTo(24, 18);
        c.lineTo(31, 24);
        c.closePath();
        fillStroke(c, accent, line, 1);
        // Brust
        c.beginPath();
        ell(c, 38.5, 16, 7.5, 8.5, 0.2);
        fillStroke(c, vgrad(c, 8, 24, shade(body, 1.3), shade(body, 0.85)), line, 1.5);
        c.strokeStyle = shade(accent, 0.95);
        c.lineWidth = 1.5;
        for (let k = 0; k < 4; k++) {
          c.beginPath();
          c.arc(42, 12 + k * 3.8, 5, 1.9, 3.6);
          c.stroke();
        }
        // Schnauze, Kopf, Krone
        stroke(
          [
            [41, 6],
            [47, 6],
            [52, 8],
            [57, 12],
          ],
          6,
          line,
        );
        stroke(
          [
            [41, 6],
            [47, 6],
            [52, 8],
            [57, 12],
          ],
          3.8,
          shade(body, 1.1),
        );
        c.beginPath();
        ell(c, 37, 7.5, 7, 6.2, -0.2);
        fillStroke(c, vgrad(c, 1, 14, shade(body, 1.3), shade(body, 0.9)), line, 1.5);
        c.strokeStyle = accent;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(32, 3);
        c.lineTo(29, -1);
        c.moveTo(36, 1.5);
        c.lineTo(35, -2);
        c.moveTo(40, 2);
        c.lineTo(41, -1.5);
        c.stroke();
        eye(c, 38, 6.5, 2.9);
        break;
      }
      case 'octopus': {
        c.strokeStyle = line;
        const tent = (x0: number, dx: number, w: number, col: string) => {
          c.strokeStyle = col;
          c.lineWidth = w;
          c.beginPath();
          c.moveTo(x0, 22);
          c.bezierCurveTo(x0 + dx, 30, x0 - dx, 34, x0 + dx * 0.4, 39);
          c.stroke();
        };
        const xs = [14, 21, 28, 35, 42, 49];
        const ds = [-7, -3, 2, -2, 3, 7];
        xs.forEach((x, i) => tent(x, ds[i]!, 7, line));
        xs.forEach((x, i) => tent(x, ds[i]!, 5, shade(body, 0.95)));
        c.beginPath();
        c.moveTo(10, 22);
        c.bezierCurveTo(8, -4, 54, -4, 52, 22);
        c.bezierCurveTo(44, 27, 18, 27, 10, 22);
        fillStroke(c, vgrad(c, 2, 28, shade(body, 1.3), shade(body, 0.8)), line, 1.8);
        c.fillStyle = shade(accent, 1);
        for (const [x, y, r] of [
          [20, 9, 2.2],
          [30, 6, 1.8],
          [40, 10, 2.4],
          [26, 14, 1.5],
        ] as const) {
          ell(c, x, y, r, r);
          c.fill();
        }
        c.fillStyle = 'rgba(255,255,255,0.28)';
        ell(c, 24, 6, 7, 2.5, -0.3);
        c.fill();
        eye(c, 25, 19, 4.4);
        eye(c, 40, 19, 4.4);
        break;
      }
      case 'mermaid': {
        // Schwanzflosse
        c.beginPath();
        c.moveTo(24, 27);
        c.quadraticCurveTo(12, 26, 4, 15);
        c.quadraticCurveTo(3, 25, 7, 28);
        c.quadraticCurveTo(3, 33, 4, 39);
        c.quadraticCurveTo(14, 31, 24, 29);
        c.closePath();
        fillStroke(c, shade(body, 1.15), line);
        // Schwanz
        c.beginPath();
        c.moveTo(22, 27);
        c.bezierCurveTo(28, 23, 36, 22, 44, 21);
        c.lineTo(46, 31);
        c.bezierCurveTo(36, 33, 28, 31, 22, 29);
        c.closePath();
        fillStroke(c, bodyFill, line, 1.6);
        c.save();
        c.clip();
        c.strokeStyle = shade(body, 1.45);
        c.lineWidth = 1;
        for (let x = 24; x < 48; x += 5)
          for (let y = 22; y < 36; y += 5) {
            c.beginPath();
            c.arc(x + (((y - 22) / 5) % 2 ? 2.5 : 0), y, 2.8, 0.1, Math.PI - 0.1);
            c.stroke();
          }
        c.restore();
        // Haare hinter dem Kopf
        c.beginPath();
        c.moveTo(52, 3);
        c.bezierCurveTo(36, -1, 28, 12, 38, 22);
        c.bezierCurveTo(37, 14, 44, 10, 50, 11);
        c.closePath();
        fillStroke(c, accent, shade(accent, 0.55), 1.2);
        // Oberkoerper (schraeg nach oben)
        c.strokeStyle = '#b98a6b';
        c.lineWidth = 10;
        c.beginPath();
        c.moveTo(43, 25);
        c.lineTo(49, 15);
        c.stroke();
        c.strokeStyle = '#ffd9c2';
        c.lineWidth = 8;
        c.stroke();
        c.beginPath();
        ell(c, 47, 17, 5.2, 3.4, -1);
        fillStroke(c, accent, shade(accent, 0.55), 1);
        // Arm
        c.strokeStyle = '#b98a6b';
        c.lineWidth = 4.6;
        c.beginPath();
        c.moveTo(48, 17);
        c.quadraticCurveTo(52, 24, 56, 23);
        c.stroke();
        c.strokeStyle = '#ffd9c2';
        c.lineWidth = 3;
        c.stroke();
        // Kopf
        c.beginPath();
        ell(c, 51.5, 8.5, 6, 6.4);
        fillStroke(c, '#ffe3d0', '#b98a6b', 1.2);
        c.beginPath();
        c.moveTo(45.5, 8);
        c.quadraticCurveTo(51, -1, 58, 7);
        c.quadraticCurveTo(53, 3, 45.5, 8);
        fillStroke(c, shade(accent, 1.05), shade(accent, 0.55), 1);
        eye(c, 54.5, 9, 2);
        c.strokeStyle = '#c0605d';
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(55, 11.8, 1.7, 0.3, 2.8);
        c.stroke();
        break;
      }
      default: {
        c.beginPath();
        c.moveTo(14, 21);
        c.lineTo(2, 8);
        c.lineTo(5, 21);
        c.lineTo(2, 34);
        c.closePath();
        fillStroke(c, shade(body, 0.9), line);
        c.beginPath();
        ell(c, 34, 21, 24, 14);
        fillStroke(c, bodyFill, line, 1.8);
        c.save();
        c.clip();
        c.fillStyle = accent;
        ell(c, 34, 32, 22, 8);
        c.fill();
        c.restore();
        eye(c, 48, 17, 4);
      }
    }
  });
  return key;
}

// ---------------------------------------------------------------- Gegenstaende und Gegner

export function drawCommonArt(scene: Phaser.Scene): void {
  canvasTex(scene, 'pearl', 16, 16, (c) => {
    const g = c.createRadialGradient(6, 5.5, 1, 8, 8, 8);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#f1ecf7');
    g.addColorStop(1, '#b9b4d6');
    c.beginPath();
    c.arc(8, 8, 7, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = 'rgba(120,110,170,0.7)';
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.95)';
    ell(c, 5.5, 5, 2.2, 1.4, -0.6);
    c.fill();
  });

  canvasTex(scene, 'shell', 28, 24, (c) => {
    c.beginPath();
    c.moveTo(14, 22);
    c.bezierCurveTo(-4, 18, -1, 2, 14, 2);
    c.bezierCurveTo(29, 2, 32, 18, 14, 22);
    fillStroke(c, vgrad(c, 2, 22, '#ffc2dd', '#ff7eb6'), '#c2487f', 1.8);
    c.save();
    c.clip();
    c.strokeStyle = 'rgba(194,72,127,0.7)';
    c.lineWidth = 1.4;
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.moveTo(14, 22);
      c.lineTo(14 + i * 5.5, 0);
      c.stroke();
    }
    c.restore();
    c.fillStyle = '#c2487f';
    c.fillRect(9, 20, 10, 3);
    c.fillStyle = 'rgba(255,255,255,0.5)';
    ell(c, 9, 9, 3.5, 1.6, -0.7);
    c.fill();
  });

  canvasTex(scene, 'heart', 24, 22, (c) => {
    c.beginPath();
    c.moveTo(12, 20);
    c.bezierCurveTo(-4, 9, 3, -2, 12, 6);
    c.bezierCurveTo(21, -2, 28, 9, 12, 20);
    fillStroke(c, vgrad(c, 2, 20, '#ff7f96', '#e0264a'), '#9c1230', 1.6);
    c.fillStyle = 'rgba(255,255,255,0.6)';
    ell(c, 7.5, 6.5, 3, 1.6, -0.7);
    c.fill();
  });

  canvasTex(scene, 'shield', 24, 24, (c) => {
    const g = c.createRadialGradient(12, 12, 3, 12, 12, 11);
    g.addColorStop(0, 'rgba(126,232,255,0.1)');
    g.addColorStop(1, 'rgba(126,232,255,0.6)');
    c.beginPath();
    c.arc(12, 12, 11, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.9)';
    c.lineWidth = 1.6;
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.7)';
    ell(c, 8, 7, 3.5, 1.7, -0.7);
    c.fill();
  });

  canvasTex(scene, 'bubble', 16, 16, (c) => {
    const g = c.createRadialGradient(8, 8, 2, 8, 8, 7);
    g.addColorStop(0, 'rgba(255,255,255,0.05)');
    g.addColorStop(1, 'rgba(255,255,255,0.4)');
    c.beginPath();
    c.arc(8, 8, 7, 0, Math.PI * 2);
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.75)';
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.9)';
    ell(c, 5.5, 5.5, 1.8, 1.1, -0.7);
    c.fill();
  });

  canvasTex(scene, 'turbo', 24, 24, (c) => {
    c.beginPath();
    c.arc(12, 12, 11, 0, Math.PI * 2);
    fillStroke(c, vgrad(c, 1, 23, '#ffe27a', '#f59f00'), '#b36b00', 1.6);
    c.beginPath();
    c.moveTo(14, 3);
    c.lineTo(6, 13);
    c.lineTo(11.5, 13);
    c.lineTo(9.5, 21);
    c.lineTo(18, 10);
    c.lineTo(12.5, 10);
    c.closePath();
    fillStroke(c, '#fff8d6', '#e8590c', 1.2);
  });

  canvasTex(scene, 'glow', 24, 24, (c) => {
    const g = c.createRadialGradient(12, 12, 1, 12, 12, 12);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,243,163,0.9)');
    g.addColorStop(1, 'rgba(255,243,163,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 24, 24);
  });

  canvasTex(scene, 'crab', 36, 26, (c) => {
    c.strokeStyle = '#8d1f26';
    c.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(18 + s * 8, 17 + i * 2);
        c.lineTo(18 + s * 15, 20 + i * 2);
        c.lineTo(18 + s * 16, 25);
        c.stroke();
      }
    }
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(18 + s * 12, 14);
      c.lineTo(18 + s * 15, 8);
      c.stroke();
      c.beginPath();
      c.arc(18 + s * 15, 6, 5, s > 0 ? -2.2 : -0.9, s > 0 ? 0.5 : 3.4, s < 0);
      c.lineTo(18 + s * 15, 6);
      c.closePath();
      fillStroke(c, '#f26a6f', '#8d1f26', 1.4);
    }
    c.beginPath();
    ell(c, 18, 16, 14, 8.5);
    fillStroke(c, vgrad(c, 8, 24, '#ff7e83', '#d53a40'), '#8d1f26', 1.6);
    c.strokeStyle = '#8d1f26';
    c.lineWidth = 1.4;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(18 + s * 5, 9);
      c.lineTo(18 + s * 5, 5);
      c.stroke();
    }
    eye(c, 13, 5, 3);
    eye(c, 23, 5, 3);
    c.fillStyle = 'rgba(255,255,255,0.35)';
    ell(c, 13, 13, 5, 1.8, -0.2);
    c.fill();
  });

  canvasTex(scene, 'urchin', 34, 34, (c) => {
    c.strokeStyle = '#2a1c45';
    c.lineWidth = 2.2;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const r1 = 9;
      const r2 = i % 2 ? 15.5 : 16.5;
      c.beginPath();
      c.moveTo(17 + Math.cos(a) * r1, 17 + Math.sin(a) * r1);
      c.lineTo(17 + Math.cos(a) * r2, 17 + Math.sin(a) * r2);
      c.stroke();
    }
    const g = c.createRadialGradient(14, 14, 1, 17, 17, 11);
    g.addColorStop(0, '#8d6bd1');
    g.addColorStop(1, '#2f1f52');
    c.beginPath();
    c.arc(17, 17, 10, 0, Math.PI * 2);
    fillStroke(c, g, '#1d1233', 1.4);
    c.fillStyle = '#ff6b8b';
    ell(c, 13.5, 16, 2.2, 2.6);
    c.fill();
    ell(c, 21, 16, 2.2, 2.6);
    c.fill();
    c.fillStyle = '#fff';
    ell(c, 14, 15.2, 0.8, 0.8);
    c.fill();
    ell(c, 21.5, 15.2, 0.8, 0.8);
    c.fill();
  });

  canvasTex(scene, 'jelly', 32, 40, (c) => {
    c.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      c.strokeStyle = i % 2 ? 'rgba(224,170,255,0.8)' : 'rgba(199,125,255,0.8)';
      const x = 6 + i * 5;
      c.beginPath();
      c.moveTo(x, 18);
      c.bezierCurveTo(x - 4, 25, x + 4, 31, x - 1, 39);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(2, 20);
    c.bezierCurveTo(0, -4, 32, -4, 30, 20);
    c.quadraticCurveTo(24, 17, 16, 21);
    c.quadraticCurveTo(8, 17, 2, 20);
    const g = c.createRadialGradient(13, 8, 1, 16, 12, 18);
    g.addColorStop(0, 'rgba(240,210,255,0.95)');
    g.addColorStop(1, 'rgba(180,100,240,0.85)');
    fillStroke(c, g, 'rgba(235,190,255,0.95)', 1.4);
    c.fillStyle = 'rgba(255,255,255,0.65)';
    ell(c, 10, 7, 4.5, 2, -0.6);
    c.fill();
    c.fillStyle = 'rgba(120,40,190,0.5)';
    for (const [x, y] of [
      [12, 14],
      [20, 13],
      [16, 9],
    ] as const) {
      ell(c, x, y, 1.6, 1.6);
      c.fill();
    }
  });

  const flag = (key: string, col: string, dark: string) =>
    canvasTex(scene, key, 24, 48, (c) => {
      c.fillStyle = '#5c646b';
      c.fillRect(10, 4, 4, 44);
      c.fillStyle = '#8d969e';
      c.fillRect(10, 4, 1.5, 44);
      c.beginPath();
      c.moveTo(14, 5);
      c.quadraticCurveTo(21, 2, 28, 11);
      c.quadraticCurveTo(21, 14, 14, 20);
      c.closePath();
      fillStroke(c, col, dark, 1.4);
      c.beginPath();
      c.arc(12, 4, 3, 0, Math.PI * 2);
      fillStroke(c, '#ffd23f', '#a67c00', 1);
    });
  flag('flag', '#b9c1c9', '#6c757d');
  flag('flag-on', '#ffd23f', '#b8860b');

  canvasTex(scene, 'goal', 64, 96, (c) => {
    const g = c.createRadialGradient(32, 48, 4, 32, 48, 44);
    g.addColorStop(0, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.5, 'rgba(126,232,255,0.35)');
    g.addColorStop(1, 'rgba(126,232,255,0.05)');
    ell(c, 32, 48, 25, 44);
    c.fillStyle = g;
    c.fill();
    for (const [rx, ry, a, w] of [
      [27, 46, 0.9, 5],
      [21, 38, 0.8, 2.5],
      [14, 28, 0.6, 1.5],
    ] as const) {
      c.strokeStyle = `rgba(160,240,255,${a})`;
      c.lineWidth = w;
      ell(c, 32, 48, rx, ry);
      c.stroke();
    }
    c.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [x, y, r] of [
      [22, 30, 2],
      [40, 62, 2.5],
      [30, 78, 1.6],
      [42, 24, 1.5],
    ] as const) {
      ell(c, x, y, r, r);
      c.fill();
    }
  });
}

// ---------------------------------------------------------------- Kacheln (nahtlos, 8 Stueck)

export function drawTiles(scene: Phaser.Scene, key: string, rock: string, ground: string): string {
  canvasTex(scene, key, 256, 32, (c) => {
    const rnd = seeded(42);
    /** Zeichnet etwas dreimal versetzt, damit es an den Kachelraendern nahtlos ist. */
    const wrap = (x: number, y: number, f: (x: number, y: number) => void) => {
      for (const dx of [-32, 0, 32]) for (const dy of [-32, 0, 32]) f(x + dx, y + dy);
    };
    const tile = (i: number, base: string, opts: { cobble?: boolean; speck?: string } = {}) => {
      c.save();
      c.beginPath();
      c.rect(i * 32, 0, 32, 32);
      c.clip();
      c.translate(i * 32, 0);
      c.fillStyle = vgrad(c, 0, 32, shade(base, 1.08), shade(base, 0.92));
      c.fillRect(0, 0, 32, 32);
      // grosse weiche Flecken
      for (let k = 0; k < 7; k++) {
        const x = rnd() * 32;
        const y = rnd() * 32;
        const r = 5 + rnd() * 7;
        const light = rnd() > 0.5;
        wrap(x, y, (xx, yy) => {
          const g = c.createRadialGradient(xx, yy, 0, xx, yy, r);
          g.addColorStop(0, light ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.14)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = g;
          c.fillRect(xx - r, yy - r, r * 2, r * 2);
        });
      }
      if (opts.cobble) {
        c.lineWidth = 1.3;
        for (let k = 0; k < 4; k++) {
          const x = rnd() * 32;
          const y = rnd() * 32;
          const rx = 6 + rnd() * 4;
          const ry = 4 + rnd() * 3;
          wrap(x, y, (xx, yy) => {
            c.beginPath();
            ell(c, xx, yy, rx, ry, rnd() * 0.6 - 0.3);
            c.strokeStyle = 'rgba(0,0,0,0.22)';
            c.stroke();
            c.beginPath();
            c.arc(xx, yy, rx * 0.85, Math.PI * 1.05, Math.PI * 1.6);
            c.strokeStyle = 'rgba(255,255,255,0.16)';
            c.stroke();
          });
        }
      }
      for (let k = 0; k < 14; k++) {
        const x = rnd() * 32;
        const y = rnd() * 32;
        const r = 0.7 + rnd() * 1.3;
        wrap(x, y, (xx, yy) => {
          c.fillStyle = opts.speck ?? 'rgba(0,0,0,0.2)';
          c.beginPath();
          c.arc(xx, yy, r, 0, Math.PI * 2);
          c.fill();
        });
      }
      c.restore();
    };
    tile(0, rock, { cobble: true });
    tile(1, ground, { speck: 'rgba(120,90,40,0.25)' });
    // Eis: glasig mit hellen Rissen
    tile(2, '#bfe9f5');
    c.save();
    c.beginPath();
    c.rect(64, 0, 32, 32);
    c.clip();
    c.strokeStyle = 'rgba(255,255,255,0.8)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(68, 4);
    c.lineTo(78, 14);
    c.lineTo(74, 24);
    c.moveTo(78, 14);
    c.lineTo(90, 10);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath();
    c.moveTo(66, 30);
    c.lineTo(86, 2);
    c.lineTo(92, 2);
    c.lineTo(72, 30);
    c.fill();
    c.restore();
    // Holz: Bretter mit Maserung
    tile(3, '#a06d3f');
    c.save();
    c.beginPath();
    c.rect(96, 0, 32, 32);
    c.clip();
    for (let y = 0; y < 32; y += 8) {
      c.strokeStyle = 'rgba(60,35,15,0.7)';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(96, y + 0.5);
      c.lineTo(128, y + 0.5);
      c.stroke();
      c.strokeStyle = 'rgba(60,35,15,0.25)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(96, y + 4);
      c.bezierCurveTo(106, y + 2, 116, y + 6, 128, y + 4);
      c.stroke();
      c.fillStyle = 'rgba(40,25,10,0.8)';
      c.beginPath();
      c.arc(100, y + 4, 1, 0, Math.PI * 2);
      c.arc(124, y + 4, 1, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    // Muell: Stuecke von Blech, Plastik und Netz
    tile(4, '#6d6a55', { cobble: false });
    c.save();
    c.beginPath();
    c.rect(128, 0, 32, 32);
    c.clip();
    c.fillStyle = '#9aa5b1';
    c.fillRect(132, 5, 11, 7);
    c.fillStyle = '#dca845';
    c.fillRect(146, 18, 10, 9);
    c.fillStyle = '#58a6a0';
    c.fillRect(133, 20, 8, 7);
    c.strokeStyle = 'rgba(0,0,0,0.4)';
    c.lineWidth = 1;
    c.strokeRect(132.5, 5.5, 11, 7);
    c.strokeRect(146.5, 18.5, 10, 9);
    c.strokeRect(133.5, 20.5, 8, 7);
    c.restore();
    // Schlot-Fels: dunkel mit gluehenden Adern
    tile(5, '#5a2a2a', { cobble: true });
    c.save();
    c.beginPath();
    c.rect(160, 0, 32, 32);
    c.clip();
    c.strokeStyle = 'rgba(255,140,60,0.85)';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(160, 22);
    c.lineTo(172, 18);
    c.lineTo(178, 26);
    c.lineTo(192, 20);
    c.moveTo(172, 18);
    c.lineTo(176, 8);
    c.stroke();
    c.restore();
    // Koralle
    tile(6, '#d9658a');
    c.save();
    c.beginPath();
    c.rect(192, 0, 32, 32);
    c.clip();
    c.strokeStyle = 'rgba(255,200,215,0.45)';
    c.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      c.arc(200 + k * 7, 10 + (k % 2) * 12, 4, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
    // Tor aus leuchtenden Staeben
    tile(7, '#2b3a67');
    c.save();
    c.beginPath();
    c.rect(224, 0, 32, 32);
    c.clip();
    c.strokeStyle = '#7ee8ff';
    c.lineWidth = 2;
    for (let x = 230; x < 256; x += 8) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 32);
      c.stroke();
    }
    c.strokeStyle = 'rgba(126,232,255,0.35)';
    c.lineWidth = 6;
    c.strokeRect(227, 3, 26, 26);
    c.restore();
  });
  return key;
}

// ---------------------------------------------------------------- Hintergruende

const BG_W = 480;
const BG_H = 540;

/** Eine Parallax-Ebene: Huegelsilhouette mit Verlauf plus Dekor (nahtlos in x). */
export function drawParallax(
  scene: Phaser.Scene,
  key: string,
  color: string,
  baseY: number,
  amp: number,
  alpha: number,
  seed: number,
  decor: 'spires' | 'coral' | 'kelp',
): void {
  canvasTex(scene, key, BG_W, BG_H, (c) => {
    const rnd = seeded(Math.round(seed * 1000) + 11);
    const hillY = (x: number) => {
      const a = (x / BG_W) * Math.PI * 2;
      return (
        baseY -
        amp *
          (0.6 * Math.sin(a * 2 + seed) + 0.3 * Math.sin(a * 5 + seed * 2) + 0.1 * Math.sin(a * 11))
      );
    };
    c.globalAlpha = alpha;
    c.beginPath();
    c.moveTo(0, BG_H);
    for (let x = 0; x <= BG_W; x += 6) c.lineTo(x, hillY(x));
    c.lineTo(BG_W, BG_H);
    c.closePath();
    c.fillStyle = vgrad(c, baseY - amp, BG_H, shade(color, 1.18), shade(color, 0.72));
    c.fill();

    const wrapX = (x: number, f: (x: number) => void) => {
      for (const dx of [-BG_W, 0, BG_W]) f(x + dx);
    };
    const n = decor === 'spires' ? 7 : decor === 'coral' ? 11 : 16;
    for (let i = 0; i < n; i++) {
      const x = ((i + rnd() * 0.7) / n) * BG_W;
      const y = hillY(((x % BG_W) + BG_W) % BG_W) + 4;
      wrapX(x, (xx) => {
        if (decor === 'spires') {
          const h = 40 + rnd() * 50;
          const w = 12 + rnd() * 14;
          c.beginPath();
          c.moveTo(xx - w, y);
          c.lineTo(xx - w * 0.25, y - h);
          c.lineTo(xx + w * 0.3, y - h * 0.8);
          c.lineTo(xx + w, y);
          c.closePath();
          c.fillStyle = vgrad(c, y - h, y, shade(color, 1.1), shade(color, 0.8));
          c.fill();
        } else if (decor === 'coral') {
          const h = 22 + rnd() * 30;
          c.strokeStyle = shade(color, 1.25);
          c.lineWidth = 4;
          for (let b = -1; b <= 1; b++) {
            c.beginPath();
            c.moveTo(xx, y);
            c.quadraticCurveTo(xx + b * 8, y - h * 0.6, xx + b * 14, y - h);
            c.stroke();
            c.fillStyle = shade(color, 1.35);
            c.beginPath();
            c.arc(xx + b * 14, y - h, 3.4, 0, Math.PI * 2);
            c.fill();
          }
        } else {
          const h = 50 + rnd() * 70;
          const sway = (rnd() - 0.5) * 24;
          c.strokeStyle = shade(color, 1.2);
          c.lineWidth = 5;
          c.beginPath();
          c.moveTo(xx, y);
          c.bezierCurveTo(xx + sway, y - h * 0.35, xx - sway, y - h * 0.7, xx + sway * 0.5, y - h);
          c.stroke();
          c.lineWidth = 3;
          c.strokeStyle = shade(color, 1.35);
          c.beginPath();
          c.moveTo(xx + 5, y);
          c.bezierCurveTo(
            xx + 5 + sway,
            y - h * 0.3,
            xx + sway,
            y - h * 0.55,
            xx + sway * 0.9,
            y - h * 0.75,
          );
          c.stroke();
        }
      });
    }
    c.globalAlpha = 1;
  });
}

/** Lichtstrahlen von der Oberflaeche (Bildschirmgroesse, wird additiv darueber gelegt). */
export function drawRays(scene: Phaser.Scene): string {
  const key = 'rays';
  canvasTex(scene, key, 480, 540, (c) => {
    const rnd = seeded(5);
    for (let i = 0; i < 6; i++) {
      const x = (i / 6) * 480 + rnd() * 40;
      const w = 18 + rnd() * 34;
      const g = c.createLinearGradient(0, 0, 0, 540);
      g.addColorStop(0, 'rgba(255,255,255,0.5)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      for (const dx of [-480, 0, 480]) {
        c.beginPath();
        c.moveTo(x + dx, 0);
        c.lineTo(x + dx + w, 0);
        c.lineTo(x + dx + w * 2.4 - 60, 540);
        c.lineTo(x + dx - 60 + w * 0.4, 540);
        c.closePath();
        c.fillStyle = g;
        c.fill();
      }
    }
  });
  return key;
}

/** Weicher dunkler Rand ueber dem ganzen Bild. */
export function drawVignette(scene: Phaser.Scene, w: number, h: number): string {
  const key = 'vignette';
  canvasTex(scene, key, w, h, (c) => {
    const g = c.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, w * 0.62);
    g.addColorStop(0, 'rgba(0,10,25,0)');
    g.addColorStop(1, 'rgba(0,10,25,0.5)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  return key;
}

/** Kleiner weicher Punkt fuer Plankton und Funken. */
export function drawDot(scene: Phaser.Scene): void {
  canvasTex(scene, 'dot', 8, 8, (c) => {
    const g = c.createRadialGradient(4, 4, 0, 4, 4, 4);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 8, 8);
  });
}
