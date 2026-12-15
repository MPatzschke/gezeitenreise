/** Reine Schwimm-Physik ohne Phaser-Abhaengigkeit (testbar). */
export interface SwimParams {
  accel: number; // px/s^2 bei voller Eingabe
  maxSpeed: number; // px/s
  drag: number; // Daempfung pro Sekunde (0..1 Anteil, der pro s verloren geht)
  sink: number; // leichter Sog nach unten, px/s^2
}

export interface Vec {
  x: number;
  y: number;
}

export const DEFAULT_SWIM: SwimParams = { accel: 900, maxSpeed: 260, drag: 0.85, sink: 40 };

export function stepSwim(
  vel: Vec,
  input: Vec,
  dt: number,
  p: SwimParams,
  current: Vec = { x: 0, y: 0 },
): Vec {
  let vx = vel.x + input.x * p.accel * dt + current.x * dt;
  let vy = vel.y + input.y * p.accel * dt + (p.sink + current.y) * dt;
  const keep = Math.pow(1 - p.drag, dt);
  vx *= keep;
  vy *= keep;
  const speed = Math.hypot(vx, vy);
  if (speed > p.maxSpeed) {
    vx = (vx / speed) * p.maxSpeed;
    vy = (vy / speed) * p.maxSpeed;
  }
  return { x: vx, y: vy };
}
