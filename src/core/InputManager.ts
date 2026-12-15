import Phaser from 'phaser';
import type { TouchControls } from '../ui/TouchControls';

/** Einheitlicher Eingabezustand - das Spiel kennt nur dieses Format. */
export interface InputState {
  moveX: number;
  moveY: number;
  a: boolean;
  b: boolean;
}

export class InputManager {
  private keys: Record<string, Phaser.Input.Keyboard.Key>;

  constructor(
    private scene: Phaser.Scene,
    private touch?: TouchControls,
  ) {
    const kb = scene.input.keyboard!;
    this.keys = kb.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,S,SPACE,SHIFT,X,Z,ESC,P') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;
  }

  /** Pause-Taste einmalig seit dem letzten Aufruf gedrueckt? */
  pausePressed(): boolean {
    return (
      Phaser.Input.Keyboard.JustDown(this.keys['ESC']!) ||
      Phaser.Input.Keyboard.JustDown(this.keys['P']!)
    );
  }

  read(): InputState {
    const down = (...n: string[]) => n.some((x) => this.keys[x]?.isDown);
    let moveX = (down('RIGHT', 'D') ? 1 : 0) - (down('LEFT', 'A') ? 1 : 0);
    let moveY = (down('DOWN', 'S') ? 1 : 0) - (down('UP', 'W') ? 1 : 0);
    let a = down('SPACE', 'Z');
    let b = down('SHIFT', 'X');

    const pad = this.scene.input.gamepad?.getPad(0);
    if (pad) {
      const dead = 0.2;
      if (Math.abs(pad.leftStick.x) > dead) moveX = pad.leftStick.x;
      if (Math.abs(pad.leftStick.y) > dead) moveY = pad.leftStick.y;
      a = a || pad.A;
      b = b || pad.B || pad.X;
    }
    if (this.touch) {
      const s = this.touch.state;
      if (s.moveX !== 0) moveX = s.moveX;
      if (s.moveY !== 0) moveY = s.moveY;
      a = a || s.a;
      b = b || s.b;
    }
    return { moveX, moveY, a, b };
  }
}
