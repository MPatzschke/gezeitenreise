import type { Difficulty } from '../core/rules';

export interface EpisodeProgress {
  completed: boolean;
  stars: number;
  bestPearls: number;
  bestShells: number;
  bestTime: number | null;
}

export interface SaveData {
  version: 1;
  settings: { difficulty: Difficulty; music: boolean; sfx: boolean };
  character: string;
  pearls: number;
  unlockedCharacters: string[];
  purchases: string[];
  progress: Record<string, EpisodeProgress>;
}

export interface RunResult {
  pearls: number;
  shells: number;
  time: number;
  stars: number;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export const SAVE_KEY = 'gezeitenreise.save';

export function defaultSave(): SaveData {
  return {
    version: 1,
    settings: { difficulty: 'normal', music: true, sfx: true },
    character: 'kelo',
    pearls: 0,
    unlockedCharacters: [],
    purchases: [],
    progress: {},
  };
}

/** Speicherstand in localStorage. Spaeter durch ein Backend-Profil ersetzbar (gleiche Schnittstelle). */
export class SaveService {
  data: SaveData;

  constructor(private storage: StorageLike | null) {
    this.data = this.load();
  }

  private load(): SaveData {
    const base = defaultSave();
    try {
      const raw = this.storage?.getItem(SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      // Version 1 ist die erste; kuenftige Migrationen werden hier nach parsed.version verzweigt.
      return {
        ...base,
        ...parsed,
        version: 1,
        settings: { ...base.settings, ...parsed.settings },
        progress: { ...parsed.progress },
      };
    } catch {
      return base;
    }
  }

  persist(): void {
    try {
      this.storage?.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      /* Speicher voll oder gesperrt: Spiel laeuft weiter */
    }
  }

  setCharacter(id: string): void {
    this.data.character = id;
    this.persist();
  }

  setDifficulty(d: Difficulty): void {
    this.data.settings.difficulty = d;
    this.persist();
  }

  toggle(key: 'music' | 'sfx'): boolean {
    this.data.settings[key] = !this.data.settings[key];
    this.persist();
    return this.data.settings[key];
  }

  /** Haelt Bestwerte fest. Perlen gibt es nur fuer neue Bestmarken, damit man nicht farmen kann. */
  recordResult(episodeId: string, r: RunResult): void {
    const prev = this.data.progress[episodeId];
    this.data.pearls += Math.max(0, r.pearls - (prev?.bestPearls ?? 0));
    this.data.progress[episodeId] = {
      completed: true,
      stars: Math.max(prev?.stars ?? 0, r.stars),
      bestPearls: Math.max(prev?.bestPearls ?? 0, r.pearls),
      bestShells: Math.max(prev?.bestShells ?? 0, r.shells),
      bestTime: prev?.bestTime == null ? r.time : Math.min(prev.bestTime, r.time),
    };
    this.persist();
  }
}
