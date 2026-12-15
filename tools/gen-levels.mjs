// Erzeugt die Level 2-12 (Tiled-JSON), die Episoden-Dateien und das Manifest.
// Aufruf: node tools/gen-levels.mjs   (Level 1 kommt aus tools/gen-e01.mjs)
// Das Ergebnis ist in Tiled editierbar; Texte stehen in public/locales/de.json.
import { readFileSync, writeFileSync } from 'node:fs';

const T = 32;
const H = 22;
const FL = 20; // erste Boden-Zeile
const [ROCK, GROUND, ICE, WOOD, TRASH, VENT, CORAL, GATE] = [1, 2, 3, 4, 5, 6, 7, 8];

// ---------- Level-Baukasten ----------
function makeLevel(W, S) {
  const grid = Array.from({ length: H }, () => Array(W).fill(0));
  return { W, S, grid, objs: [], id: 1, spawn: null, goal: null, shells: 0 };
}
const rect = (L, x0, y0, x1, y1, tile) => {
  for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++)
    for (let x = Math.max(0, x0); x <= Math.min(L.W - 1, x1); x++) L.grid[y][x] = tile;
};
const add = (L, type, x, y, { w = 0, h = 0, props = {} } = {}) => {
  const properties = Object.entries(props).map(([name, value]) => ({
    name,
    type: typeof value === 'number' ? (Number.isInteger(value) ? 'int' : 'float') : 'string',
    value,
  }));
  L.objs.push({
    id: L.id++,
    name: '',
    type,
    x,
    y,
    width: w,
    height: h,
    rotation: 0,
    visible: true,
    ...(w === 0 && h === 0 ? { point: true } : {}),
    ...(properties.length ? { properties } : {}),
  });
};
const at = (L, type, tx, ty, extra) =>
  add(L, type, Math.round(tx * T + T / 2), Math.round(ty * T + T / 2), extra);
const zone = (L, type, tx, ty, tw, th, props) =>
  add(L, type, tx * T, ty * T, { w: tw * T, h: th * T, props });
const pearls = (L, x0, x1, yc, amp = 0, n = Math.max(3, Math.round(x1 - x0))) => {
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1);
    at(L, 'pearl', x, yc + amp * Math.sin((i / (n - 1)) * Math.PI * 2));
  }
};
const hint = (L, tx, ty, key) => at(L, 'hint', tx, ty, { props: { key } });
const checkpoint = (L, tx) => at(L, 'checkpoint', tx, FL);
const heart = (L, tx, ty) => at(L, 'heart', tx, ty);
const power = (L, tx, ty, kind) => at(L, 'powerup', tx, ty, { props: { kind } });
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));

