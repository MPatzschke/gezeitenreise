import Phaser from 'phaser';
import { synth } from '../audio/synth';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { PlayerController } from '../core/PlayerController';
import type { DifficultyRules } from '../core/rules';
import { t } from '../services';
import type { Hud } from '../ui/Hud';
import { Boss, type BossAttack } from './boss';

export type Props = Record<string, string | number | boolean>;
const num = (v: unknown, d: number): number => (typeof v === 'number' ? v : d);

export interface FeatureHost {
  scene: Phaser.Scene;
  player: () => Phaser.Physics.Arcade.Sprite;
  ctrl: () => PlayerController;
  hud: () => Hud;
  rules: () => DifficultyRules;
  layer: () => Phaser.Tilemaps.TilemapLayer;
  hurt: (dirAway: number) => void;
  breakTile: (tile: Phaser.Tilemaps.Tile) => void;
}

interface NetZone {
  rect: Phaser.Geom.Rectangle;
  sprite: Phaser.GameObjects.TileSprite;
}
interface Cover {
  rect: Phaser.Geom.Rectangle;
}
interface Whirl {
  cx: number;
  cy: number;
  r: number;
  strength: number;
}
interface Vent {
  rect: Phaser.Geom.Rectangle;
  offset: number;
  cycle: number;
}
interface Hook {
  sprite: Phaser.Physics.Arcade.Sprite;
  ax: number;
  ay: number;
  len: number;
  amp: number;
  period: number;
  phase: number;
}
interface Light {
  x: number;
  y: number;
  r: number;
}

const GATE_TILE = 8;

/** Level-Besonderheiten jenseits von Strömung und Gegnern: Netze, Strudel, Schlote, Haken, Lampen, Dunkelheit, Boss. */
export class LevelFeatures {
  private nets: NetZone[] = [];
  private whirls: Whirl[] = [];
  private covers: Cover[] = [];
  private vents: Vent[] = [];
  private hooks: Hook[] = [];
  private lamps: Phaser.Physics.Arcade.Sprite[] = [];
  private lights: Light[] = [];
  private hookGroup: Phaser.Physics.Arcade.Group;
  private lampGroup: Phaser.Physics.Arcade.Group;
  private clamGroup: Phaser.Physics.Arcade.Group;
  private ventGfx: Phaser.GameObjects.Graphics;
  private ropeGfx: Phaser.GameObjects.Graphics;
  private dark = 0;
  private rt?: Phaser.GameObjects.RenderTexture;
  private lightImg?: Phaser.GameObjects.Image;
  boss?: Boss;
  glowUntil = 0;

  constructor(
    private host: FeatureHost,
    mapProps: Props,
  ) {
    const s = host.scene;
    this.dark = num(mapProps['dark'], 0);
    this.hookGroup = s.physics.add.group({ allowGravity: false, immovable: true });
    this.lampGroup = s.physics.add.group({ allowGravity: false, immovable: true });
    this.clamGroup = s.physics.add.group({ allowGravity: false, immovable: true });
    this.ventGfx = s.add.graphics().setDepth(1);
    this.ropeGfx = s.add.graphics().setDepth(1);
    if (this.dark > 0) {
      this.rt = s.add
        .renderTexture(0, 0, GAME_WIDTH, GAME_HEIGHT)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(50);
      this.lightImg = s.make.image({ key: 'light', add: false });
    }
  }

  /** Sirelles Gesang: Muscheln in Reichweite werden zu Sprungbrettern. */
  wakeClams(x: number, y: number, r: number, until: number): number {
    let n = 0;
    for (const o of this.clamGroup.getChildren()) {
      const c = o as Phaser.Physics.Arcade.Sprite;
      if (Phaser.Math.Distance.Between(x, y, c.x, c.y) > r) continue;
      c.setData('awake', true).setData('until', until).setTexture('clam-open').setAlpha(1);
      n++;
    }
    return n;
  }

  /** Im Tang versteckt: Jaeger-Fische verlieren die Spur. */
  covered(px: number, py: number): boolean {
    return this.covers.some((c) => c.rect.contains(px, py));
  }

  get bossAlive(): boolean {
    return !!this.boss?.alive;
  }

