# Perfect Grazer — Godot 4 Rewrite

Native Godot 4.6 port of the Phaser + React *Perfect Grazer* bullet-hell.
Original web project remains at the repo root; this folder is the new engine target.

## Why Godot (performance)

| Phaser (old) | Godot (new) |
|---|---|
| Up to 2000 Arcade bodies + sprites | Up to **4000** bullets, **zero** Node/body per bullet |
| Per-bullet `preUpdate` + physics | Structure-of-arrays + one tight loop |
| Many draw calls / objects | **1** `MultiMeshInstance2D` draw call |
| React HUD bridge overhead | Direct `GameState` signals |

## Run

1. Open Godot **4.6+**
2. Import `godot/project.godot`
3. Press Play (F5)

Or from CLI:

```bat
"C:\Users\rockr\Downloads\Godot_v4.6.1-stable_win64.exe\Godot_v4.6.1-stable_win64_console.exe" --path "C:\Users\rockr\Desktop\Perfect Grazer\godot"
```

## Controls

- **WASD / Arrows** — move
- **Esc** — pause
- Graze bullets with the outer radius to build **HEAT** and score

## Port status

### Done (MVP playable)

- [x] Multimesh bullet pool (NORMAL / HOMING / WAVE / CURVE / BOUNCE)
- [x] Player + graze / hit collision
- [x] Heat + score multipliers + overload visuals
- [x] Patterns: Basic Spread, Rain, Chaotic Rain, Spiral, Ring, Homing, Bounce
- [x] Procedural event scheduler (stand-in for audio analysis)
- [x] Main menu, HUD, pause, game over
- [x] Language switch (en / zh / ja)
- [x] Save settings JSON

### Next (parity with web)

- [ ] Tone.js-style music analysis → real KICK/HAT/PAD events
- [ ] Remaining patterns (Mandala, Lotus, Galaxy, Laser, Sweep, …)
- [ ] Star Map upgrades + `StatsHelper`
- [ ] Level editor
- [ ] Plasma / Flash / Freeze skills
- [ ] Achievement system
- [ ] Full locale tables

## Architecture

```
godot/
  scenes/           main_menu.tscn, game.tscn
  scripts/
    autoload/       GameState, SaveManager, LanguageManager
    bullets/        BulletPool (SoA + MultiMesh)
    entities/       Player, Starfield
    managers/       HeatManager, DifficultyManager
    patterns/       Pattern scripts
    game/           game_root.gd
    ui/             menus + HUD
```
