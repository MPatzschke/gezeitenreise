import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { content, loadContent } from '../content/store';
import { i18n } from '../services';
import { FONT } from '../ui/widgets';

/** Laedt Inhalte (Manifest, Figuren, Episoden), Sprache und optionale Asset-Dateien. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    const msg = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, '...', {
        fontFamily: FONT,
        fontSize: '28px',
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: 760 },
      })
      .setOrigin(0.5);
    void this.boot(msg);
  }

  private async boot(msg: Phaser.GameObjects.Text): Promise<void> {
    try {
      await i18n.load('de');
      await loadContent();
    } catch (err) {
      console.error(err);
      msg
        .setText(`Laden fehlgeschlagen:\n${err instanceof Error ? err.message : String(err)}`)
        .setColor('#ff9f9f');
      return;
    }
    const base = import.meta.env.BASE_URL;
    let queued = 0;
    for (const [key, path] of Object.entries(content.assets.images)) {
      this.load.image(key, `${base}${path}`);
      queued++;
    }
    for (const [key, path] of Object.entries(content.assets.audio)) {
      this.load.audio(key, `${base}${path}`);
      queued++;
    }
    if (queued === 0) return void this.scene.start('Title');
    this.load.once('complete', () => this.scene.start('Title'));
    this.load.start();
  }
}
