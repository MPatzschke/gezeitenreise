import {
  AssetsSchema,
  CharacterSchema,
  EpisodeSchema,
  ManifestSchema,
  type Assets,
  type Character,
  type Episode,
  type Manifest,
} from './schemas';

/** Zentraler Speicher fuer alle nachgeladenen Inhalte (Daten statt Code). */
export const content = {
  manifest: null as Manifest | null,
  assets: { images: {}, audio: {} } as Assets,
  episodes: new Map<string, Episode>(),
  characters: new Map<string, Character>(),
};

export const contentUrl = (path: string): string => `${import.meta.env.BASE_URL}content/${path}`;

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Inhalt nicht ladbar: ${url} (${res.status})`);
  return res.json();
}

export async function loadContent(): Promise<void> {
  const manifest = ManifestSchema.parse(await getJson(contentUrl('manifest.json')));
  content.manifest = manifest;
  content.assets = AssetsSchema.parse(await getJson(contentUrl('assets.json')));

  const episodes = await Promise.all(
    manifest.episodes.map(async (e) => EpisodeSchema.parse(await getJson(contentUrl(e.file)))),
  );
  const characters = await Promise.all(
    manifest.characters.map(async (c) => CharacterSchema.parse(await getJson(contentUrl(c.file)))),
  );
  content.episodes = new Map(episodes.map((e) => [e.id, e]));
  content.characters = new Map(characters.map((c) => [c.id, c]));
}

export function episodeByNumber(n: number): Episode | undefined {
  return [...content.episodes.values()].find((e) => e.number === n);
}
