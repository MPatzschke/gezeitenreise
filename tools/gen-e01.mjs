// Erzeugt public/content/levels/e01.tmj (Tiled-JSON). Das Ergebnis ist in Tiled editierbar.
// Aufruf: node tools/gen-e01.mjs
import { writeFileSync } from 'node:fs';

const W = 150;
const H = 22;
const T = 32;
const SURF = 6; // Zeile der Wasseroberflaeche
const FLOOR = 20; // erste Boden-Zeile
const ROCK = 1,
  SAND = 2,
  WOOD = 4;

const grid = Array.from({ length: H }, () => Array(W).fill(0));
const rect = (x0, y0, x1, y1, tile) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y][x] = tile;
};
rect(0, FLOOR, W - 1, H - 1, ROCK);
rect(0, FLOOR, W - 1, FLOOR, SAND);
rect(0, 0, 0, H - 1, ROCK);
rect(W - 1, 0, W - 1, H - 1, ROCK);

// Abschnitt 2: Felsen zum Umschwimmen
rect(26, 14, 27, FLOOR - 1, ROCK);
rect(32, 10, 33, FLOOR - 1, ROCK);
rect(29, 7, 30, 12, ROCK);
rect(36, 15, 38, FLOOR - 1, ROCK);
// Abschnitt 4: Stroemungs-Kanal (Decke und Boden)
rect(64, 8, 80, 11, ROCK);
rect(64, 18, 80, 19, ROCK);
// Abschnitt 5: Mauer ueber die Wasserlinie hinaus, Fontaene davor
rect(91, 4, 92, FLOOR - 1, ROCK);
// Abschnitt 6: Kammer mit Holztuer (Abkuerzung fuer Tarka) und Luecke oben
rect(104, 12, 104, FLOOR - 1, WOOD);
rect(104, 11, 112, 11, ROCK);
grid[11][108] = 0;
grid[11][109] = 0;
rect(113, 11, 113, FLOOR - 1, ROCK);
// Abschnitt 7: Becher fuer die dritte Muschel
rect(129, 8, 129, 10, ROCK);
rect(133, 8, 133, 10, ROCK);
rect(129, 11, 133, 11, ROCK);
rect(120, 17, 124, FLOOR - 1, ROCK);

let id = 1;
const objects = [];
const add = (type, x, y, extra = {}) => {
  const { width = 0, height = 0, props = {} } = extra;
  const properties = Object.entries(props).map(([name, value]) => ({
    name,
    type: typeof value === 'number' ? (Number.isInteger(value) ? 'int' : 'float') : 'string',
    value,
  }));
  objects.push({
    id: id++,
    name: '',
    type,
    x,
    y,
    width,
    height,
    rotation: 0,
    visible: true,
    ...(width === 0 && height === 0 ? { point: true } : {}),
    ...(properties.length ? { properties } : {}),
  });
};
const c = (tx, ty) => [tx * T + T / 2, ty * T + T / 2]; // Mitte einer Kachel
const at = (type, tx, ty, extra) => add(type, ...c(tx, ty), extra);
const pearlLine = (x0, y0, x1, y1, n) => {
  for (let i = 0; i < n; i++)
    at('pearl', x0 + ((x1 - x0) * i) / (n - 1), y0 + ((y1 - y0) * i) / (n - 1));
};

at('spawn', 3, 15);
// Hinweise (Tutorial)
at('hint', 5, 15, { props: { key: 'hint.move' } });
at('hint', 12, 15, { props: { key: 'hint.stroke' } });
at('hint', 22, 14, { props: { key: 'hint.dash' } });
at('hint', 44, 18, { props: { key: 'hint.stomp' } });
at('hint', 62, 14, { props: { key: 'hint.current' } });
at('hint', 84, 15, { props: { key: 'hint.fountain' } });
at('hint', 100, 14, { props: { key: 'hint.wood' } });
at('hint', 142, 15, { props: { key: 'hint.goal' } });

