# Architektur

TypeScript (strict), Vite, Phaser 3 (Arcade Physics). Alles Inhaltliche liegt in Daten (`public/content`), der Code kennt nur Regeln und Mechaniken.

## Schichten

1. **Content (Daten):** Manifest, Figuren, Episoden, Level (Tiled-JSON), Texte (`public/locales`). Beim Laden mit zod geprueft (`src/content/schemas.ts`), in CI zusaetzlich durch `tests/content.test.ts`.
2. **Engine-Kern (`src/core`):** `swim.ts` (reine Physik), `PlayerController` (Bewegung, Dash, Treffer; ohne Phaser testbar), `abilities.ts` (Registry der Figuren-Faehigkeiten), `InputManager` (Tastatur, Gamepad, Touch -> ein Eingabezustand), `rules.ts` (Schwierigkeit, Wertung).
3. **Szenen (`src/scenes`):** Boot, Title, CharacterSelect, WorldMap, Level, Pause, Result. HUD und Touch-Steuerung in `src/ui`.
4. **Services (`src/services`):** SaveService (localStorage, versioniert), I18n, UnlockService (Testphase vs. Shop), Shop (nur Schnittstelle), Analytics (Plausible, cookielos).
5. **Edge (`functions/`):** Cloudflare Pages Function `POST /api/feedback`. Spaeter Stripe-Checkout und Webhook.

## Physik

Unter Wasser: Eingabe-Beschleunigung, Daempfung, leichter Sog nach unten, Schwimmstoss (A). Ueber der Wasserlinie (`waterSurface` im Level): echte Schwerkraft, kaum Steuerung. Stroemungen und Fontaenen sind Zonen mit Kraftvektor; sie duerfen Tempo ueber `maxSpeed` geben (Gleichgewicht gegen die Daempfung), das nach Verlassen kurz erhalten bleibt und abklingt.

## Eingabe

A = Schwimmstoss/Sprung, B = Dash bzw. Spezialfaehigkeit der Figur. Tastatur: Pfeile/WASD, Leertaste, Umschalt, ESC/P. Gamepad: linker Stick, A, B/X. Touch: schwebender Stick links, zwei Tasten rechts, Pause oben rechts.

## Testphase und Shop

`VITE_SHOP_ENABLED=false` (Standard): alle Episoden und Figuren frei (`UnlockService`). Bei `true` greifen Gratis-Episoden 1-3, Pakete und Figurenkaeufe. Es gibt noch keinen Zahlungsanbieter (`Shop.ts`).

## Datenschutz

Spielstand nur lokal. Statistik ueber Plausible (cookielos) nur bei gesetzter `VITE_PLAUSIBLE_DOMAIN`, ohne personenbezogene Daten. Feedback speichert Bewertung, Text und Episode, keine IP. Ein Einwilligungsbanner ist erst noetig, wenn nicht notwendiges Speichern oder Tracking dazukommt.

## DevOps

Branches `develop` (Staging) und `main` (Produktion), Aenderungen per Pull Request. `ci.yml`: Lint, Typpruefung, Tests, Build. `deploy.yml`: Cloudflare Pages. Secrets nur in GitHub/Cloudflare.