// ---------- Abschnitte (jeder liefert nur Gelaende und Objekte, keine Sackgassen im Hauptweg) ----------
const sec = {
  open(L, x, n) {
    pearls(L, x + 1, x + n - 1, 13, 3);
    pearls(L, x + 3, x + n - 3, 17, 1, Math.floor(n / 2));
  },
  pillars(L, x, n) {
    pearls(L, x + 1, x + n - 1, 13, 3);
    for (let i = 4; i < n - 4; i += 8) {
      const up = ri(5, 8);
      if (((i / 8) | 0) % 2 === 0) rect(L, x + i, FL - up, x + i + 1, FL - 1, ROCK);
      else rect(L, x + i, L.S + 1, x + i + 1, L.S + up, ROCK);
    }
  },
  crabs(L, x, n) {
    pearls(L, x + 1, x + n - 1, 16, 1);
    for (let i = 4; i < n - 4; i += 9) {
      at(L, 'enemy', x + i, FL - 1, { props: { kind: 'crab', axis: 'x', range: 80, speed: 45 } });
      if (i + 4 < n - 4) at(L, 'enemy', x + i + 4, FL - 1, { props: { kind: 'urchin' } });
    }
  },
  jellies(L, x, n, count = 3) {
    pearls(L, x + 1, x + n - 1, 12, 2);
    for (let i = 0; i < count; i++)
      at(L, 'enemy', x + 5 + (i * (n - 10)) / Math.max(1, count - 1), ri(10, 15), {
        props: { kind: 'jelly', axis: 'y', range: ri(60, 100), speed: 40 },
      });
  },
  tube(L, x, n, fx = 380, period = 0) {
    rect(L, x, 8, x + n - 1, 11, ROCK);
    rect(L, x, 18, x + n - 1, 19, ROCK);
    zone(L, 'current', x + 1, 12, n - 2, 6, { fx, fy: 0, ...(period ? { period } : {}) });
    pearls(L, x + 2, x + n - 2, 14.5, 1, Math.max(4, n - 6));
    hint(L, x - 3, 14, period ? 'hint.rapids' : 'hint.current');
  },
  rapids(L, x, n) {
    sec.tube(L, x, n, 650, 5200);
    for (let i = 5; i < n - 5; i += 9) rect(L, x + i, 12, x + i, 13, ROCK);
  },
  fountain(L, x) {
    const top = L.S - 2;
    rect(L, x + 8, top, x + 9, FL - 1, ROCK);
    zone(L, 'fountain', x + 4, L.S + 1, 4, FL - L.S - 1, {
      fx: 0,
      fy: FL - L.S - 1 < 10 ? -1500 : -1100,
    });
    pearls(L, x + 5, x + 13, top - 1, 0, 6);
    hint(L, x + 1, FL - 5, 'hint.fountain');
  },
  nets(L, x, n) {
    pearls(L, x + 1, x + n - 1, 13, 3);
    for (let i = 4, k = 0; i < n - 6; i += 10, k++) {
      if (k % 2 === 0) zone(L, 'net', x + i, L.S + 1, 4, 8);
      else zone(L, 'net', x + i, 14, 4, FL - 14);
    }
    hint(L, x + 1, 14, 'hint.nets');
  },
  hooks(L, x, n) {
    pearls(L, x + 1, x + n - 1, 15, 2);
    for (let i = 6, k = 0; i < n - 4; i += 12, k++)
      at(L, 'hook', x + i, L.S + 1, {
        props: { len: ri(150, 230), amp: 38, period: 3200 + k * 300, phase: k * 0.3 },
      });
    hint(L, x + 1, 14, 'hint.hooks');
  },
  iceRoof(L, x, n) {
    pearls(L, x + 1, x + n - 1, 14, 2);
    for (let i = 2; i < n - 5; i += 8) rect(L, x + i, L.S + 1, x + i + 4, L.S + 2, ICE);
    for (let i = 6; i < n - 6; i += 14) rect(L, x + i, FL - 6, x + i + 1, FL - 1, ICE);
    hint(L, x + 1, 14, 'hint.ice');
  },
  vents(L, x, n) {
    pearls(L, x + 1, x + n - 1, 11, 2);
    for (let i = 5, k = 0; i < n - 4; i += 9, k++) {
      rect(L, x + i - 1, FL, x + i + 2, FL, VENT);
      zone(L, 'vent', x + i, FL - 7, 2, 7, { offset: k * 1300, cycle: 4200 });
    }
    hint(L, x + 1, 14, 'hint.vents');
  },
  whirls(L, x, n) {
    for (let i = 8, k = 0; i < n - 6; i += 16, k++) {
      zone(L, 'whirl', x + i - 4, 9 + (k % 2) * 3, 8, 8, { strength: 520 });
      pearls(L, x + i - 7, x + i + 7, 12 + (k % 2) * 3, 0, 5);
    }
    pearls(L, x + 1, x + n - 1, 18, 0, Math.floor(n / 2));
    hint(L, x + 1, 14, 'hint.whirl');
  },
  trash(L, x, n) {
    pearls(L, x + 1, x + n - 1, 15, 3);
    for (let i = 5; i < n - 5; i += 10) {
      const gap = ri(L.S + 2, FL - 6);
      rect(L, x + i, 0, x + i + 1, gap - 1, TRASH);
      rect(L, x + i, gap + 4, x + i + 1, FL - 1, TRASH);
    }
    hint(L, x + 1, 14, 'hint.trash');
  },
  waves(L, x, n) {
    zone(L, 'current', x, L.S - 2, n, 11, { fx: 260, fy: -650, period: 3600 });
    zone(L, 'current', x, L.S - 2, n, 11, { fx: -160, fy: 0, period: 5200 });
    pearls(L, x + 2, x + n - 2, L.S + 1, 2);
    hint(L, x + 1, L.S + 3, 'hint.waves');
  },
  gulls(L, x, n) {
    for (let i = 6; i < n - 4; i += 11)
      at(L, 'enemy', x + i, L.S - 3 + (i % 2), {
        props: { kind: 'gull', axis: 'x', range: 130, speed: 60 },
      });
    hint(L, x + 1, L.S + 3, 'hint.gulls');
  },
  hunters(L, x, n, count = 2) {
    pearls(L, x + 1, x + n - 1, 14, 2);
    for (let i = 0; i < count; i++)
      at(L, 'enemy', x + 6 + (i * (n - 12)) / Math.max(1, count - 1), ri(10, 16), {
        props: { kind: 'hunter', speed: 55 },
      });
    hint(L, x + 1, 14, 'hint.hunters');
  },
  kelp(L, x, n) {
    pearls(L, x + 1, x + n - 1, 14, 3);
    for (let i = 3; i < n - 6; i += 11) zone(L, 'cover', x + i, 12, 5, FL - 12);
    for (let i = 8; i < n - 8; i += 17)
      at(L, 'enemy', x + i, 14, { props: { kind: 'hunter', speed: 50 } });
    hint(L, x + 1, 14, 'hint.kelp');
  },
  lamps(L, x, n) {
    // drei Lampen, danach ein Tor, das sich oeffnet, wenn alle leuchten
    const spots = [
      [x + 4, 16],
      [x + Math.floor(n / 2), 9],
      [x + n - 8, 15],
    ];
    for (const [lx, ly] of spots) {
      at(L, 'lamp', lx, ly);
      at(L, 'light', lx, ly - 1, { props: { r: 55 } });
    }
    rect(L, x + n - 2, 0, x + n - 1, FL - 1, GATE);
    pearls(L, x + 1, x + n - 3, 13, 3);
    hint(L, x + 1, 14, 'hint.lamps');
  },
  chamber(L, x, door, content) {
    rect(L, x, 12, x, FL - 1, door);
    rect(L, x, 11, x + 9, 11, ROCK);
    L.grid[11][x + 4] = 0;
    L.grid[11][x + 5] = 0;
    rect(L, x + 9, 11, x + 9, FL - 1, ROCK);
    pearls(L, x + 2, x + 8, FL - 3, 0, 4);
    if (content === 'shell') {
      at(L, 'shell', x + 6, FL - 2);
      L.shells++;
    } else heart(L, x + 6, FL - 2);
    hint(L, x - 3, 14, door === ICE ? 'hint.iceDoor' : 'hint.wood');
  },
  shellCup(L, x, y) {
    rect(L, x - 2, y + 1, x + 2, y + 1, ROCK);
    rect(L, x - 2, y - 2, x - 2, y, ROCK);
    rect(L, x + 2, y - 2, x + 2, y, ROCK);
    at(L, 'shell', x, y);
    L.shells++;
  },
  shellAlcove(L, x) {
    rect(L, x - 3, FL - 4, x + 3, FL - 4, ROCK);
    rect(L, x + 3, FL - 3, x + 3, FL - 1, ROCK);
    at(L, 'shell', x, FL - 1);
    L.shells++;
    // Muschel-Sprungbrett (Sirelle weckt sie) mit Bonus-Perlen darueber
    at(L, 'clam', x - 5, FL - 0.4);
    for (let i = 0; i < 4; i++) at(L, 'pearl', x - 5, FL - 4 - i, { props: { bonus: 1 } });
  },
};

