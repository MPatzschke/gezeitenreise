import Phaser from 'phaser';

/** Einheitlicher Eingabezustand - das Spiel kennt nur dieses Format. */
export interface InputState {
  moveX: number;
  moveY: number;
  a: boolean;
  b: boolean;
}

export class InputManager {
  private keys: Record<string, Phaser.Input.Keyboard.Key>;

  constructor(private scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    this.keys = kb.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,S,SPACE,SHIFT,X,Z') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;
  }

  read(): InputState {
    const k = this.keys as Record<string, Phaser.Input.Keyboard.Key>;
    const down = (...n: string[]) => n.some((x) => k[x]?.isDown);
    let moveX = (down('RIGHT', 'D') ? 1 : 0) - (down('LEFT', 'A') ? 1 : 0);
    let moveY = (down('DOWN', 'S') ? 1 : 0) - (down('UP', 'W') ? 1 : 0);
    let a = down('SPACE', 'Z');
    let b = down('SHIFT', 'X');

    const pad = this.scene.input.gamepad?.getPad(0);
    if (pad) {
      const dead = 0.2;
      const ax = pad.leftStick.x;
      const ay = pad.leftStick.y;
      if (Math.abs(ax) > dead) moveX = ax;
      if (Math.abs(ay) > dead) moveY = ay;
      a = a || pad.A;
      b = b || pad.B || pad.X;
    }
    return { moveX, moveY, a, b };
  }
}
