import { describe, expect, it } from 'vitest';
import { mapNodePositions } from '../src/ui/mapLayout';

describe('Weltkarte', () => {
  it('liefert bei jedem Aufruf genau zwoelf Punkte (kein Anwachsen bei wiederholtem Oeffnen)', () => {
    const a = mapNodePositions(960, 12);
    const b = mapNodePositions(960, 12);
    expect(a).toHaveLength(12);
    expect(b).toHaveLength(12);
    expect(b).toEqual(a);
  });
  it('liegt im sichtbaren Bereich und von links nach rechts', () => {
    const p = mapNodePositions(1169, 12);
    expect(p[0]!.x).toBeGreaterThan(0);
    expect(p[11]!.x).toBeLessThan(1169);
    for (let i = 1; i < p.length; i++) expect(p[i]!.x).toBeGreaterThan(p[i - 1]!.x);
  });
});
