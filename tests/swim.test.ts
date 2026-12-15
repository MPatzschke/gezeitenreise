import { describe, expect, it } from 'vitest';
import { DEFAULT_SWIM, stepSwim } from '../src/core/swim';

describe('stepSwim', () => {
  it('beschleunigt in Eingaberichtung', () => {
    const v = stepSwim({ x: 0, y: 0 }, { x: 1, y: 0 }, 0.1, DEFAULT_SWIM);
    expect(v.x).toBeGreaterThan(0);
  });
  it('begrenzt die Geschwindigkeit', () => {
    let v = { x: 0, y: 0 };
    for (let i = 0; i < 600; i++) v = stepSwim(v, { x: 1, y: 0 }, 1 / 60, DEFAULT_SWIM);
    expect(Math.hypot(v.x, v.y)).toBeLessThanOrEqual(DEFAULT_SWIM.maxSpeed + 1e-6);
  });
  it('daempft ohne Eingabe', () => {
    let v = { x: 200, y: 0 };
    for (let i = 0; i < 300; i++)
      v = stepSwim(v, { x: 0, y: 0 }, 1 / 60, { ...DEFAULT_SWIM, sink: 0 });
    expect(Math.abs(v.x)).toBeLessThan(1);
  });
  it('Stroemung schiebt', () => {
    const v = stepSwim({ x: 0, y: 0 }, { x: 0, y: 0 }, 0.1, DEFAULT_SWIM, { x: 300, y: 0 });
    expect(v.x).toBeGreaterThan(0);
  });
});
