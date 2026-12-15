import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, isTouchDevice } from '../config';
import { synth } from '../audio/synth';

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export function drawMenuBackground(scene: Phaser.Scene, top = 0x0d7fb3, bottom = 0x04283f): void {
  const g = scene.add.graphics().setDepth(-10);
  g.fillGradientStyle(top, top, bottom, bottom, 1).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  g.fillStyle(0xffffff, 0.05);
  for (let i = 0; i < 5; i++) {
    const x = 80 + i * 200;
    g.fillTriangle(x, 0, x + 80, 0, x - 70, GAME_HEIGHT);
  }
  scene.add
    .particles(0, GAME_HEIGHT + 10, 'bubble', {
      x: { min: 0, max: GAME_WIDTH },
      lifespan: 7000,
      speedY: { min: -70, max: -30 },
      scale: { min: 0.4, max: 1.1 },
      alpha: { start: 0.7, end: 0 },
      frequency: 300,
    })
    .setDepth(-9);
}

export function label(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  size = 24,
  color = '#ffffff',
): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center' })
    .setOrigin(0.5);
}

export interface ButtonHandle {
  container: Phaser.GameObjects.Container;
  setText(t: string): void;
}

export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  onClick: () => void,
  primary = false,
): ButtonHandle {
  h = isTouchDevice ? Math.max(h, 54) : h;
  const bg = scene.add
    .rectangle(0, 0, w, h, primary ? 0xff9f43 : 0x0b4f78, primary ? 1 : 0.9)
    .setStrokeStyle(2, 0xffffff, 0.5);
  const txt = scene.add
    .text(0, 0, text, {
      fontFamily: FONT,
      fontSize: `${Math.min(24, h * 0.5)}px`,
      color: primary ? '#10222f' : '#ffffff',
      align: 'center',
      wordWrap: { width: w - 12 },
    })
    .setOrigin(0.5);
  const c = scene.add
    .container(x, y, [bg, txt])
    .setSize(w, h)
    .setInteractive({ useHandCursor: true });
  c.on('pointerover', () => bg.setScale(1.04));
  c.on('pointerout', () => bg.setScale(1));
  c.on('pointerdown', () => {
    synth.unlock();
    bg.setScale(0.96);
  });
  // Ausloesen erst beim Loslassen und nur bei kurzem Tippen, damit Wischen (z. B. Figurenauswahl) nichts waehlt.
  c.on('pointerup', (p: Phaser.Input.Pointer) => {
    bg.setScale(1);
    if (p.getDistance() < 14) onClick();
  });
  return { container: c, setText: (t: string) => txt.setText(t) };
}

/** Einfache Dialogbox: Tippen, Enter oder Leertaste blaettert weiter. */
export function showDialog(
  scene: Phaser.Scene,
  lines: { speaker?: string; text: string }[],
  onDone: () => void,
): void {
  if (lines.length === 0) return onDone();
  let i = 0;
  const shade = scene.add
    .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.35)
    .setOrigin(0)
    .setDepth(200)
    .setInteractive();
  const box = scene.add
    .rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 110, GAME_WIDTH - 80, 170, 0x062b44, 0.96)
    .setStrokeStyle(3, 0x7ee8ff, 0.8)
    .setDepth(201);
  const who = scene.add
    .text(60, GAME_HEIGHT - 185, '', {
      fontFamily: FONT,
      fontSize: '22px',
      color: '#ffd23f',
      fontStyle: 'bold',
    })
    .setDepth(202);
  const body = scene.add
    .text(60, GAME_HEIGHT - 155, '', {
      fontFamily: FONT,
      fontSize: '24px',
      color: '#ffffff',
      wordWrap: { width: GAME_WIDTH - 130 },
    })
    .setDepth(202);
  const hint = scene.add
    .text(GAME_WIDTH - 60, GAME_HEIGHT - 50, '▶', {
      fontFamily: FONT,
      fontSize: '22px',
      color: '#7ee8ff',
    })
    .setOrigin(1, 0.5)
    .setDepth(202);
  scene.tweens.add({ targets: hint, alpha: 0.2, yoyo: true, repeat: -1, duration: 600 });

  const show = () => {
    const l = lines[i]!;
    who.setText(l.speaker ?? '');
    body.setText(l.text);
  };
  const next = () => {
    i++;
    if (i >= lines.length) {
      kb?.off('keydown-ENTER', next);
      kb?.off('keydown-SPACE', next);
      [shade, box, who, body, hint].forEach((o) => o.destroy());
      onDone();
    } else show();
  };
  const kb = scene.input.keyboard;
  kb?.on('keydown-ENTER', next);
  kb?.on('keydown-SPACE', next);
  shade.on('pointerdown', () => {
    synth.unlock();
    next();
  });
  show();
}
