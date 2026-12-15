import Phaser from 'phaser';
import { synth } from '../audio/synth';
import type { PlayerController } from '../core/PlayerController';
import type { DifficultyRules } from '../core/rules';
import { t } from '../services';
import type { Hud } from '../ui/Hud';

export interface BossHost {
  scene: Phaser.Scene;
  player: () => Phaser.Physics.Arcade.Sprite;
  ctrl: () => PlayerController;
  hud: () => Hud;
  rules: () => DifficultyRules;
  layer: () => Phaser.Tilemaps.TilemapLayer;
  hurt: (dirAway: number) => void;
  onDefeated: () => void;
}

export type BossAttack = 'nets' | 'orbs' | 'debris' | 'suction';
type State = 'patrol' | 'telegraph' | 'vulnerable' | 'hit';

export interface BossProps {
  kind: string;
  hp: number;
  attack: BossAttack;
  arenaW: number;
  top: number;
  floor: number;
}

/**
 * Gemeinsames Boss-Geruest: Patrouille (unverwundbar) -> Ansage -> Angriff -> Schwachstelle (Draufspringen).
 * Die Boss-Arten unterscheiden sich nur durch Daten (Texturen, Leben, Angriffsart).
 */
export class Boss {
  readonly sprite: Phaser.Physics.Arcade.Sprite;
  private hp: number;
  private readonly maxHp: number;
  private state: State = 'patrol';
  private stateUntil = 0;
  private dir = 1;
  private suctionUntil = 0;
  private readonly arena: Phaser.Geom.Rectangle;
  private readonly projectiles: Phaser.Physics.Arcade.Group;
  private readonly bar: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  alive = true;

