import { createAbility } from '../src/core/abilities';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  AssetsSchema,
  CharacterSchema,
  EpisodeSchema,
  ManifestSchema,
} from '../src/content/schemas';

const read = (p: string): unknown => JSON.parse(readFileSync(`public/${p}`, 'utf8'));
const locale = read('locales/de.json') as Record<string, string>;

describe('Inhalte (Daten statt Code)', () => {
  const manifest = ManifestSchema.parse(read('content/manifest.json'));
  AssetsSchema.parse(read('content/assets.json'));

  it('Figuren sind gueltig und ihre Texte existieren', () => {
    for (const c of manifest.characters) {
      const ch = CharacterSchema.parse(read(`content/${c.file}`));
      expect(ch.id).toBe(c.id);
      for (const k of [ch.nameKey, ch.descKey, ch.abilityKey]) expect(locale[k], k).toBeDefined();
    }
  });

  it('Episoden sind gueltig, Texte und Level existieren', () => {
    for (const e of manifest.episodes) {
      const ep = EpisodeSchema.parse(read(`content/${e.file}`));
      expect(ep.id).toBe(e.id);
      expect(locale[ep.nameKey]).toBeDefined();
      for (const l of [...ep.intro, ...ep.outro]) {
        expect(locale[l.textKey], l.textKey).toBeDefined();
        if (l.speakerKey) expect(locale[l.speakerKey], l.speakerKey).toBeDefined();
      }
      const lvl = read(`content/${ep.levelFile}`) as { layers: { name: string }[] };
      expect(lvl.layers.map((l) => l.name)).toEqual(['terrain', 'objects']);
    }
  });

  it('Level 1 hat 3 Muscheln, ein Ziel, einen Start und bekannte Hinweise', () => {
    const lvl = read('content/levels/e01.tmj') as {
      layers: { objects?: { type: string; properties?: { name: string; value: string }[] }[] }[];
    };
    const objs = lvl.layers[1]!.objects!;
    const count = (t: string) => objs.filter((o) => o.type === t).length;
    expect(count('shell')).toBe(3);
    expect(count('goal')).toBe(1);
    expect(count('spawn')).toBe(1);
    expect(count('pearl')).toBeGreaterThan(40);
    for (const o of objs.filter((o) => o.type === 'hint')) {
      const key = o.properties!.find((p) => p.name === 'key')!.value;
      expect(locale[key], key).toBeDefined();
    }
  });

  it('alle Episodennamen 1-12 sind uebersetzt', () => {
    for (let n = 1; n <= 12; n++) expect(locale[`episode.${n}.name`]).toBeDefined();
  });
});

describe('Figuren', () => {
  const m = ManifestSchema.parse(JSON.parse(readFileSync('public/content/manifest.json', 'utf8')));
  const de = JSON.parse(readFileSync('public/locales/de.json', 'utf8')) as Record<string, string>;
  it('sieben Figuren, drei davon von Anfang an frei', () => {
    expect(m.characters.map((c) => c.id)).toEqual([
      'kelo',
      'brinn',
      'tarka',
      'pip',
      'nilu',
      'zaru',
      'sirelle',
    ]);
    const free = m.characters.filter(
      (c) => JSON.parse(readFileSync(`public/content/${c.file}`, 'utf8')).unlockedByDefault,
    );
    expect(free.map((c) => c.id)).toEqual(['kelo', 'brinn', 'tarka']);
  });
  it('alle Figuren sind gueltig, bekannt und haben Texte', () => {
    for (const c of m.characters) {
      const ch = CharacterSchema.parse(
        JSON.parse(readFileSync(`public/content/${c.file}`, 'utf8')),
      );
      for (const k of [ch.nameKey, ch.descKey, ch.abilityKey]) expect(de[k], k).toBeTruthy();
      expect(createAbility(ch.ability).id, ch.id).toBe(ch.ability.id);
    }
  });
});