// ---------- Episoden ----------
const E = [];
const ep = (o) => E.push(o);

ep({
  n: 2,
  slug: 'tangwald',
  surf: 6,
  par: 330,
  ratio: 0.7,
  theme: {
    sky: '#cfeedd',
    waterTop: '#2aa58a',
    waterDeep: '#0b4a42',
    far: '#1d7a62',
    mid: '#2e9a6c',
    near: '#3a7d3a',
    rock: '#4f6b52',
    ground: '#c9b98a',
  },
  parts: [
    ['open', 20],
    ['kelp', 28],
    ['tube', 26, 360],
    ['shellCup', 9],
    ['crabs', 24],
    ['checkpoint'],
    ['kelp', 30],
    ['jellies', 24, 3],
    ['pillars', 26],
    ['shellAlcove'],
    ['checkpoint'],
    ['hunters', 26, 2],
    ['tube', 24, 420],
    ['kelp', 26],
    ['shellCup', 10],
    ['open', 14],
  ],
});
ep({
  n: 3,
  slug: 'hafenwrack',
  surf: 6,
  par: 430,
  ratio: 0.7,
  boss: { kind: 'netmaster', hp: 3, attack: 'nets' },
  theme: {
    sky: '#c9d6df',
    waterTop: '#3f7f8c',
    waterDeep: '#122c3a',
    far: '#2c5666',
    mid: '#3a6f7a',
    near: '#6b5a44',
    rock: '#5a5348',
    ground: '#a89572',
  },
  parts: [
    ['open', 18],
    ['nets', 28],
    ['crabs', 24],
    ['shellCup', 10],
    ['checkpoint'],
    ['hooks', 30],
    ['chamber', 'wood', 'shell'],
    ['pillars', 24],
    ['nets', 30],
    ['hooks', 28],
    ['shellAlcove'],
    ['checkpoint'],
    ['tube', 24, 400],
    ['jellies', 22, 3],
    ['boss'],
  ],
});
ep({
  n: 4,
  slug: 'polarmeer',
  surf: 6,
  par: 400,
  ratio: 0.7,
  theme: {
    sky: '#e6f4fb',
    waterTop: '#5ab4d6',
    waterDeep: '#103a5c',
    far: '#3d86a8',
    mid: '#6fb0cc',
    near: '#cfe9f5',
    rock: '#6f8aa6',
    ground: '#e9f1f7',
  },
  parts: [
    ['open', 18],
    ['iceRoof', 30],
    ['jellies', 24, 3],
    ['chamber', 'ice', 'shell'],
    ['checkpoint'],
    ['pillars', 26],
    ['iceRoof', 30],
    ['hunters', 26, 2],
    ['tube', 24, 380],
    ['shellCup', 9],
    ['checkpoint'],
    ['crabs', 22],
    ['iceRoof', 28],
    ['chamber', 'ice', 'heart'],
    ['shellAlcove'],
    ['fountain'],
    ['open', 14],
  ],
});
ep({
  n: 5,
  slug: 'stroemungsschlucht',
  surf: 6,
  par: 420,
  ratio: 0.65,
  theme: {
    sky: '#f3dcc0',
    waterTop: '#d8944a',
    waterDeep: '#5a2d1c',
    far: '#a8683a',
    mid: '#c07a45',
    near: '#7b3f2b',
    rock: '#8a5a3c',
    ground: '#d9b88a',
  },
  parts: [
    ['open', 16],
    ['tube', 26, 450],
    ['pillars', 24],
    ['rapids', 30],
    ['shellCup', 9],
    ['checkpoint'],
    ['crabs', 22],
    ['rapids', 32],
    ['jellies', 22, 3],
    ['shellAlcove'],
    ['checkpoint'],
    ['fountain'],
    ['rapids', 30],
    ['hunters', 24, 2],
    ['tube', 24, 480],
    ['shellCup', 9],
    ['open', 14],
  ],
});
ep({
  n: 6,
  slug: 'quallennacht',
  surf: 6,
  par: 440,
  ratio: 0.65,
  dark: 0.82,
  boss: { kind: 'lightqueen', hp: 3, attack: 'orbs' },
  theme: {
    sky: '#241a3a',
    waterTop: '#2a1f5c',
    waterDeep: '#06030f',
    far: '#2a1a55',
    mid: '#3a2575',
    near: '#4a2a7a',
    rock: '#3a3466',
    ground: '#6a5a96',
  },
  parts: [
    ['open', 16],
    ['glow'],
    ['jellies', 28, 5],
    ['pillars', 24],
    ['shellCup', 9],
    ['checkpoint'],
    ['jellies', 30, 6],
    ['tube', 22, 380],
    ['shellAlcove'],
    ['glow'],
    ['checkpoint'],
    ['crabs', 22],
    ['jellies', 28, 5],
    ['shellCup', 10],
    ['glow'],
    ['boss'],
  ],
});
ep({
  n: 7,
  slug: 'tiefseequellen',
  surf: 6,
  par: 430,
  ratio: 0.65,
  dark: 0.45,
  theme: {
    sky: '#2a1a24',
    waterTop: '#27506a',
    waterDeep: '#120a1a',
    far: '#3a2a4a',
    mid: '#5a2a3a',
    near: '#7a2a2a',
    rock: '#4a3038',
    ground: '#6a4a44',
  },
  parts: [
    ['open', 16],
    ['vents', 28],
    ['pillars', 22],
    ['shellCup', 9],
    ['checkpoint'],
    ['vents', 30],
    ['hunters', 24, 2],
    ['vents', 28],
    ['shellAlcove'],
    ['checkpoint'],
    ['tube', 24, 420],
    ['vents', 30],
    ['jellies', 22, 3],
    ['shellCup', 10],
    ['open', 14],
  ],
});
ep({
  n: 8,
  slug: 'muellstrudel',
  surf: 6,
  par: 450,
  ratio: 0.65,
  theme: {
    sky: '#b9c4a8',
    waterTop: '#5a8a6a',
    waterDeep: '#1c2f2a',
    far: '#4a6a55',
    mid: '#6a7a55',
    near: '#7a6a44',
    rock: '#55604a',
    ground: '#8f8a62',
  },
  parts: [
    ['open', 16],
    ['trash', 30],
    ['whirls', 34],
    ['shellCup', 9],
    ['checkpoint'],
    ['crabs', 22],
    ['trash', 30],
    ['whirls', 36],
    ['hunters', 24, 2],
    ['shellAlcove'],
    ['checkpoint'],
    ['trash', 30],
    ['whirls', 34],
    ['shellCup', 10],
    ['open', 14],
  ],
});
ep({
  n: 9,
  slug: 'mangroven',
  surf: 6,
  par: 480,
  ratio: 0.65,
  boss: { kind: 'trashgiant', hp: 4, attack: 'debris' },
  theme: {
    sky: '#d8e8b8',
    waterTop: '#6a9a4a',
    waterDeep: '#2a3a1c',
    far: '#4a7a3a',
    mid: '#5a8a44',
    near: '#6a5a34',
    rock: '#5a4a34',
    ground: '#b8a070',
  },
  parts: [
    ['open', 16],
    ['pillars', 28],
    ['crabs', 26],
    ['tube', 24, 400],
    ['shellCup', 9],
    ['checkpoint'],
    ['kelp', 28],
    ['nets', 28],
    ['jellies', 22, 3],
    ['shellAlcove'],
    ['checkpoint'],
    ['hunters', 24, 2],
    ['trash', 28],
    ['chamber', 'wood', 'shell'],
    ['whirls', 30],
    ['boss'],
  ],
});
ep({
  n: 10,
  slug: 'tiefseegraben',
  surf: 6,
  par: 470,
  ratio: 0.65,
  dark: 0.93,
  theme: {
    sky: '#0a1020',
    waterTop: '#0e2a4a',
    waterDeep: '#02060e',
    far: '#0c1c3a',
    mid: '#12294a',
    near: '#1a2a55',
    rock: '#26324f',
    ground: '#3a4a66',
  },
  parts: [
    ['open', 16],
    ['glow'],
    ['lamps', 30],
    ['hunters', 26, 2],
    ['shellCup', 9],
    ['checkpoint'],
    ['jellies', 26, 4],
    ['glow'],
    ['lamps', 32],
    ['shellAlcove'],
    ['checkpoint'],
    ['hunters', 26, 3],
    ['vents', 26],
    ['glow'],
    ['lamps', 30],
    ['shellCup', 10],
    ['open', 14],
  ],
});
ep({
  n: 11,
  slug: 'sturmmeer',
  surf: 11,
  par: 420,
  ratio: 0.65,
  theme: {
    sky: '#8a9bb0',
    waterTop: '#4a6d8a',
    waterDeep: '#122436',
    far: '#5a6e82',
    mid: '#46607a',
    near: '#35506a',
    rock: '#4a5a6a',
    ground: '#9aa0a0',
  },
  parts: [
    ['open', 14],
    ['waves', 30],
    ['gulls', 26],
    ['fountain'],
    ['shellCup', 14],
    ['checkpoint'],
    ['waves', 32],
    ['jellies', 22, 3],
    ['gulls', 26],
    ['shellAlcove'],
    ['checkpoint'],
    ['waves', 30],
    ['hunters', 24, 2],
    ['gulls', 24],
    ['shellCup', 15],
    ['open', 12],
  ],
});
ep({
  n: 12,
  slug: 'stromherz',
  surf: 6,
  par: 560,
  ratio: 0.65,
  dark: 0.35,
  boss: { kind: 'greatsuck', hp: 5, attack: 'suction' },
  theme: {
    sky: '#bff4ff',
    waterTop: '#1fb5d9',
    waterDeep: '#0a3a6a',
    far: '#1d7fa6',
    mid: '#2aa0c4',
    near: '#e8c85a',
    rock: '#3b6a8a',
    ground: '#f0e0a0',
  },
  parts: [
    ['open', 14],
    ['rapids', 30],
    ['whirls', 32],
    ['shellCup', 9],
    ['checkpoint'],
    ['nets', 28],
    ['vents', 28],
    ['shellAlcove'],
    ['checkpoint'],
    ['trash', 28],
    ['hunters', 24, 3],
    ['rapids', 28],
    ['glow'],
    ['whirls', 32],
    ['shellCup', 10],
    ['checkpoint'],
    ['boss'],
  ],
});

