/** Reine Schwimm-Physik ohne Phaser-Abhaengigkeit (testbar). */
export interface SwimParams {
  accel: number; // px/s^2 bei voller Eingabe
  maxSpeed: number; // px/s (nur Eigenantrieb)
  drag: number; // Anteil der Geschwindigkeit, der pro Sekunde verloren geht
  sink: number; // leichter Sog nach unten, px/s^2
}

export interface Vec {
  x: number;
  y: number;
}

export const DEFAULT_SWIM: SwimParams = { accel: 900, maxSpeed: 260, drag: 0.85, sink: 40 };
/** Ueber Wasser: kaum Steuerung, echte Schwerkraft. */
export const AIR_SWIM: SwimParams = { accel: 150, maxSpeed: 520, drag: 0.02, sink: 1000 };

export function stepSwim(
  vel: Vec,
  input: Vec,
  dt: number,
  p: SwimParams,
  current: Vec = { x: 0, y: 0 },
): Vec {
  let vx = vel.x + (input.x * p.accel + current.x) * dt;
  let vy = vel.y + (input.y * p.accel + p.sink + current.y) * dt;
  const keep = Math.pow(1 - p.drag, dt);
  vx *= keep;
  vy *= keep;
  // Eigenantrieb ist durch maxSpeed begrenzt. Eine Stroemung darf zusaetzlich so viel Tempo
  // geben, wie sie im Gleichgewicht gegen die Daempfung erreicht (current / -ln(1 - drag)).
  const lambda = -Math.log(1 - p.drag);
  const limit = p.maxSpeed + Math.hypot(current.x, current.y) / lambda;
  const speed = Math.hypot(vx, vy);
  if (speed > limit) {
    vx = (vx / speed) * limit;
    vy = (vy / speed) * limit;
  }
  return { x: vx, y: vy };
}
