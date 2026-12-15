import Phaser from 'phaser';
import { synth } from '../audio/synth';
import { GAME_HEIGHT, GAME_WIDTH, isTouchDevice } from '../config';
import { content, contentUrl } from '../content/store';
import type { Character, Episode } from '../content/schemas';
import { createAbility } from '../core/abilities';
import { InputManager } from '../core/InputManager';
import { PlayerController } from '../core/PlayerController';
import { computeStars, DIFFICULTY_RULES } from '../core/rules';
import { drawRays, drawVignette } from '../gfx/art';
import {
  createCharacterTexture,
  createCommonTextures,
  createEpisodeTextures,
  createFeatureTextures,
  createTilesTexture,
} from '../gfx/placeholders';
import { LevelFeatures, type Props } from '../level/features';
import { i18n, save, t } from '../services';
import { track } from '../services/Analytics';
import { Hud } from '../ui/Hud';
import { TouchControls } from '../ui/TouchControls';

interface LevelInit {
  episodeId: string;
}

interface Zone {
  rect: Phaser.Geom.Rectangle;
  fx: number;
  fy: number;
  period: number; // 0 = konstant, sonst pulsierend (Wellen, Stromschnellen)
}

type TiledProps =
  { name: string; value: string | number | boolean }[] | Record<string, unknown> | undefined;

const BREAKABLE = new Set([3, 4]); // Eis, Holz

function props(p: TiledProps): Record<string, string | number | boolean> {
  if (!p) return {};
  if (Array.isArray(p)) return Object.fromEntries(p.map((e) => [e.name, e.value]));
  return p as Record<string, string | number | boolean>;
}

const num = (v: unknown, d: number): number => (typeof v === 'number' ? v : d);

export class LevelScene extends Phaser.Scene {
  private episode!: Episode;
  private character!: Character;
  private ctrl!: PlayerController;
  private player!: Phaser.Physics.Arcade.Sprite;
  private inputMgr!: InputManager;
  private touch!: TouchControls;
  private hud!: Hud;
  private map!: Phaser.Tilemaps.Tilemap;
  private layer!: Phaser.Tilemaps.TilemapLayer;
  private pickups!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private zones: Zone[] = [];
  private zoneGfx!: Phaser.GameObjects.Graphics;
  private features!: LevelFeatures;
  private inkClouds: { x: number; y: number; r: number; until: number }[] = [];
  private echoUntil = 0;
  private echoGfx!: Phaser.GameObjects.Graphics;
  private hints: { x: number; y: number; key: string }[] = [];
  private checkpoints: Phaser.Physics.Arcade.Sprite[] = [];
  private bubbleGfx!: Phaser.GameObjects.Image;
  private surfaceY = 0;
  private spawn = new Phaser.Math.Vector2();
  private respawnAt = new Phaser.Math.Vector2();
  private rules = DIFFICULTY_RULES.normal;

  private hearts = 3;
  private pearls = 0;
  private totalPearls = 0;
  private shells = 0;
  private elapsed = 0;
  private invulnUntil = 0;
  private finished = false;
  private parallaxLayers: { sprite: Phaser.GameObjects.TileSprite; fx: number; fy: number }[] = [];

  constructor() {
    super('Level');
  }

  init(data: LevelInit): void {
    const ep = content.episodes.get(data.episodeId);
    if (!ep) throw new Error(`Unbekannte Episode: ${data.episodeId}`);
    this.episode = ep;
    const ch = content.characters.get(save.data.character) ?? [...content.characters.values()][0];
    if (!ch) throw new Error('Keine Figur geladen');
    this.character = ch;
    this.zones = [];
    this.hints = [];
    this.checkpoints = [];
    this.inkClouds = [];
    this.echoUntil = 0;
    this.parallaxLayers = [];
    this.pearls = 0;
    this.totalPearls = 0;
    this.shells = 0;
    this.elapsed = 0;
    this.finished = false;
    this.invulnUntil = 0;
  }

