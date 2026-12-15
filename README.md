# Gezeitenreise

Browserbasiertes Unterwasser-Jump-and-Run (Arbeitstitel). TypeScript, Vite, Phaser 3.

```bash
npm install
npm run dev        # Entwicklungsserver
npm run lint && npm run typecheck && npm test && npm run build
```

Steuerung (Meilenstein 1): Pfeile/WASD oder Gamepad-Stick schwimmen. Touch folgt.

- Architektur: siehe `docs/ARCHITEKTUR.md` (folgt)
- Branches: `develop` (Staging), `main` (Produktion), Aenderungen per Pull Request.
- Secrets nur in GitHub/Cloudflare, nie im Code. Vorlage: `.env.example`.
- Quellen fremder Assets: `docs/CREDITS.md`
