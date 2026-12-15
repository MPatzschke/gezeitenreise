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
      260,
      300,
      60,
      t('menu.play'),
      () => this.scene.start('WorldMap'),
      true,
    );
    button(this, GAME_WIDTH / 2, 332, 300, 52, t('menu.character'), () =>
      this.scene.start('CharacterSelect'),
    );

    const diff = button(this, GAME_WIDTH / 2 - 160, 404, 310, 48, '', () => {
      const i = DIFFICULTIES.indexOf(save.data.settings.difficulty);
      save.setDifficulty(DIFFICULTIES[(i + 1) % DIFFICULTIES.length]!);
      refresh();
    });
    const music = button(this, GAME_WIDTH / 2 + 80, 404, 150, 48, '', () => {
      save.toggle('music');
      synth.applyMusic();
      refresh();
    });
    const sfx = button(this, GAME_WIDTH / 2 + 240, 404, 150, 48, '', () => {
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

    button(this, GAME_WIDTH / 2, 466, 300, 44, t('menu.feedback'), () => openFeedback('allgemein'));

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 34, t('legal.age'), {
        fontFamily: FONT,
        fontSize: '13px',
        color: '#9fd6ea',
      })
      .setOrigin(0.5, 1);
    this.legalLinks();
    this.add
      .text(12, GAME_HEIGHT - 12, t('game.testVersion', { v: __APP_VERSION__ }), {
        fontFamily: FONT,
        fontSize: '13px',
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
        .text(GAME_WIDTH - 12 - i * 110, GAME_HEIGHT - 12, t(key), {
          fontFamily: FONT,
          fontSize: '14px',
          color: '#7ee8ff',
        })
        .setOrigin(1, 1)
        .setInteractive({ useHandCursor: true });
      txt.on('pointerdown', () => window.open(`${base}legal/${page}.html`, '_blank', 'noopener'));
    });
  }
}
