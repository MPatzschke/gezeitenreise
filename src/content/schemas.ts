import { z } from 'zod';

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Farbe als #rrggbb');

export const AbilityDefSchema = z.object({
  id: z.string().min(1),
  params: z.record(z.string(), z.number()).default({}),
});

export const SwimSchema = z.object({
  accel: z.number().positive(),
  maxSpeed: z.number().positive(),
  drag: z.number().min(0).max(0.99),
  sink: z.number(),
  stroke: z.number().positive(),
});

export const CharacterSchema = z.object({
  id: z.string().min(1),
  nameKey: z.string(),
  descKey: z.string(),
  abilityKey: z.string(),
  unlockedByDefault: z.boolean(),
  price: z.number().int().min(0).default(0),
  shape: z.enum(['turtle', 'fish', 'puffer', 'shark', 'seahorse', 'octopus', 'dolphin', 'mermaid']),
  colors: z.object({ body: hex, accent: hex }),
  swim: SwimSchema,
  ability: AbilityDefSchema,
});

export const DialogLineSchema = z.object({
  speakerKey: z.string().optional(),
  textKey: z.string(),
});

export const EpisodeSchema = z.object({
  id: z.string().min(1),
  number: z.number().int().min(1).max(12),
  nameKey: z.string(),
  levelFile: z.string(),
  theme: z.object({
    sky: hex,
    waterTop: hex,
    waterDeep: hex,
    far: hex,
    mid: hex,
    near: hex,
    rock: hex.optional(),
    ground: hex.optional(),
  }),
  parSeconds: z.number().positive(),
  pearlRatio: z.number().min(0).max(1),
  intro: z.array(DialogLineSchema).default([]),
  outro: z.array(DialogLineSchema).default([]),
  boss: z.string().nullable().default(null),
});

export const ManifestSchema = z.object({
  version: z.number().int(),
  episodes: z.array(z.object({ id: z.string(), file: z.string() })),
  characters: z.array(z.object({ id: z.string(), file: z.string() })),
  locales: z.array(z.string()).min(1),
});

export const AssetsSchema = z.object({
  images: z.record(z.string(), z.string()).default({}),
  audio: z.record(z.string(), z.string()).default({}),
});

export type Ability = z.output<typeof AbilityDefSchema>;
export type Character = z.output<typeof CharacterSchema>;
export type Episode = z.output<typeof EpisodeSchema>;
export type Manifest = z.output<typeof ManifestSchema>;
export type Assets = z.output<typeof AssetsSchema>;
