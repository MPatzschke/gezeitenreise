import type { Ability as AbilityDef } from '../content/schemas';
import type { Vec } from './swim';

export interface AbilityHost {
  startDash(dir: Vec, speed: number, ms: number, breaks: boolean): void;
}

export interface Ability {
  readonly id: string;
  /** B-Taste. Gibt true zurueck, wenn die Faehigkeit ausgeloest wurde. */
  onB(host: AbilityHost, now: number, dir: Vec): boolean;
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

/**
 * Registry: neue Faehigkeiten melden sich hier an. Unbekannte IDs (z. B. fuer noch nicht
 * gebaute Figuren) fallen auf einen einfachen Dash zurueck, damit Daten nie das Spiel brechen.
 */
const factories: Record<string, Factory> = {
  dash: (p) => dash('dash', p, false),
  'shell-shield': shellShield,
  sprint,
};

export function createAbility(def: AbilityDef): Ability {
  const f = factories[def.id];
  if (!f) {
    console.warn(`Unbekannte Faehigkeit "${def.id}", nutze Dash.`);
    return dash('dash', def.params, false);
  }
  return f(def.params);
}
