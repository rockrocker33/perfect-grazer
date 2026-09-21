# Perfect Grazer — Phaser (web)

Original **Phaser 3 + React + Vite + Tone.js** client.

## Run

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
npm run preview
```

## Layout

- `src/` — React UI + Phaser game code
- `public/music/` — track assets + manifest
- `music/` — source tracks used by import tooling
- `scripts/` — one-off Node helpers (star-map, manifest)

## Sibling port

The Godot 4.6 rewrite lives in [`../godot/`](../godot/). Compare feature coverage in [`../godot/PARITY_TODO.md`](../godot/PARITY_TODO.md).
