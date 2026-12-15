import Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import { content } from '../content/store';
import { createCharacterTexture, createCommonTextures } from '../gfx/placeholders';
import { save, t } from '../services';
import { isCharacterUnlocked } from '../services/UnlockService';
import { button, drawMenuBackground, FONT, label } from '../ui/widgets';

export class CharacterSelectScene extends Phaser.Scene {
  constructor() {
    super('CharacterSelect');
  }

  create(): void {
    createCommonTextures(this);
    drawMenuBackground(this);
    label(this, GAME_WIDTH / 2, 50, t('menu.character'), 40);

    const chars = [...content.characters.values()];
    const cardW = 250;
    const gap = 24;
    const startX = GAME_WIDTH / 2 - ((chars.length - 1) * (cardW + gap)) / 2;
    chars.forEach((c, i) => {
      const x = startX + i * (cardW + gap);
      const unlocked = isCharacterUnlocked(c, save.data);
      const selected = save.data.character === c.id;
      this.add
        .rectangle(x, 270, cardW, 330, 0x0b4f78, 0.92)
        .setStrokeStyle(selected ? 5 : 2, selected ? 0xffd23f : 0xffffff, selected ? 1 : 0.4);
      const tex = createCharacterTexture(this, c);
      const img = this.add
        .image(x, 160, tex)
        .setScale(2.4)
        .setAlpha(unlocked ? 1 : 0.35);
      this.tweens.add({
        targets: img,
        y: 168,
        yoyo: true,
        repeat: -1,
        duration: 1200,
        ease: 'Sine.easeInOut',
      });
      label(this, x, 235, t(c.nameKey), 30, '#ffd23f');
      this.add
        .text(x, 262, t(c.descKey), {
          fontFamily: FONT,
          fontSize: '16px',
          color: '#ffffff',
          align: 'center',
          wordWrap: { width: cardW - 30 },
        })
        .setOrigin(0.5, 0);
      this.add
        .text(x, 335, `${t('character.ability')}: ${t(c.abilityKey)}`, {
          fontFamily: FONT,
          fontSize: '16px',
          color: '#7ee8ff',
          align: 'center',
          wordWrap: { width: cardW - 30 },
        })
        .setOrigin(0.5, 0);
      if (unlocked) {
        button(
          this,
          x,
          400,
          190,
          44,
          selected ? t('character.selected') : t('character.choose'),
          () => {
            save.setCharacter(c.id);
            this.scene.restart();
          },
          !selected,
        );
      } else {
        label(this, x, 400, t('character.locked', { n: c.price }), 18, '#ff9f9f');
      }
    });

    button(this, GAME_WIDTH / 2 - 130, 490, 220, 48, t('menu.back'), () =>
      this.scene.start('Title'),
    );
    button(
      this,
      GAME_WIDTH / 2 + 130,
      490,
      220,
      48,
      t('menu.toMap'),
      () => this.scene.start('WorldMap'),
      true,
    );
  }
}