  /** Gibt true zurueck, wenn die Objektart hier behandelt wurde. */
  spawn(kind: string, x: number, y: number, w: number, h: number, p: Props): boolean {
    const s = this.host.scene;
    switch (kind) {
      case 'net': {
        const rect = new Phaser.Geom.Rectangle(x, y, w, h);
        const sprite = s.add.tileSprite(x, y, w, h, 'net').setOrigin(0).setAlpha(0.7).setDepth(2);
        this.nets.push({ rect, sprite });
        return true;
      }
      case 'clam': {
        const c = s.physics.add
          .sprite(x + w / 2, y + h / 2, 'clam-closed')
          .setDepth(1)
          .setAlpha(0.75);
        this.clamGroup.add(c);
        (c.body as Phaser.Physics.Arcade.Body).setAllowGravity(false).setImmovable(true);
        return true;
      }
      case 'cover': {
        this.covers.push({ rect: new Phaser.Geom.Rectangle(x, y, w, h) });
        s.add.tileSprite(x, y, w, h, 'kelp').setOrigin(0).setAlpha(0.55).setDepth(5);
        return true;
      }
      case 'whirl': {
        const r = num(p['r'], Math.max(w, h) / 2);
        const cx = x + w / 2;
        const cy = y + h / 2;
        this.whirls.push({ cx, cy, r, strength: num(p['strength'], 520) });
        const img = s.add
          .image(cx, cy, 'whirl')
          .setDepth(1)
          .setAlpha(0.8)
          .setDisplaySize(r * 2, r * 2);
        s.tweens.add({ targets: img, angle: 360, duration: 4000, repeat: -1 });
        return true;
      }
      case 'vent': {
        const rect = new Phaser.Geom.Rectangle(x, y, w, h);
        this.vents.push({ rect, offset: num(p['offset'], 0), cycle: num(p['cycle'], 4000) });
        s.add.image(x + w / 2, y + h - 10, 'vent').setDepth(1);
        return true;
      }
      case 'hook': {
        const sprite = s.physics.add.sprite(x, y, 'hook').setDepth(3);
        this.hookGroup.add(sprite);
        (sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false).setSize(18, 22);
        this.hooks.push({
          sprite,
          ax: x,
          ay: y,
          len: num(p['len'], 160),
          amp: Phaser.Math.DegToRad(num(p['amp'], 50)),
          period: num(p['period'], 3200),
          phase: num(p['phase'], 0),
        });
        return true;
      }
      case 'lamp': {
        const lamp = s.physics.add.sprite(x, y, 'lamp-off').setDepth(1);
        this.lampGroup.add(lamp);
        (lamp.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        this.lamps.push(lamp);
        return true;
      }
      case 'light':
        this.lights.push({ x, y, r: num(p['r'], 150) });
        s.add.image(x, y, 'glow').setDepth(1).setScale(1.4);
        return true;
      case 'boss': {
        this.boss = new Boss(
          {
            scene: s,
            player: this.host.player,
            ctrl: this.host.ctrl,
            hud: this.host.hud,
            rules: this.host.rules,
            layer: this.host.layer,
            hurt: this.host.hurt,
            onDefeated: () => this.host.hud().flash(t('boss.goalOpen')),
          },
          x,
          {
            kind: String(p['kind'] ?? 'netmaster'),
            hp: num(p['hp'], 3),
            attack: String(p['attack'] ?? 'orbs') as BossAttack,
            arenaW: num(p['arenaW'], 1100),
            top: num(p['top'], 160),
            floor: num(p['floor'], 640),
          },
        );
        return true;
      }
    }
    return false;
  }

  /** Nach Erzeugen der Spielfigur: Ueberlappungen verdrahten. */
  attach(): void {
    const s = this.host.scene;
    const pl = this.host.player();
    s.physics.add.overlap(pl, this.hookGroup, (_p, hk) =>
      this.host.hurt(Math.sign(pl.x - (hk as Phaser.Physics.Arcade.Sprite).x) || 1),
    );
    s.physics.add.overlap(pl, this.clamGroup, (_p, c) => {
      const clam = c as Phaser.Physics.Arcade.Sprite;
      const pb = pl.body as Phaser.Physics.Arcade.Body;
      if (!clam.getData('awake') || pb.velocity.y < -30 || pb.bottom > clam.y) return;
      this.host.ctrl().impulse(this.host.ctrl().vel.x, -1100);
      synth.sfx('powerup');
    });
    s.physics.add.overlap(pl, this.lampGroup, (_p, l) =>
      this.lightLamp(l as Phaser.Physics.Arcade.Sprite),
    );
    this.boss?.attach();
  }

  /** Spaltenanfang des ersten Tors rechts von x (jedes Tor gehoert zu den Lampen davor). */
  private gateFor(x: number): number | null {
    const cols = new Set<number>();
    this.host.layer().forEachTile((tile) => {
      if (tile.index === GATE_TILE) cols.add(tile.x);
    });
    const starts = [...cols].filter((c) => !cols.has(c - 1)).sort((a, b) => a - b);
    return starts.find((c) => (c + 2) * 32 > x) ?? null;
  }

  private lightLamp(l: Phaser.Physics.Arcade.Sprite): void {
    if (l.getData('on')) return;
    l.setData('on', true).setTexture('lamp-on');
    this.lights.push({ x: l.x, y: l.y, r: 190 });
    synth.sfx('checkpoint');
    const gate = this.gateFor(l.x);
    const group = this.lamps.filter((x) => this.gateFor(x.x) === gate);
    const left = group.filter((x) => !x.getData('on')).length;
    this.host.hud().flash(left > 0 ? t('hud.lampsLeft', { n: left }) : t('hud.gateOpen'));
    if (left === 0 && gate !== null) this.openGate(gate);
  }

  private openGate(col: number): void {
    const layer = this.host.layer();
    layer.forEachTile((tile) => {
      if (tile.index === GATE_TILE && tile.x >= col && tile.x <= col + 1) this.host.breakTile(tile);
    });
  }

  /** Kraefte und Daempfung, die vom Ort der Spielfigur abhaengen. */
  environment(px: number, py: number, now: number): { fx: number; fy: number; damp: number } {
    let fx = 0;
    let fy = 0;
    let damp = 0;
    for (const w of this.whirls) {
      const dx = w.cx - px;
      const dy = w.cy - py;
      const d = Math.hypot(dx, dy);
      if (d > w.r || d < 1) continue;
      const k = 1 - d / w.r;
      // 70 % Sog nach innen, 80 % Drehung - kraeftig, aber mit Gegenschwimmen beherrschbar
      fx += ((dx / d) * 0.7 + (-dy / d) * 0.8) * w.strength * k;
      fy += ((dy / d) * 0.7 + (dx / d) * 0.8) * w.strength * k;
    }
    for (const n of this.nets) {
      if (!n.sprite.active || !n.rect.contains(px, py)) continue;
      if (this.host.ctrl().breaking) {
        n.sprite.destroy();
        synth.sfx('stomp');
        continue;
      }
      damp = Math.max(damp, 1);
    }
    if (this.boss) {
      const f = this.boss.force(px, py, now);
      fx += f.x;
      fy += f.y;
    }
    return { fx, fy, damp };
  }

  update(now: number): void {
    const pl = this.host.player();
    // Schlote: aus -> Vorwarnung -> aktiv
    const g = this.ventGfx;
    g.clear();
    for (const v of this.vents) {
      const ph = (now + v.offset) % v.cycle;
      const warnFrom = v.cycle - 1700;
      const onFrom = v.cycle - 1100;
      if (ph >= onFrom) {
        g.fillStyle(0xff7b3a, 0.55).fillRect(v.rect.x, v.rect.y, v.rect.width, v.rect.height);
        g.fillStyle(0xffe08a, 0.5).fillRect(
          v.rect.x + 8,
          v.rect.y,
          v.rect.width - 16,
          v.rect.height,
        );
        if (v.rect.contains(pl.x, pl.y)) this.host.hurt(Math.random() < 0.5 ? -1 : 1);
      } else if (ph >= warnFrom) {
        g.fillStyle(0xffffff, 0.2 + 0.2 * Math.sin(now / 50)).fillRect(
          v.rect.x + 10,
          v.rect.bottom - 40,
          v.rect.width - 20,
          40,
        );
      }
    }
    // Haken: Pendel
    const rope = this.ropeGfx;
    rope.clear();
    rope.lineStyle(3, 0x8a7a66, 1);
    for (const h of this.hooks) {
      const a = Math.sin((now / h.period + h.phase) * Math.PI * 2) * h.amp;
      const x = h.ax + Math.sin(a) * h.len;
      const y = h.ay + Math.cos(a) * h.len;
      (h.sprite.body as Phaser.Physics.Arcade.Body).reset(x, y);
      h.sprite.setPosition(x, y).setRotation(-a);
      rope.lineBetween(h.ax, h.ay, x, y - 10);
    }
    for (const o of this.clamGroup.getChildren()) {
      const c = o as Phaser.Physics.Arcade.Sprite;
      if (c.getData('awake') && (c.getData('until') as number) < now) {
        c.setData('awake', false).setTexture('clam-closed').setAlpha(0.75);
      }
    }
    this.boss?.update(now);
    this.drawDarkness(now);
  }

  private drawDarkness(now: number): void {
    if (!this.rt || !this.lightImg) return;
    const cam = this.host.scene.cameras.main;
    const pl = this.host.player();
    this.rt.clear();
    this.rt.fill(0x020b14, this.dark);
    const erase = (wx: number, wy: number, r: number) => {
      const sx = wx - cam.scrollX;
      const sy = wy - cam.scrollY;
      if (sx < -r || sx > GAME_WIDTH + r || sy < -r || sy > GAME_HEIGHT + r) return;
      this.lightImg!.setScale((r * 2) / 256);
      this.rt!.erase(this.lightImg!, sx, sy);
    };
    erase(pl.x, pl.y, this.glowUntil > now ? 300 : 120);
    for (const l of this.lights) erase(l.x, l.y, l.r);
    if (this.boss?.alive) erase(this.boss.sprite.x, this.boss.sprite.y, 120);
  }
}
