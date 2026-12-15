import Phaser from 'phaser';
import { synth } from '../audio/synth';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { DIFFICULTIES, type Difficulty } from '../core/rules';
import { SHOP_ENABLED } from '../flags';
import { createCommonTextures } from '../gfx/placeholders';
import { save, t } from '../services';
import { openFeedback } from '../ui/feedback';
import { button, drawMenuBackground, FONT, label } from '../ui/widgets';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    createCommonTextures(this);
    drawMenuBackground(this);
    label(this, GAME_WIDTH / 2, 110, t('game.title'), 72, '#ffffff').setStroke('#04283f', 8);
    label(this, GAME_WIDTH / 2, 175, t('game.subtitle'), 24, '#bfefff');

    button(
      this,
      GAME_WIDTH / 2,
      240,
      320,
      62,
      t('menu.play'),
      () => this.scene.start('WorldMap'),
      true,
    );
    button(this, GAME_WIDTH / 2, 306, 320, 56, t('menu.character'), () =>
      this.scene.start('CharacterSelect'),
    );

    const diff = button(this, GAME_WIDTH / 2 - 170, 370, 300, 56, '', () => {
      const i = DIFFICULTIES.indexOf(save.data.settings.difficulty);
      save.setDifficulty(DIFFICULTIES[(i + 1) % DIFFICULTIES.length]!);
      refresh();
    });
    const music = button(this, GAME_WIDTH / 2 + 60, 370, 150, 56, '', () => {
      save.toggle('music');
      synth.applyMusic();
      refresh();
    });
    const sfx = button(this, GAME_WIDTH / 2 + 220, 370, 150, 56, '', () => {
      save.toggle('sfx');
      refresh();
    });
    const refresh = () => {
      const d: Difficulty = save.data.settings.difficulty;
      diff.setText(`${t('menu.difficulty')}: ${t(`difficulty.${d}`)}`);
      music.setText(
        `${t('menu.music')}: ${save.data.settings.music ? t('menu.on') : t('menu.off')}`,
      );
      sfx.setText(`${t('menu.sfx')}: ${save.data.settings.sfx ? t('menu.on') : t('menu.off')}`);
    };
    refresh();

    button(this, GAME_WIDTH / 2, 434, 320, 56, t('menu.feedback'), () => openFeedback('allgemein'));

    // Vollbild (Android/Desktop; iPhone-Safari kann das nicht, dort hilft "Zum Home-Bildschirm")
    if (this.scale.fullscreen.available) {
      const fs = this.add
        .rectangle(GAME_WIDTH - 46, 46, 56, 56, 0x0b4f78, 0.9)
        .setStrokeStyle(2, 0xffffff, 0.5)
        .setInteractive({ useHandCursor: true });
      this.add
        .graphics()
        .lineStyle(4, 0xffffff, 0.9)
        .strokePoints(
          [
            [GAME_WIDTH - 62, 38],
            [GAME_WIDTH - 62, 30],
            [GAME_WIDTH - 54, 30],
          ].map(([x, y]) => new Phaser.Math.Vector2(x, y)),
        )
        .strokePoints(
          [
            [GAME_WIDTH - 30, 38],
            [GAME_WIDTH - 30, 30],
            [GAME_WIDTH - 38, 30],
          ].map(([x, y]) => new Phaser.Math.Vector2(x, y)),
        )
        .strokePoints(
          [
            [GAME_WIDTH - 62, 54],
            [GAME_WIDTH - 62, 62],
            [GAME_WIDTH - 54, 62],
          ].map(([x, y]) => new Phaser.Math.Vector2(x, y)),
        )
        .strokePoints(
          [
            [GAME_WIDTH - 30, 54],
            [GAME_WIDTH - 30, 62],
            [GAME_WIDTH - 38, 62],
          ].map(([x, y]) => new Phaser.Math.Vector2(x, y)),
        );
      fs.on('pointerup', () => {
        synth.unlock();
        if (this.scale.isFullscreen) this.scale.stopFullscreen();
        else {
          this.scale.startFullscreen();
          // Querformat sperren, wo der Browser das erlaubt (Android)
          const o = screen.orientation as ScreenOrientation & {
            lock?: (o: string) => Promise<void>;
          };
          o.lock?.('landscape').catch(() => {});
        }
      });
    }

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 40, t('legal.age'), {
        fontFamily: FONT,
        fontSize: '16px',
        color: '#9fd6ea',
      })
      .setOrigin(0.5, 1);
    this.legalLinks();
    this.add
      .text(14, GAME_HEIGHT - 14, t('game.testVersion', { v: __APP_VERSION__ }), {
        fontFamily: FONT,
        fontSize: '16px',
        color: '#ffd23f',
      })
      .setOrigin(0, 1);

    this.input.keyboard?.once('keydown-ENTER', () => {
      synth.unlock();
      this.scene.start('WorldMap');
    });
  }

  private legalLinks(): void {
    const base = import.meta.env.BASE_URL;
    const links: [string, string][] = [
      ['legal.imprint', 'impressum'],
      ['legal.privacy', 'datenschutz'],
      ['legal.terms', 'agb'],
    ];
    if (SHOP_ENABLED) links.push(['legal.withdrawal', 'widerruf']);
    links.forEach(([key, page], i) => {
      const txt = this.add
        .text(GAME_WIDTH - 16 - i * 130, GAME_HEIGHT - 14, t(key), {
          fontFamily: FONT,
          fontSize: '18px',
          color: '#7ee8ff',
        })
        .setOrigin(1, 1)
        .setPadding(10, 12, 10, 4)
        .setInteractive({ useHandCursor: true });
      txt.on('pointerup', (p: Phaser.Input.Pointer) => {
        if (p.getDistance() < 14) window.open(`${base}legal/${page}.html`, '_blank', 'noopener');
      });
    });
  }
}
