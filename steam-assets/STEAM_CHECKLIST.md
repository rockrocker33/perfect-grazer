# PERFECT GRAZER — Steamworks Publishing Checklist & Trailer Guide

## 1. Ready-to-Upload Assets in `steam-assets/`

| Steamworks Slot | Exact Dimensions | Generated File |
|---|---|---|
| **Header Capsule** | `920 × 430` px | `steam-assets/store/header_capsule_920x430.png` |
| **Small Capsule** | `462 × 174` px | `steam-assets/store/small_capsule_462x174.png` |
| **Main Capsule** | `1232 × 706` px | `steam-assets/store/main_capsule_1232x706.png` |
| **Vertical Capsule** | `748 × 896` px | `steam-assets/store/vertical_capsule_748x896.png` |
| **Library Capsule** | `600 × 900` px | `steam-assets/library/library_capsule_600x900.png` |
| **Library Header** | `920 × 430` px | `steam-assets/library/library_header_920x430.png` |
| **Library Hero (Text-Free)** | `3840 × 1240` px | `steam-assets/library/library_hero_3840x1240.png` |
| **Library Logo (Transparent PNG)** | `1280 × 720` px | `steam-assets/library/library_logo_1280x720.png` |
| **Client Icon (Windows `.ico`)** | Multi-res up to `256 × 256` | `steam-assets/icons/app_icon.ico` |
| **App Icon PNG** | `256 × 256` px | `steam-assets/icons/app_icon_256x256.png` |
| **Community Icon** | `184 × 184` px | `steam-assets/icons/community_icon_184x184.jpg` |
| **20 Achievements (Unlocked)** | `256 × 256` px × 20 | `steam-assets/achievements/unlocked/ACH_*.png` |
| **20 Achievements (Locked Grayscale)** | `256 × 256` px × 20 | `steam-assets/achievements/locked/ACH_*_locked.png` |

---

## 2. Five Screenshots to Capture (`1920 × 1080`, 16:9 PNG)

Run the game fullscreen (`1920×1080`) and press `F12` or `Win + Shift + S` to capture:
1. **Core Loop**: Mid-stage combat with colorful glyph bullets, Cyber-Touhou hitbox/graze ring glowing, and mascot snapping fingers on the right.
2. **Geometric Danmaku**: Stage 8–15 choreographed lotus/mandala/spiral formation with Time Thunder lightning striking the Boss vinyl.
3. **1000% Overload Buster**: Firing the massive Mega Laser while mascot shoots the golden beam pose on the right!
4. **Neural StarMap**: Compact tree zoomed cleanly with the floating readable node popover open and the spotlight mascot on the right.
5. **Active Skill Action**: Triggering **FREEZE** (icy screen + frozen mascot) or **PLASMA** (golden orb conversion burst).

---

## 3. 45-Second Gameplay Trailer Storyboard (OBS `1920×1080 @ 60fps`)

Pick one high-energy 130–145 BPM track from `public/music/` and cut on the beat:
- **0:00 – 0:03** — Retro CRT white-line power-on flash straight into combat (NO long studio logo!).
- **0:03 – 0:12** — Tight bullet grazing with sparks & Heat bar climbing (`100% → 500%`), caption: *"NO FIRE BUTTON. GRAZE TO ATTACK."*
- **0:12 – 0:20** — Quick rapid cuts clicking yellow StarMap nodes (Flash / Plasma / Freeze / Meteors), caption: *"128-NODE NEURAL STARMAP."*
- **0:20 – 0:32** — Beat-synced montage: Flash Combo chains launching Counter Meteors → Freeze + Ice & Fire lasers → Plasma converting bullets into Gold Orbs & Gems!
- **0:32 – 0:40** — Heat hits `1000% OVERLOAD` → **OVERLOAD BUSTER** time-stop + Mega Laser obliterating the Boss vinyl!
- **0:40 – 0:45** — Cut to `PERFECT GRAZER` Key Art + Logo + **"WISHLIST NOW ON STEAM"**.

---

## 4. Packaging & Steamworks Build Steps

1. Register your Steamworks AppID (`$100` Steam Direct fee) and replace `480` in `electron/steam_appid.txt` (if using `steamworks.js`) or `electron-builder` config.
2. Copy `steam-assets/icons/app_icon.ico` into your Electron build resources (`build/icon.ico`).
3. Run production Electron packaging (`npm run dist` once configured) to verify offline launch, fullscreen toggle, and gamepad detection.
4. Upload the 20 achievements (`ACH_FIRST_DEATH` … `ACH_STAGE_20_CLEAR`) in **Steamworks → Stats & Achievements** using the exact IDs in `src/game/managers/AchievementManager.ts` and the 40 generated `256×256` icons in `steam-assets/achievements/`.
5. Paste the 4-language descriptions from `steam-assets/STEAM_STORE_COPY.md` and upload all capsules + 5 screenshots to submit your **Coming Soon** store page for Valve review (~3–5 business days).