// ---------- Zusammenbau ----------
/**
 * Verdreifacht die Laenge: Teil 1 wie entworfen, Teil 2 umgekehrt und etwas gedehnt, Teil 3 wieder
 * in Originalreihenfolge noch weiter gedehnt (jeweils neu gewuerfelt). Die Muscheln verteilen sich
 * auf alle drei Teile; die Par-Zeit folgt aus der Streckenlaenge.
 */
function lengthen(e) {
  const isShell = (p) => p[0] === 'shellCup' || p[0] === 'shellAlcove';
  const hasShell = (p) => isShell(p) || (p[0] === 'chamber' && p[2] === 'shell');
  const bossPart = e.parts.find((p) => p[0] === 'boss');
  const main = e.parts.filter((p) => p[0] !== 'boss');
  const moved = [];
  for (let i = main.length - 1; i >= 0 && moved.length < 2; i--) {
    if (isShell(main[i])) moved.push(main.splice(i, 1)[0]);
  }
  const stretch = (list, f) =>
    list
      .filter((p) => !hasShell(p))
      .map((p) =>
        typeof p[1] === 'number' && p[0] !== 'checkpoint'
          ? [p[0], Math.round(p[1] * f), ...p.slice(2)]
          : p,
      );
  const mid = (arr, extra) => {
    if (extra) arr.splice(Math.floor(arr.length / 2), 0, extra);
    return arr;
  };
  const part2 = mid(stretch([...main].reverse(), 1.15), moved[0]);
  const part3 = mid(stretch(main, 1.3), moved[1]);
  const parts = [
    ...main,
    ['checkpoint'],
    ...part2,
    ['checkpoint'],
    ...part3,
    ...(bossPart ? [bossPart] : []),
  ];
  return { ...e, parts };
}

