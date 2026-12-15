import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { t } from '../services';
import { openFeedback } from '../ui/feedback';
import { button, label } from '../ui/widgets';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(d: { episodeId: string }): void {
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.55).setOrigin(0);
    label(this, GAME_WIDTH / 2, 120, t('pause.title'), 48);
    const resume = () => {
      this.scene.stop();
      this.scene.resume('Level');
    };
    button(this, GAME_WIDTH / 2, 220, 300, 56, t('pause.resume'), resume, true);
    button(this, GAME_WIDTH / 2, 290, 300, 48, t('pause.restart'), () => {
      this.scene.stop('Level');
      this.scene.stop();
      this.scene.start('Level', { episodeId: d.episodeId });
    });
    button(this, GAME_WIDTH / 2, 352, 300, 48, t('menu.feedback'), () => openFeedback(d.episodeId));
    button(this, GAME_WIDTH / 2, 414, 300, 48, t('pause.toMap'), () => {
      this.scene.stop('Level');
      this.scene.start('WorldMap');
    });
    this.input.keyboard?.once('keydown-ESC', resume);
    this.input.keyboard?.once('keydown-P', resume);
  }
}
