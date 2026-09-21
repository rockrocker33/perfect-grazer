# Perfect Grazer — Godot 4 Rewrite

High-performance Godot **4.6** port of the Phaser + React *Perfect Grazer*.

## Run

Open `godot/project.godot` in Godot 4.6+, or from the **repo root**:

```bash
godot --path godot
```

The original Phaser web client lives in [`../phaser/`](../phaser/).

## What's new vs Phaser

| Phaser | Godot |
|---|---|
| ~2000 Arcade bodies | **4000** bullets, **zero** Node/Area2D per bullet |
| Per-bullet update | SoA arrays + one tight loop |
| Many draw calls | Single `MultiMeshInstance2D` |
| Tone.js analyser | `AudioEffectSpectrumAnalyzer` on Music bus |

## Features in this build

- Multimesh bullet pool (NORMAL / HOMING / WAVE / CURVE / BOUNCE)
- Warning → beam **laser pool** (lock-on + fan), spectrum-gated like Phaser
- Spectrum-driven events: KICK / HAT / PAD / VOCAL / FALLBACK / BEAT
- 14 patterns including corner SWEEP / CROSS_SWEEP (Phaser PAD routing)
- Heat / graze / overload scoring with star-map stats (`StatsHelper`)
- Skills: Plasma (J), Flash (K), Freeze (L) — unlocked/tuned via star map
- Plasma duration (Lingering Field) + Energy Recovery after Overload Buster
- Boss target + HP bar; plasma orbs / graze sparks strike the boss
- Plasma energy convert (Gold/Gem orbs) gated by star-map transfer nodes
- Graze counter-attack sparks (score on boss hit; freeze tints + 2× score)
- Flash counter meteors + Beat Flash combo (cost window, bullet convert)
- Ice & Fire graze sparks (ice eject / fire bezier) with freeze heat/score bonuses
- Survival bolts to boss (cyan orb / Time Thunder / Thunderstorm)
- Overload Buster (I): at 1000+ heat, suck-in absorb particles then mega laser (width/particles scale with absorbed count)
- Ship visual scale shrinks with Hitbox Cut (`size_reduction`) star-map levels
- Sniper salvos (edge warning → cyan aim shots; BPM-scaled count/interval)
- Silence punishment: after 12s without audio events, spam weak red homing
- Manual Gear ([ ] / mouse wheel): star-map unlocks gears 1–5; scales move + starfield speed
- Spawn rate cap by survival time (8→20→40→80 + endless ramp) matching Phaser difficulty stages
- Spectrum EQ bars (bottom-right) + boss hit spark shower on damage
- Flash Combo banner + Plasma/Flash cast VFX (ring/bolts, dash beam, chain star)
- Settlement panel: survival stars, score splits, cascading data gains, phased reveal, Next Track
- Achievement toast: `ACH_FIRST_DEATH` (Bon voyage!) + settings achievements list
- Intro / first-graze tutorial overlays (pause until J / Space / Enter)
- SYSTEM READY start overlay (target score + press any key)
- Combat HUD: survival timer, segmented heat gauge, gear bars, skill CD icons
- Boss widget: vinyl core, clear-score progress bar, floating +score, shatter on clear
- Player heat arc: screen-aligned 135°–225° gauge (cyan→yellow→orange→magenta)
- Flash combo window cue: pale-yellow shrink ring (last 0.25s invuln) → pulsing yellow orb
- Pause menu: Resume / Restart / Exit with confirm dialogs (Phaser PauseMenu)
- Heat-stage screen border: cyan→green→yellow→orange→magenta + BPM pulse
- Graze burst VFX: white-hot core flash + gold/orange particle shower
- Star-map tutorials: research intro + data extractor init; settlement guide + Upgrade CTA
- Flash Safety: early INVULN→COMBO handoff (+0.1s/level) with overlapping invulnerability
- Star-map system unlock tutorials: Grazer / Heat / Plasma / Transfer / Flash / Freeze / Gear / Overload
- Grazer star-map gate: graze combat + radius require the Grazer node (free; default unlocked)
- Per-track LevelConfig: clear score, pattern schedule, rate stages, endless ramp, star thresholds
- Star-map visual graph: prerequisite edges, branch-colored icons, pan/zoom camera
- Music select carousel with file import + WAV auto-BPM
- Settings: fullscreen toggle + controls reference (keyboard/gamepad)
- Gamepad InputMap auto-bind (stick/D-pad move, face buttons skills, L1/R1 gear)
- Overload Buster suck-in particles + mega-laser juice (scales with absorbed count)
- Ship visual scale shrinks with Hitbox Cut (`size_reduction`) star-map levels
- Focus-loss auto-pause; main-menu quit confirm dialog
- Matrix-rain starfield (neon green; grey while overloading)
- Richer procedural SFX (layered Tone.js-style clips) + settlement cascade ticks / phase cues
- Star-map upgrade confirm dialog for paid nodes (cancel / confirm + cost)
- Player death particle burst
- Overload Buster READY / FIRE banner + screen shake on death/buster
- Settings: language, volume sliders (master/BGM/SFX), achievements list, reset save
- Procedural combat/UI SFX on SFX bus (graze, skills, gear, death, menus)
- Pattern unlock schedule aligned with Phaser LevelConfig defaults
- Freeze stacking (L): multiplicative bullet slow + cyan overlay; free cast at 1000 heat with Overload
- Per-track high score / best survival / stars on music select (persisted)
- Level clear cinematic → settlement (run ends like Phaser)
- Music select, star-map upgrades (blue/yellow/red data), zh/en/ja

## Controls

WASD/Arrows move · Esc pause · J/K/L/I skills · [ ] or mouse wheel gear · Graze bullets for heat