function build(e) {
  const BOSS_LEN = 38;
  let width = 8;
  for (const [fn, n] of e.parts) {
    if (fn === 'boss') width += BOSS_LEN;
    else if (typeof n === 'number') width += n;
    else if (fn === 'fountain') width += 14;
    else if (fn === 'chamber') width += 12;
    else if (fn === 'shellAlcove') width += 10;
    else if (fn === 'glow' || fn === 'checkpoint') width += 6;
    else width += 8;
  }
  width += 8;
  const L = makeLevel(width, e.surf);
  rect(L, 0, FL, width - 1, H - 1, ROCK);
  rect(L, 0, FL, width - 1, FL, GROUND);
  rect(L, 0, 0, 0, H - 1, ROCK);
  rect(L, width - 1, 0, width - 1, H - 1, ROCK);
  L.spawn = [3, FL - 3];
  at(L, 'spawn', 3, FL - 5);
  hint(L, 6, 14, 'hint.move');

  let x = 8;
  let bossDone = false;
  for (const part of e.parts) {
    const [fn, a, b, c] = part;
    if (fn === 'boss') {
      const mid = x + BOSS_LEN / 2;
      const left = x;
      // Arena: Boss in der Mitte, Herzen an den Seiten, Ziel am Ende
      at(L, 'boss', mid, FL - 5, {
        props: {
          kind: e.boss.kind,
          hp: e.boss.hp,
          attack: e.boss.attack,
          arenaW: BOSS_LEN * T - 160,
          top: (e.surf + 1) * T,
          floor: FL * T,
        },
      });
      checkpoint(L, left + 3);
      heart(L, left + 6, FL - 3);
      heart(L, x + BOSS_LEN - 6, FL - 3);
      hint(L, left + 2, 14, 'hint.boss');
      at(L, 'goal', x + BOSS_LEN - 3, FL);
      x += BOSS_LEN;
      bossDone = true;
      continue;
    }
    if (fn === 'checkpoint') {
      checkpoint(L, x + 2);
      x += 6;
      continue;
    }
    if (fn === 'glow') {
      power(L, x + 2, 14, 'glow');
      pearls(L, x, x + 5, 14, 1, 4);
      x += 6;
      continue;
    }
    if (fn === 'fountain') {
      sec.fountain(L, x);
      x += 14;
      continue;
    }
    if (fn === 'chamber') {
      sec.chamber(L, x, a === 'ice' ? ICE : WOOD, b);
      x += 12;
      continue;
    }
    if (fn === 'shellCup') {
      sec.shellCup(L, x + 4, a);
      pearls(L, x, x + 8, 13, 2, 5);
      x += 8;
      continue;
    }
    if (fn === 'shellAlcove') {
      sec.shellAlcove(L, x + 6);
      x += 10;
      continue;
    }
    sec[fn](L, x, a, b, c);
    if (fn === 'crabs' && rnd() < 0.5) heart(L, x + a - 3, 16);
    x += a;
  }
  if (!bossDone) at(L, 'goal', width - 5, FL);
  if (L.shells !== 3) throw new Error(`Episode ${e.n}: ${L.shells} Muscheln statt 3`);

  // Aufraeumen: nichts darf in festem Gelaende sitzen
  const solid = (tx, ty) => L.grid[ty]?.[tx] > 0;
  L.objs = L.objs.filter((o) => {
    if (!['pearl', 'heart', 'powerup', 'shell'].includes(o.type)) return true;
    if (!solid(Math.floor(o.x / T), Math.floor(o.y / T))) return true;
    if (o.type === 'shell') throw new Error(`Episode ${e.n}: Muschel im Fels bei ${o.x},${o.y}`);
    return false;
  });
  return L;
}

