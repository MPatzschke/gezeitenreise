import { describe, expect, it } from 'vitest';
import { computeStars, formatTime } from '../src/core/rules';

const base = {
  pearls: 70,
  totalPearls: 100,
  shells: 3,
  timeSeconds: 100,
  parSeconds: 120,
  pearlRatio: 0.7,
  difficulty: 'normal' as const,
};

describe('Wertung', () => {
  it('vergibt bis zu drei Sterne', () => {
    expect(computeStars(base).total).toBe(3);
    expect(computeStars({ ...base, shells: 2 }).total).toBe(2);
    expect(computeStars({ ...base, pearls: 10, shells: 0, timeSeconds: 999 }).total).toBe(0);
  });
  it('Entspannt gibt mehr Zeit, Knifflig weniger', () => {
    const slow = { ...base, timeSeconds: 150 };
    expect(computeStars({ ...slow, difficulty: 'entspannt' }).time).toBe(true);
    expect(computeStars({ ...slow, difficulty: 'normal' }).time).toBe(false);
    expect(computeStars({ ...base, timeSeconds: 110, difficulty: 'knifflig' }).time).toBe(false);
  });
  it('formatiert Zeit', () => expect(formatTime(75)).toBe('1:15'));
});
