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
    const stripW = chars.length * (cardW + gap) - gap;
    const startX = Math.max(
      GAME_WIDTH / 2 - ((chars.length - 1) * (cardW + gap)) / 2,
      20 + cardW / 2,
    );
    const first = this.children.list.length;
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
        .text(x, 322, `${t('character.ability')}: ${t(c.abilityKey)}`, {
          fontFamily: FONT,
          fontSize: '15px',
          color: '#7ee8ff',
          align: 'center',
          wordWrap: { width: cardW - 30 },
        })
        .setOrigin(0.5, 0);
      if (unlocked) {
        button(
          this,
          x,
          408,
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
        label(this, x, 408, t('character.locked', { n: c.price }), 18, '#ff9f9f');
      }
    });

    // Karten in einen Streifen legen, der sich per Wischen, Mausrad oder Pfeiltasten verschieben laesst.
    const strip = this.add.container(0, 0, this.children.list.slice(first));
    const minX = Math.min(0, GAME_WIDTH - 20 - (startX - cardW / 2 + stripW));
    const selIdx = Math.max(
      0,
      chars.findIndex((c) => c.id === save.data.character),
    );
    strip.x = Phaser.Math.Clamp(GAME_WIDTH / 2 - (startX + selIdx * (cardW + gap)), minX, 0);
    const scrollTo = (x: number): void => {
      strip.x = Phaser.Math.Clamp(x, minX, 0);
    };
    let dragStart: { px: number; sx: number } | null = null;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.y < 440) dragStart = { px: p.x, sx: strip.x };
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (dragStart && p.isDown) scrollTo(dragStart.sx + (p.x - dragStart.px));
    });
    this.input.on('pointerup', () => (dragStart = null));
    this.input.on('wheel', (_p: unknown, _o: unknown, dx: number, dy: number) =>
      scrollTo(strip.x - (dx || dy)),
    );
    this.input.keyboard?.on('keydown-LEFT', () => scrollTo(strip.x + cardW + gap));
    this.input.keyboard?.on('keydown-RIGHT', () => scrollTo(strip.x - cardW - gap));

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
