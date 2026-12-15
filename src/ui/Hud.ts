import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { formatTime } from '../core/rules';
import { t } from '../services';
import { FONT } from './widgets';

/** Anzeige waehrend des Spiels: Herzen, Perlen, Muscheln, Zeit, Faehigkeit, Hinweise. */
export class Hud {
  private hearts: Phaser.GameObjects.Text;
  private pearls: Phaser.GameObjects.Text;
  private shells: Phaser.GameObjects.Text;
  private time: Phaser.GameObjects.Text;
  private hint: Phaser.GameObjects.Text;
  private toast: Phaser.GameObjects.Text;
  private abilityBar: Phaser.GameObjects.Graphics;
  private buff: Phaser.GameObjects.Text;

  constructor(private scene: Phaser.Scene) {
    const style = (size: number, color = '#ffffff'): Phaser.Types.GameObjects.Text.TextStyle => ({
      fontFamily: FONT,
      fontSize: `${size}px`,
      color,
      stroke: '#04283f',
      strokeThickness: 4,
    });
    const add = (x: number, y: number, s: Phaser.Types.GameObjects.Text.TextStyle) =>
      scene.add.text(x, y, '', s).setScrollFactor(0).setDepth(100);
    this.hearts = add(16, 10, style(30, '#ff4d6d'));
    this.pearls = add(16, 50, style(22));
    this.shells = add(16, 80, style(22, '#ff9ccb'));
    this.time = add(GAME_WIDTH / 2, 10, style(24)).setOrigin(0.5, 0);
    this.buff = add(16, 112, style(18, '#7ee8ff'));
    this.hint = add(GAME_WIDTH / 2, 70, style(22, '#ffe08a')).setOrigin(0.5, 0);
    this.hint.setWordWrapWidth(GAME_WIDTH - 380).setAlign('center');
    this.toast = add(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 80, style(30, '#ffffff'))
      .setOrigin(0.5)
      .setAlpha(0);
    this.abilityBar = scene.add.graphics().setScrollFactor(0).setDepth(100);
  }

  update(s: {
    hearts: number;
    maxHearts: number;
    pearls: number;
    totalPearls: number;
    shells: number;
    time: number;
    ability: number;
    buffs: string[];
    hint: string;
  }): void {
    this.hearts.setText(
      '♥'.repeat(Math.max(0, s.hearts)) + '♡'.repeat(Math.max(0, s.maxHearts - s.hearts)),
    );
    this.pearls.setText(`● ${s.pearls}/${s.totalPearls}`);
    this.shells.setText(`${t('hud.shells')} ${s.shells}/3`);
    this.time.setText(formatTime(s.time));
    this.buff.setText(s.buffs.join('  '));
    this.hint.setText(s.hint).setVisible(s.hint !== '');
    const g = this.abilityBar;
    g.clear();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(16, 140, 120, 10, 5);
    g.fillStyle(s.ability >= 1 ? 0x7ee8ff : 0xff9f43, 1).fillRoundedRect(
      16,
      140,
      120 * s.ability,
      10,
      5,
    );
  }

  flash(text: string): void {
    this.scene.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(1);
    this.scene.tweens.add({ targets: this.toast, alpha: 0, delay: 1300, duration: 500 });
  }
}
