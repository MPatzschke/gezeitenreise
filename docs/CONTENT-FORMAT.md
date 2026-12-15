# Inhalte als Daten

## Neue Figur

Datei `public/content/characters/<id>.json` anlegen und in `manifest.json` unter `characters` eintragen. Schluessel fuer Name, Beschreibung und Faehigkeit in `public/locales/de.json` ergaenzen. Felder siehe `src/content/schemas.ts` (`CharacterSchema`). Die Faehigkeit verweist ueber `ability.id` auf die Registry in `src/core/abilities.ts`; vorhanden sind `dash`, `shell-shield`, `sprint`. Eine neue Mechanik braucht ein kleines Modul dort, Werte bleiben in den Daten. Unbekannte IDs fallen auf `dash` zurueck.

## Neue Episode

1. Level in Tiled bauen (oder `tools/gen-e01.mjs` als Vorlage nutzen) und als `.tmj` nach `public/content/levels/` legen.
2. `public/content/episodes/<id>.json` anlegen (Thema, Par-Zeit, Dialoge) und in `manifest.json` eintragen.
3. Texte in `de.json` ergaenzen. `npm test` prueft Schemas, Verweise und Texte.

## Level-Format (Tiled)

- Kachelsatz `tiles` (4 Kacheln): 1 Fels, 2 Sand, 3 Eis (brechbar), 4 Holz (brechbar). Alle sind fest.
- Karteneigenschaft `waterSurface` (int, Pixel): Hoehe der Wasseroberflaeche.
- Ebene `terrain` (Kacheln) und `objects` (Objekte). Objekttypen: `spawn`, `pearl`, `shell`, `heart`, `powerup` (`kind`: shield, turbo), `checkpoint`, `goal`, `enemy` (`kind`: crab, urchin, jelly; `axis`, `range`, `speed`), `current` und `fountain` (Rechteck; `fx`, `fy` in px/s^2), `hint` (`key` = Textschluessel, optional `<key>.touch`).

## Eigene Grafik

`public/content/assets.json`: `images` und `audio` bilden Schluessel auf Dateipfade ab. Vorhandene Schluessel (z. B. `pearl`, `crab`, `char-kelo`, `tiles-tex`) ersetzen die Platzhalter. Quellen und Lizenzen in `docs/CREDITS.md` eintragen.