const tmj = (L, dark) => ({
  compressionlevel: -1,
  height: H,
  width: L.W,
  infinite: false,
  orientation: 'orthogonal',
  renderorder: 'right-down',
  tiledversion: '1.10.2',
  version: '1.10',
  type: 'map',
  tilewidth: T,
  tileheight: T,
  nextlayerid: 3,
  nextobjectid: L.id,
  properties: [
    { name: 'waterSurface', type: 'int', value: L.S * T },
    ...(dark ? [{ name: 'dark', type: 'float', value: dark }] : []),
  ],
  tilesets: [
    {
      firstgid: 1,
      name: 'tiles',
      tilewidth: T,
      tileheight: T,
      tilecount: 8,
      columns: 8,
      image: 'tiles.png',
      imagewidth: 256,
      imageheight: 32,
      margin: 0,
      spacing: 0,
    },
  ],
  layers: [
    {
      id: 1,
      name: 'terrain',
      type: 'tilelayer',
      x: 0,
      y: 0,
      width: L.W,
      height: H,
      opacity: 1,
      visible: true,
      data: L.grid.flat(),
    },
    {
      id: 2,
      name: 'objects',
      type: 'objectgroup',
      x: 0,
      y: 0,
      opacity: 1,
      visible: true,
      draworder: 'topdown',
      objects: L.objs,
    },
  ],
});

