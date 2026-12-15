import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, isTouchDevice } from '../config';

export interface TouchState {
  moveX: number;
  moveY: number;
  a: boolean;
  b: boolean;
}

const STICK_R = 80;

/** Virtueller Stick (links, schwebend) und zwei Tasten (rechts). Sichtbar erst bei Touch. */
export class TouchControls {
  readonly state: TouchState = { moveX: 0, moveY: 0, a: false, b: false };
  onPause: () => void = () => {};
  private gfx: Phaser.GameObjects.Graphics;
  private stickId = -1;
  private aId = -1;
  private bId = -1;
  private origin = new Phaser.Math.Vector2();
  private knob = new Phaser.Math.Vector2();
  private shown = false;

  private readonly A = { x: GAME_WIDTH - 92, y: GAME_HEIGHT - 112, r: 62 };
  private readonly B = { x: GAME_WIDTH - 218, y: GAME_HEIGHT - 72, r: 52 };
  private readonly P = { x: GAME_WIDTH - 46, y: 46, r: 32 };

  constructor(scene: Phaser.Scene) {
    scene.input.addPointer(2);
    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(100);
    scene.input.on('pointerdown', this.down, this);
    scene.input.on('pointermove', this.move, this);
    scene.input.on('pointerup', this.up, this);
    scene.input.on('pointerupoutside', this.up, this);
    scene.events.once('shutdown', () => {
      scene.input.off('pointerdown', this.down, this);
      scene.input.off('pointermove', this.move, this);
      scene.input.off('pointerup', this.up, this);
      scene.input.off('pointerupoutside', this.up, this);
    });
    if (isTouchDevice) this.show();
  }

  private show(): void {
    this.shown = true;
    this.redraw();
  }

  private hit(c: { x: number; y: number; r: number }, p: Phaser.Input.Pointer): boolean {
    return Phaser.Math.Distance.Between(c.x, c.y, p.x, p.y) <= c.r + 16;
  }

  private down(p: Phaser.Input.Pointer): void {
    if (!p.wasTouch && !this.shown) return;
    if (!this.shown) this.show();
    if (this.hit(this.P, p)) return this.onPause();
    if (this.aId < 0 && this.hit(this.A, p)) {
      this.aId = p.id;
      this.state.a = true;
    } else if (this.bId < 0 && this.hit(this.B, p)) {
      this.bId = p.id;
      this.state.b = true;
    } else if (this.stickId < 0 && p.x < GAME_WIDTH * 0.5 && p.y > 90) {
      this.stickId = p.id;
      this.origin.set(p.x, p.y);
      this.knob.set(p.x, p.y);
    }
    this.redraw();
  }

  private move(p: Phaser.Input.Pointer): void {
    if (p.id !== this.stickId) return;
    const dx = p.x - this.origin.x;
    const dy = p.y - this.origin.y;
    const len = Math.hypot(dx, dy);
    const k = len > STICK_R ? STICK_R / len : 1;
    this.knob.set(this.origin.x + dx * k, this.origin.y + dy * k);
    const nx = (dx * k) / STICK_R;
    const ny = (dy * k) / STICK_R;
    const dead = 0.15;
    this.state.moveX = Math.abs(nx) > dead ? nx : 0;
    this.state.moveY = Math.abs(ny) > dead ? ny : 0;
    this.redraw();
  }

  private up(p: Phaser.Input.Pointer): void {
    if (p.id === this.stickId) {
      this.stickId = -1;
      this.state.moveX = 0;
      this.state.moveY = 0;
    }
    if (p.id === this.aId) {
      this.aId = -1;
      this.state.a = false;
    }
    if (p.id === this.bId) {
      this.bId = -1;
      this.state.b = false;
    }
    this.redraw();
  }

  private redraw(): void {
    const g = this.gfx;
    g.clear();
    if (!this.shown) return;
    const btn = (c: { x: number; y: number; r: number }, on: boolean, color: number) => {
      g.fillStyle(color, on ? 0.7 : 0.3).fillCircle(c.x, c.y, c.r);
      g.lineStyle(3, 0xffffff, 0.6).strokeCircle(c.x, c.y, c.r);
    };
    btn(this.A, this.state.a, 0x7ee8ff);
    btn(this.B, this.state.b, 0xff9f43);
    // Symbole: A = Schwimmstoss nach oben, B = Faehigkeit (Blitz)
    g.lineStyle(7, 0xffffff, 0.85);
    g.beginPath();
    g.moveTo(this.A.x - 20, this.A.y + 8);
    g.lineTo(this.A.x, this.A.y - 14);
    g.lineTo(this.A.x + 20, this.A.y + 8);
    g.strokePath();
    g.fillStyle(0xffffff, 0.85).fillPoints(
      [
        new Phaser.Geom.Point(this.B.x + 5, this.B.y - 22),
        new Phaser.Geom.Point(this.B.x - 13, this.B.y + 3),
        new Phaser.Geom.Point(this.B.x - 1, this.B.y + 3),
        new Phaser.Geom.Point(this.B.x - 6, this.B.y + 22),
        new Phaser.Geom.Point(this.B.x + 14, this.B.y - 5),
        new Phaser.Geom.Point(this.B.x + 2, this.B.y - 5),
      ],
      true,
    );
    g.fillStyle(0xffffff, 0.3).fillCircle(this.P.x, this.P.y, this.P.r);
    g.fillStyle(0xffffff, 0.8)
      .fillRect(this.P.x - 10, this.P.y - 11, 6, 22)
      .fillRect(this.P.x + 4, this.P.y - 11, 6, 22);
    if (this.stickId >= 0) {
      g.lineStyle(3, 0xffffff, 0.4).strokeCircle(this.origin.x, this.origin.y, STICK_R);
      g.fillStyle(0xffffff, 0.5).fillCircle(this.knob.x, this.knob.y, 28);
    } else {
      g.lineStyle(3, 0xffffff, 0.25).strokeCircle(120, GAME_HEIGHT - 120, STICK_R);
    }
  }
}
