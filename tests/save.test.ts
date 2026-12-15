import { describe, expect, it } from 'vitest';
import { SAVE_KEY, SaveService } from '../src/services/SaveService';

function mem() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

describe('SaveService', () => {
  it('startet mit Standardwerten und ueberlebt kaputte Daten', () => {
    const s = mem();
    s.setItem(SAVE_KEY, '{kaputt');
    expect(new SaveService(s).data.character).toBe('kelo');
    expect(new SaveService(null).data.settings.difficulty).toBe('normal');
  });
  it('speichert Bestwerte und zahlt Perlen nur fuer neue Bestmarken', () => {
    const s = mem();
    const a = new SaveService(s);
    a.recordResult('e01', { pearls: 10, shells: 1, time: 100, stars: 1 });
    a.recordResult('e01', { pearls: 8, shells: 3, time: 90, stars: 2 });
    a.recordResult('e01', { pearls: 12, shells: 0, time: 200, stars: 0 });
    const p = new SaveService(s).data;
    expect(p.pearls).toBe(12);
    expect(p.progress['e01']).toMatchObject({
      stars: 2,
      bestPearls: 12,
      bestShells: 3,
      bestTime: 90,
    });
  });
});