const dir = new URL('../public/content/', import.meta.url);
const manifestUrl = new URL('manifest.json', dir);
const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8'));
const ids = new Set(manifest.episodes.map((m) => m.id));
const nn = (n) => String(n).padStart(2, '0');

for (let e of E) {
  e = lengthen(e);
  seed = 100 + e.n;
  const L = build(e);
  const id = `e${nn(e.n)}`;
  writeFileSync(new URL(`levels/${id}.tmj`, dir), JSON.stringify(tmj(L, e.dark ?? 0)));
  const hasOutro = true;
  const episode = {
    id,
    number: e.n,
    nameKey: `episode.${e.n}.name`,
    levelFile: `levels/${id}.tmj`,
    theme: e.theme,
    parSeconds: Math.round((L.W * 32) / 150 / 5) * 5,
    pearlRatio: e.ratio,
    intro: [
      { speakerKey: 'speaker.narrator', textKey: `ep${e.n}.intro.1` },
      { speakerKey: 'speaker.current', textKey: `ep${e.n}.intro.2` },
    ],
    outro: hasOutro ? [{ speakerKey: 'speaker.narrator', textKey: `ep${e.n}.outro.1` }] : [],
    boss: e.boss ? e.boss.kind : null,
  };
  writeFileSync(
    new URL(`episodes/${id}-${e.slug}.json`, dir),
    JSON.stringify(episode, null, 2) + '\n',
  );
  if (!ids.has(id)) manifest.episodes.push({ id, file: `episodes/${id}-${e.slug}.json` });
  const count = (t) => L.objs.filter((o) => o.type === t).length;
  console.log(
    `${id} ${e.slug}: ${L.W} Kacheln, ${count('pearl')} Perlen, ${L.shells} Muscheln${e.boss ? ', Boss ' + e.boss.kind : ''}`,
  );
}
manifest.episodes.sort((a, b) => a.id.localeCompare(b.id));
writeFileSync(manifestUrl, JSON.stringify(manifest, null, 2) + '\n');
