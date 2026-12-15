# Gezeitenreise

Browserbasiertes Unterwasser-Jump-and-Run (Arbeitstitel). TypeScript, Vite, Phaser 3.

```bash
npm install
npm run dev        # Entwicklungsserver
npm run lint && npm run typecheck && npm test && npm run build
```

Steuerung: Pfeile/WASD oder Gamepad-Stick schwimmen, Leertaste/A Schwimmstoss, Umschalt/B Dash bzw. Spezialfaehigkeit, ESC Pause. Auf Touchgeraeten erscheinen Stick und zwei Tasten.

Level neu erzeugen: `node tools/gen-e01.mjs`.

- Architektur: siehe `docs/ARCHITEKTUR.md`
- Inhalte als Daten: `docs/CONTENT-FORMAT.md`
- Branches: `develop` (Staging), `main` (Produktion), Aenderungen per Pull Request.
- Secrets nur in GitHub/Cloudflare, nie im Code. Vorlage: `.env.example`.
- Quellen fremder Assets: `docs/CREDITS.md`
