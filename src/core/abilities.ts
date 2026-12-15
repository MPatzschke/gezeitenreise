import type { Ability as AbilityDef } from '../content/schemas';
import type { Vec } from './swim';

export interface AbilityHost {
  startDash(dir: Vec, speed: number, ms: number, breaks: boolean): void;
  puff(ms: number): void;
  setHold(on: boolean): void;
  effect(type: 'ink' | 'echo' | 'song', ms: number, r: number): void;
}

export interface Ability {
  readonly id: string;
  /** B-Taste. Gibt true zurueck, wenn die Faehigkeit ausgeloest wurde. */
  onB(host: AbilityHost, now: number, dir: Vec): boolean;
  /** Wird jeden Frame aufgerufen (z. B. fuer Halten per Taste). */
  update?(now: number, inp: { b: boolean }, host: AbilityHost): void;
  /** Treffer abfangen? true = Schaden verhindert. */
  absorbHit(now: number): boolean;
  /** 0..1 Bereitschaft fuer die Anzeige. */
  ready(now: number): number;
}

type Params = Record<string, number>;
type Factory = (p: Params) => Ability;

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

function dash(id: string, p: Params, breaks: boolean): Ability {
  const speed = p['speed'] ?? 380;
  const ms = p['ms'] ?? 260;
  const cooldown = p['cooldownMs'] ?? 900;
  let readyAt = 0;
  return {
    id,
    onB(host, now, dir) {
      if (now < readyAt) return false;
      host.startDash(dir, speed, ms, breaks);
      readyAt = now + ms + cooldown;
      return true;
    },
    absorbHit: () => false,
    ready: (now) => clamp01(1 - (readyAt - now) / (ms + cooldown)),
  };
}

/** Kelo: Panzer-Schild faengt einen Treffer ab und laedt sich wieder auf; B = kurzer Dash. */
function shellShield(p: Params): Ability {
  const recharge = p['rechargeMs'] ?? 8000;
  const base = dash(
    'shell-shield',
    { speed: p['dashSpeed'] ?? 320, ms: p['dashMs'] ?? 240 },
    false,
  );
  let shieldReadyAt = 0;
  return {
    id: 'shell-shield',
    onB: base.onB,
    absorbHit(now) {
      if (now < shieldReadyAt) return false;
      shieldReadyAt = now + recharge;
      return true;
    },
    ready: (now) => clamp01(1 - (shieldReadyAt - now) / recharge),
  };
}

/** Tarka: schneller Sprint, der Eis und Holz bricht. */
const sprint: Factory = (p) =>
  dash(
    'sprint',
    { speed: p['speed'] ?? 560, ms: p['ms'] ?? 380, cooldownMs: p['cooldownMs'] ?? 1000 },
    true,
  );

/** Faehigkeit mit Abklingzeit, deren Wirkung `fire` ausloest. */
function timed(
  id: string,
  p: Params,
  fire: (host: AbilityHost, ms: number, r: number) => void,
): Ability {
  const ms = p['ms'] ?? 2000;
  const r = p['r'] ?? 200;
  const cooldown = p['cooldownMs'] ?? 5000;
  let readyAt = 0;
  return {
    id,
    onB(host, now) {
      if (now < readyAt) return false;
      fire(host, ms, r);
      readyAt = now + ms + cooldown;
      return true;
    },
    absorbHit: () => false,
    ready: (now) => clamp01(1 - (readyAt - now) / (ms + cooldown)),
  };
}

/** Brinn: bläst sich auf und schwebt kurz (und prallt von Stacheln ab). */
const puffer: Factory = (p) =>
  timed('puffer', { ms: 1400, cooldownMs: 2500, ...p }, (h, ms) => h.puff(ms));

/** Pip: Greifschwanz - solange B gehalten wird, bleibt Pip fest an Ort und Stelle. */
const grip: Factory = () => ({
  id: 'grip',
  onB: () => true,
  update: (_now, inp, host) => host.setHold(inp.b),
  absorbHit: () => false,
  ready: () => 1,
});

/** Nilu: Tintenwolke blendet Gegner und tarnt vor Jägern. */
const ink: Factory = (p) =>
  timed('ink', { ms: 3500, r: 130, cooldownMs: 5000, ...p }, (h, ms, r) => h.effect('ink', ms, r));

/** Zaru: Echolot zeigt versteckte Muscheln. */
const echo: Factory = (p) =>
  timed('echo', { ms: 4000, r: 0, cooldownMs: 5000, ...p }, (h, ms, r) => h.effect('echo', ms, r));

/** Sirelle: Gesang betaeubt Gegner kurz und weckt Muschel-Plattformen. */
const song: Factory = (p) =>
  timed('song', { ms: 3000, r: 280, cooldownMs: 5000, ...p }, (h, ms, r) =>
    h.effect('song', ms, r),
  );

/**
 * Registry: neue Faehigkeiten melden sich hier an. Unbekannte IDs (z. B. fuer noch nicht
 * gebaute Figuren) fallen auf einen einfachen Dash zurueck, damit Daten nie das Spiel brechen.
 */
const factories: Record<string, Factory> = {
  dash: (p) => dash('dash', p, false),
  'shell-shield': shellShield,
  sprint,
  puffer,
  grip,
  ink,
  echo,
  song,
};

export function createAbility(def: AbilityDef): Ability {
  const f = factories[def.id];
  if (!f) {
    console.warn(`Unbekannte Faehigkeit "${def.id}", nutze Dash.`);
    return dash('dash', def.params, false);
  }
  return f(def.params);
}
