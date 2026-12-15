export type Difficulty = 'entspannt' | 'normal' | 'knifflig';

export const DIFFICULTIES: Difficulty[] = ['entspannt', 'normal', 'knifflig'];

export interface DifficultyRules {
  hearts: number;
  enemySpeed: number;
  /** Faktor auf die Par-Zeit fuer den Zeit-Stern. */
  timeFactor: number;
}

export const DIFFICULTY_RULES: Record<Difficulty, DifficultyRules> = {
  entspannt: { hearts: 5, enemySpeed: 0.7, timeFactor: 1.5 },
  normal: { hearts: 3, enemySpeed: 1, timeFactor: 1 },
  knifflig: { hearts: 3, enemySpeed: 1.3, timeFactor: 0.85 },
};

export interface ResultInput {
  pearls: number;
  totalPearls: number;
  shells: number;
  timeSeconds: number;
  parSeconds: number;
  pearlRatio: number;
  difficulty: Difficulty;
}

export interface StarResult {
  pearls: boolean;
  shells: boolean;
  time: boolean;
  total: number;
}

/** Ein Stern je Kriterium: genug Perlen, alle 3 Muscheln, Zeit unter Par. */
export function computeStars(r: ResultInput): StarResult {
  const pearls = r.totalPearls > 0 && r.pearls / r.totalPearls >= r.pearlRatio;
  const shells = r.shells >= 3;
  const time = r.timeSeconds <= r.parSeconds * DIFFICULTY_RULES[r.difficulty].timeFactor;
  return { pearls, shells, time, total: Number(pearls) + Number(shells) + Number(time) };
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
