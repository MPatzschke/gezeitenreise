import Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import { content } from '../content/store';
import { formatTime, type StarResult } from '../core/rules';
import { t } from '../services';
import { openFeedback } from '../ui/feedback';
import { button, drawMenuBackground, FONT, label, showDialog } from '../ui/widgets';

interface ResultData {
  episodeId: string;
  pearls: number;
  totalPearls: number;
  shells: number;
  time: number;
  stars: StarResult;
}

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  create(d: ResultData): void {
    drawMenuBackground(this, 0x1296c9, 0x062b44);
    this.cameras.main.fadeIn(400);
    label(this, GAME_WIDTH / 2, 56, t('result.title'), 48);

    const ok = [d.stars.pearls, d.stars.shells, d.stars.time];
    ok.forEach((on, i) => {
      const s = label(
        this,
        GAME_WIDTH / 2 + (i - 1) * 110,
        140,
        '★',
        90,
        on ? '#ffd23f' : '#4a6a80',
      ).setScale(0);
      this.tweens.add({
        targets: s,
        scale: 1,
        delay: 300 + i * 350,
        duration: 400,
        ease: 'Back.easeOut',
      });
    });

    const rows = [
      [t('result.pearls', { a: d.pearls, b: d.totalPearls }), d.stars.pearls],
      [t('result.shells', { a: d.shells }), d.stars.shells],
      [t('result.time', { a: formatTime(d.time) }), d.stars.time],
    ] as const;
    rows.forEach(([text, on], i) => {
      this.add
        .text(GAME_WIDTH / 2, 230 + i * 36, `${on ? '✓' : '•'}  ${text}`, {
          fontFamily: FONT,
          fontSize: '24px',
          color: on ? '#ffe08a' : '#bfefff',
        })
        .setOrigin(0.5);
    });

    const ep = content.episodes.get(d.episodeId);
    const next = () => this.scene.start('WorldMap');
    button(this, GAME_WIDTH / 2 - 250, 420, 200, 50, t('result.again'), () =>
      this.scene.start('Level', { episodeId: d.episodeId }),
    );
    button(this, GAME_WIDTH / 2, 420, 220, 50, t('menu.feedback'), () => openFeedback(d.episodeId));
    button(
      this,
      GAME_WIDTH / 2 + 250,
      420,
      200,
      50,
      t('result.next'),
      () => {
        const lines = (ep?.outro ?? []).map((l) => ({
          ...(l.speakerKey ? { speaker: t(l.speakerKey) } : {}),
          text: t(l.textKey),
        }));
        showDialog(this, lines, next);
      },
      true,
    );
  }
}
