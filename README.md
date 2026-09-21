# Perfect Grazer

Two complete game clients live side by side. Pick whichever matches your needs.

| Folder | Stack | When to use |
|--------|--------|-------------|
| [`phaser/`](./phaser/) | Phaser 3 + React + Vite + Tone.js | Original web build — full feature reference |
| [`godot/`](./godot/) | Godot 4.6 | High-performance rewrite — check [`godot/PARITY_TODO.md`](./godot/PARITY_TODO.md) for port status |

## Phaser (web)

```bash
cd phaser
npm install
npm run dev
```

See [`phaser/README.md`](./phaser/README.md).

## Godot

```bash
godot --path godot
# or open godot/project.godot in the Godot 4.6 editor
```

Smoke / captures:

```bash
godot --headless --path godot -s res://scripts/tools/smoke_test.gd
```

See [`godot/README.md`](./godot/README.md).

## Choosing a build

- Prefer **phaser/** if you need the shipping web experience today.
- Prefer **godot/** once parity for the features you care about is checked off in `godot/PARITY_TODO.md`.
