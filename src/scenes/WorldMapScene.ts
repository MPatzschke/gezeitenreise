import Phaser from 'phaser';
import { synth } from '../audio/synth';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { content, episodeByNumber } from '../content/store';
import { createCommonTextures } from '../gfx/placeholders';
import { save, t } from '../services';
import { isEpisodeUnlocked } from '../services/UnlockService';
import { openFeedback } from '../ui/feedback';
import { button, drawMenuBackground, FONT, label, showDialog } from '../ui/widgets';

const NODES = 12;

/** Reisekarte: zwoelf Stationen, nur Episoden mit Daten sind spielbar. */
export class WorldMapScene extends Phaser.Scene {
  private selected = 1;
  private busy = false;
  private marker!: Phaser.GameObjects.Arc;
  private title!: Phaser.GameObjects.Text;
  private info!: Phaser.GameObjects.Text;
  private pos: { x: number; y: number }[] = [];

  constructor() {
    super('WorldMap');
  }

  create(): void {
    this.busy = false;
    createCommonTextures(this);
    drawMenuBackground(this, 0x1296c9, 0x062b44);

    // erste noch nicht abgeschlossene, spielbare Episode vorwaehlen
    const playable = [...content.episodes.values()].map((e) => e.number).sort((a, b) => a - b);
    this.selected =
      playable.find((n) => !save.data.progress[episodeByNumber(n)!.id]?.completed) ??
      playable[0] ??
      1;

    const ch = content.characters.get(save.data.character);
    label(this, GAME_WIDTH / 2, 36, t('map.title'), 34);
    this.add.text(16, 16, `● ${save.data.pearls}`, {
      fontFamily: FONT,
      fontSize: '22px',
      color: '#f4f1e8',
    });
    if (ch)
      this.add.text(16, 46, t(ch.nameKey), {
        fontFamily: FONT,
        fontSize: '18px',
        color: '#ffd23f',
      });

    // Pfad: leichte Schlangenlinie von links nach rechts
    for (let i = 0; i < NODES; i++) {
      this.pos.push({
        x: 60 + (i * (GAME_WIDTH - 120)) / (NODES - 1),
        y: 230 + Math.sin(i * 0.9) * 70,
      });
    }
    const path = this.add.graphics();
    path.lineStyle(6, 0xffffff, 0.25);
    path.beginPath();
    this.pos.forEach((p, i) => (i === 0 ? path.moveTo(p.x, p.y) : path.lineTo(p.x, p.y)));
    path.strokePath();

    this.pos.forEach((p, i) => {
      const n = i + 1;
      const ep = episodeByNumber(n);
      const prog = ep ? save.data.progress[ep.id] : undefined;
      const open = ep && isEpisodeUnlocked(n, save.data);
      const color = !ep ? 0x3a5a70 : prog?.completed ? 0xffd23f : open ? 0x7ee8ff : 0x888888;
      const node = this.add.circle(p.x, p.y, 26, color, 1).setStrokeStyle(3, 0xffffff, 0.8);
      label(this, p.x, p.y, String(n), 22, '#10222f');
      if (ep) {
        // Grosse Tippflaeche (Daumen), ausgeloest beim Loslassen nach kurzem Tippen
        node
          .setInteractive(new Phaser.Geom.Circle(26, 26, 40), Phaser.Geom.Circle.Contains)
          .on('pointerdown', () => synth.unlock())
          .on('pointerup', (ptr: Phaser.Input.Pointer) => {
            if (ptr.getDistance() >= 14) return;
            if (this.selected === n) this.start();
            else this.select(n);
          });
        const stars = prog?.stars ?? 0;
        label(this, p.x, p.y + 44, '★'.repeat(stars) + '☆'.repeat(3 - stars), 18, '#ffd23f');
      }
    });

    this.marker = this.add.circle(0, 0, 34).setStrokeStyle(4, 0xffffff, 1);
    this.tweens.add({ targets: this.marker, scale: 1.2, yoyo: true, repeat: -1, duration: 700 });
    this.title = this.add
      .text(GAME_WIDTH / 2, 370, '', {
        fontFamily: FONT,
        fontSize: '30px',
        color: '#ffffff',
        align: 'center',
      })
      .setOrigin(0.5);
    this.info = this.add
      .text(GAME_WIDTH / 2, 410, '', {
        fontFamily: FONT,
        fontSize: '18px',
        color: '#bfefff',
        align: 'center',
      })
      .setOrigin(0.5);
    this.select(this.selected);

    button(this, 110, GAME_HEIGHT - 40, 190, 54, t('menu.back'), () => this.scene.start('Title'));
    button(this, 320, GAME_HEIGHT - 40, 190, 54, t('menu.character'), () =>
      this.scene.start('CharacterSelect'),
    );
    button(this, GAME_WIDTH / 2 + 40, GAME_HEIGHT - 40, 190, 54, t('menu.feedback'), () => {
      const ep = episodeByNumber(this.selected);
      openFeedback(ep?.id ?? 'karte');
    });
    button(
      this,
      GAME_WIDTH - 140,
      GAME_HEIGHT - 40,
      220,
      52,
      t('map.start'),
      () => this.start(),
      true,
    );

    const kb = this.input.keyboard!;
    kb.on('keydown-LEFT', () => this.step(-1));
    kb.on('keydown-RIGHT', () => this.step(1));
    kb.on('keydown-ENTER', () => this.start());
    kb.on('keydown-SPACE', () => this.start());
    this.events.once('shutdown', () => kb.removeAllListeners());
  }

  private step(d: number): void {
    const nums = [...content.episodes.values()].map((e) => e.number).sort((a, b) => a - b);
    const i = nums.indexOf(this.selected);
    const next = nums[Phaser.Math.Clamp(i + d, 0, nums.length - 1)];
    if (next !== undefined) this.select(next);
  }

  private select(n: number): void {
    this.selected = n;
    const p = this.pos[n - 1]!;
    this.marker.setPosition(p.x, p.y);
    const ep = episodeByNumber(n);
    this.title.setText(`${n}. ${t(`episode.${n}.name`)}`);
    if (!ep) {
      this.info.setText(t('map.soon'));
      return;
    }
    const prog = save.data.progress[ep.id];
    this.info.setText(
      prog?.completed ? t('map.best', { p: prog.bestPearls, s: prog.bestShells }) : t('map.new'),
    );
  }

  private start(): void {
    if (this.busy) return;
    const ep = episodeByNumber(this.selected);
    if (!ep || !isEpisodeUnlocked(ep.number, save.data)) return;
    this.busy = true;
    synth.unlock();
    const lines = ep.intro.map((l) => ({
      ...(l.speakerKey ? { speaker: t(l.speakerKey) } : {}),
      text: t(l.textKey),
    }));
    showDialog(this, lines, () => this.scene.start('Level', { episodeId: ep.id }));
  }
}