// Abschnitt 1: Perlen lernen
pearlLine(6, 14, 11, 12, 5);
pearlLine(13, 11, 19, 15, 6);
pearlLine(21, 16, 24, 16, 4);
// Abschnitt 2
pearlLine(26, 12, 28, 9, 4);
pearlLine(30, 14, 31, 14, 2);
pearlLine(34, 7, 35, 15, 4);
pearlLine(39, 13, 41, 17, 3);
at('checkpoint', 40, FLOOR);
// Abschnitt 3: Krabben, Seeigel, Qualle
for (const x of [46, 52, 58])
  at('enemy', x, 19, { props: { kind: 'crab', axis: 'x', range: 90, speed: 45 } });
for (const x of [49, 55]) at('enemy', x, 19, { props: { kind: 'urchin' } });
at('enemy', 60, 12, { props: { kind: 'jelly', axis: 'y', range: 90, speed: 40 } });
pearlLine(44, 16, 50, 16, 5);
pearlLine(53, 15, 58, 15, 5);
at('heart', 61, 17);
// Abschnitt 4: Stroemung
pearlLine(65, 14, 79, 14, 10);
add('current', 65 * T, 12 * T, { width: 15 * T, height: 6 * T, props: { fx: 420, fy: 0 } });
at('shell', 66, 13); // erste Muschel: im Kanal, leicht zu verpassen
// Abschnitt 5: Fontaene und Mauer
add('fountain', 87 * T, 7 * T, { width: 4 * T, height: 13 * T, props: { fx: 0, fy: -1100 } });
pearlLine(88, 3, 95, 3, 6);
pearlLine(96, 12, 98, 15, 3);
// Abschnitt 6
at('checkpoint', 96, FLOOR);
at('enemy', 98, 19, { props: { kind: 'crab', axis: 'x', range: 40, speed: 45 } });
at('enemy', 101, 19, { props: { kind: 'urchin' } });
at('powerup', 101, 14, { props: { kind: 'shield' } });
at('shell', 109, 17); // zweite Muschel in der Kammer
at('heart', 111, 17);
pearlLine(105, 17, 112, 17, 5);
pearlLine(106, 8, 112, 8, 5);
at('enemy', 116, 14, { props: { kind: 'jelly', axis: 'y', range: 80, speed: 40 } });
// Abschnitt 7: Endspurt
at('powerup', 118, 14, { props: { kind: 'turbo' } });
pearlLine(119, 10, 127, 10, 6);
pearlLine(126, 16, 135, 16, 6);
at('shell', 131, 9); // dritte Muschel im Becher
at('enemy', 126, 12, { props: { kind: 'jelly', axis: 'y', range: 100, speed: 45 } });
at('enemy', 137, 12, { props: { kind: 'jelly', axis: 'y', range: 100, speed: 45 } });
at('enemy', 140, 19, { props: { kind: 'crab', axis: 'x', range: 70, speed: 45 } });
at('checkpoint', 128, FLOOR);
at('goal', 146, FLOOR);

const tmj = {
  compressionlevel: -1,
  height: H,
  width: W,
  infinite: false,
  orientation: 'orthogonal',
  renderorder: 'right-down',
  tiledversion: '1.10.2',
  version: '1.10',
  type: 'map',
  tilewidth: T,
  tileheight: T,
  nextlayerid: 3,
  nextobjectid: id,
  properties: [{ name: 'waterSurface', type: 'int', value: SURF * T }],
  tilesets: [
    {
      firstgid: 1,
      name: 'tiles',
      tilewidth: T,
      tileheight: T,
      tilecount: 4,
      columns: 4,
      image: 'tiles.png',
      imagewidth: 128,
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
      width: W,
      height: H,
      opacity: 1,
      visible: true,
      data: grid.flat(),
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
      objects,
    },
  ],
};
writeFileSync(new URL('../public/content/levels/e01.tmj', import.meta.url), JSON.stringify(tmj));
console.log(
  `e01.tmj: ${W}x${H} Kacheln, ${objects.length} Objekte, ${objects.filter((o) => o.type === 'pearl').length} Perlen`,
);
