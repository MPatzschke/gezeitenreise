import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { DEFAULT_SWIM, stepSwim, type Vec } from '../core/swim';
import { InputManager } from '../core/InputManager';
import { createPlaceholderTextures } from '../gfx/placeholders';

/** Meilenstein 1: schwimmender Platzhalter-Fisch vor Parallax-Wasser. */
export class LevelScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Image;
  private vel: Vec = { x: 0, y: 0 };
  private inputMgr!: InputManager;

  constructor() {
    super('Level');
  }

  create(): void {
    createPlaceholderTextures(this);
    this.cameras.main.setBackgroundColor(0x0a5c8a);

    const rays = this.add.graphics();
    rays.fillStyle(0xffffff, 0.06);
    for (let i = 0; i < 5; i++) {
      const x = 120 + i * 190;
      rays.fillTriangle(x, 0, x + 70, 0, x - 60, GAME_HEIGHT);
    }

    this.add
      .particles(0, GAME_HEIGHT + 10, 'bubble', {
        x: { min: 0, max: GAME_WIDTH },
        lifespan: 6000,
        speedY: { min: -60, max: -30 },
        scale: { min: 0.4, max: 1 },
        alpha: { start: 0.8, end: 0 },
        frequency: 250,
      })
      .setDepth(1);

    this.player = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'player-fish').setDepth(2);
    this.inputMgr = new InputManager(this);
  }

  update(_t: number, deltaMs: number): void {
    const dt = Math.min(deltaMs, 50) / 1000;
    const i = this.inputMgr.read();
    this.vel = stepSwim(this.vel, { x: i.moveX, y: i.moveY }, dt, DEFAULT_SWIM);
    this.player.x = Phaser.Math.Clamp(this.player.x + this.vel.x * dt, 28, GAME_WIDTH - 28);
    this.player.y = Phaser.Math.Clamp(this.player.y + this.vel.y * dt, 16, GAME_HEIGHT - 16);
    if (Math.abs(this.vel.x) > 5) this.player.setFlipX(this.vel.x < 0);
  }
}