  preload(): void {
    const key = `level-${this.episode.id}`;
    if (!this.cache.tilemap.exists(key)) {
      this.load.tilemapTiledJSON(key, contentUrl(this.episode.levelFile));
    }
  }

  create(): void {
    createCommonTextures(this);
    createFeatureTextures(this);
    createEpisodeTextures(this, this.episode);
    const texKey = createCharacterTexture(this, this.character);
    this.rules = DIFFICULTY_RULES[save.data.settings.difficulty];
    this.hearts = this.rules.hearts;

    this.map = this.make.tilemap({ key: `level-${this.episode.id}` });
    const mapProps = props(this.map.properties as TiledProps);
    const W = this.map.widthInPixels;
    const H = this.map.heightInPixels;
    this.surfaceY = num(mapProps['waterSurface'], 192);

    this.buildBackdrop(W, H);

    const tilesKey = this.textures.exists('tiles-tex')
      ? 'tiles-tex'
      : createTilesTexture(this, this.episode);
    const tileset = this.map.addTilesetImage('tiles', tilesKey)!;
    this.layer = this.map.createLayer('terrain', tileset, 0, 0)!.setDepth(0);
    this.layer.setCollisionBetween(1, 8);

    this.physics.world.setBounds(0, 0, W, H);
    this.pickups = this.physics.add.group({ allowGravity: false, immovable: true });
    this.enemies = this.physics.add.group({ allowGravity: false });
    this.zoneGfx = this.add.graphics().setDepth(1);
    this.features = new LevelFeatures(
      {
        scene: this,
        player: () => this.player,
        ctrl: () => this.ctrl,
        hud: () => this.hud,
        rules: () => this.rules,
        layer: () => this.layer,
        hurt: (d) => this.hurt(d),
        breakTile: (tl) => this.breakTile(tl),
      },
      mapProps as Props,
    );

    this.spawnObjects();

    this.player = this.physics.add.sprite(this.spawn.x, this.spawn.y, texKey).setDepth(3);
    this.player.setCollideWorldBounds(true);
    (this.player.body as Phaser.Physics.Arcade.Body).setSize(44, 24).setOffset(10, 8);
    this.respawnAt.copy(this.spawn);

    this.ctrl = new PlayerController(this.character.swim, createAbility(this.character.ability));
    this.ctrl.onEffect = (type, ms, r) => this.runEffect(type, ms, r);
    this.echoGfx = this.add.graphics().setDepth(7);
    this.bubbleGfx = this.add.image(0, 0, 'shield').setDepth(4).setScale(2.4).setVisible(false);

    // Kollision mit Gelaende; Holz und Eis brechen beim Sprint (Tarka).
    this.physics.add.collider(this.player, this.layer, undefined, (_p, tile) => {
      const tl = tile as Phaser.Tilemaps.Tile;
      if (this.ctrl.breaking && BREAKABLE.has(tl.index)) {
        this.breakTile(tl);
        return false;
      }
      return true;
    });
    this.physics.add.overlap(this.player, this.pickups, (_p, o) =>
      this.collect(o as Phaser.Physics.Arcade.Sprite),
    );
    this.physics.add.overlap(this.player, this.enemies, (_p, e) =>
      this.touchEnemy(e as Phaser.Physics.Arcade.Sprite),
    );
    this.physics.add.collider(this.enemies, this.layer);
    this.features.attach();

    const cam = this.cameras.main;
    cam.setBounds(0, 0, W, H);
    cam.startFollow(this.player, true, 0.08, 0.08);
    cam.setDeadzone(80, 50);
    cam.fadeIn(400);

    this.touch = new TouchControls(this);
    this.touch.onPause = () => this.pauseGame();
    this.inputMgr = new InputManager(this, this.touch);
    this.hud = new Hud(this);

    this.add
      .particles(0, GAME_HEIGHT + 10, 'bubble', {
        x: { min: 0, max: GAME_WIDTH },
        lifespan: 6000,
        speedY: { min: -60, max: -30 },
        scale: { min: 0.4, max: 1 },
        alpha: { start: 0.7, end: 0 },
        frequency: 250,
      })
      .setScrollFactor(0)
      .setDepth(5);

    this.events.on('resume', () => synth.unlock());
    track('level_start', { episode: this.episode.id, character: this.character.id });
  }

