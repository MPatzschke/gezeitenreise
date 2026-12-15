import type { Character } from '../content/schemas';
import { SHOP_ENABLED } from '../flags';
import type { SaveData } from './SaveService';

/** Welche Episoden-Pakete gibt es (fuer die spaetere Monetarisierung). Episoden 1-3 sind gratis. */
export const EPISODE_PACKS: { id: string; episodes: number[] }[] = [
  { id: 'pack-4-6', episodes: [4, 5, 6] },
  { id: 'pack-7-9', episodes: [7, 8, 9] },
  { id: 'pack-10-12', episodes: [10, 11, 12] },
];

/** Testphase: ohne Shop ist alles frei spielbar. */
export const TEST_PHASE = !SHOP_ENABLED;

export function isEpisodeUnlocked(number: number, save: SaveData): boolean {
  if (TEST_PHASE || number <= 3) return true;
  return EPISODE_PACKS.some((p) => p.episodes.includes(number) && save.purchases.includes(p.id));
}

export function isCharacterUnlocked(c: Character, save: SaveData): boolean {
  if (TEST_PHASE || c.unlockedByDefault) return true;
  return save.unlockedCharacters.includes(c.id) || save.purchases.includes(`char-${c.id}`);
}
