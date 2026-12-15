import { describe, expect, it } from 'vitest';
import { createAbility } from '../src/core/abilities';
import { PlayerController } from '../src/core/PlayerController';

const stats = { accel: 800, maxSpeed: 250, drag: 0.85, sink: 40, stroke: 280 };
const idle = { moveX: 0, moveY: 0, a: false, b: false };
const water = { inWater: true, current: { x: 0, y: 0 } };

describe('PlayerController', () => {
  it('Schwimmstoss gibt Auftrieb, nur einmal pro Tastendruck', () => {
    const c = new PlayerController(stats, createAbility({ id: 'dash', params: {} }));
    c.update(1000, 1 / 60, { ...idle, a: true }, water);
    expect(c.vel.y).toBeLessThan(-200);
  });
  it('Sprint (Tarka) bricht Bloecke nur waehrend des Dashs', () => {
    const c = new PlayerController(stats, createAbility({ id: 'sprint', params: { ms: 300 } }));
    c.update(1000, 1 / 60, { ...idle, b: true }, water);
    expect(c.breaking).toBe(true);
    c.update(1400, 1 / 60, idle, water);
    expect(c.breaking).toBe(false);
  });
  it('Panzer-Schild (Kelo) faengt einen Treffer ab und laedt dann auf', () => {
    const c = new PlayerController(
      stats,
      createAbility({ id: 'shell-shield', params: { rechargeMs: 5000 } }),
    );
    expect(c.absorbHit(0)).toBe('ability');
    expect(c.absorbHit(1000)).toBeNull();
    expect(c.absorbHit(6000)).toBe('ability');
  });
  it('Luftblasen-Schild haelt genau einen Treffer', () => {
    const c = new PlayerController(stats, createAbility({ id: 'sprint', params: {} }));
    c.bubbleShield = true;
    expect(c.absorbHit(0)).toBe('bubble');
    expect(c.absorbHit(1)).toBeNull();
  });
  it('unbekannte Faehigkeit faellt auf Dash zurueck', () => {
    expect(createAbility({ id: 'gibt-es-nicht', params: {} }).id).toBe('dash');
  });
  it('ein Stoss geht nicht durch die Koerper-Synchronisation verloren', () => {
    const c = new PlayerController(stats, createAbility({ id: 'dash', params: {} }));
    c.impulse(0, -300);
    c.syncFromBody(0, 50); // Physik meldet noch die alte Geschwindigkeit
    c.update(1000, 1 / 60, idle, water);
    expect(c.vel.y).toBeLessThan(-200);
    c.syncFromBody(0, 10); // naechster Frame: wieder normal
    expect(c.vel.y).toBe(10);
  });
});

describe('Faehigkeiten der weiteren Figuren', () => {
  const calls: string[] = [];
  const host = {
    startDash: () => calls.push('dash'),
    puff: () => calls.push('puff'),
    setHold: (on: boolean) => calls.push(on ? 'hold' : 'release'),
    effect: (t: string) => calls.push(t),
  };
  it.each([
    ['puffer', 'puff'],
    ['ink', 'ink'],
    ['echo', 'echo'],
    ['song', 'song'],
  ])('%s loest aus und hat danach Abklingzeit', (id, expected) => {
    calls.length = 0;
    const a = createAbility({ id, params: {} });
    expect(a.id).toBe(id);
    a.onB(host, 1000, { x: 1, y: 0 });
    expect(calls).toContain(expected);
    calls.length = 0;
    a.onB(host, 1500, { x: 1, y: 0 });
    expect(calls).toEqual([]);
    expect(a.ready(1500)).toBeLessThan(1);
  });
  it('grip haelt nur solange B gedrueckt ist', () => {
    calls.length = 0;
    const a = createAbility({ id: 'grip', params: {} });
    a.update?.(0, { b: true }, host);
    a.update?.(10, { b: false }, host);
    expect(calls).toEqual(['hold', 'release']);
  });
});
