import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EpisodeSchema, ManifestSchema } from '../src/content/schemas';

const read = (p: string): unknown => JSON.parse(readFileSync(`public/${p}`, 'utf8'));
const manifest = ManifestSchema.parse(read('content/manifest.json'));

interface Obj {
  type: string;
  x: number;
  y: number;
  properties?: { name: string; value: string | number }[];
}
interface Level {
  width: number;
  height: number;
  properties: { name: string; value: number }[];
  layers: { data?: number[]; objects?: Obj[] }[];
}

const SOLID = (i: number) => i > 0 && i !== 8; // Tor (8) oeffnet sich durch die Lampen

/** Erreichbarkeit mit 2x2-Kacheln Platzbedarf (die Figur ist rund 1,4 x 0,75 Kacheln gross). */
function reachable(level: Level, from: [number, number], targets: [number, number][]): boolean[] {
  const W = level.width;
  const H = level.height;
  const data = level.layers[0]!.data!;
  const free = (x: number, y: number) =>
    x >= 0 &&
    y >= 0 &&
    x + 1 < W &&
    y + 1 < H &&
    ![0, 1].some((dy) => [0, 1].some((dx) => SOLID(data[(y + dy) * W + x + dx]!)));
  const seen = new Set<number>();
  const q: [number, number][] = [];
  for (const [dx, dy] of [
    [0, 0],
    [-1, 0],
    [0, -1],
    [-1, -1],
  ] as const) {
    const ax = from[0] + dx;
    const ay = from[1] + dy;
    if (free(ax, ay)) {
      q.push([ax, ay]);
      seen.add(ay * W + ax);
    }
  }
  while (q.length) {
    const [x, y] = q.pop()!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const nx = x + dx;
      const ny = y + dy;
      if (free(nx, ny) && !seen.has(ny * W + nx)) {
        seen.add(ny * W + nx);
        q.push([nx, ny]);
      }
    }
  }
  return targets.map(([tx, ty]) =>
    [
      [0, 0],
      [-1, 0],
      [0, -1],
      [-1, -1],
    ].some(([dx, dy]) => seen.has((ty + dy!) * W + tx + dx!)),
  );
}

describe('alle zwoelf Episoden', () => {
  it('Manifest enthaelt Episoden 1 bis 12', () => {
    const nums = manifest.episodes.map(
      (e) => EpisodeSchema.parse(read(`content/${e.file}`)).number,
    );
    expect(nums.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  for (const m of manifest.episodes) {
    const ep = EpisodeSchema.parse(read(`content/${m.file}`));
    it(`Episode ${ep.number}: Ziel, Muscheln und Perlen sind erreichbar`, () => {
      const level = read(`content/${ep.levelFile}`) as Level;
      const objs = level.layers[1]!.objects!;
      const cell = (o: Obj): [number, number] => [Math.floor(o.x / 32), Math.floor(o.y / 32)];
      const spawn = objs.find((o) => o.type === 'spawn')!;
      const goal = objs.find((o) => o.type === 'goal')!;
      const shells = objs.filter((o) => o.type === 'shell');
      expect(shells).toHaveLength(3);
      const water = level.properties.find((p) => p.name === 'waterSurface')!.value / 32;
      const pearls = objs.filter((o) => o.type === 'pearl' && o.y / 32 > water);
      const goalCell: [number, number] = [Math.floor(goal.x / 32), Math.floor((goal.y - 32) / 32)];
      const targets = [goalCell, ...[...shells, ...pearls].map(cell)];
      const ok = reachable(level, cell(spawn), targets);
      expect(ok[0], 'Ziel').toBe(true);
      expect(ok.slice(1, 4), 'Muscheln').toEqual([true, true, true]);
      const unreachable = ok.slice(4).filter((v) => !v).length;
      expect(unreachable, 'unerreichbare Perlen').toBeLessThanOrEqual(
        Math.ceil(pearls.length * 0.03),
      );
      // Jedes Tor braucht genau drei Lampen davor (bis zum vorigen Tor), sonst ist es nicht zu oeffnen.
      const data = level.layers[0]!.data!;
      const gateCols = new Set<number>();
      for (let i = 0; i < data.length; i++) if (data[i] === 8) gateCols.add(i % level.width);
      const gates = [...gateCols].filter((c) => !gateCols.has(c - 1)).sort((a, b) => a - b);
      const lampX = objs.filter((o) => o.type === 'lamp').map((o) => o.x / 32);
      let prev = 0;
      for (const g of gates) {
        expect(lampX.filter((x) => x > prev && x < g).length, `Lampen vor Tor ${g}`).toBe(3);
        prev = g + 2;
      }
      expect(lampX.length).toBe(gates.length * 3);
      if (ep.boss) expect(objs.some((o) => o.type === 'boss')).toBe(true);
    });
  }
});
