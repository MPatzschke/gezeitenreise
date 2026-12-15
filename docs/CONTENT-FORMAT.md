# Inhalte als Daten

## Neue Figur

Datei `public/content/characters/<id>.json` anlegen und in `manifest.json` unter `characters` eintragen. Schluessel fuer Name, Beschreibung und Faehigkeit in `public/locales/de.json` ergaenzen. Felder siehe `src/content/schemas.ts` (`CharacterSchema`). Die Faehigkeit verweist ueber `ability.id` auf die Registry in `src/core/abilities.ts`; vorhanden sind `dash`, `shell-shield`, `sprint`. Eine neue Mechanik braucht ein kleines Modul dort, Werte bleiben in den Daten. Unbekannte IDs fallen auf `dash` zurueck.

## Neue Episode

1. Level in Tiled bauen (oder `tools/gen-e01.mjs` als Vorlage nutzen) und als `.tmj` nach `public/content/levels/` legen.
2. `public/content/episodes/<id>.json` anlegen (Thema, Par-Zeit, Dialoge) und in `manifest.json` eintragen.
3. Texte in `de.json` ergaenzen. `npm test` prueft Schemas, Verweise und Texte.

## Level-Format (Tiled)

- Kachelsatz `tiles` (8 Kacheln, Farben je Episode aus `theme.rock` und `theme.ground`): 1 Fels, 2 Boden, 3 Eis (brechbar), 4 Holz (brechbar), 5 Muell, 6 Schlot-Fels, 7 Koralle, 8 Tor (oeffnet sich, wenn alle Lampen leuchten). Alle sind fest.
- Karteneigenschaft `dark` (0..1): Dunkelheit; Licht kommt von der Figur (Leuchtperle vergroessert es), von `light`-Objekten und von entzuendeten Lampen.
- Karteneigenschaft `waterSurface` (int, Pixel): Hoehe der Wasseroberflaeche.
- Ebene `terrain` (Kacheln) und `objects` (Objekte). Objekttypen: `spawn`, `pearl`, `shell`, `heart`, `powerup` (`kind`: shield, turbo), `checkpoint`, `goal`, `enemy` (`kind`: crab, urchin, jelly; `axis`, `range`, `speed`), `current` und `fountain` (Rechteck; `fx`, `fy` in px/s^2; optional `period` in ms laesst die Kraft pulsieren), `net` (Rechteck, bremst; Tarkas Sprint zerreisst es), `whirl` (Rechteck, Sog und Drehung, `strength`), `vent` (heisser Schlot, `offset`, `cycle`), `hook` (Pendelhaken, `len`, `amp`, `period`), `cover` (Tang-Versteck), `lamp` und `light` (`r`), `boss` (`kind`: netmaster, lightqueen, trashgiant, greatsuck; `hp`; `attack`: nets, orbs, debris, suction), Gegner `kind` zusaetzlich `hunter` und `gull`, `hint` (`key` = Textschluessel, optional `<key>.touch`).

## Eigene Grafik

`public/content/assets.json`: `images` und `audio` bilden Schluessel auf Dateipfade ab. Vorhandene Schluessel (z. B. `pearl`, `crab`, `char-kelo`, `tiles-tex`) ersetzen die Platzhalter. Quellen und Lizenzen in `docs/CREDITS.md` eintragen.

## Alle zwoelf Episoden erzeugen

`node tools/gen-e01.mjs` (Episode 1) und `node tools/gen-levels.mjs` (Episoden 2-12, inkl. Episoden-Dateien und Manifest). `npm test` prueft, dass Ziel, Muscheln und fast alle Perlen vom Start aus erreichbar sind.

## Figuren und Faehigkeiten

Eine neue Figur ist nur eine Datei `public/content/characters/<id>.json` plus Eintrag im Manifest und Texte in `locales/de.json` (`char.<id>.name/desc/ability`). Ihre Faehigkeit steht in `ability.id` mit `params`:

| id             | Wirkung (Taste B)                                     | params                  |
| -------------- | ----------------------------------------------------- | ----------------------- |
| `dash`         | kurzer Sprint                                         | Staerke, Dauer          |
| `shell-shield` | Panzer faengt einen Treffer ab                        | Abklingzeit             |
| `sprint`       | Sprint, bricht Eis und Holz                           | Staerke, Dauer          |
| `puffer`       | aufblasen: schwebt, prallt von Stacheln ab            | `ms`, `cooldownMs`      |
| `grip`         | solange B gehalten wird, fest an Ort und Stelle       | -                       |
| `ink`          | Tintenwolke: Gegner blind, Jaeger sehen nichts        | `ms`, `r`, `cooldownMs` |
| `echo`         | Echolot zeigt Muscheln (Ringe, Pfeile am Rand)        | `ms`, `cooldownMs`      |
| `song`         | betaeubt Gegner, weckt Muschel-Sprungbretter (`clam`) | `ms`, `r`, `cooldownMs` |

Unbekannte Ids fallen auf `dash` zurueck. Neue Faehigkeiten werden in `src/core/abilities.ts` in die Registry eingetragen. Objekttyp `clam` ist ein Sprungbrett, das nur nach Sirelles Gesang tragt; Perlen mit Eigenschaft `bonus` zaehlen nicht zur Gesamtzahl.

Level 2-12 entstehen aus drei Teilen (Entwurf, umgekehrt gedehnt, nochmals gedehnt), je rund 770-1050 Kacheln. `parSeconds` wird aus der Laenge berechnet (150 px/s inkl. Umwegen). Jedes Tor oeffnet sich, wenn die drei Lampen vor ihm leuchten.
