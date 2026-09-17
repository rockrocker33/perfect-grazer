# Godot ↔ Phaser parity tracker

Living checklist for the Godot 4.6 rewrite under `godot/`. Update when shipping a slice.

## Done

- [x] Core combat: Multimesh bullets, lasers, spectrum events, pattern library
- [x] Heat / graze / overload scoring + difficulty rate caps
- [x] Skills: Plasma (J), Flash (K), Freeze (L), Overload Buster (I)
- [x] Plasma transfer orbs, flash meteors, Beat Flash, Ice & Fire, survival bolts
- [x] Sniper salvos, silence punishment, manual gear
- [x] Combat HUD, boss widget, player heat arc, EQ bars
- [x] Flash combo cue, Flash Safety early COMBO handoff
- [x] Pause Resume/Restart/Exit + confirms
- [x] Heat-stage border + graze burst VFX, death burst, overload banner, shake
- [x] Settlement panel (basic), ACH_FIRST_DEATH, start overlay, tutorials
- [x] Star-map catalog (compact), paid upgrade confirm dialog
- [x] Star-map / settlement / system unlock tutorials
- [x] Settings: language, volume buses, achievements, reset save
- [x] Plasma duration (Lingering Field) + Energy Recovery after buster
- [x] Procedural combat/UI SFX (graze, plasma/flash/freeze, gear, death, menus)
- [x] Settlement cascade economy + phased reveal (TIME/SCORE/RESOURCE) + Next Track
- [x] CROSS_SWEEP / PAD routing (corner sweeps; SPIRAL moved to VOCAL)
- [x] Grazer unlock gate for graze system (star-map node + combat gate + unlock tutorial)
- [x] Per-track LevelConfig (clear score / pattern schedule / rate stages / star thresholds)
- [x] Star-map visual graph (edges, branch icons, pan/zoom) + flash_score catalog nodes
- [x] Music import, carousel UI, auto BPM (WAV + MP3/OGG via ffmpeg decode)
- [x] Controls UI, fullscreen toggle, gamepad binds
- [x] Overload suck-in particles + richer buster juice + ship visual scale
- [x] Focus-loss pause, main-menu quit confirm, matrix-rain starfield
- [x] Richer Tone.js-parity SFX timbres / settlement tick polish
- [x] Level editor + procedural audio forge (tools)
- [x] Menu hover SFX polish
- [x] Settlement ↔ star-map return (Upgrade → Back restores settlement)
- [x] Star-map node title/desc localization (en/zh/ja) for all catalog nodes
- [x] Heat unlock / capacity progression (`heat_unlock`, capacity → max heat)
- [x] Star-map idle hint i18n + music-select vinyl disc (Phaser grooves)
- [x] Music-select CLEAR!/FAILED status + localized high-score chrome
- [x] Music-select delete confirm modal (Phaser ConfirmationModal)
- [x] Music-select chrome: START MISSION / VINYL_SYSTEM / tip / MAX SURVIVAL
- [x] Combat HUD HEAT SYSTEM OFFLINE when heat locked (Phaser heatOffline)
- [x] Combat HUD SPEED GEAR label + clickable gear bars (Phaser speedGear)
- [x] Settlement PRESS ANY KEY TO SKIP hint (Phaser settlement.skip)
- [x] Settlement SCORE CONVERSION chrome + RETRY/ABORT / SPEND RESOURCES labels
- [x] Boss clear condense → delayed shatter + massive shatter SFX (Phaser boss:condense/shattered)
- [x] Boss shatter radial streaks + shockwave + clear white flash (Phaser clear cinematic)
- [x] Clear hyper-dash (face → wind-up → cyan dash) + time-glitch SFX before condense
- [x] Combat HUD SURVIVAL TIME + >>> SYSTEM OVERLOAD / MAXIMUM OVERDRIVE <<< (Phaser thresholds)
- [x] Settlement yellow NEW badges (score/time, phase-gated) matching Phaser newRecord
- [x] Settlement RESULT title + CLEAR/FAILED/ABORTED status badge (Phaser SettlementScreen)
- [x] Settlement RESULT italic gradient + CLEAR badge 36px cyan glow (Phaser SettlementScreen)
- [x] Star-map play-mode yellow focus ring + pulse glow (Phaser selectedNodeId)
- [x] Settings + Controls italic cyan→blue gradient titles (Phaser SettingsMenu / ControlsMenu)
- [x] Achievements + Pause italic yellow→orange gradient titles (Phaser AchievementsMenu / PauseMenu)
- [x] Music-select italic SELECT TRACK + 48px white track title (Phaser MusicSelectMenu)
- [x] Start overlay SYSTEM READY cyber-title magenta→white→cyan @ 72px (Phaser GameCanvas)
- [x] Overload BUSTER/FIRE italic gradient titles (Phaser GameHUD charge overlay)
- [x] Intro tutorial SYSTEM INITIALIZED italic cyan @ 36px (Phaser GameCanvas)
- [x] Star-map NEURAL NETWORK title cyan-400 @ 36px (Phaser StarMap text-4xl)
- [x] Music loading ANALYZING AUDIO @ 24px + wait 14px / LOAD 12px (Phaser GameCanvas)
- [x] Tutorial alert titles text-3xl @ 30px + NEW MECHANIC tag 12px (Phaser GameCanvas / StarMap)
- [x] Forge PROCEDURAL AUDIO FORGE italic cyan→magenta @ 36px (Phaser GenerateMusicMenu text-4xl)
- [x] Star-map DATA label text-lg @ 18px + resource counts text-xl @ 20px (Phaser StarMap)
- [x] Star-map catalog full Phaser JSON (123 nodes / 123 edges) + StatsHelper type/prefix summing
- [x] Pause Exit → settlement ABORTED (Phaser isManualExit + skip cascade)
- [x] Overload Buster pierce-laser clear (extend past boss + shrink width; skip hyper-dash)
- [x] Settlement SCORE BREAKDOWN categories (Survival / Graze / Weapons + % share)
- [x] Main-menu START MISSION / SYSTEM SETTINGS / TERMINATE + SYSTEM READY subtitle
- [x] Heat level-up SFX (`playHeatLevelUp` / FM C4) on each 100-pt heat segment
- [x] Main-menu broken-neon Z flicker + electric-spark SFX (Phaser `.broken-neon`)
- [x] Main-menu START MISSION opens Music Select (Phaser handleStartGame → VINYL)
- [x] Main-menu version footer (`VER 0.1.0 // ALPHA_BUILD // SYSTEM_ID: ROCKR` + nav hint)
- [x] Achievements menu yellow shell + UNLOCKED badge + CLOSE (Phaser AchievementsMenu)
- [x] Settings SYSTEM SETTINGS title + DISPLAY CONFIG / AUDIO CONFIG section chrome
- [x] Main-menu LEVEL DESIGN ↔ STAR MAP toggle slot (Phaser designMode + ◀ ▶)
- [x] Settings DISPLAY resolution grid + ENABLED/DISABLED + BACK/CONFIRM footer
- [x] Quit/pause cancel → STAY CONNECTED (Phaser menu.cancel EN)
- [x] ConfirmationModal chrome (danger shell + [A/D] SELECT [J] CONFIRM)
- [x] Skill CD conic cooldown clocks (Phaser SkillIcon conic-gradient + Xs)
- [x] SkillIcon tile chrome (black/60, white/10 border, glyph + ready cyan pulse)
- [x] HUD multiplier chips (yellow total / red Heat / purple Overload panels)
- [x] Boss clear-bar border chrome (yellow→orange→red + denser vinyl grooves)
- [x] Heat gauge skewed segments + gray border/gloss (Phaser GameHUD heat bar)
- [x] Heat header red/white glow + Ice & Fire on status row (Phaser right HUD)
- [x] Heat segment horizontal gradients + last-bar pulse (Phaser GameHUD fills)
- [x] EQ bars spacing 4px + dark track (Phaser MainScene renderEQBars)
- [x] FLASH COMBO banner italic #ffaa00 @ y≈240 + shell (Phaser beatComboText)
- [x] Forge chrome: [ RETURN ] / INITIATE GENERATION SEQUENCE / SYNTHESIZING / OUTPUT FORMAT
- [x] Forge cyan glow panel + gradient PROCEDURAL AUDIO FORGE title (Phaser GenerateMusicMenu)
- [x] Star-map DATA panel + CLOSE LINK + NEURAL NETWORK title (Phaser StarMap chrome)
- [x] Controls CONFIGURATION chrome (KEYBOARD/GAMEPAD columns + CLOSE)
- [x] Pause yellow shell + gradient PAUSED title (Phaser PauseMenu)
- [x] Achievement toast yellow left-border chrome (Phaser AchievementToast)
- [x] Music-select tip IMPORT MP3 copy (Phaser musicSelect.tip)
- [x] Level editor header/CTAs (LEVEL DESIGN // id + RESET/SAVE/EXPORT/EXIT)
- [x] Start overlay SYSTEM READY chrome (cyan frame + TARGET SCORE + press-any + scanlines)
- [x] Combat HUD SPEED GEAR panel shell (Phaser bg-black/40 + border-white/5)
- [x] Intro tutorial chrome (SYSTEM INITIALIZED + MOVEMENT/SCORING cards + WASD/PTS badges + ENGAGE)
- [x] Combat HUD skill icons panel shell (Phaser skill row chrome)
- [x] Graze tutorial yellow SYSTEM ALERT chrome (NEW MECHANIC + HEAT/SCORE accents)
- [x] Overload Buster banner chrome (stripes + SYSTEM READY bar + FIRE rings)
- [x] Music loading ANALYZING AUDIO overlay (Phaser GameCanvas musicLoading)
- [x] Combat HUD: hide legacy EventLabel + Hint (Phaser GameHUD has neither)
- [x] Star-map EDITING MODE chrome (PLAY/EDITING MODE + DESIGN MODE ACTIVE + SAVE)
- [x] Star-map EDITING MODE link/unlink + INSPECTOR
- [x] Star-map EDITING MODE node drag + MOVING HUD + export positions
- [x] Star-map EDITING MODE prereq badges (edge reqLevel 0..10)
- [x] Level editor pattern `-1` disable + START(s) / ON checkbox
- [x] Level editor ADD/DELETE difficulty stages
- [x] Level editor TRACKS sidebar + discard-unsaved confirm
- [x] MP3/OGG auto BPM on import (ffmpeg → analyzeBPM)
- [x] Level editor DEATH MODE chrome + SAVE dirty-gate + reset confirm
- [x] Level editor BULLET PATTERNS paired Basic|Advanced grid (Phaser PatternConfigPanel)
- [x] Star-map zoom chrome ([R]/[E] hints + −/+ buttons)
- [x] Level editor DIFFICULTY CURVE inline TIME/MAX/DELETE rows (Phaser DifficultyCurveEditor)
- [x] Level editor LEVEL SETTINGS panel + CLEAR SCORE helper (hide Stars UI)
- [x] Level editor header CTAs + scrollable body (Phaser LevelEditorScreen)
- [x] Level editor section chrome (header underlines + CLEAR SCORE: + body pad)
- [x] Star-map play-mode node hover tip (MAXED / Cost / Lv card)
- [x] Star-map unlock double-circle rings (Phaser getNodeIcon isUnlock)
- [x] Star-map design cursor dashed ring + MOVING tip on cursor (Phaser)
- [x] Star-map type modifier badges (clock/plus/up from node.type)
- [x] Star-map locked Lock glyph (play-mode unpurchased nodes)
- [x] Level editor pattern enable CheckBox (Phaser checkbox)
- [x] Star-map level progress dots (maxLevel > 1 play mode)
- [x] Star-map confirm yellow shell + currency glyphs (▲/■/⬢)
- [x] Star-map confirm CANCEL/CONFIRM focus + A/D select
- [x] Star-map unlocked/maxed cyan node chrome (play mode)
- [x] Star-map richer getNodeIcon glyphs (id/type map)
- [x] Settlement SCORE CONVERSION currency glyphs (▲/■/⬢)
- [x] Star-map EDIT NODE modal (design double-click green shell)
- [x] Star-map circular icon-only nodes (Phaser w-16 h-16 discs)
- [x] Settlement primary CTA chrome (NEXT cyan + UPGRADE purple + score scale)
- [x] Music-select START MISSION cyan pill CTA (rounded-full + ▶)
- [x] Settlement secondary RETRY/ABORT CTA chrome (gray border + muted abort)
- [x] Music-select corner BACK/IMPORT chips + DEFAULT_TRACK type badge
- [x] Main-menu accent menu-row chrome (cyan/fuchsia/gray/red + icons)
- [x] Settings ACHIEVEMENTS/CONTROLS/RESET action-row chrome (yellow/cyan/red)

## Todo — high impact

- [x] Star-map EDITING MODE chrome (PLAY/EDIT toggle, yellow shell, ENABLE/EXIT, SAVE JSON)
- [x] Star-map EDITING MODE link/unlink + INSPECTOR sidebar
- [x] Star-map EDITING MODE node drag (50px snap) + MOVING HUD + export xy
- [x] Star-map EDITING MODE prereq badges

## Todo — medium

- [x] Controls UI, fullscreen toggle, gamepad binds
- [x] Overload suck-in particles, richer buster juice
- [x] Ship visual scale tied to hitbox upgrades
- [x] Focus-loss pause, main-menu quit confirm
- [x] Matrix-rain starfield
- [x] Richer Tone.js-parity SFX timbres / settlement tick polish
- [x] Star-map node title/desc localization (en/zh/ja)
- [x] Heat unlock / capacity progression vs Phaser (`heat_unlock`, capacity nodes)
- [x] Star-map hint i18n + music-select vinyl visual
- [x] Music-select CLEAR!/FAILED + high-score chrome
- [x] Music-select delete confirm modal
- [x] Music-select chrome: START MISSION / VINYL_SYSTEM / tip / MAX SURVIVAL
- [x] Combat HUD HEAT SYSTEM OFFLINE when heat locked (Phaser heatOffline)
- [x] Level editor pattern enable/`-1` disable + START(s) label (Phaser PatternConfigPanel)
- [x] Level editor ADD/DELETE difficulty stages (+ ADD STAGE / DELETE)
- [x] Level editor tracks sidebar (Phaser TrackSelector left rail + discard confirm)
- [x] MP3/OGG auto BPM on import (ffmpeg decode → analyzeBPM; WAV unchanged)
- [x] Level editor DEATH MODE (ENDLESS RAMP) chrome + SAVE dirty-gate + reset confirm
- [x] Level editor BULLET PATTERNS paired rows (Phaser PatternConfigPanel)
- [x] Star-map zoom chrome ([R]/[E] + −/+)
- [x] Level editor DIFFICULTY CURVE inline rows (TIME / MAX BULLETS / ACTION + ADD STAGE)
- [x] Level editor LEVEL SETTINGS (CLEAR SCORE helper + hide Stars thresholds UI)
- [x] Level editor header CTAs (RESET/SAVE/EXPORT/EXIT) + scrollable body
- [x] Level editor section chrome (underlines + CLEAR SCORE: + padded body)
- [x] Star-map node hover tip (Phaser MAXED / Cost / Lv card)
- [x] Star-map unlock double-circle rings (system unlock nodes)
- [x] Star-map design cursor (dashed ring + cursor-attached MOVING/POS tip)
- [x] Star-map type modifier badges (Phaser getNodeIcon clock/plus/chevrons-up)
- [x] Star-map locked Lock glyph (Phaser getNodeIcon !unlocked)
- [x] Level editor pattern CheckBox (Phaser PatternConfigPanel checkbox)
- [x] Star-map level progress dots (Phaser yellow/gray dots under multi-level nodes)
- [x] Star-map confirm yellow shell + currency glyphs (Phaser confirmNode / Triangle·Square·Pentagon)
- [x] Star-map confirm CANCEL/CONFIRM focus chrome + A/D·J (Phaser modalSelection)
- [x] Star-map unlocked/maxed cyan node chrome (Phaser cyan-400 borders + pulse)
- [x] Star-map richer getNodeIcon glyphs (Phaser id/type → ❄/✦/^^^/▣/…)
- [x] Settlement SCORE CONVERSION currency glyphs (Phaser Triangle/Square/Pentagon rows)
- [x] Star-map EDIT NODE modal (Phaser design double-click cost/currency editor)
- [x] Star-map circular icon-only nodes (Phaser w-16 h-16 rounded-full discs)
- [x] Settlement primary CTA chrome (Phaser NEXT cyan card + UPGRADE purple→indigo + score text-7xl scale)
- [x] Music-select START MISSION cyan pill CTA (Phaser bg-cyan-600 rounded-full + Play)
- [x] Settlement secondary RETRY/ABORT CTA chrome (Phaser gray bordered retry + muted abort + divider)
- [x] Music-select corner BACK/IMPORT chips + type badge (Phaser red/green corners + cyan DEFAULT_TRACK)
- [x] Main-menu accent menu-row chrome (Phaser cyan/fuchsia/gray/red borders + trailing icons)
- [x] Settings ACHIEVEMENTS/CONTROLS/RESET action-row chrome (Phaser yellow/cyan/red bordered rows)

## Todo — low / tools

- [x] Level editor (clear score / schedule / stages / endless ramp)
- [x] Procedural generate-music menu (WAV forge → Vinyl import)
- [x] Menu hover SFX polish everywhere
- [x] Settlement ↔ star-map return
- [x] Music-select vinyl disc visual (Phaser MusicSelectMenu)
- [x] Music-select CLEAR!/FAILED status badge
- [x] Music-select delete confirm modal
- [x] Music-select chrome: START MISSION / VINYL_SYSTEM / tip / MAX SURVIVAL
- [x] Combat HUD HEAT SYSTEM OFFLINE when heat locked (Phaser heatOffline)

## Verify

```bash
godot --headless --path godot -s res://scripts/tools/smoke_test.gd
```
