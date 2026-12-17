# Planejador gacha

Planejador de contas de **Zenless Zone Zero**, **Wuthering Waves** e **Silver Palace**: elenco, times recomendados (agora e futuro), tier list de times, builds, kits, planejador de ascensão com custo de materiais e scanner de inventário.

- Site estático (sem build): `index.html`, `boot.js`, `app.js`, `style.css`. Instalável como app (PWA).
- Dados em `data/`:
  - `curated/` — guia, pulls, builds e times escritos à mão.
  - `auto/` — gerados por `scripts/update.mjs` (nanoka.cc, Prydwen, SP Everness).
- A Action **Atualizar dados** roda todo dia e faz commit só quando algo muda; a Vercel publica sozinha.
- A Action **Release do SP Scanner** gera o `.exe` do scanner quando uma tag `scanner-v*` é criada.

Rodar local: `python3 -m http.server` na raiz. Atualizar dados manualmente: `npm i && npm run update`.