  private buildBackdrop(W: number, H: number): void {
    const th = this.episode.theme;
    const c = (h: string) => parseInt(h.slice(1), 16);
    const g = this.add.graphics().setDepth(-12);
    g.fillStyle(c(th.sky), 1).fillRect(0, 0, W, this.surfaceY);
    g.fillGradientStyle(c(th.waterTop), c(th.waterTop), c(th.waterDeep), c(th.waterDeep), 1);
    g.fillRect(0, this.surfaceY, W, H - this.surfaceY);

    const mk = (key: string, fx: number, fy: number, depth: number) => {
      const s = this.add
        .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, key)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(depth);
      this.parallaxLayers.push({ sprite: s, fx, fy });
    };
    mk(`bg-far-${this.episode.id}`, 0.15, 0.08, -11);
    mk(`bg-mid-${this.episode.id}`, 0.3, 0.12, -10);
    mk(`bg-near-${this.episode.id}`, 0.5, 0.18, -9);
    this.add
      .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, drawRays(this))
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(-8)
      .setAlpha(num(props(this.map.properties as TiledProps)['dark'], 0) > 0 ? 0 : 0.13)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.add
      .image(0, 0, drawVignette(this, GAME_WIDTH, GAME_HEIGHT))
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(4);
    // Plankton: winzige treibende Lichtpunkte im Wasser
    this.add
      .particles(0, 0, 'dot', {
        x: { min: 0, max: GAME_WIDTH },
        y: { min: 0, max: GAME_HEIGHT },
        lifespan: 6000,
        speedX: { min: -12, max: 12 },
        speedY: { min: -10, max: 6 },
        scale: { min: 0.3, max: 0.9 },
        alpha: { start: 0, end: 0, ease: (t: number) => Math.sin(t * Math.PI) * 0.6 },
        frequency: 160,
      })
      .setScrollFactor(0.7)
      .setDepth(3);

    // Wasserlinie mit Wellen
    const wave = this.add.graphics().setDepth(2);
    wave.lineStyle(4, 0xffffff, 0.7);
    wave.beginPath();
    for (let x = -64; x <= W + 64; x += 8) {
      const y = this.surfaceY + Math.sin((x / 32) * Math.PI) * 3;
      if (x === -64) wave.moveTo(x, y);
      else wave.lineTo(x, y);
    }
    wave.strokePath();
    this.tweens.add({ targets: wave, x: -64, duration: 3000, repeat: -1, ease: 'Linear' });
    // leichte Wassertoenung ueber der Szene
    this.add
      .rectangle(0, this.surfaceY, W, H - this.surfaceY, c(th.waterTop), 0.12)
      .setOrigin(0)
      .setDepth(4);

    // Lichtstrahlen
    const rays = this.add.graphics().setScrollFactor(0.1, 0).setDepth(6);
    rays.fillStyle(0xffffff, 0.05);
    for (let i = 0; i < Math.ceil(W / 400) + 2; i++) {
      const x = i * 380;
      rays.fillTriangle(x, 0, x + 90, 0, x - 120, H);
    }
  }

  private spawnObjects(): void {
    const layer = this.map.getObjectLayer('objects');
    for (const o of layer?.objects ?? []) {
      const kind = (o.type || (o as unknown as { class?: string }).class || '') as string;
      const p = props(o.properties as TiledProps);
      const x = o.x ?? 0;
      const y = o.y ?? 0;
      switch (kind) {
        case 'spawn':
          this.spawn.set(x, y);
          break;
        case 'pearl':
          this.totalPearls++;
          this.addPickup(x, y, 'pearl', 'pearl');
          break;
        case 'shell':
          this.addPickup(x, y, 'shell', 'shell');
          break;
        case 'heart':
          this.addPickup(x, y, 'heart', 'heart');
          break;
        case 'powerup':
          this.addPickup(x, y, String(p['kind'] ?? 'shield'), 'powerup');
          break;
        case 'checkpoint': {
          const cp = this.physics.add.sprite(x, y - 24, 'flag').setDepth(1);
          (cp.body as Phaser.Physics.Arcade.Body).setAllowGravity(false).setImmovable(true);
          cp.setData('x', x).setData('y', y - 16);
          this.checkpoints.push(cp);
          break;
        }
        case 'goal': {
          const goal = this.physics.add.sprite(x, y - 32, 'goal').setDepth(1);
          (goal.body as Phaser.Physics.Arcade.Body).setAllowGravity(false).setImmovable(true);
          goal.setData('kind', 'goal');
          this.pickups.add(goal);
          this.tweens.add({ targets: goal, scale: 1.08, yoyo: true, repeat: -1, duration: 900 });
          break;
        }
        case 'enemy':
          this.addEnemy(x, y, p);
          break;
        case 'current':
        case 'fountain': {
          const rect = new Phaser.Geom.Rectangle(x, y, o.width ?? 0, o.height ?? 0);
          this.zones.push({
            rect,
            fx: num(p['fx'], 0),
            fy: num(p['fy'], 0),
            period: num(p['period'], 0),
          });
          if (kind === 'fountain') {
            this.add
              .particles(x + rect.width / 2, y + rect.height, 'bubble', {
                x: { min: -rect.width / 2, max: rect.width / 2 },
                speedY: { min: -420, max: -300 },
                lifespan: (rect.height / 350) * 1000,
                scale: { min: 0.5, max: 1.2 },
                alpha: { start: 0.8, end: 0.1 },
                frequency: 40,
              })
              .setDepth(1);
          }
          break;
        }
        case 'hint':
          this.hints.push({ x, y, key: String(p['key'] ?? '') });
          break;
        default:
          this.features.spawn(kind, x, y, o.width ?? 0, o.height ?? 0, p);
      }
    }
  }

  private addPickup(x: number, y: number, tex: string, kind: string, sub?: string): void {
    const s = this.physics.add.sprite(x, y, tex).setDepth(1);
    s.setData('kind', kind).setData('sub', sub ?? tex);
    this.pickups.add(s);
    (s.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    this.tweens.add({
      targets: s,
      y: y - 5,
      yoyo: true,
      repeat: -1,
      duration: 700 + Math.random() * 400,
      ease: 'Sine.easeInOut',
    });
  }

  private addEnemy(x: number, y: number, p: Record<string, string | number | boolean>): void {
    const kind = String(p['kind'] ?? 'crab');
    const e = this.physics.add.sprite(x, y, kind).setDepth(2);
    this.enemies.add(e);
    const body = e.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    e.setData('kind', kind)
      .setData('axis', String(p['axis'] ?? 'x'))
      .setData('range', num(p['range'], 80))
      .setData('speed', num(p['speed'], 50) * this.rules.enemySpeed)
      .setData('ox', x)
      .setData('oy', y)
      .setData('dir', 1)
      .setData('stompable', kind !== 'urchin' && kind !== 'hunter');
    if (kind === 'urchin') body.setImmovable(true);
    if (kind === 'jelly') {
      this.tweens.add({ targets: e, scaleY: 0.85, yoyo: true, repeat: -1, duration: 600 });
    }
  }

  private breakTile(tile: Phaser.Tilemaps.Tile): void {
    const wx = tile.getCenterX();
    const wy = tile.getCenterY();
    this.layer.removeTileAt(tile.x, tile.y);
    for (let i = 0; i < 6; i++) {
      const b = this.add.image(wx, wy, 'bubble').setDepth(5).setScale(0.6);
      this.tweens.add({
        targets: b,
        x: wx + Phaser.Math.Between(-30, 30),
        y: wy + Phaser.Math.Between(-30, 10),
        alpha: 0,
        duration: 500,
        onComplete: () => b.destroy(),
      });
    }
    synth.sfx('stomp');
  }

  private collect(o: Phaser.Physics.Arcade.Sprite): void {
    if (!o.active) return;
    const kind = o.getData('kind') as string;
    const now = this.time.now;
    switch (kind) {
      case 'pearl':
        this.pearls++;
        synth.sfx('pearl');
        break;
      case 'shell':
        this.shells++;
        this.hud.flash(t('hud.shellFound', { n: this.shells }));
        synth.sfx('shell');
        break;
      case 'heart':
        if (this.hearts >= this.rules.hearts) return;
        this.hearts++;
        synth.sfx('powerup');
        break;
      case 'powerup': {
        const sub = o.getData('sub') as string;
        if (sub === 'shield') this.ctrl.bubbleShield = true;
        if (sub === 'turbo') this.ctrl.turboUntil = now + 6000;
        if (sub === 'glow') this.features.glowUntil = now + 20000;
        this.hud.flash(t(`powerup.${sub}`));
        synth.sfx('powerup');
        break;
      }
      case 'goal':
        if (this.features.bossAlive) {
          this.hud.flash(t('boss.goalLocked'));
          return;
        }
        this.finish();
        return;
    }
    o.destroy();
  }

  private touchEnemy(e: Phaser.Physics.Arcade.Sprite): void {
    if (!e.active || this.finished) return;
    if (((e.getData('stunUntil') as number | undefined) ?? 0) > this.time.now) return;
    if (this.ctrl.puffed && e.getData('kind') === 'urchin') {
      this.ctrl.impulse(Math.sign(this.player.x - e.x) * 340, -120);
      synth.sfx('stroke');
      return;
    }
    const pb = this.player.body as Phaser.Physics.Arcade.Body;
    const eb = e.body as Phaser.Physics.Arcade.Body;
    const stomp = e.getData('stompable') === true && pb.velocity.y > 20 && pb.bottom - eb.top < 20;
    const dashKill = this.ctrl.breaking && e.getData('stompable') === true;
    if (stomp || dashKill) {
      e.destroy();
      if (stomp) this.ctrl.impulse(this.ctrl.vel.x, -300);
      synth.sfx('stomp');
      return;
    }
    this.hurt(Math.sign(this.player.x - e.x) || 1);
  }

  private runEffect(type: 'ink' | 'echo' | 'song', ms: number, r: number): void {
    const now = this.time.now;
    if (type === 'ink') {
      this.inkClouds.push({ x: this.player.x, y: this.player.y, r, until: now + ms });
      const img = this.add
        .image(this.player.x, this.player.y, 'ink')
        .setDepth(6)
        .setDisplaySize(r * 2, r * 2)
        .setAlpha(0.85);
      this.tweens.add({
        targets: img,
        alpha: 0,
        delay: ms - 800,
        duration: 800,
        onComplete: () => img.destroy(),
      });
      synth.sfx('dash');
    } else if (type === 'echo') {
      this.echoUntil = now + ms;
      synth.sfx('powerup');
    } else {
      for (const o of this.enemies.getChildren()) {
        const e = o as Phaser.Physics.Arcade.Sprite;
        const near = Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y) <= r;
        if (near && e.getData('kind') !== 'urchin') e.setData('stunUntil', now + 3000);
      }
      this.features.wakeClams(this.player.x, this.player.y, r * 1.5, now + 8000);
      synth.sfx('shell');
    }
  }

  private inInk(x: number, y: number, now: number): boolean {
    return this.inkClouds.some(
      (c) => c.until > now && Phaser.Math.Distance.Between(x, y, c.x, c.y) < c.r,
    );
  }

  /** Echolot: pulsierende Ringe um Muscheln im Bild, Pfeile am Rand fuer die ausserhalb. */
  private drawEcho(now: number): void {
    const g = this.echoGfx;
    g.clear();
    if (this.echoUntil < now) return;
    const cam = this.cameras.main.worldView;
    const pulse = (now % 900) / 900;
    for (const o of this.pickups.getChildren()) {
      const sp = o as Phaser.Physics.Arcade.Sprite;
      if (!sp.active || sp.getData('kind') !== 'shell') continue;
      if (cam.contains(sp.x, sp.y)) {
        g.lineStyle(3, 0xff7eb6, 1 - pulse).strokeCircle(sp.x, sp.y, 20 + pulse * 50);
        continue;
      }
      const a = Math.atan2(sp.y - cam.centerY, sp.x - cam.centerX);
      const hw = cam.width / 2 - 30;
      const hh = cam.height / 2 - 30;
      const k = Math.min(hw / Math.abs(Math.cos(a) || 1e-6), hh / Math.abs(Math.sin(a) || 1e-6));
      const px = cam.centerX + Math.cos(a) * k;
      const py = cam.centerY + Math.sin(a) * k;
      g.fillStyle(0xff7eb6, 0.9).fillTriangle(
        px + Math.cos(a) * 16,
        py + Math.sin(a) * 16,
        px + Math.cos(a + 2.5) * 12,
        py + Math.sin(a + 2.5) * 12,
        px + Math.cos(a - 2.5) * 12,
        py + Math.sin(a - 2.5) * 12,
      );
    }
  }

  private hurt(dirAway: number): void {
    const now = this.time.now;
    if (now < this.invulnUntil) return;
    const absorbed = this.ctrl.absorbHit(now);
    this.invulnUntil = now + 1500;
    this.ctrl.impulse(dirAway * 240, -140);
    if (absorbed) {
      this.hud.flash(t(absorbed === 'ability' ? 'hud.blocked' : 'hud.bubbleBurst'));
      synth.sfx('checkpoint');
      return;
    }
    this.hearts--;
    synth.sfx('hurt');
    this.cameras.main.shake(150, 0.004);
    if (this.hearts <= 0) this.respawn();
  }

  private respawn(): void {
    this.hearts = this.rules.hearts;
    this.player.setPosition(this.respawnAt.x, this.respawnAt.y);
    this.ctrl.impulse(0, 0);
    this.invulnUntil = this.time.now + 2000;
    this.cameras.main.flash(300, 255, 255, 255);
    this.hud.flash(t('hud.respawn'));
    track('respawn', { episode: this.episode.id });
  }

  /** Von aussen (Hintergrund, Hochformat): pausieren, wenn das Level gerade laeuft. */
  autoPause(): void {
    if (this.scene.isActive()) this.pauseGame();
  }

  private pauseGame(): void {
    if (this.finished) return;
    this.scene.launch('Pause', { episodeId: this.episode.id });
    this.scene.pause();
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    synth.sfx('win');
    const difficulty = save.data.settings.difficulty;
    const stars = computeStars({
      pearls: this.pearls,
      totalPearls: this.totalPearls,
      shells: this.shells,
      timeSeconds: this.elapsed,
      parSeconds: this.episode.parSeconds,
      pearlRatio: this.episode.pearlRatio,
      difficulty,
    });
    save.recordResult(this.episode.id, {
      pearls: this.pearls,
      shells: this.shells,
      time: this.elapsed,
      stars: stars.total,
    });
    track('level_complete', {
      episode: this.episode.id,
      character: this.character.id,
      stars: stars.total,
    });
    (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
    this.cameras.main.fadeOut(600);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('Result', {
        episodeId: this.episode.id,
        pearls: this.pearls,
        totalPearls: this.totalPearls,
        shells: this.shells,
        time: this.elapsed,
        stars,
      });
    });
  }

  update(_t: number, deltaMs: number): void {
    if (this.finished) return;
    const dt = Math.min(deltaMs, 50) / 1000;
    const now = this.time.now;
    this.elapsed += dt;
    if (this.inputMgr.pausePressed()) return this.pauseGame();

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    // Nach Kollisionen die tatsaechliche Geschwindigkeit uebernehmen.
    this.ctrl.syncFromBody(body.velocity.x, body.velocity.y);

    const px = this.player.x;
    const py = this.player.y;
    const cur = { x: 0, y: 0 };
    for (const z of this.zones) {
      if (z.rect.contains(px, py)) {
        const k = z.period ? Math.sin((now / z.period) * Math.PI * 2) : 1;
        cur.x += z.fx * k;
        cur.y += z.fy * k;
      }
    }
    const env = this.features.environment(px, py, now);
    cur.x += env.fx;
    cur.y += env.fy;
    const input = this.inputMgr.read();
    const wasDashing = this.ctrl.breaking;
    const v = this.ctrl.update(now, dt, input, { inWater: py > this.surfaceY, current: cur });
    const brake = env.damp > 0 ? Math.max(0, 1 - 4 * dt) : 1; // Netz: bremst stark
    body.setVelocity(v.x * brake, v.y * brake);
    if (this.ctrl.breaking && !wasDashing) synth.sfx('dash');

    this.player.setFlipX(this.ctrl.facing < 0);
    const spd = Math.hypot(v.x, v.y);
    const wag = Math.sin(now / 95) * 0.07 * Math.min(1, spd / 160);
    this.player.setRotation(Phaser.Math.Clamp(v.y / 700, -0.35, 0.35) * this.ctrl.facing + wag);
    this.player.setAlpha(
      now < this.invulnUntil
        ? Math.floor(now / 100) % 2
          ? 0.4
          : 1
        : this.inInk(px, py, now)
          ? 0.5
          : 1,
    );
    const base = this.ctrl.puffed ? 1.45 : 1;
    const breathe = 1 + Math.sin(now / 420) * 0.025;
    const stretch = 1 + Math.min(0.1, spd / 3000);
    this.player.setScale(base * stretch * breathe, (base * breathe) / stretch);
    this.player.setTint(this.ctrl.breaking ? 0xffe08a : 0xffffff);
    this.bubbleGfx.setVisible(this.ctrl.bubbleShield).setPosition(px, py);

    this.features.update(now);
    this.drawEcho(now);
    this.updateEnemies();
    this.updateCheckpoints();
    this.drawZones(now);
    this.updateParallax();

    let hint = '';
    for (const h of this.hints) {
      if (Phaser.Math.Distance.Between(px, py, h.x, h.y) < 170) {
        const touchKey = `${h.key}.touch`;
        hint = t(this.touch.state && isTouchDevice && i18n.has(touchKey) ? touchKey : h.key);
        break;
      }
    }
    const buffs: string[] = [];
    if (this.ctrl.turboUntil > now) buffs.push(t('powerup.turbo.short'));
    if (this.ctrl.bubbleShield) buffs.push(t('powerup.shield.short'));
    this.hud.update({
      hearts: this.hearts,
      maxHearts: this.rules.hearts,
      pearls: this.pearls,
      totalPearls: this.totalPearls,
      shells: this.shells,
      time: this.elapsed,
      ability: this.ctrl.ability.ready(now),
      buffs,
      hint,
    });
  }

  private updateEnemies(): void {
    for (const obj of this.enemies.getChildren()) {
      const e = obj as Phaser.Physics.Arcade.Sprite;
      if (!e.active) continue;
      const kind = e.getData('kind') as string;
      const now = this.time.now;
      for (const c of this.inkClouds) {
        if (c.until > now && Phaser.Math.Distance.Between(e.x, e.y, c.x, c.y) < c.r) {
          e.setData(
            'stunUntil',
            Math.max((e.getData('stunUntil') as number | undefined) ?? 0, now + 300),
          );
        }
      }
      if (((e.getData('stunUntil') as number | undefined) ?? 0) > now) {
        (e.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
        e.setTint(0x9fb6ff);
        continue;
      }
      e.clearTint();
      if (kind === 'urchin') continue;
      if (kind === 'hunter') {
        const hb = e.body as Phaser.Physics.Arcade.Body;
        const dx = this.player.x - e.x;
        const dy = this.player.y - e.y;
        const d = Math.hypot(dx, dy);
        const spd = (e.getData('speed') as number) * 1.6;
        if (
          d < 300 &&
          this.player.y > this.surfaceY &&
          !this.features.covered(this.player.x, this.player.y) &&
          !this.inInk(this.player.x, this.player.y, this.time.now)
        ) {
          hb.setVelocity((dx / d) * spd, (dy / d) * spd);
          e.setFlipX(dx > 0);
        } else {
          hb.setVelocity(0, Math.sin(this.time.now / 500 + e.x) * 15);
        }
        continue;
      }
      const axis = e.getData('axis') as string;
      const range = e.getData('range') as number;
      const speed = e.getData('speed') as number;
      let dir = e.getData('dir') as number;
      const origin = e.getData(axis === 'x' ? 'ox' : 'oy') as number;
      const pos = axis === 'x' ? e.x : e.y;
      const body = e.body as Phaser.Physics.Arcade.Body;
      if (
        Math.abs(pos - origin) > range ||
        (axis === 'x' && (body.blocked.left || body.blocked.right))
      ) {
        dir = -Math.sign(pos - origin) || -dir;
        e.setData('dir', dir);
      }
      if (axis === 'x') {
        body.setVelocity(dir * speed, 0);
        e.setFlipX(dir > 0);
      } else {
        body.setVelocity(0, dir * speed);
      }
    }
  }

  private updateCheckpoints(): void {
    for (const cp of this.checkpoints) {
      if (cp.getData('on') === true) continue;
      if (Math.abs(this.player.x - cp.x) < 40 && Math.abs(this.player.y - cp.y) < 80) {
        cp.setData('on', true).setTexture('flag-on');
        this.respawnAt.set(cp.getData('x') as number, cp.getData('y') as number);
        this.hud.flash(t('hud.checkpoint'));
        synth.sfx('checkpoint');
      }
    }
  }

  private drawZones(now: number): void {
    const g = this.zoneGfx;
    g.clear();
    const cam = this.cameras.main.worldView;
    for (const z of this.zones) {
      if (!Phaser.Geom.Rectangle.Overlaps(cam, z.rect)) continue;
      const vertical = Math.abs(z.fy) > Math.abs(z.fx);
      g.fillStyle(0xffffff, 0.07).fillRect(z.rect.x, z.rect.y, z.rect.width, z.rect.height);
      g.lineStyle(3, 0xffffff, 0.28);
      const k = z.period ? Math.sin((now / z.period) * Math.PI * 2) : 1;
      const dirX = Math.sign(z.fx * k);
      const dirY = Math.sign(z.fy * k);
      const spacing = 48;
      const shift = ((now * 0.12) % spacing) * (vertical ? dirY : dirX);
      const d = vertical ? dirY : dirX;
      if (d === 0) continue;
      if (vertical) {
        for (let y = z.rect.y; y < z.rect.bottom; y += spacing) {
          const yy =
            z.rect.y + ((((y - z.rect.y + shift) % z.rect.height) + z.rect.height) % z.rect.height);
          for (let x = z.rect.x + 16; x < z.rect.right; x += 32) {
            g.lineBetween(x - 8, yy - d * 6, x, yy + d * 6).lineBetween(
              x,
              yy + d * 6,
              x + 8,
              yy - d * 6,
            );
          }
        }
      } else {
        for (let x = z.rect.x; x < z.rect.right; x += spacing) {
          const xx =
            z.rect.x + ((((x - z.rect.x + shift) % z.rect.width) + z.rect.width) % z.rect.width);
          for (let y = z.rect.y + 16; y < z.rect.bottom; y += 40) {
            g.lineBetween(xx - d * 6, y - 8, xx + d * 6, y).lineBetween(
              xx + d * 6,
              y,
              xx - d * 6,
              y + 8,
            );
          }
        }
      }
    }
  }

  private updateParallax(): void {
    const cam = this.cameras.main;
    const fade = Phaser.Math.Clamp((cam.midPoint.y - this.surfaceY + 60) / 200, 0, 1);
    for (const l of this.parallaxLayers) {
      l.sprite.tilePositionX = cam.scrollX * l.fx;
      l.sprite.tilePositionY = cam.scrollY * l.fy;
      l.sprite.setAlpha(fade);
    }
  }
}
