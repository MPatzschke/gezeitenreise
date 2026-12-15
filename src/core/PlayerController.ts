import type { Ability, AbilityHost } from './abilities';
import { AIR_SWIM, stepSwim, type SwimParams, type Vec } from './swim';

export interface ControlInput {
  moveX: number;
  moveY: number;
  a: boolean;
  b: boolean;
}

export interface ControlEnv {
  inWater: boolean;
  current: Vec;
}

export interface SwimStats extends SwimParams {
  stroke: number;
}

const TURBO_MULT = 1.5;

/** Bewegungslogik der Spielfigur - ohne Phaser, damit sie testbar bleibt. */
export class PlayerController implements AbilityHost {
  vel: Vec = { x: 0, y: 0 };
  facing = 1;
  bubbleShield = false;
  turboUntil = 0;
  slowUntil = 0;
  puffUntil = 0;
  holding = false;
  /** Wirkungen, die die Szene umsetzen muss (Tinte, Echolot, Gesang). */
  onEffect: (type: 'ink' | 'echo' | 'song', ms: number, r: number) => void = () => {};
  private dashUntil = 0;
  private dashVel: Vec = { x: 0, y: 0 };
  private dashBreaks = false;
  private strokeReadyAt = 0;
  private boostMax: number;
  private prevA = false;
  private prevB = false;
  private pendingImpulse = false;

  constructor(
    private stats: SwimStats,
    readonly ability: Ability,
  ) {
    this.boostMax = stats.maxSpeed;
  }

  get breaking(): boolean {
    return this.dashBreaks && this.dashUntil > this.lastNow;
  }
  private lastNow = 0;

  startDash(dir: Vec, speed: number, ms: number, breaks: boolean): void {
    const len = Math.hypot(dir.x, dir.y) || 1;
    this.dashVel = { x: (dir.x / len) * speed, y: (dir.y / len) * speed };
    this.dashUntil = this.lastNow + ms;
    this.dashBreaks = breaks;
    this.boostMax = Math.max(this.boostMax, speed);
  }

  puff(ms: number): void {
    this.puffUntil = this.lastNow + ms;
  }

  setHold(on: boolean): void {
    this.holding = on;
  }

  effect(type: 'ink' | 'echo' | 'song', ms: number, r: number): void {
    this.onEffect(type, ms, r);
  }

  get puffed(): boolean {
    return this.puffUntil > this.lastNow;
  }

  /** Stoss von aussen (Abprall, Sprung auf Gegner). */
  impulse(vx: number, vy: number): void {
    this.vel = { x: vx, y: vy };
    this.dashUntil = 0;
    this.pendingImpulse = true;
  }

  /** Uebernimmt die tatsaechliche Geschwindigkeit nach Kollisionen, ausser ein Stoss steht aus. */
  syncFromBody(vx: number, vy: number): void {
    if (!this.pendingImpulse) this.vel = { x: vx, y: vy };
  }

  /** Versucht einen Treffer abzufangen: Faehigkeit oder Luftblasen-Schild. */
  absorbHit(now: number): 'ability' | 'bubble' | null {
    if (this.ability.absorbHit(now)) return 'ability';
    if (this.bubbleShield) {
      this.bubbleShield = false;
      return 'bubble';
    }
    return null;
  }

  update(now: number, dt: number, inp: ControlInput, env: ControlEnv): Vec {
    this.lastNow = now;
    this.pendingImpulse = false;
    const edgeA = inp.a && !this.prevA;
    const edgeB = inp.b && !this.prevB;
    this.prevA = inp.a;
    this.prevB = inp.b;
    if (inp.moveX !== 0) this.facing = Math.sign(inp.moveX);
    this.ability.update?.(now, inp, this);

    if (edgeB) {
      const dir =
        inp.moveX !== 0 || inp.moveY !== 0
          ? { x: inp.moveX, y: inp.moveY }
          : { x: this.facing, y: 0 };
      this.ability.onB(this, now, dir);
    }

    if (this.holding) {
      this.vel = { x: 0, y: 0 };
      return this.vel;
    }

    if (this.dashUntil > now) {
      this.vel = { ...this.dashVel };
      return this.vel;
    }

    const turbo = (this.turboUntil > now ? TURBO_MULT : 1) * (this.slowUntil > now ? 0.45 : 1);
    const base = env.inWater
      ? {
          accel: this.stats.accel * turbo,
          maxSpeed: this.stats.maxSpeed * turbo,
          drag: this.puffed ? 0.93 : this.stats.drag,
          sink: this.puffed ? 0 : this.stats.sink,
        }
      : AIR_SWIM;

    if (env.inWater && edgeA && now >= this.strokeReadyAt) {
      this.vel = { x: this.vel.x + inp.moveX * this.stats.stroke * 0.35, y: -this.stats.stroke };
      this.strokeReadyAt = now + 220;
      this.boostMax = Math.max(this.boostMax, this.stats.stroke);
    }

    // Tempo-Reserve (nach Dash/Stoss) klingt auf das normale Maximum ab.
    this.boostMax = Math.max(base.maxSpeed, this.boostMax - 900 * dt);
    this.vel = stepSwim(
      this.vel,
      { x: inp.moveX, y: inp.moveY },
      dt,
      { ...base, maxSpeed: Math.max(base.maxSpeed, this.boostMax) },
      env.current,
    );
    // Tempo aus Stroemungen bleibt kurz erhalten und klingt dann ab (statt hart gekappt zu werden).
    if (env.current.x !== 0 || env.current.y !== 0) {
      this.boostMax = Math.max(this.boostMax, Math.hypot(this.vel.x, this.vel.y));
    }
    return this.vel;
  }
}