  constructor(
    private host: BossHost,
    x: number,
    private p: BossProps,
  ) {
    const scene = host.scene;
    this.hp = this.maxHp = p.hp;
    this.arena = new Phaser.Geom.Rectangle(x - p.arenaW / 2, p.top, p.arenaW, p.floor - p.top);
    this.sprite = scene.physics.add.sprite(x, this.hoverY(), `boss-${p.kind}`).setDepth(3);
    (this.sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false).setImmovable(true);
    this.projectiles = scene.physics.add.group({ allowGravity: false });
    this.bar = scene.add.graphics().setScrollFactor(0).setDepth(100);
    this.label = scene.add
      .text(480, 44, t(`boss.${p.kind}`), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        color: '#ffffff',
        stroke: '#04283f',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(100)
      .setVisible(false);
    this.stateUntil = scene.time.now + 2500;
  }

  attach(): void {
    const scene = this.host.scene;
    const pl = this.host.player();
    scene.physics.add.overlap(pl, this.sprite, () => this.touch());
    scene.physics.add.overlap(pl, this.projectiles, (_p, pr) =>
      this.hitProjectile(pr as Phaser.Physics.Arcade.Sprite),
    );
    scene.physics.add.collider(this.projectiles, this.host.layer(), (pr) =>
      (pr as Phaser.GameObjects.GameObject).destroy(),
    );
  }

  private hoverY(): number {
    return this.arena.y + 110;
  }
  private lowY(): number {
    return this.arena.bottom - 90;
  }

  /** Zusatzkraft auf die Spielfigur (Sog). */
  force(px: number, py: number, now: number): { x: number; y: number } {
    if (!this.alive || now > this.suctionUntil) return { x: 0, y: 0 };
    const dx = this.sprite.x - px;
    const dy = this.sprite.y - py;
    const d = Math.hypot(dx, dy) || 1;
    return { x: (dx / d) * 520, y: (dy / d) * 520 };
  }

  private setState(s: State, ms: number): void {
    this.state = s;
    this.stateUntil = this.host.scene.time.now + ms / Math.max(0.7, this.host.rules().enemySpeed);
    this.sprite.setTint(s === 'vulnerable' ? 0xffe08a : s === 'telegraph' ? 0xff8888 : 0xffffff);
  }

  private touch(): void {
    if (!this.alive) return;
    const pb = this.host.player().body as Phaser.Physics.Arcade.Body;
    const eb = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (this.state === 'vulnerable' && pb.velocity.y > 10 && pb.bottom - eb.top < 40) {
      this.hit();
      return;
    }
    this.host.hurt(Math.sign(this.host.player().x - this.sprite.x) || 1);
  }

  private hit(): void {
    this.hp--;
    this.host.ctrl().impulse(this.host.ctrl().vel.x, -380);
    synth.sfx('stomp');
    this.host.scene.cameras.main.shake(200, 0.006);
    if (this.hp <= 0) {
      this.defeat();
      return;
    }
    this.host.hud().flash(t('boss.hit', { n: this.hp }));
    this.setState('hit', 1200);
  }

  private defeat(): void {
    this.alive = false;
    const s = this.host.scene;
    for (let i = 0; i < 24; i++) {
      const b = s.add.image(this.sprite.x, this.sprite.y, 'bubble').setDepth(6);
      s.tweens.add({
        targets: b,
        x: this.sprite.x + Phaser.Math.Between(-140, 140),
        y: this.sprite.y + Phaser.Math.Between(-120, 80),
        scale: 2.5,
        alpha: 0,
        duration: 900,
        onComplete: () => b.destroy(),
      });
    }
    this.sprite.destroy();
    this.projectiles.clear(true, true);
    this.bar.clear();
    this.label.setVisible(false);
    synth.sfx('win');
    this.host.hud().flash(t('boss.defeated'));
    this.host.onDefeated();
  }

  private hitProjectile(pr: Phaser.Physics.Arcade.Sprite): void {
    if (!pr.active) return;
    const kind = pr.getData('kind') as string;
    pr.destroy();
    if (kind === 'net') {
      this.host.ctrl().slowUntil = this.host.scene.time.now + 2500;
      this.host.hud().flash(t('boss.netHit'));
      return;
    }
    this.host.hurt(Math.sign(this.host.player().x - pr.x) || 1);
  }

  private fire(
    tex: string,
    kind: string,
    vx: number,
    vy: number,
    x = this.sprite.x,
    y = this.sprite.y,
  ): void {
    const pr = this.host.scene.physics.add.sprite(x, y, tex).setDepth(3);
    this.projectiles.add(pr);
    (pr.body as Phaser.Physics.Arcade.Body).setAllowGravity(false).setVelocity(vx, vy);
    pr.setData('kind', kind);
    this.host.scene.time.delayedCall(6000, () => pr.active && pr.destroy());
  }

  private attack(): void {
    const pl = this.host.player();
    const now = this.host.scene.time.now;
    const aim = (spread: number, speed: number, tex: string, kind: string) => {
      const a = Math.atan2(pl.y - this.sprite.y, pl.x - this.sprite.x) + spread;
      this.fire(tex, kind, Math.cos(a) * speed, Math.sin(a) * speed);
    };
    switch (this.p.attack) {
      case 'nets':
        aim(0, 200, 'net-shot', 'net');
        break;
      case 'orbs':
        [-0.35, 0, 0.35].forEach((s) => aim(s, 170, 'orb', 'orb'));
        break;
      case 'debris':
        for (let i = 0; i < 6; i++) {
          const x = this.arena.x + ((i + 0.5) * this.arena.width) / 6;
          this.fire('debris', 'debris', 0, 230, x, this.arena.y + 10);
        }
        break;
      case 'suction':
        this.suctionUntil = now + 2500;
        aim(-0.3, 160, 'orb', 'orb');
        aim(0.3, 160, 'orb', 'orb');
        break;
    }
  }

  update(now: number): void {
    if (!this.alive) return;
    const s = this.sprite;
    const body = s.body as Phaser.Physics.Arcade.Body;
    const pl = this.host.player();
    // Der Boss wird erst aktiv, wenn die Spielfigur die Arena betritt.
    const inArena = this.arena.contains(pl.x, pl.y);
    this.label.setVisible(inArena);
    this.drawBar(inArena);
    if (!inArena && this.state === 'patrol') body.setVelocity(0, 0);

    if (this.state === 'patrol') {
      if (!inArena) return;
      const left = this.arena.x + 100;
      const right = this.arena.right - 100;
      if (s.x < left) this.dir = 1;
      if (s.x > right) this.dir = -1;
      const target = this.hoverY();
      body.setVelocity(this.dir * 110 * this.host.rules().enemySpeed, (target - s.y) * 3);
      if (now > this.stateUntil) this.setState('telegraph', 700);
    } else if (this.state === 'telegraph') {
      body.setVelocity(0, 0);
      s.setScale(1 + Math.sin(now / 40) * 0.04);
      if (now > this.stateUntil) {
        s.setScale(1);
        this.attack();
        this.setState('vulnerable', 3200);
      }
    } else if (this.state === 'vulnerable') {
      body.setVelocity(this.dir * 40, (this.lowY() - s.y) * 3);
      if (now > this.stateUntil) this.setState('patrol', 3500);
    } else if (this.state === 'hit') {
      body.setVelocity(0, (this.hoverY() - s.y) * 3);
      s.setAlpha(Math.floor(now / 90) % 2 ? 0.4 : 1);
      if (now > this.stateUntil) {
        s.setAlpha(1);
        this.setState('patrol', 3000);
      }
    }
  }

  private drawBar(show: boolean): void {
    const g = this.bar;
    g.clear();
    if (!show) return;
    const w = 240;
    g.fillStyle(0x000000, 0.4).fillRoundedRect(360, 66, w, 12, 6);
    g.fillStyle(0xff4d6d, 1).fillRoundedRect(360, 66, (w * this.hp) / this.maxHp, 12, 6);
  }
}
