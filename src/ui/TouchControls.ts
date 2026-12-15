import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';

export interface TouchState {
  moveX: number;
  moveY: number;
  a: boolean;
  b: boolean;
}

const STICK_R = 70;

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

  private readonly A = { x: GAME_WIDTH - 80, y: GAME_HEIGHT - 110, r: 54 };
  private readonly B = { x: GAME_WIDTH - 200, y: GAME_HEIGHT - 70, r: 46 };
  private readonly P = { x: GAME_WIDTH - 40, y: 40, r: 26 };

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
    if (scene.sys.game.device.input.touch) this.show();
  }

  private show(): void {
    this.shown = true;
    this.redraw();
  }

  private hit(c: { x: number; y: number; r: number }, p: Phaser.Input.Pointer): boolean {
    return Phaser.Math.Distance.Between(c.x, c.y, p.x, p.y) <= c.r + 12;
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
    } else if (this.stickId < 0 && p.x < GAME_WIDTH * 0.5) {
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
    g.fillStyle(0xffffff, 0.3).fillCircle(this.P.x, this.P.y, this.P.r);
    g.fillStyle(0xffffff, 0.8)
      .fillRect(this.P.x - 8, this.P.y - 9, 5, 18)
      .fillRect(this.P.x + 3, this.P.y - 9, 5, 18);
    if (this.stickId >= 0) {
      g.lineStyle(3, 0xffffff, 0.4).strokeCircle(this.origin.x, this.origin.y, STICK_R);
      g.fillStyle(0xffffff, 0.5).fillCircle(this.knob.x, this.knob.y, 28);
    } else {
      g.lineStyle(3, 0xffffff, 0.25).strokeCircle(110, GAME_HEIGHT - 110, STICK_R);
    }
  }
}
