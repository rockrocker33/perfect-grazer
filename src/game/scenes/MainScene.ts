import Phaser from 'phaser';
// import * as Tone from 'tone'; // Refactored to MusicManager
import Player from '../entities/Player';
import BulletManager from '../managers/BulletManager';
import HeatManager, { useGameStore, type ScoreType } from '../managers/HeatManager';
import LaserManager from '../managers/LaserManager'; // Added
import { StatsHelper } from '../data/StatsHelper';
import { useGameSaveStore } from '../managers/GameSaveStore';
import Bullet from '../entities/Bullet';
import { musicManager } from '../audio/MusicManager';
import { DifficultyManager } from '../managers/DifficultyManager';
import { ALL_GEOMETRIC_PATTERNS } from '../patterns/GeometricChoreographyPattern';
import GoldOrb from '../entities/GoldOrb';
import GemOrb from '../entities/GemOrb'; // Import GemOrb
import { useLevelConfigStore } from '../managers/LevelConfigStore';
import { getStageDurationSec, getTokkun99LevelConfig } from '../data/BuiltInLevels';
import { gamepadManager, GAMEPAD_BUTTON } from '../managers/GamepadManager';

export default class MainScene extends Phaser.Scene {
    private player!: Player;
    private bulletManager!: BulletManager;
    private laserManager!: LaserManager; // Added
    private heatManager!: HeatManager;
    private difficultyManager!: DifficultyManager;

    // Pattern State
    private nextSniperTime = 0;
    private triggeredChoreographyIndices = new Set<number>();
    private nextEndlessChoreoSec = 490;
    private endlessChoreoCounter = 0;
    private sceneStartTime = -1; // Safety Delay Tracker
    private isSafetyActive: boolean = true;
    private isLevelClearing: boolean = false; // Prevents interactions during clear animation
    // Music Check Flags for initial safety delay
    private deathTime = 0; // Track when player died

    // Per-run Achievement Counters
    private runGrazeCount = 0;
    private runGearShiftCount = 0;
    private runHeat500Unlocked = false;
    private runOverloadUnlocked = false;

    // Performance Limits
    private lastGrazeSfxTime = 0;
    private lastGrazeVfxTime = 0;
    private lastSurvivalScoreTime = 0;
    private lastAudioEventTime = 0;
    private lastPunishmentTime = 0;
    private lastDebugLogTime = 0; // For Difficulty logging

    // Difficulty State
    private lastSpawnSec = 0;
    private spawnCountThisSec = 0;

    // VFX
    private grazeParticles!: Phaser.GameObjects.Particles.ParticleEmitter;
    private grazeCore!: Phaser.GameObjects.Particles.ParticleEmitter;
    private plasmaGraphics!: Phaser.GameObjects.Graphics;
    private flashGraphics!: Phaser.GameObjects.Graphics;
    private thunderGraphics!: Phaser.GameObjects.Graphics;
    private activeThunderBolts: Array<{
        points: number[];
        glowColor: number;
        glowWidth: number;
        glowAlpha: number;
        coreWidth: number;
        impactX: number;
        impactY: number;
        age: number;
        duration: number;
    }> = [];
    private overloadOverlay!: Phaser.GameObjects.Graphics; // Fix Lint Error
    private borderGraphics!: Phaser.GameObjects.Graphics; // NEW
    private borderIntensity = 0; // NEW

    // Background VFX
    private bgGridGraphics!: Phaser.GameObjects.Graphics;

    // Starfield Data
    private stars: { x: number; y: number; z: number; baseSpeed: number }[] = [];

    // EQ Bars Info

    // private pulseTimer = 0; // Removed unused

    // BEAT FLASH State
    private beatFlashCombo = 0; // Combo Counter
    private beatComboContainer!: Phaser.GameObjects.Container;
    private beatComboBg!: Phaser.GameObjects.Graphics;
    private beatComboKicker!: Phaser.GameObjects.Text;
    private beatComboText!: Phaser.GameObjects.Text; // Hero combo count (x3)
    private beatComboMultText!: Phaser.GameObjects.Text; // Multiplier pill (×1.21)
    private beatComboTween: Phaser.Tweens.Tween | null = null;

    // Flash Phase Logic
    private flashPhase: 'NONE' | 'INVULNERABLE' | 'COMBO_WINDOW' = 'NONE';
    private flashPhaseTimer = 0;
    private activeFlashBlinkTween: Phaser.Tweens.Tween | null = null;
    private flashInvulnOverlap = 0; // Tracks extended invulnerability from Safety Skill

    private goldOrbs!: Phaser.Physics.Arcade.Group;
    private gemOrbs!: Phaser.Physics.Arcade.Group; // Gem Entity

    // Boss Target System
    public BOSS_TARGET_X: number = 0; // Set in create
    public BOSS_TARGET_Y: number = 100; // Lower edge of Boss Widget so sparks are not hidden
    private hitSparks!: Phaser.GameObjects.Particles.ParticleEmitter;
    private meteorTrailEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
    private survivalTrailEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
    private fireTrailEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
    private activeTransientVfx: Set<Phaser.GameObjects.GameObject> = new Set();

    // Cached Skill Keys (initialized once in create() instead of addKey() every frame)
    private keyPlasma?: Phaser.Input.Keyboard.Key;
    private keyFlash?: Phaser.Input.Keyboard.Key;
    private keyFlashAlt?: Phaser.Input.Keyboard.Key;
    private keyFreeze?: Phaser.Input.Keyboard.Key;
    private keyDischarge?: Phaser.Input.Keyboard.Key;
    private keyCheat?: Phaser.Input.Keyboard.Key;
    private keyHitboxToggle?: Phaser.Input.Keyboard.Key;

    // Anti-Camp System (Option A: Escalating Lock-On Sniper Laser + Option B: Edge Penalty)
    private antiCampLaserGraphics!: Phaser.GameObjects.Graphics;
    private edgeCampTimeMs = 0;
    private edgePenaltyActive = false;
    private edgeNextLaserAtMs = 2500;
    private edgeEscalationLevel = 0;
    private activeAntiCampLasers: Array<{
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        targetX: number;
        targetY: number;
        phase: 'WARNING' | 'FIRING' | 'FADING';
        elapsedMs: number;
        grazed: boolean;
    }> = [];

    // Keyboard+Mouse Chord & Input Grace State
    private pendingMouseSkill: 'plasma' | 'freeze' | null = null;
    private pendingMouseSkillTimer: number | null = null;
    private mouseInputLockUntil = 0;

    // PLASMA State
    public lastPlasmaTime = 0;
    public PLASMA_COOLDOWN = 3000;
    private isPlasmaActive = false;
    private isFlashActive = false;
    private isInvulnerable = false;
    private plasmaStartTime = 0;
    private plasmaX = 0;
    private plasmaY = 0;

    // MANUAL PAUSE OVERRIDE (For Tutorials)
    private isPausedOverride = false;
    // TIME TRACKING (Robust)
    private _accPausedTime = 0;
    private _lastPauseStart = -1;

    // FREEZE State
    public isFreezeActive = false; // Deprecated, use stack>0 check but keep for compatibility if needed
    public freezeStack = 0; // New Counter
    public lastFreezeTime = 0;
    private freezeOverlay!: Phaser.GameObjects.Graphics;

    // GEAR & EFFECTS
    public currentGear = 2; // 1-5
    private readonly GEAR_SPEED_MULTIPLIERS = [0.6, 0.8, 1.0, 1.25, 1.5];
    public levelClearBgSpeedMult = 1.0;

    // Overload Visuals
    private overloadChargeEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;


    // Discharge Ultimate Skill
    private isDischargeActive = false;
    private dischargeParticlesEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
    /** Switch to 'CLASSIC_BACKUP' to restore the original 3-layer Overload Laser visual */
    private overloadLaserStyle: 'ENHANCED_RED_GOLD' | 'CLASSIC_BACKUP' = 'ENHANCED_RED_GOLD';

    // Unified Monotonic Active-Gameplay Clock (ms)
    // Incremented strictly in active gameplay frames so pauses, tutorials,
    // Freeze timeScale, and scene restarts can never skew timers or trigger false bursts.
    private gameplayElapsedMs = 0;
    private challengeDurationMs = 60000;
    private lastChallengeUiSyncMs = -1000;
    private _gameStartTime = -1;
    // Start Buffer State
    public isWaitingForStart = true;
    private _audioListener: ((type: string, intensity: number) => void) | null = null;

    public getPlayer() {
        return this.player;
    }

    private getActiveLevelConfig(trackId: string) {
        const mode = useGameStore.getState().gameMode;
        if (mode === 'TOKKUN99') {
            return getTokkun99LevelConfig(trackId) || useLevelConfigStore.getState().getConfig(trackId);
        }
        return useLevelConfigStore.getState().getConfig(trackId);
    }

    private getModeSavedBucket(mode: 'NORMAL' | 'CHALLENGE' | 'TOKKUN99') {
        const state = useGameSaveStore.getState();
        if (mode === 'CHALLENGE') return state.challengeScores || {};
        if (mode === 'TOKKUN99') return state.tokkun99Scores || {};
        return state.scores || {};
    }

    constructor() {
        super('MainScene');
        this.isWaitingForStart = true;
    }

    public pauseGame() {
        // Ignore if game over or already explicitly paused by US
        // Remove strict check on this.scene.isPaused() because Phaser might auto-pause on blur before we get here.
        if (!this.player || !this.player.active || this.isPausedOverride) return;

        console.log("Game Paused (Auto/Manual)");

        this.physics.world.pause();
        this.time.paused = true;
        this.scene.pause();

        this.isPausedOverride = true;
        this._lastPauseStart = this.time.now;

        musicManager.pause();
        window.dispatchEvent(new CustomEvent('game:pause'));
    }

    create() {
        try {
            // GUARANTEE UNPAUSE ON CREATE
            // If the scene to restart was paused previously, Phaser sometimes retains those flags on the physics/time systems.
            this.time.paused = false;
            if (this.physics && this.physics.world) {
                this.physics.world.isPaused = false;
                this.physics.world.resume();
            }
            if (this.scene.isPaused()) {
                this.scene.resume();
            }
            this.isPausedOverride = false;
            this._lastPauseStart = -1;

            // Reset state for restart
            this.isWaitingForStart = true;
            this.isLevelClearing = false; // Reset level clearing state
            this.levelClearBgSpeedMult = 1.0; // Reset background warp speed
            this.cameras.main.setZoom(1); // Ensure camera zoom resets cleanly after any clear punch

            // Initialize Systems Early
            this.laserManager = new LaserManager(this);

            // Reset Static State (respecting Tokkun 999 2/3 base bullet speed)
            Bullet.SpeedMultiplier = StatsHelper.getBaseBulletSpeedMultiplier();
            // Reset Instance State (Fix Restart Bug)
            this.isFreezeActive = false;
            this.isInvulnerable = false;
            this.isSafetyActive = false;
            this.isDischargeActive = false;

            const { width, height } = this.scale;
            Bullet.updateBounds(width, height); // Cache screen bounds for bullet OOB checks

            // Infinity Grid & EQ Background
            this.bgGridGraphics = this.add.graphics().setDepth(0);
            this.bgGridGraphics.setAlpha(0.6);

            // Initialize Stars
            this.stars = [];
            for (let i = 0; i < 200; i++) {
                this.stars.push({
                    x: Phaser.Math.Between(0, width),
                    y: Phaser.Math.Between(0, height),
                    z: Phaser.Math.FloatBetween(0.1, 1.0), // Depth (1 = close, 0.1 = far)
                    baseSpeed: Phaser.Math.FloatBetween(50, 200)
                });
            }


            // Init Graphics
            this.plasmaGraphics = this.add.graphics().setDepth(10);
            this.flashGraphics = this.add.graphics().setDepth(20);
            this.thunderGraphics = this.add.graphics().setDepth(85);
            this.activeThunderBolts = [];
            this.antiCampLaserGraphics = this.add.graphics().setDepth(115);
            this.activeAntiCampLasers = [];
            this.edgeCampTimeMs = 0;
            this.edgePenaltyActive = false;
            this.edgeNextLaserAtMs = 2500;
            this.edgeEscalationLevel = 0;
            useGameStore.getState().setEdgePenalty(false);
            this.borderGraphics = this.add.graphics().setDepth(100); // Top Layer Border
            this.freezeOverlay = this.add.graphics().setDepth(5); // Filter layer
            this.freezeOverlay.setScrollFactor(0);

            // Listen for internal Level Clear Event
            window.addEventListener('game:level-clear-start', this.handleLevelClear);
            window.addEventListener('game:endless-clear', this.handleEndlessClear);

            // Init Boss Coordinates (Width depends on screen)
            // Can't assign readonly in create, so cast it or use internal var
            // Wait, readonly can only be set in constructor. We'll make them normal public properties.
            (this as any).BOSS_TARGET_X = width / 2;
            (this as any).BOSS_TARGET_Y = 100; // Reset target on restart

            this.overloadOverlay = this.add.graphics().setDepth(25); // Above game, below UI
            this.overloadOverlay.fillStyle(0xff0000, 0.2); // Red, 20% opacity
            this.overloadOverlay.fillRect(0, 0, width, height);
            this.overloadOverlay.setAlpha(0); // Start hidden

            if (!this.textures.exists('black_circle')) {
                const g = this.add.graphics();
                // We want a solid black circle: fillStyle(0x000000, 1), transparent background
                g.fillStyle(0x000000, 1);
                g.fillCircle(16, 16, 16);
                g.generateTexture('black_circle', 32, 32);
                g.destroy();
            }

            this.overloadChargeEmitter = this.add.particles(0, 0, 'black_circle', {
                moveToX: 0,      // Pull particles perfectly to center
                moveToY: 0,
                scale: { start: 0.5, end: 0.0 }, // Particles shrink as they get closer
                alpha: { start: 0, end: 0.8 },
                lifespan: 600,
                frequency: 20,
                blendMode: 'NORMAL',
                emitZone: {
                    type: 'random',
                    source: {
                        getRandomPoint: (vec: any) => {
                            const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
                            const r = Phaser.Math.Between(150, 200); // Random distance from 150 to 200
                            vec.x = Math.cos(angle) * r;
                            vec.y = Math.sin(angle) * r;
                        }
                    }
                },
                emitting: false
            }).setDepth(90);
            this.overloadChargeEmitter.stop();

            // Cache skill keys once (avoids per-frame addKey calls and removes duplicate L-key binding)
            this.activeTransientVfx.clear();
            this.clearPendingMouseSkill();
            if (this.input.keyboard) {
                this.keyPlasma = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J);
                this.keyFlash = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K);
                this.keyFlashAlt = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
                this.keyFreeze = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L);
                this.keyDischarge = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I);
                this.keyCheat = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.T);
                this.keyHitboxToggle = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.H);
            }

            // IME-Safe Physical Key Fallback: when Chinese/Japanese IME is active, Windows emits keyCode=229 ('Process')
            // so Phaser's keyCode-based skill keys miss presses. Handle those strictly via e.code without double-firing.
            const onImeCombatKeyDown = (e: KeyboardEvent) => {
                if (e.repeat) return;
                if (e.keyCode !== 229 && e.key !== 'Process') return;
                if (this.isWaitingForStart || this.isLevelClearing || this.isPausedOverride || this.time.paused || !this.player?.active) return;
                if (e.code === 'KeyJ') this.triggerPlasma();
                else if (e.code === 'KeyK' || e.code === 'Space') this.triggerFlash();
                else if (e.code === 'KeyL') this.triggerFreeze();
                else if (e.code === 'KeyI') this.triggerDischarge();
                else if (e.code === 'BracketLeft') this.changeGear(-1);
                else if (e.code === 'BracketRight') this.changeGear(1);
                else if (e.code === 'KeyH') {
                    const save = useGameSaveStore.getState();
                    save.setSettings({ showHitbox: save.settings.showHitbox === false });
                    musicManager.playUIHover();
                }
            };
            window.addEventListener('keydown', onImeCombatKeyDown, true);
            this.events.once('shutdown', () => window.removeEventListener('keydown', onImeCombatKeyDown, true));
            this.events.once('destroy', () => window.removeEventListener('keydown', onImeCombatKeyDown, true));

            // Disable browser right-click context menu on Phaser canvas & wire Keyboard+Mouse skill clicks
            this.input.mouse?.disableContextMenu();
            this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
                if (this.isWaitingForStart || this.isLevelClearing || this.isPausedOverride || this.time.paused || !this.player?.active) return;
                if (performance.now() < this.mouseInputLockUntil) return;

                const isLeft = pointer.button === 0;
                const isRight = pointer.button === 2;
                if (!isLeft && !isRight) return;

                const busterReady = StatsHelper.isOverloadBusterUnlocked()
                    && (this.heatManager?.getHeat() ?? 0) >= 1000
                    && !this.isDischargeActive;

                const otherPhysicallyDown = (isLeft && pointer.rightButtonDown()) || (isRight && pointer.leftButtonDown());
                const otherPending = (isLeft && this.pendingMouseSkill === 'freeze') || (isRight && this.pendingMouseSkill === 'plasma');

                if (otherPhysicallyDown || otherPending) {
                    this.clearPendingMouseSkill();
                    if (busterReady) {
                        this.triggerDischarge();
                    } else {
                        if (isLeft) this.triggerPlasma();
                        else this.triggerFreeze();
                    }
                    return;
                }

                if (busterReady) {
                    // Brief 75ms chord buffer ONLY when 1000% Overload Buster is ready, so LMB+RMB feels effortless
                    this.clearPendingMouseSkill();
                    const skill: 'plasma' | 'freeze' = isLeft ? 'plasma' : 'freeze';
                    this.pendingMouseSkill = skill;
                    this.pendingMouseSkillTimer = window.setTimeout(() => {
                        const queued = this.pendingMouseSkill;
                        this.pendingMouseSkill = null;
                        this.pendingMouseSkillTimer = null;
                        if (this.isWaitingForStart || this.isLevelClearing || this.isPausedOverride || this.time.paused || !this.player?.active) return;
                        if (queued === 'plasma') this.triggerPlasma();
                        else if (queued === 'freeze') this.triggerFreeze();
                    }, 75);
                } else {
                    // 0ms immediate trigger whenever Buster is not ready
                    if (isLeft) this.triggerPlasma();
                    else this.triggerFreeze();
                }
            });

            this.sceneStartTime = this.time.now;
            this.gameplayElapsedMs = 0;
            this._gameStartTime = -1; // Wait for first active update
            this.lastAudioEventTime = 0;
            this.lastSurvivalScoreTime = 0;
            this.lastPunishmentTime = 0;
            this.lastDebugLogTime = -5000;
            this.deathTime = 0;
            this.runGrazeCount = 0;
            this.runGearShiftCount = 0;
            this.runHeat500Unlocked = false;
            this.runOverloadUnlocked = false;
            this.physics.resume();

            // RESET ACCUMULATORS
            this._accPausedTime = 0;
            this._lastPauseStart = -1;
            this.beatFlashCombo = 0;
            this.flashPhase = 'NONE';
            this.flashPhaseTimer = 0;
            this.flashInvulnOverlap = 0;
            if (this.activeFlashBlinkTween) {
                this.activeFlashBlinkTween.stop();
                this.activeFlashBlinkTween = null;
            }
            this.levelClearBgSpeedMult = 1.0;
            (this as any).megaLaserPierceProgress = undefined;

            const savedGear = useGameSaveStore.getState().lastSelectedGear ?? 2;
            const restoredGear = Phaser.Math.Clamp(savedGear, StatsHelper.getMinGear(), StatsHelper.getMaxGear());
            this.currentGear = restoredGear;
            if (restoredGear !== savedGear) {
                useGameSaveStore.getState().setLastSelectedGear(restoredGear);
            }

            // Reset Difficulty State
            this.lastSpawnSec = -1;
            this.spawnCountThisSec = 0;
            this.nextSniperTime = 2000; // Relative to gameplayElapsedMs
            this.triggeredChoreographyIndices.clear();
            this.nextEndlessChoreoSec = 490;
            this.endlessChoreoCounter = 0;
            this.difficultyManager?.reset();

            console.log(`MainScene CREATED. InitTime=${this.sceneStartTime}`);

            // Safety Start Logic: Strictly released after 1000ms of real active gameplay (in update)
            this.isSafetyActive = true;

            // CHECK FOR INTRO TUTORIAL
            // If intro not seen, pause immediately to wait for UI
            const introSeen = useGameSaveStore.getState().tutorials.introSeen;

            // ENSURE DEFAULT TRACK (If reset/first load) - Force "01. Neon Space" if nothing selected
            if (musicManager.getCurrentTrackId() === 'procedural') {
                console.log("Defaulting to Neon Space...");
                musicManager.setPendingTrack('01_ Neon Space_mp3', './music/01. Neon Space.mp3', 118);
            }

            // Challenge Mode plays each song once to completion without looping
            const currentGameMode = useGameStore.getState().gameMode;
            musicManager.setLoopPlayback(currentGameMode !== 'CHALLENGE');
            this.lastChallengeUiSyncMs = -1000;

            if (!introSeen) {
                console.log("Intro not seen, pausing for tutorial...");
                this.time.paused = true;
                this.physics.world.pause();
                this.scene.pause();

                // Track Pause Start (Unified Engine Clock)
                this.isPausedOverride = true;
                this._lastPauseStart = this.time.now;

                // Start Session (Load File) THEN Pause
                // We must call startSession so the buffer is loaded for resume() later
                musicManager.startSession();

                // Track ID/Visuals must be updated AFTER startSession resolves pending tracks
                const activeTrackId = musicManager.getCurrentTrackId();
                useGameStore.getState().setTrackId(activeTrackId);
                musicManager.setBeatOffset(this.getActiveLevelConfig(activeTrackId).beatOffset ?? 0);
                this.challengeDurationMs = getStageDurationSec(activeTrackId) * 1000;
                useGameStore.getState().setChallengeProgress(0, this.challengeDurationMs);

                musicManager.pause();
            } else {
                // Only start session if NOT showing intro (Intro causes pause anyway)
                // Or we can start it Standby?
                // Let's start Standby. Pause() just pauses transport.
                // startSession() loads and prepares.
                musicManager.startSession();

                // Track ID/Visuals must be updated AFTER startSession resolves pending tracks
                const activeTrackId = musicManager.getCurrentTrackId();
                useGameStore.getState().setTrackId(activeTrackId);
                musicManager.setBeatOffset(this.getActiveLevelConfig(activeTrackId).beatOffset ?? 0);
                this.challengeDurationMs = getStageDurationSec(activeTrackId) * 1000;
                useGameStore.getState().setChallengeProgress(0, this.challengeDurationMs);

                // FIX: Pause immediately for Pre-initialization mechanism
                musicManager.pause();
            }

            // Ensure Physics world bounds match
            this.physics.world.setBounds(0, 0, width, height);

            // Resizing Handler
            this.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
                const { width, height } = gameSize;
                this.physics.world.setBounds(0, 0, width, height);
                this.BOSS_TARGET_X = width / 2;
                Bullet.updateBounds(width, height); // Keep bullet bounds cache in sync
                console.log(`Game Resized to: ${width}x${height}`);
            });

            // Notify UI
            window.dispatchEvent(new CustomEvent('game:start'));

            // Resume Listener for Tutorial
            // PAUSE SYSTEM
            if (this.isWaitingForStart) {
                musicManager.pause();
                this._gameStartTime = -1;
                window.dispatchEvent(new CustomEvent('game:waiting-start'));
                // FULL STOP
                this.physics.world.pause();
                this.time.paused = true;
            }
            const shiftKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
            shiftKey.on('down', () => {
                this.pauseGame();
            });
            const tabKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);
            // Prevent default browser tab behavior (focus switching)
            this.input.keyboard!.removeCapture(Phaser.Input.Keyboard.KeyCodes.TAB); // Actually we WANT to capture it? Default Phaser captures it.
            // Wait, Phaser captures it by default.
            tabKey.on('down', () => {
                this.pauseGame();
            });

            // Resume Logic Helper
            const performResume = () => {
                console.log("Game Resumed");
                this.time.paused = false;
                this.physics.world.resume();
                this.scene.resume();


                // Calculate Pause Duration (Engine Clock)
                if (this._lastPauseStart >= 0) {
                    const duration = this.time.now - this._lastPauseStart;
                    this._accPausedTime += duration;
                    this._lastPauseStart = -1;
                    console.log(`[TimeSystem] Resumed. Skipped ${duration.toFixed(0)}ms of engine time. Total Skip: ${this._accPausedTime.toFixed(0)}ms`);
                }

                this.isPausedOverride = false;
                this.mouseInputLockUntil = performance.now() + 180;
                gamepadManager.lockCombatBriefly(240);
                // Only resume Music if we are NOT waiting for start buffer
                if (!this.isWaitingForStart) {
                    musicManager.resume();
                } else {
                    // If hidden behind buffer, ensure we play IF we have a track?
                    // No, buffer means "Wait for Key".
                    // So we do NOT resume music.
                    console.log("Game Resumed, but waiting for START Key. Music remains Standby.");
                }

                // Notify UI to close Pause Menu
                window.dispatchEvent(new CustomEvent('game:resume'));
            };

            // Resume Listener (From React UI)
            const uiResumeHandler = () => {
                if (this.scene.isPaused() || this.time.paused || this.isPausedOverride) {
                    performResume();
                }
            };
            window.addEventListener('game:trigger-resume', uiResumeHandler);

            // Tutorial Listener
            const tutorialResumeHandler = () => {
                console.log("Resuming Game from Tutorial...");
                performResume();
            };
            window.addEventListener('game:tutorial-close', tutorialResumeHandler);

            const tutorialOpenHandler = () => {
                if (!this.scene.isActive()) return; // Prevent running on inactive scene
                console.log("Pausing Game from Tutorial...");
                if (this.physics && this.physics.world) {
                    this.physics.world.pause();
                }
                this.time.paused = true;
                this.scene.pause();

                this.isPausedOverride = true;
                this._lastPauseStart = this.time.now;

                musicManager.pause();
            };
            window.addEventListener('game:tutorial-open', tutorialOpenHandler);

            // Register Cleanup
            const resetCanvasFilter = () => {
                if (this.game?.canvas) {
                    this.game.canvas.style.filter = '';
                }
            };
            this.events.on('shutdown', () => {
                resetCanvasFilter();
                window.removeEventListener('game:trigger-resume', uiResumeHandler);
                window.removeEventListener('game:tutorial-close', tutorialResumeHandler);
                window.removeEventListener('game:tutorial-open', tutorialOpenHandler);
                window.removeEventListener('game:level-clear-start', this.handleLevelClear);
                window.removeEventListener('game:endless-clear', this.handleEndlessClear);
            });

            this.events.on('destroy', () => {
                resetCanvasFilter();
                window.removeEventListener('game:trigger-resume', uiResumeHandler);
                window.removeEventListener('game:tutorial-close', tutorialResumeHandler);
                window.removeEventListener('game:tutorial-open', tutorialOpenHandler);
                window.removeEventListener('game:level-clear-start', this.handleLevelClear);
                window.removeEventListener('game:endless-clear', this.handleEndlessClear);
            });

            // RESTART HANDLER
            const restartHandler = () => {
                // Guard against ghost listeners on a destroyed Phaser SceneManager (prevents null queueOp error)
                if (!this.sys || !this.scene || !(this.scene as any).manager) return;
                console.log("MainScene: Restart Triggered");
                resetCanvasFilter();
                musicManager.stopOverloadLaserBeamSound(0.06);
                // Kill active tweens & timers cleanly before restart so destroyed Graphics never throw queueOp
                this.tweens?.killAll();
                this.time?.removeAllEvents();
                // Force unpause everything before restarting, otherwise physics stay frozen
                if (this.time) this.time.paused = false;
                if (this.physics && this.physics.world) this.physics.world.resume();
                this.scene.resume();
                this.scene.restart();
            };
            window.addEventListener('game:trigger-restart', restartHandler);

            // Handle Exit -> Settlement
            const onExit = () => {
                if (!this.sys || !this.scene || !(this.scene as any).manager) return;
                console.log("MainScene.init: EXIT DETECTED");
                this.scene.resume(); // Ensure it isn't locked in pause

                // Send game:over to UI to show Settlement
                const survivalTime = this.getSurvivalTime();
                const score = this.heatManager.getScore();
                const splitScores = this.heatManager.getSplitScores();

                const trackId = musicManager.getCurrentTrackId() || 'default';
                const mode = useGameStore.getState().gameMode;
                const configClearScore = this.getActiveLevelConfig(trackId)?.clearScore || 10000;
                const isCleared = mode === 'CHALLENGE'
                    ? this.gameplayElapsedMs >= this.challengeDurationMs
                    : (this.heatManager.getIsCleared() || score >= configClearScore);

                // Save Score into mode-specific bucket
                const savedScores = this.getModeSavedBucket(mode);
                const currentHighScore = savedScores[trackId]?.highScore || 0;
                const currentMaxTime = savedScores[trackId]?.maxSurvivalTime || 0;

                const isNewRecord = score > currentHighScore;
                const isNewTimeRecord = survivalTime > currentMaxTime;

                if (score > 0 || survivalTime > 0) {
                    useGameSaveStore.getState().saveModeScore(mode, trackId, score, survivalTime, isCleared);
                }

                window.dispatchEvent(new CustomEvent('game:over', {
                    detail: {
                        survivalTime,
                        isNewRecord,
                        isNewTimeRecord,
                        isManualExit: true,
                        scoreDetails: splitScores,
                        isCleared
                    }
                }));

                // FIX: Purge the scene so next session starts fresh.
                this.scene.restart();
            };

            window.addEventListener('game:trigger-exit', onExit);

            // Auto-Pause on Blur
            const blurHandler = () => {
                console.log("Window Blur Detected -> Auto-Pause");
                this.pauseGame();
            };
            window.addEventListener('blur', blurHandler);

            // GEAR SYSTEM (R1/L1 or [/] or Mouse Wheel)
            const gearUpKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.CLOSED_BRACKET);
            const gearDownKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.OPEN_BRACKET);

            this.input.on('wheel', (_pointer: any, _gameObjects: any, _deltaX: number, deltaY: number, _deltaZ: number) => {
                if (deltaY > 0) this.changeGear(-1);
                else if (deltaY < 0) this.changeGear(1);
            });

            gearUpKey.on('down', () => this.changeGear(1));
            gearDownKey.on('down', () => this.changeGear(-1));

            const cleanupWindowListeners = () => {
                this.clearPendingMouseSkill();
                this.activeAntiCampLasers = [];
                this.edgeCampTimeMs = 0;
                this.edgePenaltyActive = false;
                useGameStore.getState().setEdgePenalty(false);
                window.removeEventListener('game:trigger-resume', uiResumeHandler);
                window.removeEventListener('game:tutorial-close', tutorialResumeHandler);
                window.removeEventListener('game:tutorial-open', tutorialOpenHandler);
                window.removeEventListener('game:trigger-restart', restartHandler);
                window.removeEventListener('game:trigger-exit', onExit);
                window.removeEventListener('blur', blurHandler);
                window.removeEventListener('game:level-clear-start', this.handleLevelClear);
                window.removeEventListener('game:endless-clear', this.handleEndlessClear);
                console.log("MainScene SHUTDOWN/DESTROY: Cleanup");
                Bullet.SpeedMultiplier = 1.0;

                // Cleanup Music Listener
                if (this._audioListener) {
                    musicManager.removeAudioListener(this._audioListener);
                    this._audioListener = null;
                }
                musicManager.stop();
            };
            this.events.once('shutdown', cleanupWindowListeners);
            this.events.once('destroy', cleanupWindowListeners);

            // Initialize Textures FIRST (Before Managers/Particles use them)
            if (!this.textures.exists('flare')) {
                const graphics = this.make.graphics({ x: 0, y: 0 });
                graphics.fillStyle(0xffffff, 1); // White base for tinting
                graphics.fillCircle(4, 4, 4);
                graphics.generateTexture('flare', 8, 8);
                graphics.destroy(); // Clean up graphics object
            }

            if (!this.textures.exists('spark_line')) {
                const graphics = this.make.graphics({ x: 0, y: 0 });
                graphics.fillStyle(0xffffff, 1);
                // Draw a thin line (horizontal, centered-ish)
                graphics.fillRect(0, 0, 16, 2);
                graphics.generateTexture('spark_line', 16, 2);
                graphics.destroy();
            }

            if (!this.textures.exists('flare_core')) {
                const graphics = this.make.graphics({ x: 0, y: 0 });
                graphics.fillStyle(0xffffff, 1);
                graphics.fillCircle(8, 8, 8); // Simple white circle for core
                graphics.generateTexture('flare_core', 16, 16);
                graphics.destroy();
            }

            if (!this.textures.exists('flare_fringe')) {
                const graphics = this.make.graphics({ x: 0, y: 0 });
                graphics.fillStyle(0xffffff, 1);
                graphics.fillCircle(2, 2, 2); // Larger dot (was 2x2 px, now 4x4 px approx with radius 2)
                graphics.generateTexture('flare_fringe', 4, 4);
                graphics.destroy();
            }

            if (!this.textures.exists('spindle')) {
                const graphics = this.make.graphics({ x: 0, y: 0 });
                graphics.fillStyle(0x00ffff, 1);
                graphics.beginPath();
                graphics.moveTo(0, 5);
                graphics.lineTo(15, 0);
                graphics.lineTo(30, 5);
                graphics.lineTo(15, 10);
                graphics.closePath();
                graphics.fillPath();
                graphics.generateTexture('spindle', 30, 10);
                graphics.destroy();
            }

            // Managers
            this.bulletManager = new BulletManager(this);
            this.bulletManager.setGlobalSpeedMultiplier(StatsHelper.getBaseBulletSpeedMultiplier());
            this.heatManager = new HeatManager();
            this.difficultyManager = new DifficultyManager();

            // VFX: Beautiful Graze Sparks (Composite)

            // 1. The Hot Core (Instant Flash)
            this.grazeCore = this.add.particles(0, 0, 'flare_core', {
                speed: 0,
                scale: { start: 1.5, end: 0 }, // Big flash shrinking fast
                alpha: { start: 1, end: 0 },
                lifespan: 100, // Very short
                blendMode: 'ADD',
                tint: 0xffffff, // White hot
                emitting: false
            });

            // 2. The Flying Sparks (Shower)
            this.grazeParticles = this.add.particles(0, 0, 'flare_fringe', {
                speed: { min: 350, max: 750 }, // Faster initial burst
                angle: { min: 0, max: 360 },
                scale: { start: 1.0, end: 0 },
                alpha: { start: 1, end: 0 },
                lifespan: { min: 400, max: 700 }, // Longer life
                gravityY: 500, // Heavy metal falls fast
                blendMode: 'ADD',
                // High contrast metallic palette: White -> Gold -> Deep Orange
                tint: [0xffffff, 0xffff00, 0xff8800],
                maxAliveParticles: 160,
                emitting: false
            });

            // 3. Boss Hit Sparks (Shower outwards/downwards)
            this.hitSparks = this.add.particles(0, 0, 'flare_fringe', {
                speed: { min: 200, max: 500 },
                angle: { min: 0, max: 180 }, // Deflect downwards
                scale: { start: 1.2, end: 0 },
                alpha: { start: 1, end: 0 },
                lifespan: { min: 300, max: 600 },
                gravityY: 800,
                blendMode: 'ADD',
                tint: [0xffffff, 0xffaa00, 0xff4400],
                maxAliveParticles: 160,
                emitting: false
            }).setDepth(90);

            // 4. Shared Pooled Trail Emitters (eliminates per-projectile ParticleEmitter allocation & leaks)
            this.meteorTrailEmitter = this.add.particles(0, 0, 'flare_fringe', {
                speed: { min: 10, max: 30 },
                scale: { start: 0.8, end: 0 },
                alpha: { start: 0.8, end: 0 },
                lifespan: 300,
                blendMode: 'ADD',
                tint: [0xffaa00, 0xffff00, 0xff5500],
                gravityY: 50,
                maxAliveParticles: 200,
                emitting: false
            }).setDepth(84);

            this.survivalTrailEmitter = this.add.particles(0, 0, 'flare_fringe', {
                speed: 0,
                scale: { start: 0.5, end: 0 },
                alpha: { start: 0.5, end: 0 },
                lifespan: 200,
                blendMode: 'ADD',
                tint: 0x00ffff,
                maxAliveParticles: 80,
                emitting: false
            }).setDepth(84);

            this.fireTrailEmitter = this.add.particles(0, 0, 'flare_fringe', {
                speed: 0,
                scale: { start: 0.6, end: 0 },
                alpha: { start: 0.8, end: 0 },
                lifespan: 350,
                blendMode: 'ADD',
                tint: 0xff3300,
                maxAliveParticles: 120,
                emitting: false
            }).setDepth(79);

            // VFX: Plasma Graphics
            this.plasmaGraphics = this.add.graphics({ x: 0, y: 0 });
            this.plasmaGraphics.setDepth(20); // Above bullets

            // VFX: Flash Graphics (Warp Beam)
            this.flashGraphics = this.add.graphics({ x: 0, y: 0 });
            this.flashGraphics.setDepth(21); // Top Layer

            // UI: Sleek Cyberpunk Flash Combo Banner (below Boss HP bar, non-obstructive translucent glass + neon trim)
            this.beatComboContainer = this.add.container(width / 2, 196).setAlpha(0).setDepth(60);
            this.beatComboBg = this.add.graphics();
            this.beatComboKicker = this.add.text(0, -18, 'F L A S H   C O M B O', {
                fontFamily: "'Bahnschrift', 'Segoe UI', system-ui, sans-serif",
                fontSize: '10px',
                fontStyle: 'bold',
                color: '#fde68a',
                letterSpacing: 2,
                shadow: { offsetX: 0, offsetY: 0, color: '#f59e0b', blur: 6, fill: true }
            }).setOrigin(0.5);

            this.beatComboText = this.add.text(-36, 4, '', {
                fontFamily: "'Bahnschrift', 'Segoe UI', system-ui, sans-serif",
                fontSize: '28px',
                fontStyle: 'bold italic',
                color: '#fffbeb',
                stroke: '#78350f',
                strokeThickness: 4,
                shadow: { offsetX: 0, offsetY: 0, color: '#fbbf24', blur: 12, fill: true, stroke: true }
            }).setOrigin(0.5);

            this.beatComboMultText = this.add.text(44, 5, '', {
                fontFamily: "ui-monospace, 'Cascadia Mono', 'Consolas', monospace",
                fontSize: '15px',
                fontStyle: 'bold',
                color: '#fef08a',
                stroke: '#451a03',
                strokeThickness: 3,
                shadow: { offsetX: 0, offsetY: 0, color: '#f59e0b', blur: 8, fill: true }
            }).setOrigin(0.5);

            this.beatComboContainer.add([
                this.beatComboBg,
                this.beatComboKicker,
                this.beatComboText,
                this.beatComboMultText,
            ]);

            // Player
            this.player = new Player(this, width / 2, height - 200);

            // Sync Gear speed & score multiplier with current gear selection across restarts
            this.player.setSpeedMultiplier(this.GEAR_SPEED_MULTIPLIERS[this.currentGear - 1]);
            if (this.heatManager) this.heatManager.setGear(this.currentGear);
            window.dispatchEvent(new CustomEvent('game:gear-change', { detail: { gear: this.currentGear } }));

            // Collision Logic
            this.physics.add.overlap(this.player.grazeSensor, this.bulletManager.getGroup(),
                (_sensor, bullet) => this.handleGraze(_sensor, bullet as Bullet), undefined, this);
            this.physics.add.overlap(this.player, this.bulletManager.getGroup(),
                (player, bullet) => this.handleHit(player as Player, bullet as Bullet), undefined, this);

            // AUDIO REACTIVE PATTERNS

            // Listen to events emitted by the MusicManager (triggered by Analysis or Sequencer)
            // AUDIO REACTIVE PATTERNS

            // Define Listener
            this._audioListener = (type: string, intensity: number) => {
                if (!this.player || !this.player.active) return;

                // SAFETY CHECK: No bullets in first 1 second of active gameplay, while waiting to start, or while paused/clearing
                if (this.isWaitingForStart || this.isLevelClearing || this.isPausedOverride || this.time.paused) return;
                if (this.isSafetyActive || this._gameStartTime < 0) return;

                // DIFFICULTY SCALING LOGIC (Unified Gameplay Clock)
                // ------------------------
                const survivalTime = this.gameplayElapsedMs;
                const survivalSec = survivalTime / 1000;

                // Only reset silence timer for actual audio events
                if (type !== 'FALLBACK' && type !== 'BEAT') {
                    this.lastAudioEventTime = survivalTime;
                }

                // 0. Get Config
                const trackId = musicManager.getCurrentTrackId() || 'default';
                const config = useLevelConfigStore.getState().getConfig(trackId);

                // 1. Determine Rate Cap (Config Stages)
                let rateCap = 80;

                // Find active stage
                const stages = config.difficultyStages || [];
                // Find the latest stage where stage.time <= survivalSec
                let activeStage = stages[0];
                for (const stage of stages) {
                    if (survivalSec >= stage.time) {
                        activeStage = stage;
                    } else {
                        break; // Stop if we pass current time
                    }
                }

                if (activeStage) {
                    rateCap = activeStage.rateCap;
                }

                // Endless Ramp (+rate cap per sec after ramp start)
                if (config.endlessRampStart > 0 && survivalSec > config.endlessRampStart) {
                    const rate = config.endlessRampRate || 1;
                    rateCap += Math.floor((survivalSec - config.endlessRampStart) * rate);
                }

                // Debug Log (Every 5s)
                if (survivalTime - this.lastDebugLogTime > 5000) {
                    console.log(`[DiffSystem] Time: ${survivalSec.toFixed(1)}s | RateCap: ${rateCap} | Stage: ${activeStage?.time}s`);
                    this.lastDebugLogTime = survivalTime;
                }

                // 2. Rate Limit Check
                const currentSecStamp = Math.floor(survivalTime / 1000);
                if (currentSecStamp > this.lastSpawnSec) {
                    this.lastSpawnSec = currentSecStamp;
                    this.spawnCountThisSec = 0;
                }

                if (this.spawnCountThisSec >= rateCap) {
                    return;
                }

                // Delegate to Difficulty Manager
                const spawned = this.difficultyManager.handleAudioEvent(
                    type,
                    intensity,
                    survivalTime,
                    this,
                    this.bulletManager,
                    this.laserManager,
                    config
                );

                this.spawnCountThisSec += spawned;
            };

            // Register Listener
            musicManager.onAudioEvent(this._audioListener);

            // Generate Missile Texture (Large Solid Silver Triangle)
            if (!this.textures.exists('missile')) {
                const graphics = this.make.graphics({ x: 0, y: 0 });
                graphics.fillStyle(0xffffff, 1);
                graphics.beginPath();
                // Draw within 24x24 box, pointing Right
                graphics.moveTo(24, 12); // Tip (Right Center)
                graphics.lineTo(0, 24);  // Back Bottom
                graphics.lineTo(0, 0);   // Back Top
                graphics.closePath();
                graphics.fillPath();
                graphics.generateTexture('missile', 24, 24);
                graphics.destroy();
            }

            // Generate Laser Texture (Rectangle - Horizontal, Thinner)
            if (!this.textures.exists('laser')) {
                const graphics = this.make.graphics({ x: 0, y: 0 });
                graphics.fillStyle(0xffffff, 1);
                graphics.fillRect(0, 0, 32, 4); // Thinner (4px height)
                graphics.generateTexture('laser', 32, 4);
                graphics.destroy();
            }

            // Tutorial Text REMOVED per user request

            // Generate Gold Orb Texture (Glowing Ball)
            if (!this.textures.exists('gold_orb')) {
                const graphics = this.make.graphics({ x: 0, y: 0 });
                // Outer Glow
                graphics.fillStyle(0xffaa00, 0.4);
                graphics.fillCircle(16, 16, 16);
                // Core
                graphics.fillStyle(0xffff00, 1);
                graphics.fillCircle(16, 16, 8);
                // Highlight
                graphics.fillStyle(0xffffff, 0.8);
                graphics.fillCircle(12, 12, 3);

                graphics.generateTexture('gold_orb', 32, 32);
                graphics.destroy();
            }

            // Init Gold Orbs Group
            this.goldOrbs = this.physics.add.group({
                classType: GoldOrb,
                maxSize: 200,
                runChildUpdate: true
            });

            this.gemOrbs = this.physics.add.group({
                classType: GemOrb,
                maxSize: 50, // Fewer gems needed
                runChildUpdate: true
            });

            // Add Overlap for Gold Orbs
            this.physics.add.overlap(this.player, this.goldOrbs, (_p, orb) => {
                (orb as GoldOrb).collect();
            });

            // Dispatch Game Start for UI Overlay Sync (Fixes Retry Button Overlay Persistence)
            window.dispatchEvent(new CustomEvent('game:start'));

        } catch (e) {
            console.error("MainScene CREATE Failed:", e);
            alert("Game Engine Error: " + e);
        }
    }



    update(time: number, delta: number) {
        // --- Render Background Grid ---
        this.renderBackgroundGrid(delta);
        // --- Render EQ Bars ---

        // 0. WAITING FOR START CHECK or CLEARING ANIMATION
        if (this.isWaitingForStart || this.isLevelClearing) {
            return;
        }

        if (this.time.paused || !this.player.active) return;

        // Safety check for manual pause
        if (this.isPausedOverride) return;

        // Latch Game Start Time on first active frame (Unified Monotonic Gameplay Clock)
        if (this._gameStartTime < 0) {
            this._gameStartTime = time;
            this.gameplayElapsedMs = 0;
            this._accPausedTime = 0;
            this._lastPauseStart = -1;
            this.lastAudioEventTime = 0;
            this.lastSurvivalScoreTime = 0;
            this.lastPunishmentTime = 0;
            this.lastDebugLogTime = -5000;
            this.lastSpawnSec = -1;
            this.spawnCountThisSec = 0;
            this.nextSniperTime = 2000;
            this.isSafetyActive = true;
            this.triggeredChoreographyIndices.clear();
            this.difficultyManager?.reset();

            console.log(`[MainScene] Game Loop Started cleanly at gameplayElapsedMs=0 (PhaserTime=${time.toFixed(0)})`);
        }

        // Advance unified active-gameplay clock (clamped against tab-resume frame spikes)
        this.gameplayElapsedMs += Math.min(Math.max(delta, 0), 100);

        // Unbreakable Safety Release: strictly after 1000ms of real active gameplay
        if (this.isSafetyActive && this.gameplayElapsedMs >= 1000) {
            this.isSafetyActive = false;
        }

        // CHALLENGE MODE: Survive until the full track finishes!
        if (useGameStore.getState().gameMode === 'CHALLENGE') {
            const decodedDurSec = musicManager.getTrackDurationSec();
            if (decodedDurSec > 1) {
                this.challengeDurationMs = decodedDurSec * 1000;
            }
            if (this.gameplayElapsedMs - this.lastChallengeUiSyncMs >= 100) {
                this.lastChallengeUiSyncMs = this.gameplayElapsedMs;
                useGameStore.getState().setChallengeProgress(this.gameplayElapsedMs, this.challengeDurationMs);
            }
            // Guard natural audio-end check against spurious early firing (must be near end of song)
            const nearSongEnd = this.gameplayElapsedMs >= Math.max(5000, this.challengeDurationMs - 3000);
            const reachedEnd = this.gameplayElapsedMs >= this.challengeDurationMs || (nearSongEnd && musicManager.hasTrackEndedNaturally());
            if (reachedEnd && !this.isLevelClearing) {
                useGameStore.getState().setChallengeProgress(this.challengeDurationMs, this.challengeDurationMs);
                this.handleLevelClear();
                return;
            }
        }

        // Poll Universal Gamepad once per active combat frame (PS5 DualSense, Xbox, Switch Pro, PS4)
        gamepadManager.pollCombat(time);

        this.player.update(time, delta);


        // GoldOrbs & GemOrbs already run automatically via group runChildUpdate: true (no manual double-update)

        // Update Border Pulse
        // Update Border Pulse (Audio Clock Synced)
        if (this.borderGraphics) {
            const bpm = musicManager.getBPM() || 120;
            const time = musicManager.getCurrentTime(); // Seconds
            let beatDuration = 60 / bpm; // Seconds

            // Half Speed Logic for Visuals (BPM > 80)
            if (bpm > 80) beatDuration *= 2;

            // Check if we hit a beat recently (Phase close to 0)
            const phase = (time % beatDuration) / beatDuration; // 0.0 to 1.0

            // Trigger Pulse at start of beat (phase < small)
            // To detect "Just Triggered", we can check if phase < previousPhase wrap?
            // Simple visual approach: Map phase to intensity curve.
            // Decay: Intensity max at 0, zero at 1.
            // Exp decay: Math.pow(1 - phase, 4) ?

            // Let's use an explicit "Pulse" variable derived from phase for smoothness
            // Intensity = 1.0 * e^(-5 * phase) 
            const pulseValue = Math.exp(-5 * phase); // Sharp decay

            // Update Intensity directly from pulseValue? 
            // Previous logic accumulated borderIntensity += 0.8 and decayed.
            // This allowed overlapping pulses (kick + hat).
            // Now we are BPM driven pure.
            // So borderIntensity can just BE pulseValue.

            this.borderIntensity = pulseValue;

            // 3. Determine Color based on Heat
            let color = 0x00FFFF; // Default Cyan (Low Heat)
            const heat = this.heatManager ? this.heatManager.getHeat() : 0;

            if (heat >= 900) color = 0xFF00FF;      // Purple (Overload)
            else if (heat >= 800) color = 0xFF8800; // Orange (High)
            else if (heat >= 500) color = 0xFFFF00; // Yellow (Med-High)
            else if (heat >= 200) color = 0x00FF00; // Green (Med)

            this.borderGraphics.clear();
            const lineWidth = 4 + (this.borderIntensity * 12);
            // Reduced brightness per user request (was 0.3 + 0.7*I)
            const alpha = 0.1 + (this.borderIntensity * 0.4);

            this.borderGraphics.lineStyle(lineWidth, color, alpha);
            // Revert: Expand to screen edge (Enclose) instead of Inset
            // Use (0, 0) drawing which clips external stroke but maximizes "Enclosure" feel
            this.borderGraphics.strokeRect(0, 0, this.scale.width, this.scale.height);
        }

        // --- FLASH PHASE LOGIC (Single Source of Truth for Invulnerability, Phase Shift & Beat Flash Combo Window) ---
        if (this.flashPhase !== 'NONE') {
            this.flashPhaseTimer -= delta;
            const beatFlashUnlocked = StatsHelper.isBeatFlashUnlocked();

            if (this.flashPhase === 'INVULNERABLE') {
                this.isInvulnerable = true;
                const safetyOffset = beatFlashUnlocked
                    ? Math.min(StatsHelper.getFlashSafetyOffset(), Math.max(0, StatsHelper.getFlashDuration() - 100))
                    : 0;

                // SHRINK ANIMATION TRIGGER (Last 250ms before entering Golden Combo Window — strictly Beat Flash only!)
                if (beatFlashUnlocked && this.flashPhaseTimer <= safetyOffset + 250 && this.flashPhaseTimer > safetyOffset) {
                    const ratio = Math.max(0, Math.min(1, (this.flashPhaseTimer - safetyOffset) / 250));
                    const startRadius = 55;
                    const currentRadius = startRadius * ratio;

                    this.borderGraphics.lineStyle(2, 0xFFFFCC, 0.85);
                    this.borderGraphics.strokeCircle(this.player.x, this.player.y, currentRadius);
                }

                if (this.flashPhaseTimer <= safetyOffset) {
                    if (beatFlashUnlocked) {
                        // TRANSITION TO GOLDEN COMBO WINDOW (honors full Phase Shift duration & Safety Offset!)
                        this.flashPhase = 'COMBO_WINDOW';
                        this.flashPhaseTimer = StatsHelper.getBeatFlashWindow();
                        this.flashInvulnOverlap = safetyOffset;

                        if (safetyOffset <= 0) {
                            this.isInvulnerable = false;
                            if (this.activeFlashBlinkTween) {
                                this.activeFlashBlinkTween.stop();
                                this.activeFlashBlinkTween = null;
                            }
                            this.player.alpha = 1;
                        }
                    } else {
                        // Base Flash (no Beat Flash unlocked): cleanly end full invulnerability with NO golden window!
                        this.flashPhase = 'NONE';
                        this.flashPhaseTimer = 0;
                        this.flashInvulnOverlap = 0;
                        this.isInvulnerable = false;
                        if (this.activeFlashBlinkTween) {
                            this.activeFlashBlinkTween.stop();
                            this.activeFlashBlinkTween = null;
                        }
                        this.player.alpha = 1;
                        this.player.setFlashComboVisuals(false);
                    }
                }
            }
            else if (this.flashPhase === 'COMBO_WINDOW') {
                // Handle Overlapping Invulnerability from Safety Skill
                if (this.flashInvulnOverlap > 0) {
                    this.flashInvulnOverlap -= delta;
                    this.isInvulnerable = true;
                    if (this.flashInvulnOverlap <= 0) {
                        this.flashInvulnOverlap = 0;
                        this.isInvulnerable = false;
                        if (this.activeFlashBlinkTween) {
                            this.activeFlashBlinkTween.stop();
                            this.activeFlashBlinkTween = null;
                        }
                        this.player.alpha = 1;
                    }
                } else {
                    this.isInvulnerable = false;
                    if (this.activeFlashBlinkTween) {
                        this.activeFlashBlinkTween.stop();
                        this.activeFlashBlinkTween = null;
                    }
                    this.player.alpha = 1;
                }

                // Golden outer frame aura wrapping the ship during Beat Flash timing
                if (beatFlashUnlocked) {
                    const pulse = 1.0 + Math.sin(this.time.now * 0.025) * 0.18;
                    this.player.setFlashComboVisuals(true, pulse);
                } else {
                    this.player.setFlashComboVisuals(false);
                }

                if (this.flashPhaseTimer <= 0 || !beatFlashUnlocked) {
                    // TIMEOUT
                    this.flashPhase = 'NONE';
                    this.player.setFlashComboVisuals(false);
                    if (this.beatFlashCombo > 0) {
                        console.log("[Flash] Combo Dropped (Timeout).");
                        this.beatFlashCombo = 0;
                        this.hideBeatComboBanner();
                    }
                }
            } else {
                this.player.setFlashComboVisuals(false);
            }
        } else {
            this.player.setFlashComboVisuals(false);
        }

        // Sync Heat Visuals
        if (this.heatManager) {
            const heat = this.heatManager.getHeat();
            this.player.setHeatVisuals(heat);
            this.heatManager.setFrozen(this.isFreezeActive); // Sync Freeze State
            this.heatManager.update(time, delta);

            // Heat Achievements (per-run gated so zero overhead)
            if (!this.runHeat500Unlocked && heat >= 500) {
                this.runHeat500Unlocked = true;
                useGameSaveStore.getState().unlockAchievement('ACH_HEAT_500');
            }

            // Overload Overlay & Link Logic
            if (heat >= 900 && StatsHelper.isOverloadUnlocked()) {
                if (!this.runOverloadUnlocked) {
                    this.runOverloadUnlocked = true;
                    useGameSaveStore.getState().unlockAchievement('ACH_OVERLOAD_ZONE');
                }
                // Hacker Space Background
                this.cameras.main.setBackgroundColor(0x222222); // Dark grey

                if (!this.overloadChargeEmitter.emitting) {
                    this.overloadChargeEmitter.start();
                    this.player.setOverloadVisuals(true);
                }
                this.overloadChargeEmitter.setPosition(this.player.x, this.player.y);
            } else {
                this.cameras.main.setBackgroundColor(0x050510);
                if (this.overloadChargeEmitter.emitting) {
                    this.overloadChargeEmitter.stop();
                    this.player.setOverloadVisuals(false);
                }
            }
        }

        // Handle Skill Inputs (Keyboard classic J/K/L/I + Space Flash)
        if (this.keyPlasma && Phaser.Input.Keyboard.JustDown(this.keyPlasma)) {
            this.triggerPlasma();
        }

        if ((this.keyFlash && Phaser.Input.Keyboard.JustDown(this.keyFlash)) ||
            (this.keyFlashAlt && Phaser.Input.Keyboard.JustDown(this.keyFlashAlt))) {
            this.triggerFlash();
        }

        if (this.keyFreeze && Phaser.Input.Keyboard.JustDown(this.keyFreeze)) {
            this.triggerFreeze();
        }

        if (this.keyDischarge && Phaser.Input.Keyboard.JustDown(this.keyDischarge)) {
            this.triggerDischarge();
        }

        // Handle Universal Gamepad Combat Inputs (PS5 DualSense / Xbox / Switch Pro / PS4)
        if (gamepadManager.isCombatButtonJustPressed(GAMEPAD_BUTTON.OPTIONS_START)) {
            this.pauseGame();
            return;
        }
        if (gamepadManager.isCombatButtonJustPressed(GAMEPAD_BUTTON.L1_LB)) {
            this.changeGear(-1);
        }
        if (gamepadManager.isCombatButtonJustPressed(GAMEPAD_BUTTON.R1_RB)) {
            this.changeGear(1);
        }
        if (gamepadManager.isCombatButtonJustPressed(GAMEPAD_BUTTON.CIRCLE_B)) {
            this.triggerDischarge();
        }
        const padL2Just = gamepadManager.isCombatButtonJustPressed(GAMEPAD_BUTTON.L2_LT);
        const padR2Just = gamepadManager.isCombatButtonJustPressed(GAMEPAD_BUTTON.R2_RT);
        const padL2Down = gamepadManager.isCombatButtonDown(GAMEPAD_BUTTON.L2_LT);
        const padR2Down = gamepadManager.isCombatButtonDown(GAMEPAD_BUTTON.R2_RT);
        if ((padL2Just && padR2Down) || (padR2Just && padL2Down)) {
            this.triggerDischarge();
        } else {
            if (gamepadManager.isCombatButtonJustPressed(GAMEPAD_BUTTON.SQUARE_X)) {
                this.triggerPlasma();
            }
            if (gamepadManager.isCombatButtonJustPressed(GAMEPAD_BUTTON.CROSS_A) || padR2Just) {
                this.triggerFlash();
            }
            if (gamepadManager.isCombatButtonJustPressed(GAMEPAD_BUTTON.TRIANGLE_Y) || padL2Just) {
                this.triggerFreeze();
            }
        }

        // Handle CHEAT Input (T) - Development builds only
        if (import.meta.env.DEV && this.keyCheat && Phaser.Input.Keyboard.JustDown(this.keyCheat)) {
            const saveStore = useGameSaveStore.getState();
            saveStore.addResources('blue', 1000);
            saveStore.addResources('yellow', 1000);
            saveStore.addResources('red', 1000);
            console.log("[Cheat] Added 1000 of all resources (blue, yellow, red).");
        }

        // Quick-toggle Cyber-Touhou Core Hitbox & Graze Ring (H)
        if (this.keyHitboxToggle && Phaser.Input.Keyboard.JustDown(this.keyHitboxToggle)) {
            const save = useGameSaveStore.getState();
            const current = save.settings.showHitbox !== false;
            save.setSettings({ showHitbox: !current });
            musicManager.playUIHover();
        }

        // Update PLASMA Visuals (use unified scene clock matching plasmaStartTime)
        if (this.isPlasmaActive) {
            const duration = StatsHelper.getPlasmaDuration();
            const progress = (this.time.now - this.plasmaStartTime) / duration;
            if (progress >= 1 || progress < 0) {
                this.isPlasmaActive = false;
                this.plasmaGraphics.clear();
            } else {
                this.renderPlasmaVisuals(this.plasmaX, this.plasmaY, 1 - progress);
            }
        }

        // Update Batched Thunder / Thunderstorm Bolts (Single Graphics pass, zero per-bolt allocations)
        this.renderThunderBolts(delta);

        // Poll MusicManager for analysis (File Playback Mode)
        musicManager.updateAnalysis();

        // Process Independent Sniper Logic, Geometric Choreography & Anti-Camp Protocol
        this.processSniperLogic(this.gameplayElapsedMs);
        this.processChoreographyEvents();
        this.updateAntiCampSystem(delta);

        // Survival Score (+100 every 1000ms of active gameplay)
        if (!this.isSafetyActive && (this.gameplayElapsedMs - this.lastSurvivalScoreTime) >= 1000) {
            const baseRate = StatsHelper.getSurvivalScoreRate();
            const scoreRate = this.edgePenaltyActive ? Math.max(1, Math.round(baseRate * 0.5)) : baseRate;

            // --- SURVIVAL PROJECTILE (Shoots from Right Telemetry Edge -> Boss Right Edge) ---
            // Spawn from Top-Right edge of the CRT playfield (aligned with the right-side Survival Time panel)
            this.spawnSurvivalProjectile(Math.max(120, this.scale.width - 14), 76, scoreRate);

            // Dispatch event to React HUD to trigger flash
            window.dispatchEvent(new CustomEvent('survival:projectile'));

            this.lastSurvivalScoreTime = this.gameplayElapsedMs;
        }

        const silenceDuration = this.gameplayElapsedMs - this.lastAudioEventTime;

        // SILENCE PUNISHMENT PROTOCOL (Anti-Cheese)
        // Only triggers if audio is NOT loading, gameplay has passed 15s, AND no real audio events arrived for 12s.
        if (!this.isSafetyActive && !musicManager.isLoadingAudio() && this.gameplayElapsedMs > 15000 && silenceDuration > 12000) {
            // Fire every 100ms (10 times a second)
            if (this.gameplayElapsedMs - this.lastPunishmentTime > 100) {
                this.lastPunishmentTime = this.gameplayElapsedMs;
                // Spam 5 random bullets
                for (let i = 0; i < 5; i++) {
                    const x = Phaser.Math.Between(0, this.scale.width);
                    const y = Phaser.Math.Between(0, this.scale.height / 2); // Top half
                    // Target player generally or random
                    // Aim roughly at player so they don't fly off-screen immediately with weak homing
                    const angleToPlayer = Phaser.Math.Angle.Between(x, y, this.player.x, this.player.y);
                    const angle = angleToPlayer + Phaser.Math.FloatBetween(-1.0, 1.0); // +/- ~60 degrees deviation
                    const speed = Phaser.Math.Between(300, 600);

                    // Weak Homing Missiles (Red)
                    this.bulletManager.fireBullet(
                        x, y,
                        Phaser.Math.RadToDeg(angle),
                        speed,
                        'missile',
                        0xff0000, // Red
                        'HOMING',
                        this.player,
                        {
                            turnRate: 0.02, // Weak Homing
                            homingDuration: 4000, // Track for 4s
                            hitbox: { type: 'circle', radius: 8 }
                        }
                    );
                }

                // Show Warning if not already explicitly handled by UI, 
                // but for now visual chaos is enough feedback.
            }
        }
    }

    private handleGraze(_sensor: any, bullet: Bullet) {
        // Skill Check
        if (!StatsHelper.isGrazeUnlocked()) return;

        // Invulnerable / Flash Check
        if (this.isFlashActive) return;

        if (!bullet.grazed) {
            bullet.grazed = true;
            // Perform lightweight logic always
            let heatGain = StatsHelper.getGrazeHeatReward();
            let scoreReward = StatsHelper.getGrazeScoreReward();
            let vfxIntensity = 12; // Base particle count

            // FREEZE BONUS: x2 Base Graze Score when Time is Slowed
            if (this.isFreezeActive) {
                scoreReward *= 2;
            }

            // SPECIAL BONUS STAR-NOTE BULLET: 3x Graze Score + 3x Heat + Golden Chime & ♪ x3 Feedback!
            if (bullet.isBonus) {
                scoreReward *= 3;
                heatGain *= 3;
                vfxIntensity = Math.max(vfxIntensity, 32);
                musicManager.playBonusGrazeChime();
                this.spawnBonusNoteGrazePopup(bullet.x, bullet.y);
            }

            // SKILL: Ice and Fire
            if (this.isFreezeActive && StatsHelper.isIceAndFireUnlocked()) {
                heatGain *= StatsHelper.getIceAndFireHeatBonus();
                const scoreMult = StatsHelper.getIceAndFireScoreMultiplier();
                scoreReward *= scoreMult;

                // Enhanced VFX for Ice & Fire
                vfxIntensity = 36; // Triple sparks!
            }

            this.heatManager.addHeat(heatGain);
            this.player.pulseGrazeRing();

            // Graze Achievements
            this.runGrazeCount++;
            if (this.runGrazeCount === 50) {
                useGameSaveStore.getState().unlockAchievement('ACH_GRAZE_50');
            } else if (this.runGrazeCount === 200) {
                useGameSaveStore.getState().unlockAchievement('ACH_GRAZE_200');
            }

            // Rate Limit Visuals (Every 20ms)
            // Use this.time.now for pausable timing
            const now = this.time.now;
            if (now - this.lastGrazeVfxTime > 20) {
                // Core Flash
                this.grazeCore.setPosition(bullet.x, bullet.y);
                this.grazeCore.explode(1);

                // Shower
                this.grazeParticles.setPosition(bullet.x, bullet.y);
                this.grazeParticles.explode(vfxIntensity);

                this.lastGrazeVfxTime = now;
            }

            // Rate Limit Audio & Mascot Snap Trigger (Every 50ms) - Prevents audio/DOM lock
            if (now - this.lastGrazeSfxTime > 50) {
                musicManager.playGrazeSound();
                window.dispatchEvent(new CustomEvent('mascot:graze'));
                this.lastGrazeSfxTime = now;
            }

            // --- GRAZE COUNTER-ATTACK (Spark Line to Boss) ---
            // Every grazed bullet ALWAYS awards its full score; only the visual attack line is throttled (30ms)
            if (!this.lastGrazeAttackTime) this.lastGrazeAttackTime = 0; // Ensure initialized
            if (now - this.lastGrazeAttackTime > 30) {
                this.spawnGrazeAttackLine(bullet.x, bullet.y, scoreReward);
                this.lastGrazeAttackTime = now;
            } else {
                const scoreType: ScoreType = this.isFreezeActive ? 'FREEZE_GRAZE' : 'GRAZE';
                this.heatManager.addScore(scoreReward, scoreType);
            }
        }
    }

    private lastGrazeAttackTime = 0; // State for Rate Limiting

    private spawnGrazeAttackLine(startX: number, startY: number, scoreAward: number) {
        const isFrozen = this.isFreezeActive;
        const hasIceAndFire = StatsHelper.isIceAndFireUnlocked();
        const angleToBoss = Phaser.Math.Angle.Between(startX, startY, this.BOSS_TARGET_X, this.BOSS_TARGET_Y);

        const line = this.add.graphics({ x: startX, y: startY }).setDepth(80);

        if (isFrozen && hasIceAndFire) {
            // FIRE LASER VARIANT (Ice & Fire Unlocked)
            line.fillStyle(0xffffff, 1);
            line.fillCircle(0, 0, 4);

            const historyGraphics = this.add.graphics({ x: 0, y: 0 }).setDepth(79);
            const historyPoints: Phaser.Math.Vector2[] = [];
            this.activeTransientVfx.add(line);
            this.activeTransientVfx.add(historyGraphics);

            const offsetDist = Phaser.Math.Distance.Between(startX, startY, this.BOSS_TARGET_X, this.BOSS_TARGET_Y) * 0.5;
            const spreadAngle = angleToBoss + (Math.random() > 0.5 ? 1 : -1) * (Math.PI * 0.4 + Math.random() * 0.6);

            const ctrlX = startX + Math.cos(spreadAngle) * offsetDist;
            const ctrlY = startY + Math.sin(spreadAngle) * offsetDist;

            const curve = new Phaser.Curves.QuadraticBezier(
                new Phaser.Math.Vector2(startX, startY),
                new Phaser.Math.Vector2(ctrlX, ctrlY),
                new Phaser.Math.Vector2(this.BOSS_TARGET_X, this.BOSS_TARGET_Y)
            );

            line.rotation = curve.getTangent(0).angle();

            const pathConfig = { t: 0 };
            let trailFrame = 0;
            this.tweens.add({
                targets: pathConfig,
                t: 1,
                duration: 125 + Math.random() * 75,
                ease: 'Sine.in',
                onUpdate: () => {
                    const point = curve.getPoint(pathConfig.t);
                    line.setPosition(point.x, point.y);
                    const tangent = curve.getTangent(pathConfig.t);
                    line.rotation = tangent.angle();

                    historyPoints.push(new Phaser.Math.Vector2(point.x, point.y));
                    if (historyPoints.length > 20) {
                        historyPoints.shift();
                    }

                    if (historyPoints.length > 1) {
                        historyGraphics.clear();
                        historyGraphics.lineStyle(3, 0xff5500, 0.9); // Thicker Fire Orange
                        historyGraphics.beginPath();
                        historyGraphics.moveTo(historyPoints[0].x, historyPoints[0].y);
                        for (let i = 1; i < historyPoints.length; i++) {
                            historyGraphics.lineTo(historyPoints[i].x, historyPoints[i].y);
                        }
                        historyGraphics.strokePath();
                    }

                    if (pathConfig.t > 0.1 && (++trailFrame % 2 === 0)) {
                        this.fireTrailEmitter.emitParticleAt(point.x, point.y);
                    }
                },
                onComplete: () => {
                    this.activeTransientVfx.delete(line);
                    line.destroy();

                    this.tweens.add({
                        targets: historyGraphics,
                        alpha: 0,
                        duration: 300,
                        onComplete: () => {
                            this.activeTransientVfx.delete(historyGraphics);
                            historyGraphics.destroy();
                        }
                    });
                    if (this.player && this.player.active) {
                        this.triggerBossHitVisuals(scoreAward, true, 'FREEZE_GRAZE');
                    }
                }
            });
        } else if (isFrozen) {
            // ICE CRYSTAL VARIANT (Basic Freeze)
            // 1. Draw 1:2 Diamond (width: 10, height: 20) with origin at center
            line.fillStyle(0x00ffff, 0.9);
            line.lineStyle(2, 0xffffff, 1);
            line.beginPath();
            line.moveTo(0, -10); // Top
            line.lineTo(5, 0);   // Right
            line.lineTo(0, 10);  // Bottom
            line.lineTo(-5, 0);  // Left
            line.closePath();
            line.fillPath();
            line.strokePath();

            // 2. Initial Ejection (Backwards from player movement, or random if still)
            let moveAngle = this.player.rotation - Math.PI / 2; // Approximate movement dir
            let ejectAngle = moveAngle + Math.PI + (Math.random() * 0.5 - 0.25); // Backwards with slight spread
            line.rotation = ejectAngle - Math.PI / 2; // Point trailing end outward initially

            const ejectDist = 40 + Math.random() * 30;
            const ejectX = startX + Math.cos(ejectAngle) * ejectDist;
            const ejectY = startY + Math.sin(ejectAngle) * ejectDist;

            // Chain: Eject -> Wait -> Rotate -> Fire
            this.tweens.add({
                targets: line,
                x: ejectX,
                y: ejectY,
                duration: 200,
                ease: 'Quad.out',
                onComplete: () => {
                    // Hover and Rotate to face Boss
                    const finalAngle = Phaser.Math.Angle.Between(line.x, line.y, this.BOSS_TARGET_X, this.BOSS_TARGET_Y);

                    this.tweens.add({
                        targets: line,
                        rotation: finalAngle - Math.PI / 2, // Align pointing Up (top of diamond) to Boss
                        duration: 300, // Part of the 0.5s delay
                        ease: 'Back.out',
                        onComplete: () => {
                            // Shoot!
                            const dist = Phaser.Math.Distance.Between(line.x, line.y, this.BOSS_TARGET_X, this.BOSS_TARGET_Y);
                            musicManager.playGrazeSound(); // Mini pop when shooting

                            this.tweens.add({
                                targets: line,
                                x: this.BOSS_TARGET_X,
                                y: this.BOSS_TARGET_Y,
                                duration: (dist / 2000) * 1000, // Very Fast
                                ease: 'Power2',
                                onComplete: () => {
                                    line.destroy();
                                    this.triggerBossHitVisuals(scoreAward, false, 'FREEZE_GRAZE');
                                }
                            });
                        }
                    });
                }
            });
        } else {
            // Original Straight Graze Line
            line.rotation = angleToBoss;
            line.lineStyle(3, 0xffaa00, 1); // Orange/Yellow, slightly thicker
            line.beginPath();
            line.moveTo(-35, 0); // Tail (slightly longer)
            line.lineTo(0, 0);   // Head
            line.strokePath();

            line.fillStyle(0xffffff, 1);
            line.fillCircle(0, 0, 3); // Slightly larger head

            const dist = Phaser.Math.Distance.Between(startX, startY, this.BOSS_TARGET_X, this.BOSS_TARGET_Y);
            const duration = (dist / 4800) * 1000; // VERY FAST: 4800 px/sec

            this.tweens.add({
                targets: line,
                x: this.BOSS_TARGET_X,
                y: this.BOSS_TARGET_Y,
                duration: duration,
                ease: 'Linear',
                onComplete: () => {
                    line.destroy();
                    this.triggerBossHitVisuals(scoreAward, false, 'GRAZE');
                }
            });
        }
    }

    private spawnBonusNoteGrazePopup(x: number, y: number) {
        // Golden ring flash + floating "♪ x3" indicator for 3x Score & 3x Heat Star-Note graze
        const ring = this.add.graphics({ x, y }).setDepth(96).setBlendMode(Phaser.BlendModes.ADD);
        const ringState = { r: 10, a: 1 };
        this.tweens.add({
            targets: ringState,
            r: 42,
            a: 0,
            duration: 380,
            ease: 'Cubic.out',
            onUpdate: () => {
                ring.clear();
                ring.lineStyle(3 * ringState.a + 1, 0xfde047, ringState.a * 0.9);
                ring.strokeCircle(0, 0, ringState.r);
            },
            onComplete: () => ring.destroy()
        });

        const label = this.add.text(x, y - 14, '♪ x3', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#fef08a',
            stroke: '#78350f',
            strokeThickness: 3,
            shadow: { offsetX: 0, offsetY: 0, color: '#facc15', blur: 10, fill: true, stroke: true }
        }).setOrigin(0.5).setDepth(97);

        this.tweens.add({
            targets: label,
            y: y - 50,
            scale: { from: 0.75, to: 1.2 },
            alpha: { from: 1, to: 0 },
            duration: 680,
            ease: 'Cubic.out',
            onComplete: () => label.destroy()
        });
    }

    private handleHit(player: Player, _bullet?: Bullet) {
        // Flash Combo Counter-Attack Logic
        if (this.isFlashActive && StatsHelper.isBeatFlashUnlocked()) {
            if (_bullet && _bullet.active) {
                // Determine Score Award (Same as Graze, possibly affected by Flash Combo multiplier)
                let scoreReward = StatsHelper.getGrazeScoreReward() * StatsHelper.getFlashMeteorMultiplier();
                if (_bullet.isBonus) {
                    scoreReward *= 3;
                    this.heatManager.addHeat(StatsHelper.getGrazeHeatReward() * 3);
                    musicManager.playBonusGrazeChime();
                    this.spawnBonusNoteGrazePopup(_bullet.x, _bullet.y);
                }

                // Attribute to Plasma/Skill handled within hit visuals

                // Spawn Meteor
                const reverseAngle = player.getLastFacing().angle() + Math.PI;
                const meteorCount = Math.min(10, StatsHelper.getFlashMeteorCount(this.beatFlashCombo));

                for (let i = 0; i < meteorCount; i++) {
                    const angleOffset = (i === 0) ? 0 : (Math.random() - 0.5) * 0.5;
                    this.spawnFlashComboMeteor(_bullet.x, _bullet.y, scoreReward, reverseAngle + angleOffset);
                }

                // Destroy Bullet
                _bullet.setActive(false);
                _bullet.setVisible(false);
                if (_bullet.body) _bullet.body.enable = false; // Disable physics body so it stops colliding

                // Audio Feedback — Dedicated Counter Meteor launch sound (staggered 0.1s per shot)
                musicManager.playMeteorLaunchSound(meteorCount);
            }
            return; // Immune to hit
        }

        if (!this.player.active || this.isFlashActive || this.isInvulnerable || this.isDischargeActive) return;

        console.log("Player Hit! Game Over.");

        // Record Death Time (Game Clock)
        this.deathTime = this.time.now;

        // Kill Player
        this.player.setActive(false).setVisible(false);
        this.player.hideHitboxOverlay();
        this.player.setFlashComboVisuals(false);
        this.flashPhase = 'NONE';
        this.isFlashActive = false;
        this.isPlasmaActive = false;
        if (this.plasmaGraphics) this.plasmaGraphics.clear();
        if (this.flashGraphics) this.flashGraphics.clear();
        if (this.thunderGraphics) this.thunderGraphics.clear();
        if (this.antiCampLaserGraphics) this.antiCampLaserGraphics.clear();
        this.activeThunderBolts = [];
        this.activeAntiCampLasers = [];
        this.edgeCampTimeMs = 0;
        this.edgeEscalationLevel = 0;
        if (this.edgePenaltyActive) {
            this.edgePenaltyActive = false;
            useGameStore.getState().setEdgePenalty(false);
        }
        if (this.overloadChargeEmitter && this.overloadChargeEmitter.emitting) {
            this.overloadChargeEmitter.stop();
        }
        this.grazeParticles.setPosition(player.x, player.y);
        this.grazeParticles.explode(50); // Big explosion

        // Stop ALL Audio (BGM + Tone synths + queued native Web Audio meteor/impact SFX)
        musicManager.stop();

        // Cancel all scheduled bullet patterns, sniper volleys, thunderstorms, and in-flight tweens
        this.time.removeAllEvents();
        this.tweens.killAll();

        // Destroy any in-flight transient VFX (meteors, survival orbs, muzzle flashes) so none remain frozen
        this.activeTransientVfx.forEach((obj) => {
            try { if (obj && obj.scene) obj.destroy(); } catch { /* ignore */ }
        });
        this.activeTransientVfx.clear();

        // Freeze all bullets, orbs, gems, and physics simulation
        this.bulletManager.freezeBullets();
        if (this.goldOrbs) {
            this.goldOrbs.getChildren().forEach((o: any) => {
                o.setActive(false);
                if (o.body) o.body.setVelocity(0, 0);
            });
        }
        if (this.gemOrbs) {
            this.gemOrbs.getChildren().forEach((g: any) => {
                g.setActive(false);
                if (g.body) g.body.setVelocity(0, 0);
            });
        }
        this.physics.pause();

        // Force Clear Freeze State on Death to prevent overlap on restart
        if (this.isFreezeActive) {
            this.freezeStack = 0;
            this.isFreezeActive = false;
            this.time.timeScale = 1.0;
            this.updateFreezeSlow();
        }

        // Unlock Achievement: Bon Voyage! (First Death)
        useGameSaveStore.getState().unlockAchievement('ACH_FIRST_DEATH');
        window.dispatchEvent(new CustomEvent('mascot:death'));

        // Game Over Text removed - handled by React Overlay
        const survivalTime = this.getSurvivalTime(); // Use the robust survival time calculation
        const score = this.heatManager.getScore();
        const splitScores = this.heatManager.getSplitScores();

        // SAVE SCORE & CHECK NEW RECORD
        const trackId = musicManager.getCurrentTrackId();
        const savedScores = useGameSaveStore.getState().scores;
        // Track isCleared state (mode-aware)
        const mode = useGameStore.getState().gameMode;
        const configClearScore = this.getActiveLevelConfig(trackId)?.clearScore || 10000;
        const isCleared = mode === 'CHALLENGE'
            ? this.gameplayElapsedMs >= this.challengeDurationMs
            : (this.heatManager.getIsCleared() || score >= configClearScore);
        if (isCleared && mode === 'NORMAL') {
            useGameSaveStore.getState().unlockAchievement('ACH_FIRST_CLEAR');
            if (trackId.startsWith('10')) {
                useGameSaveStore.getState().unlockAchievement('ACH_STAGE_10_CLEAR');
            }
        }
        const modeBucket = this.getModeSavedBucket(mode);
        const currentHighScore = modeBucket[trackId]?.highScore || 0;
        const currentMaxTime = modeBucket[trackId]?.maxSurvivalTime || 0;

        const isNewRecord = score > currentHighScore;
        const isNewTimeRecord = survivalTime > currentMaxTime;

        // Persist into mode-specific score bucket
        if (score > 0 || survivalTime > 0) {
            useGameSaveStore.getState().saveModeScore(mode, trackId, score, survivalTime, isCleared);
            console.log(`[MainScene] Score Saved (${mode}) for ${trackId}: ${score} (New? ${isNewRecord}) | Time: ${survivalTime} (New? ${isNewTimeRecord})`);
        }

        window.dispatchEvent(new CustomEvent('game:over', {
            detail: {
                survivalTime,
                score,
                isNewRecord,
                isNewTimeRecord,
                scoreDetails: splitScores,
                isCleared
            }
        }));

        // Defined handlers for cleanup (restartHandler in create() already handles 'game:trigger-restart' cleanly)
        const onKeyRestart = () => {
            cleanupListeners();
            window.dispatchEvent(new CustomEvent('game:trigger-restart'));
        };

        const onKeyExit = () => {
            cleanupListeners();
            this.scene.restart(); // RESET FOR NEXT SESSION
            musicManager.stop();
            window.dispatchEvent(new CustomEvent('game:return-menu'));
        };

        const cleanupListeners = () => {
            this.input.keyboard!.off('keydown-R', onKeyRestart);
            this.input.keyboard!.off('keydown-E', onKeyExit);
        };

        // Attach keyboard shortcuts only (window events are already managed by create()'s restartHandler/onExit)
        this.input.keyboard!.once('keydown-R', onKeyRestart);
        this.input.keyboard!.once('keydown-E', onKeyExit);
    }

    private handleEndlessClear = () => {
        if (!this.player || !this.player.active) return;
        const survivalTime = this.getSurvivalTime();
        const score = this.heatManager.getScore();
        const trackId = musicManager.getCurrentTrackId();
        useGameSaveStore.getState().saveScore(trackId, score, survivalTime, true);
        useGameSaveStore.getState().unlockAchievement('ACH_FIRST_CLEAR');
        useGameSaveStore.getState().unlockAchievement('ACH_STAGE_20_CLEAR');
        window.dispatchEvent(new CustomEvent('mascot:celebrate', { detail: { durationMs: 3000 } }));
        musicManager.playPowerUp();
        musicManager.playFreezeShatter();
        console.log(`[MainScene] Endless Clear saved for ${trackId} at ${score}! Gameplay continues.`);
    };

    private processChoreographyEvents() {
        if (!this.player || !this.player.active || this.isSafetyActive || this.isLevelClearing) return;

        const trackId = musicManager.getCurrentTrackId() || 'default';
        const config = this.getActiveLevelConfig(trackId);
        const survivalSec = this.getSurvivalTime() / 1000;
        const bpm = config.bpm || musicManager.getBPM() || 128;

        const events = config.choreographyEvents;
        if (events && events.length > 0) {
            for (let i = 0; i < events.length; i++) {
                if (!this.triggeredChoreographyIndices.has(i) && survivalSec >= events[i].time) {
                    this.triggeredChoreographyIndices.add(i);
                    this.difficultyManager.triggerChoreographyEvent(
                        events[i],
                        this,
                        this.bulletManager,
                        this.laserManager,
                        bpm
                    );
                }
            }
        }

        // Stage 20 Endless Mode: continue cycling all 14 grand geometric patterns past 480s
        if (config.isEndless && survivalSec >= this.nextEndlessChoreoSec) {
            const pattern = ALL_GEOMETRIC_PATTERNS[this.endlessChoreoCounter % ALL_GEOMETRIC_PATTERNS.length];
            const endlessSpeed = Math.min(340, 290 + Math.floor(this.endlessChoreoCounter / 7) * 10);
            this.endlessChoreoCounter++;
            this.nextEndlessChoreoSec += 15;
            this.difficultyManager.triggerChoreographyEvent(
                {
                    time: survivalSec,
                    pattern,
                    params: { speed: endlessSpeed, petals: 9, arms: 10, layers: 3, repeatBeats: 8, withLasers: true },
                },
                this,
                this.bulletManager,
                this.laserManager,
                bpm
            );
        }
    }

    private handleLevelClear = () => {
        if (this.isLevelClearing || !this.player.active) return;
        this.isLevelClearing = true;
        this.levelClearBgSpeedMult = 1.0;
        console.log("[MainScene] Executing Level Clear Animation Sequence...");

        // STAGE 1: Time Freeze & Music Stop
        this.player.setActive(false); // Disable controls & collisions
        this.player.hideHitboxOverlay();
        this.player.setHeatGaugeVisible(false); // Hide orbiting heat arc before dashing into the Boss vinyl record
        if (this.antiCampLaserGraphics) this.antiCampLaserGraphics.clear();
        this.activeAntiCampLasers = [];
        if (this.edgePenaltyActive) {
            this.edgePenaltyActive = false;
            useGameStore.getState().setEdgePenalty(false);
        }
        // Force physics body to stop completely to prevent drifting
        if (this.player.body) {
            (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
        }
        this.isInvulnerable = true;
        this.bulletManager.freezeBullets(); // Stop all bullets
        musicManager.stop();
        musicManager.playTimeGlitchSound(); // Dramatic sound for time stopping

        // Accelerate Background to "Gear 5" extremely fast
        this.currentGear = 5;

        // Extract Final Scores
        const survivalTime = this.getSurvivalTime();
        const score = this.heatManager.getScore();


        const trackId = musicManager.getCurrentTrackId();
        const mode = useGameStore.getState().gameMode;
        if (mode === 'NORMAL') {
            useGameSaveStore.getState().unlockAchievement('ACH_FIRST_CLEAR');
            if (trackId.startsWith('10')) {
                useGameSaveStore.getState().unlockAchievement('ACH_STAGE_10_CLEAR');
            }
        }
        window.dispatchEvent(new CustomEvent('mascot:celebrate', { detail: { durationMs: 3000 } }));
        const savedScores = this.getModeSavedBucket(mode);
        const currentHighScore = savedScores[trackId]?.highScore || 0;
        const currentMaxTime = savedScores[trackId]?.maxSurvivalTime || 0;
        const isNewRecord = score > currentHighScore;
        const isNewTimeRecord = survivalTime > currentMaxTime;

        if (score > 0 || survivalTime > 0) {
            useGameSaveStore.getState().saveModeScore(mode, trackId, score, survivalTime, true);
        }

        // STAGE 2: Hyper-Dash / Overload Buster Breakthrough / 30% Iai Slash
        const finishClearTransition = (centerX: number, centerY: number) => {
            this.playSoftClearTransition(centerX, centerY, () => {
                window.dispatchEvent(new CustomEvent('game:over', {
                    detail: {
                        survivalTime,
                        score,
                        isNewRecord,
                        isNewTimeRecord,
                        scoreDetails: this.heatManager.getSplitScores(),
                        isCleared: true
                    }
                }));
                this.scene.pause();
            });
        };

        if (this.isDischargeActive) {
            console.log("[MainScene] Overload Buster Anime Impact Frame & Pierce Clearance triggered!");

            // 1. Condense vinyl + build pressure with subtle Camera Zoom Punch
            window.dispatchEvent(new CustomEvent('boss:condense'));
            this.tweens.add({
                targets: this.cameras.main,
                zoom: 1.08,
                duration: 380,
                ease: 'Sine.in'
            });

            this.time.delayedCall(400, () => {
                const originX = this.BOSS_TARGET_X;
                const originY = this.BOSS_TARGET_Y;
                const dx = originX - this.player.x;
                const dy = originY - this.player.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const dirX = dist > 0 ? dx / dist : 0;
                const dirY = dist > 0 ? dy / dist : -1;

                // STAGE 3A: Extended 420ms Anime Hitstop + True Negative-Color Impact Frames + Blinding Cross-Starburst!
                musicManager.stopOverloadLaserBeamSound(0.08);
                musicManager.playOverloadImpactFrameSound();
                this.spawnOverloadImpactFrame(originX, originY, () => {
                    // Snap camera zoom back with heavy kinetic punch
                    this.tweens.add({
                        targets: this.cameras.main,
                        zoom: 1.0,
                        duration: 320,
                        ease: 'Expo.out'
                    });

                    // Accelerate Background to "Gear Pierce" extremely fast
                    this.tweens.add({
                        targets: this,
                        levelClearBgSpeedMult: 6.0,
                        duration: 900,
                        ease: 'Sine.in'
                    });

                    // STAGE 3B: Shatter Boss Vinyl + Mega Laser Breakthrough Pierce!
                    musicManager.playMassiveShatterSound('OVERLOAD'); // Heroic Overload Vinyl Shatter SFX
                    window.dispatchEvent(new CustomEvent('boss:shattered'));
                    this.spawnVinylShatterVfx(originX, originY, { pierceDir: { x: dirX, y: dirY }, theme: 'OVERLOAD' });

                    // Shoot 2000 pixels in the same direction
                    const pierceTargetX = originX + dirX * 2000;
                    const pierceTargetY = originY + dirY * 2000;

                    this.tweens.add({
                        targets: this,
                        BOSS_TARGET_X: pierceTargetX,
                        BOSS_TARGET_Y: pierceTargetY,
                        duration: 200,
                        ease: 'Cubic.in'
                    });

                    // STAGE 4: Pierce Hold & Converge sequence
                    this.time.delayedCall(1100, () => {
                        (this as any).megaLaserPierceProgress = 0.5;

                        this.tweens.add({
                            targets: this,
                            megaLaserPierceProgress: 0,
                            duration: 1350,
                            ease: 'Sine.out',
                            onUpdate: () => {
                                if (Math.random() < 0.6) {
                                    const lineT = Phaser.Math.FloatBetween(0.1, 0.9);
                                    const px = this.player.x + (pierceTargetX - this.player.x) * lineT;
                                    const py = this.player.y + (pierceTargetY - this.player.y) * lineT;

                                    const p = this.add.particles(px, py, 'flare_fringe', {
                                        scale: { start: 1.5, end: 0 },
                                        alpha: { start: 1, end: 0 },
                                        lifespan: Math.random() * 800 + 400,
                                        blendMode: 'ADD',
                                        tint: [0xffffff, 0xffd700, 0xff5500],
                                        speed: { min: 10, max: 50 },
                                        emitting: false
                                    }).setDepth(90);
                                    p.explode(1, px, py);
                                    this.time.delayedCall(1200, () => p.destroy());
                                }
                            },
                            onComplete: () => {
                                if (this.dischargeParticlesEmitter) {
                                    this.dischargeParticlesEmitter.stop();
                                }
                                if ((this as any).hitLightParticlesEmitter) {
                                    (this as any).hitLightParticlesEmitter.stop();
                                }

                                // Residual molten gold & white starlight embers along the pierce line
                                for (let i = 0; i < 36; i++) {
                                    const lineT = i / 36;
                                    const offsetX = Phaser.Math.Between(-6, 6);
                                    const offsetY = Phaser.Math.Between(-6, 6);
                                    const px = this.player.x + (pierceTargetX - this.player.x) * lineT + offsetX;
                                    const py = this.player.y + (pierceTargetY - this.player.y) * lineT + offsetY;

                                    const p = this.add.particles(px, py, 'flare_fringe', {
                                        scale: { start: Phaser.Math.FloatBetween(1.0, 2.2), end: 0 },
                                        alpha: { start: 1, end: 0 },
                                        lifespan: Phaser.Math.Between(1200, 2000),
                                        blendMode: 'ADD',
                                        tint: [0xffffff, 0xffd700, 0xff8800],
                                        speed: { min: 5, max: 18 },
                                        angle: { min: 0, max: 360 },
                                        emitting: false
                                    }).setDepth(90);
                                    p.explode(1, px, py);
                                    this.time.delayedCall(2200, () => p.destroy());
                                }
                            }
                        });

                        // Soft radial bloom into settlement (lets shards & golden embers stay visible!)
                        this.time.delayedCall(1600, () => {
                            this.tweens.add({
                                targets: this,
                                levelClearBgSpeedMult: 0.1,
                                duration: 800,
                            });
                            finishClearTransition(originX, originY);
                        });
                    });
                });
            });
        } else {
            // 30% chance to trigger special Iai Slash (居合斬) breakthrough clear; 70% classic impact-vanish clear
            const isIaiSlashClear = Math.random() < 0.30;

            this.time.delayedCall(800, () => {
                const originX = this.BOSS_TARGET_X;
                const originY = this.BOSS_TARGET_Y;
                const angleToBoss = Phaser.Math.Angle.Between(this.player.x, this.player.y, originX, originY);

                this.tweens.add({
                    targets: this.player,
                    rotation: angleToBoss + Math.PI / 2,
                    duration: 200,
                    onComplete: () => {
                        const windupDist = isIaiSlashClear ? 75 : 60;
                        const pullbackX = this.player.x - Math.cos(angleToBoss) * windupDist;
                        const pullbackY = this.player.y - Math.sin(angleToBoss) * windupDist;

                        this.tweens.add({
                            targets: this,
                            levelClearBgSpeedMult: 5.0,
                            duration: isIaiSlashClear ? 700 : 800,
                            ease: 'Sine.in'
                        });

                        // Crisp nose glint + katana sheen SFX during Iai Slash wind-up
                        if (isIaiSlashClear) {
                            this.time.delayedCall(250, () => musicManager.playIaiSlashGlintSound());
                            const glint = this.add.graphics().setDepth(104).setBlendMode(Phaser.BlendModes.ADD);
                            const glintState = { p: 0 };
                            this.tweens.add({
                                targets: glintState,
                                p: 1,
                                duration: 360,
                                delay: 260,
                                ease: 'Cubic.out',
                                onUpdate: () => {
                                    const tip = this.player.getTipPosition();
                                    const a = Math.sin(glintState.p * Math.PI);
                                    const len = 46 * a;
                                    glint.clear();
                                    glint.lineStyle(2.5, 0xffffff, a);
                                    glint.beginPath();
                                    glint.moveTo(tip.x - len, tip.y);
                                    glint.lineTo(tip.x + len, tip.y);
                                    glint.moveTo(tip.x, tip.y - len * 0.7);
                                    glint.lineTo(tip.x, tip.y + len * 0.7);
                                    glint.strokePath();
                                    glint.lineStyle(5, 0x22d3ee, a * 0.5);
                                    glint.strokeCircle(tip.x, tip.y, 12 * glintState.p + 4);
                                },
                                onComplete: () => glint.destroy()
                            });
                        }

                        this.tweens.add({
                            targets: this.player,
                            x: pullbackX,
                            y: pullbackY,
                            duration: isIaiSlashClear ? 700 : 800,
                            ease: 'Sine.inOut',
                            onComplete: () => {
                                musicManager.playFlashSound();

                                const dashBeam = this.add.graphics().setDepth(99);
                                const dashTrail = this.add.particles(0, 0, 'flare_fringe', {
                                    speed: { min: 50, max: 200 },
                                    angle: (angleToBoss * 180 / Math.PI) + 180,
                                    scale: { start: 2.5, end: 0 },
                                    alpha: { start: 1, end: 0 },
                                    lifespan: 250,
                                    quantity: 6,
                                    blendMode: 'ADD',
                                    tint: isIaiSlashClear ? [0xffffff, 0x22d3ee, 0xfef08a] : 0x00ffff
                                });
                                dashTrail.startFollow(this.player);

                                if (isIaiSlashClear) {
                                    // --- 30% SPECIAL: IAI SLASH (居合斬貫穿＋唱片錯位裂開) ---
                                    const dirX = Math.cos(angleToBoss);
                                    const dirY = Math.sin(angleToBoss);
                                    const exitDist = Math.hypot(this.scale.width, this.scale.height) * 0.65;
                                    const exitX = originX + dirX * exitDist;
                                    const exitY = originY + dirY * exitDist;

                                    this.tweens.add({
                                        targets: this.player,
                                        x: exitX,
                                        y: exitY,
                                        duration: 150,
                                        ease: 'Expo.in',
                                        onUpdate: () => {
                                            dashBeam.clear();
                                            dashBeam.setBlendMode(Phaser.BlendModes.ADD);
                                            dashBeam.lineStyle(18, 0x22d3ee, 0.35);
                                            dashBeam.strokeLineShape(new Phaser.Geom.Line(pullbackX, pullbackY, this.player.x, this.player.y));
                                            dashBeam.lineStyle(6, 0xfef08a, 0.85);
                                            dashBeam.strokeLineShape(new Phaser.Geom.Line(pullbackX, pullbackY, this.player.x, this.player.y));
                                            dashBeam.lineStyle(3, 0xffffff, 1.0);
                                            dashBeam.strokeLineShape(new Phaser.Geom.Line(pullbackX, pullbackY, this.player.x, this.player.y));
                                        },
                                        onComplete: () => {
                                            dashTrail.destroy();
                                            this.player.setVisible(false);

                                            // Freeze background speed dramatically for the half-split tension beat
                                            this.tweens.add({
                                                targets: this,
                                                levelClearBgSpeedMult: 0.08,
                                                duration: 400,
                                            });

                                            // Hide DOM vinyl & immediately take over with 2 Canvas split halves sliding apart!
                                            musicManager.playIaiSlashCutSound();
                                            window.dispatchEvent(new CustomEvent('boss:shattered'));
                                            this.cameras.main.shake(120, 0.008);

                                            // Keep the razor slash line gleaming across the whole screen during tension pause
                                            const slashStartX = originX - dirX * 900;
                                            const slashStartY = originY - dirY * 900;
                                            const slashEndX = originX + dirX * 900;
                                            const slashEndY = originY + dirY * 900;
                                            dashBeam.clear();
                                            dashBeam.lineStyle(14, 0x22d3ee, 0.45);
                                            dashBeam.strokeLineShape(new Phaser.Geom.Line(slashStartX, slashStartY, slashEndX, slashEndY));
                                            dashBeam.lineStyle(4, 0xffffff, 1.0);
                                            dashBeam.strokeLineShape(new Phaser.Geom.Line(slashStartX, slashStartY, slashEndX, slashEndY));

                                            const halves = this.spawnIaiSplitVinylHalves(originX, originY, angleToBoss);

                                            // Tension beat (320ms): let player see the cleanly sliced vinyl halves slide apart!
                                            this.time.delayedCall(320, () => {
                                                halves.forEach(h => h.destroy());
                                                this.tweens.add({
                                                    targets: dashBeam,
                                                    alpha: 0,
                                                    duration: 240,
                                                    onComplete: () => dashBeam.destroy()
                                                });

                                                // BOOM! Full shatter detonation along the slash vector!
                                                musicManager.playMassiveShatterSound('IAI');
                                                this.spawnVinylShatterVfx(originX, originY, { pierceDir: { x: dirX, y: dirY }, theme: 'IAI' });

                                                this.time.delayedCall(1050, () => {
                                                    finishClearTransition(originX, originY);
                                                });
                                            });
                                        }
                                    });
                                } else {
                                    // --- 70% CLASSIC: DASH IMPACT VANISH -> CONDENSE -> SHATTER ---
                                    this.tweens.add({
                                        targets: this.player,
                                        x: originX,
                                        y: originY,
                                        duration: 150,
                                        ease: 'Cubic.in',
                                        onUpdate: () => {
                                            dashBeam.clear();
                                            dashBeam.lineStyle(4, 0x00ffff, 1.0);
                                            dashBeam.strokeLineShape(new Phaser.Geom.Line(pullbackX, pullbackY, this.player.x, this.player.y));
                                            dashBeam.lineStyle(12, 0x00ffff, 0.4);
                                            dashBeam.strokeLineShape(new Phaser.Geom.Line(pullbackX, pullbackY, this.player.x, this.player.y));
                                        },
                                        onComplete: () => {
                                            dashTrail.destroy();
                                            this.player.setVisible(false);

                                            this.tweens.add({
                                                targets: dashBeam,
                                                alpha: 0,
                                                duration: 100,
                                                onComplete: () => dashBeam.destroy()
                                            });

                                            this.tweens.add({
                                                targets: this,
                                                levelClearBgSpeedMult: 0.1,
                                                duration: 1000,
                                            });

                                            window.dispatchEvent(new CustomEvent('boss:condense'));

                                            this.time.delayedCall(1000, () => {
                                                musicManager.playMassiveShatterSound('STANDARD');
                                                window.dispatchEvent(new CustomEvent('boss:shattered'));
                                                this.spawnVinylShatterVfx(originX, originY, { theme: 'STANDARD' });

                                                this.time.delayedCall(1050, () => {
                                                    finishClearTransition(originX, originY);
                                                });
                                            });
                                        }
                                    });
                                }
                            }
                        });
                    }
                });
            });
        }
    };

    /**
     * Anime Impact Frame + Lavish Multi-Layer Cross-Starburst Explosion (十字閃焰爆炸)
     * Exclusive to Overload Buster finishing kills:
     * - 420ms dramatic multi-beat hitstop with TRUE pixel negative-color inversion + stark black/white manga ink frames
     * - Followed by a 980ms live-animated 4-layer Cross-Starburst, rotating 16-ray sunburst corona,
     *   anamorphic cinema lens flare with bokeh nodes, and crackling plasma lightning arcs!
     */
    private spawnOverloadImpactFrame(originX: number, originY: number, onComplete: () => void) {
        const { width, height } = this.scale;
        const maxSpan = Math.hypot(width, height) * 1.22;
        const canvas = this.game?.canvas;

        // 1. Stark Ink Contrast Backdrop + Radial Anime Speedlines + Fractures
        const impactBg = this.add.graphics().setDepth(110);
        const starFx = this.add.graphics().setDepth(112).setBlendMode(Phaser.BlendModes.ADD);
        const speedlineAngles = Array.from({ length: 48 }, (_, i) => (i / 48) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.032, 0.032));
        const crackAngles = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.18, 0.18));
        const sunburstAngles = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2);

        // Helper: Diamond razor ray
        const drawStarRay = (g: Phaser.GameObjects.Graphics, angle: number, length: number, halfWidth: number, color: number, alpha: number) => {
            if (length <= 1 || halfWidth <= 0.2 || alpha <= 0.005) return;
            const ca = Math.cos(angle);
            const sa = Math.sin(angle);
            const nx = -sa;
            const ny = ca;
            g.fillStyle(color, alpha);
            g.beginPath();
            g.moveTo(originX + ca * length, originY + sa * length);
            g.lineTo(originX + nx * halfWidth, originY + ny * halfWidth);
            g.lineTo(originX - ca * length, originY - sa * length);
            g.lineTo(originX - nx * halfWidth, originY - ny * halfWidth);
            g.closePath();
            g.fillPath();
        };

        // Helper: Jagged fracture / plasma lightning bolt radiating from origin
        const drawJaggedBolt = (
            g: Phaser.GameObjects.Graphics,
            angle: number,
            startR: number,
            endR: number,
            segments: number,
            jitter: number,
            lineW: number,
            color: number,
            alpha: number,
            seedOffset: number
        ) => {
            if (endR <= startR || alpha <= 0.01) return;
            const ca = Math.cos(angle);
            const sa = Math.sin(angle);
            const nx = -sa;
            const ny = ca;
            g.lineStyle(lineW, color, alpha);
            g.beginPath();
            for (let s = 0; s <= segments; s++) {
                const frac = s / segments;
                const r = startR + (endR - startR) * frac;
                const j = (s === 0 || s === segments) ? 0 : Math.sin(seedOffset + s * 2.7) * jitter * Math.sin(frac * Math.PI);
                const px = originX + ca * r + nx * j;
                const py = originY + sa * r + ny * j;
                if (s === 0) g.moveTo(px, py);
                else g.lineTo(px, py);
            }
            g.strokePath();
        };

        // Helper: Render lavish multi-layer Cross-Starburst (shared across impact peak & post-hitstop detonation)
        const renderLavishCrossStarburst = (
            g: Phaser.GameObjects.Graphics,
            scale: number,
            alpha: number,
            rotRad: number,
            arcSeed: number,
            includeBokeh: boolean
        ) => {
            if (scale <= 0.01 || alpha <= 0.01) return;
            const hLen = width * 1.28 * scale;
            const vLen = height * 1.28 * scale;
            const diagLen = maxSpan * 0.68 * scale;

            // 1. Broad soft crimson-gold central supernova bloom
            g.fillStyle(0xff1e00, alpha * 0.24);
            g.fillCircle(originX, originY, 155 * scale);
            g.fillStyle(0xff7b00, alpha * 0.34);
            g.fillCircle(originX, originY, 96 * scale);
            g.fillStyle(0xffd700, alpha * 0.55);
            g.fillCircle(originX, originY, 54 * scale);

            // 2. 16-Ray Rotating Golden Sunburst Corona (background fine starlight spikes)
            for (let i = 0; i < sunburstAngles.length; i++) {
                const a = sunburstAngles[i] + rotRad * 0.65;
                const isMajor = i % 2 === 0;
                const rayLen = (isMajor ? maxSpan * 0.46 : maxSpan * 0.29) * scale;
                const rayW = (isMajor ? 11 : 5.5) * scale;
                drawStarRay(g, a, rayLen, rayW, isMajor ? 0xff9500 : 0xffd700, alpha * (isMajor ? 0.52 : 0.38));
                drawStarRay(g, a, rayLen * 0.78, rayW * 0.4, 0xfffbeb, alpha * 0.55);
            }

            // 3. Rotating Diagonal 4-Point Flame Diamond Blades (X-axis accent)
            const diagRot = rotRad * 0.45;
            drawStarRay(g, Math.PI / 4 + diagRot, diagLen, 34 * scale, 0xff2a00, alpha * 0.64);
            drawStarRay(g, -Math.PI / 4 + diagRot, diagLen, 34 * scale, 0xff2a00, alpha * 0.64);
            drawStarRay(g, Math.PI / 4 + diagRot, diagLen * 0.94, 18 * scale, 0xffd700, alpha * 0.88);
            drawStarRay(g, -Math.PI / 4 + diagRot, diagLen * 0.94, 18 * scale, 0xffd700, alpha * 0.88);
            drawStarRay(g, Math.PI / 4 + diagRot, diagLen * 0.88, 7.5 * scale, 0xffffff, alpha * 0.98);
            drawStarRay(g, -Math.PI / 4 + diagRot, diagLen * 0.88, 7.5 * scale, 0xffffff, alpha * 0.98);

            // 4. Primary Horizon-Splitting Cross Blades (4-Layer Crimson -> Orange -> Gold -> Pure White)
            drawStarRay(g, 0, hLen, 68 * scale, 0xff1e00, alpha * 0.62);
            drawStarRay(g, Math.PI / 2, vLen, 68 * scale, 0xff1e00, alpha * 0.62);

            drawStarRay(g, 0, hLen * 0.98, 42 * scale, 0xff6b00, alpha * 0.78);
            drawStarRay(g, Math.PI / 2, vLen * 0.98, 42 * scale, 0xff6b00, alpha * 0.78);

            drawStarRay(g, 0, hLen * 0.96, 24 * scale, 0xffd700, alpha * 0.94);
            drawStarRay(g, Math.PI / 2, vLen * 0.96, 24 * scale, 0xffd700, alpha * 0.94);

            drawStarRay(g, 0, hLen * 0.94, 11.5 * scale, 0xffffff, alpha);
            drawStarRay(g, Math.PI / 2, vLen * 0.94, 11.5 * scale, 0xffffff, alpha);

            // 5. Cinema Anamorphic Horizontal Flare Ribbon + Prismatic Lens Bokeh Nodes
            g.fillStyle(0xffd700, alpha * 0.30);
            g.fillRect(0, originY - 11 * scale, width, 22 * scale);
            g.fillStyle(0xffffff, alpha * 0.72);
            g.fillRect(0, originY - 3 * scale, width, 6 * scale);

            if (includeBokeh) {
                const bokehSpecs = [
                    { dist: 145, r: 22, color: 0xffd700, a: 0.42 },
                    { dist: 255, r: 13, color: 0xff6b00, a: 0.48 },
                    { dist: 380, r: 28, color: 0x38bdf8, a: 0.28 },
                    { dist: 510, r: 16, color: 0xfffbeb, a: 0.36 }
                ];
                for (const b of bokehSpecs) {
                    const offset = b.dist * (0.75 + 0.35 * scale);
                    for (const dir of [-1, 1]) {
                        const bx = originX + dir * offset;
                        g.lineStyle(2.5, b.color, alpha * b.a);
                        g.strokeCircle(bx, originY, b.r * scale);
                        g.fillStyle(b.color, alpha * b.a * 0.28);
                        g.fillCircle(bx, originY, b.r * scale * 0.72);
                    }
                }
            }

            // 6. Crackling High-Voltage White-Gold Plasma Arcs whipping outward
            for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2 + rotRad * 0.9;
                const boltLen = (150 + (k % 3) * 75) * scale;
                drawJaggedBolt(g, a, 24 * scale, boltLen, 6, 22 * scale, 4.2, 0xff9500, alpha * 0.72, arcSeed + k * 4.1);
                drawJaggedBolt(g, a, 24 * scale, boltLen * 0.92, 6, 18 * scale, 1.8, 0xffffff, alpha * 0.96, arcSeed + k * 4.1);
            }

            // 7. Blinding White-Hot Star Core + Double Razor Halo Rings
            g.lineStyle(4.5, 0xffd700, alpha * 0.88);
            g.strokeCircle(originX, originY, 44 * scale);
            g.lineStyle(2.2, 0xffffff, alpha * 0.96);
            g.strokeCircle(originX, originY, 68 * scale);
            g.fillStyle(0xffffff, alpha);
            g.fillCircle(originX, originY, 30 * scale);
        };

        // Dramatic Hitstop Camera Punch-In (zoom 1.08 -> 1.15) & Heavy Rumble
        this.tweens.add({
            targets: this.cameras.main,
            zoom: 1.15,
            duration: 95,
            ease: 'Expo.out'
        });
        this.cameras.main.shake(680, 0.025);

        const state = { t: 0 };
        this.tweens.add({
            targets: state,
            t: 1,
            duration: 420, // Extended 420ms anime hitstop & multi-beat negative-color impact frames!
            ease: 'Linear',
            onUpdate: () => {
                const t = state.t;
                impactBg.clear();
                starFx.clear();

                // Phase A (0.00..0.31, ~130ms): TRUE pixel negative-color hitstop over live scene + razor ink lines
                // Phase B (0.31..0.58, ~115ms): Stark pitch-black manga ink frame with white/crimson-gold speedlines
                // Phase C (0.58..0.87, ~120ms): Blinding white-gold inverse frame with pitch-black/crimson speedlines
                // Phase D (0.87..1.00,  ~55ms): Final sharp negative-color electric rebound before full-color supernova!
                const isNegativeA = t < 0.31;
                const isBlackInkB = t >= 0.31 && t < 0.58;
                const isWhiteInverseC = t >= 0.58 && t < 0.87;
                const isNegativeD = t >= 0.87;

                if (canvas) {
                    if (isNegativeA) {
                        canvas.style.filter = 'invert(1) contrast(1.65) saturate(1.35)';
                    } else if (isNegativeD) {
                        canvas.style.filter = 'invert(0.92) contrast(1.5) saturate(1.25)';
                    } else {
                        canvas.style.filter = '';
                    }
                }

                // Backdrop fill
                if (isBlackInkB) {
                    impactBg.fillStyle(0x04010a, 0.94);
                    impactBg.fillRect(0, 0, width, height);
                } else if (isWhiteInverseC) {
                    impactBg.fillStyle(0xfff9ea, 0.95);
                    impactBg.fillRect(0, 0, width, height);
                } else if (isNegativeA) {
                    // Dark translucent vignette so negative-inverted laser & vinyl pop vividly!
                    impactBg.fillStyle(0x0a0414, 0.30);
                    impactBg.fillRect(0, 0, width, height);
                } else {
                    impactBg.fillStyle(0xffffff, 0.42);
                    impactBg.fillRect(0, 0, width, height);
                }

                // Twin Chromatic RGB Edge Slashes (wide anime frame border impact)
                const edgeW = isWhiteInverseC ? 16 : 12;
                impactBg.fillStyle(0xff1e00, isNegativeA ? 0.45 : 0.34);
                impactBg.fillRect(0, 0, edgeW, height);
                impactBg.fillStyle(0x00f5ff, isNegativeA ? 0.45 : 0.30);
                impactBg.fillRect(width - edgeW, 0, edgeW, height);

                // 48 Razor Radial Anime Speedlines focusing on the Boss Vinyl
                const lineJitter = Math.floor(t * 14) * 0.008;
                for (let i = 0; i < speedlineAngles.length; i++) {
                    const ang = speedlineAngles[i] + (i % 2 === 0 ? lineJitter : -lineJitter);
                    const innerR = (isWhiteInverseC ? 46 : 60) + (i % 4) * 26;
                    const outerR = maxSpan;
                    let lineColor: number;
                    if (isWhiteInverseC) {
                        lineColor = i % 5 === 0 ? 0xdc2626 : 0x07030c;
                    } else if (isBlackInkB) {
                        lineColor = i % 3 === 0 ? 0xffd700 : i % 3 === 1 ? 0xffffff : 0xff2a00;
                    } else {
                        lineColor = i % 2 === 0 ? 0xffffff : 0xffd700;
                    }
                    const lineW = i % 4 === 0 ? 5.5 : i % 2 === 0 ? 3.0 : 1.6;
                    const lineAlpha = isNegativeA ? 0.78 : 0.94;
                    impactBg.lineStyle(lineW, lineColor, lineAlpha);
                    impactBg.beginPath();
                    impactBg.moveTo(originX + Math.cos(ang) * innerR, originY + Math.sin(ang) * innerR);
                    impactBg.lineTo(originX + Math.cos(ang) * outerR, originY + Math.sin(ang) * outerR);
                    impactBg.strokePath();
                }

                // Stark Silhouette Vinyl Core + Jagged Spatial Fracture Cracks
                const coreR = 46 + t * 56;
                if (isBlackInkB || isWhiteInverseC) {
                    impactBg.fillStyle(isWhiteInverseC ? 0x07020c : 0xffffff, 0.96);
                    impactBg.fillCircle(originX, originY, coreR * 0.76);
                    impactBg.lineStyle(7, isWhiteInverseC ? 0xef2300 : 0xffd700, 0.98);
                    impactBg.strokeCircle(originX, originY, coreR);
                    impactBg.lineStyle(2.5, isWhiteInverseC ? 0x07020c : 0xffffff, 0.9);
                    impactBg.strokeCircle(originX, originY, coreR * 1.48);
                }

                // 10 Jagged Spatial Crack Bolts ripping outward from the Boss Vinyl
                const crackLen = 95 + t * 260;
                const crackColor = isWhiteInverseC ? 0x09030e : 0xffffff;
                const crackGlow = isWhiteInverseC ? 0xef2300 : 0xffd700;
                for (let c = 0; c < crackAngles.length; c++) {
                    drawJaggedBolt(impactBg, crackAngles[c], 22, crackLen, 5, 20, 5.5, crackGlow, 0.85, c * 3.1 + Math.floor(t * 10));
                    drawJaggedBolt(impactBg, crackAngles[c], 22, crackLen * 0.95, 5, 16, 2.2, crackColor, 0.98, c * 3.1 + Math.floor(t * 10));
                }

                // Cross-Starburst ignition crescendo across Phases B, C, D (builds from pinhole -> blinding climax!)
                let burstScale = 0.22 + t * 0.32;
                if (isBlackInkB) {
                    const pB = (t - 0.31) / 0.27;
                    burstScale = Phaser.Math.Linear(0.38, 0.92, Phaser.Math.Easing.Cubic.Out(pB));
                } else if (isWhiteInverseC) {
                    const pC = (t - 0.58) / 0.29;
                    burstScale = Phaser.Math.Linear(0.92, 1.24, Phaser.Math.Easing.Back.Out(pC));
                } else if (isNegativeD) {
                    burstScale = 1.26;
                }
                renderLavishCrossStarburst(starFx, burstScale, isNegativeA ? 0.65 : 1.0, t * 0.42, t * 18, !isNegativeA);
            },
            onComplete: () => {
                if (canvas) {
                    canvas.style.filter = '';
                }
                impactBg.destroy();

                // Live-Animated 980ms Cross-Starburst Afterglow & Supernova Flare Evolution!
                const flareState = { p: 0 };
                this.tweens.add({
                    targets: flareState,
                    p: 1,
                    duration: 980,
                    ease: 'Cubic.out',
                    onUpdate: () => {
                        const p = flareState.p;
                        starFx.clear();
                        // Expands dramatically from 1.28 -> 1.55 while tapering gracefully to blinding razor filaments
                        const flareScale = Phaser.Math.Linear(1.28, 1.58, p);
                        const flareAlpha = Math.pow(Math.max(0, 1 - p), 1.45);
                        const rot = 0.42 + p * 0.55;
                        renderLavishCrossStarburst(starFx, flareScale, flareAlpha, rot, 18 + p * 26, true);
                    },
                    onComplete: () => starFx.destroy()
                });

                onComplete();
            }
        });
    }

    /**
     * Spawns two matching halves of the Boss Vinyl Record split along the Iai Slash axis,
     * with glowing molten cut edges that dramatically slide apart before full detonation.
     */
    private spawnIaiSplitVinylHalves(originX: number, originY: number, slashAngle: number): Phaser.GameObjects.Graphics[] {
        const outerR = 48;
        const labelR = 20;
        const innerR = 4;
        const halves: Phaser.GameObjects.Graphics[] = [];

        const perpX = -Math.sin(slashAngle);
        const perpY = Math.cos(slashAngle);
        const alongX = Math.cos(slashAngle);
        const alongY = Math.sin(slashAngle);

        for (let side = 0; side < 2; side++) {
            const sign = side === 0 ? 1 : -1;
            const a0 = slashAngle + (side === 0 ? 0 : Math.PI);
            const a1 = a0 + Math.PI;
            const half = this.add.graphics({ x: originX, y: originY }).setDepth(103);

            // 1. Dark vinyl semicircle
            half.fillStyle(0x111827, 0.98);
            half.beginPath();
            half.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
            half.arc(0, 0, outerR, a0, a1, false);
            half.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
            half.closePath();
            half.fillPath();

            // 2. Inner colored center label semicircle
            half.fillStyle(side === 0 ? 0x22d3ee : 0xf59e0b, 0.92);
            half.beginPath();
            half.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
            half.arc(0, 0, labelR, a0, a1, false);
            half.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
            half.closePath();
            half.fillPath();

            // 3. Concentric vinyl grooves
            half.lineStyle(1, 0x64748b, 0.5);
            for (const gr of [27, 34, 41]) {
                half.beginPath();
                half.arc(0, 0, gr, a0 + 0.04, a1 - 0.04, false);
                half.strokePath();
            }

            // 4. Molten glowing cyan-white cut diameter edge
            half.lineStyle(5, 0x22d3ee, 0.6);
            half.beginPath();
            half.moveTo(Math.cos(a0) * outerR, Math.sin(a0) * outerR);
            half.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
            half.strokePath();
            half.lineStyle(2.2, 0xffffff, 1.0);
            half.beginPath();
            half.moveTo(Math.cos(a0) * outerR, Math.sin(a0) * outerR);
            half.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
            half.strokePath();

            // Dramatic offset shear-slide apart along & perpendicular to the slash cut
            this.tweens.add({
                targets: half,
                x: originX + perpX * (16 * sign) + alongX * (10 * sign),
                y: originY + perpY * (16 * sign) + alongY * (10 * sign),
                rotation: 0.14 * sign,
                duration: 290,
                ease: 'Cubic.out'
            });

            halves.push(half);
        }

        return halves;
    }

    /**
     * Clean Dark-Veil Clear Transition: smoothly fades the slow-motion shattering vinyl shards
     * and stardust directly into the Settlement screen without spawning a delayed second flash/halo.
     */
    private playSoftClearTransition(_originX: number, _originY: number, onComplete: () => void) {
        const { width, height } = this.scale;
        const veil = this.add.graphics().setDepth(109);
        const state = { p: 0 };

        this.tweens.add({
            targets: state,
            p: 1,
            duration: 650,
            ease: 'Sine.inOut',
            onUpdate: () => {
                const p = state.p;
                veil.clear();
                const veilAlpha = (p * p) * 0.86;
                veil.fillStyle(0x050814, veilAlpha);
                veil.fillRect(0, 0, width, height);
            },
            onComplete: () => {
                veil.destroy();
                onComplete();
            }
        });
    }

    /**
     * Enhanced 4-Layer Vinyl Shatter VFX:
     * - Layer 2: Impact hitstop flash + camera shake + razor burst sparks
     * - Layer 3: 20 irregular big + splinter tumbling vinyl shards + 14 glowing neon musical notes (♪/♫) with slow-mo drift
     * - Layer 4: 32-Bar Radial EQ Sonic Shockwave sweeping across the arena & purifying every frozen bullet into stardust
     */
    private spawnVinylShatterVfx(
        originX: number,
        originY: number,
        options?: { pierceDir?: { x: number; y: number }; theme?: 'STANDARD' | 'IAI' | 'OVERLOAD' }
    ) {
        const pierceDir = options?.pierceDir;
        const theme = options?.theme ?? 'STANDARD';
        const { width, height } = this.scale;

        // --- LAYER 2: Crisp Impact Shake & Theme-Matched Flash ---
        this.cameras.main.shake(theme === 'OVERLOAD' ? 560 : 360, theme === 'OVERLOAD' ? 0.022 : 0.014);

        const impactFlashColor = theme === 'OVERLOAD' ? 0xffe4b5 : theme === 'IAI' ? 0xcffafe : 0xe0f2fe;
        const impactFlash = this.add.graphics().setDepth(105);
        impactFlash.fillStyle(impactFlashColor, theme === 'OVERLOAD' ? 0.48 : 0.42);
        impactFlash.fillRect(0, 0, width, height);
        this.tweens.add({
            targets: impactFlash,
            alpha: 0,
            duration: theme === 'OVERLOAD' ? 260 : 160,
            ease: 'Quad.out',
            onComplete: () => impactFlash.destroy()
        });

        // OVERLOAD Exclusive Supernova Fireball & Molten Plasma Core Explosion!
        if (theme === 'OVERLOAD') {
            const novaFx = this.add.graphics({ x: originX, y: originY }).setDepth(103).setBlendMode(Phaser.BlendModes.ADD);
            const novaState = { p: 0 };
            this.tweens.add({
                targets: novaState,
                p: 1,
                duration: 680,
                ease: 'Expo.out',
                onUpdate: () => {
                    const p = novaState.p;
                    const inv = Math.max(0, 1 - p);
                    novaFx.clear();
                    // Expanding molten crimson outer fireball
                    const rOuter = 38 + p * 310;
                    novaFx.fillStyle(0xef2300, inv * inv * 0.46);
                    novaFx.fillCircle(0, 0, rOuter);
                    // Blazing orange-gold plasma dome
                    const rMid = 26 + p * 215;
                    novaFx.fillStyle(0xff8c00, inv * 0.54);
                    novaFx.fillCircle(0, 0, rMid);
                    // White-hot inner flash core
                    const rCore = 18 + p * 120;
                    novaFx.fillStyle(0xfffbeb, inv * inv * 0.85);
                    novaFx.fillCircle(0, 0, rCore);
                    // Molten shock corona rim
                    novaFx.lineStyle(18 * inv + 2, 0xffd700, inv * 0.82);
                    novaFx.strokeCircle(0, 0, rOuter * 0.92);
                },
                onComplete: () => novaFx.destroy()
            });
        }

        const sparkPalette = theme === 'OVERLOAD'
            ? [0xffffff, 0xffd700, 0xff6b35, 0xef2300]
            : theme === 'IAI'
                ? [0xffffff, 0x22d3ee, 0xfef08a, 0x38bdf8]
                : [0xffffff, 0x67e8f9, 0xfde047, 0xff6b35];

        const shatterSparks = this.add.particles(originX, originY, 'flare_fringe', {
            speed: theme === 'OVERLOAD' ? { min: 220, max: 1750 } : { min: 260, max: 1450 },
            angle: { min: 0, max: 360 },
            scaleX: theme === 'OVERLOAD' ? { start: 4.2, end: 0 } : { start: 3.2, end: 0 },
            scaleY: theme === 'OVERLOAD' ? { start: 0.6, end: 0 } : { start: 0.45, end: 0 },
            blendMode: 'ADD',
            lifespan: theme === 'OVERLOAD' ? { min: 650, max: 1650 } : { min: 550, max: 1350 },
            gravityY: 0,
            alpha: { start: 1, end: 0 },
            tint: sparkPalette,
            emitting: false
        }).setDepth(100);
        shatterSparks.explode(theme === 'OVERLOAD' ? 340 : 220);
        this.time.delayedCall(theme === 'OVERLOAD' ? 1800 : 1500, () => shatterSparks.destroy());

        // OVERLOAD Exclusive Drifting Golden-Crimson Supernova Ember & Stardust Shower
        if (theme === 'OVERLOAD') {
            const emberShower = this.add.particles(originX, originY, 'flare_fringe', {
                speed: { min: 70, max: 520 },
                angle: { min: 0, max: 360 },
                scale: { start: 1.5, end: 0 },
                blendMode: 'ADD',
                lifespan: { min: 950, max: 1900 },
                gravityY: 60,
                alpha: { start: 1, end: 0 },
                tint: [0xffffff, 0xfde047, 0xff9500, 0xef2300],
                emitting: false
            }).setDepth(104);
            emberShower.explode(95);
            this.time.delayedCall(2000, () => emberShower.destroy());
        }

        // --- LAYER 3A: Irregular Big Chunks + Razor Splinters (Burst -> Slow-Mo Drift) ---
        const shardCount = theme === 'OVERLOAD' ? 28 : 20;
        const outerR = 48;
        const labelR = 20;
        const innerR = 4;
        const labelPalette = theme === 'OVERLOAD'
            ? [0xffd700, 0xf97316, 0xef4444, 0xfef08a]
            : [0x22d3ee, 0xf59e0b, 0xf43f5e, 0xa855f7];
        const rimColor = theme === 'OVERLOAD' ? 0xfde047 : theme === 'IAI' ? 0x67e8f9 : 0xe0f2fe;

        // Mix of 6 big dramatic vinyl chunks + 14 smaller sharp splinters
        const rawWeights: number[] = [];
        let weightSum = 0;
        for (let i = 0; i < shardCount; i++) {
            const isBigChunk = i % 3 === 0;
            const w = isBigChunk ? Phaser.Math.FloatBetween(1.45, 2.2) : Phaser.Math.FloatBetween(0.45, 0.95);
            rawWeights.push(w);
            weightSum += w;
        }

        let currentAngle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        for (let i = 0; i < shardCount; i++) {
            const isBigChunk = i % 3 === 0;
            const span = (rawWeights[i] / weightSum) * Math.PI * 2;
            const a0 = currentAngle;
            const a1 = currentAngle + span;
            const midA = (a0 + a1) * 0.5;
            currentAngle = a1;

            const shard = this.add.graphics({ x: originX, y: originY }).setDepth(102);
            const rOut = outerR * (isBigChunk ? Phaser.Math.FloatBetween(0.96, 1.12) : Phaser.Math.FloatBetween(0.76, 1.02));
            const rIn = isBigChunk ? innerR : Phaser.Math.FloatBetween(10, 22);
            const steps = 5;

            // 1. Dark glossy vinyl body
            shard.fillStyle(0x111827, 0.96);
            shard.beginPath();
            shard.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
            for (let s = 0; s <= steps; s++) {
                const a = a0 + (span * s) / steps;
                shard.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
            }
            shard.lineTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
            shard.closePath();
            shard.fillPath();

            // 2. Inner colored album label slice (if shard reaches label radius)
            if (rIn < labelR) {
                const accentColor = labelPalette[i % labelPalette.length];
                shard.fillStyle(accentColor, 0.92);
                shard.beginPath();
                shard.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
                for (let s = 0; s <= 3; s++) {
                    const a = a0 + (span * s) / 3;
                    shard.lineTo(Math.cos(a) * labelR, Math.sin(a) * labelR);
                }
                shard.lineTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
                shard.closePath();
                shard.fillPath();
            }

            // 3. Concentric vinyl micro-grooves
            shard.lineStyle(1, 0x64748b, 0.45);
            for (const gr of [27, 34, 41]) {
                if (gr > rIn && gr < rOut) {
                    shard.beginPath();
                    shard.arc(0, 0, gr, a0 + 0.03, a1 - 0.03, false);
                    shard.strokePath();
                }
            }

            // 4. Molten / Electric glowing fractured edge
            shard.lineStyle(isBigChunk ? 2.2 : 1.5, rimColor, 0.96);
            shard.beginPath();
            shard.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
            shard.lineTo(Math.cos(a0) * rOut, Math.sin(a0) * rOut);
            shard.moveTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
            shard.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
            shard.strokePath();

            // Fast explosive burst that smoothly decelerates into dreamy slow-mo drift
            const blastDist = isBigChunk ? Phaser.Math.FloatBetween(240, 560) : Phaser.Math.FloatBetween(360, 860);
            let vx = Math.cos(midA) * blastDist;
            let vy = Math.sin(midA) * blastDist;
            if (pierceDir) {
                vx += pierceDir.x * Phaser.Math.FloatBetween(160, 380);
                vy += pierceDir.y * Phaser.Math.FloatBetween(160, 380);
            } else {
                vy += Phaser.Math.FloatBetween(100, 260);
            }

            const spinAmount = Phaser.Math.FloatBetween(4.5, 11.5) * (Math.random() < 0.5 ? 1 : -1);
            const dur = Phaser.Math.Between(1250, 1850); // Longer slow-mo tail!

            this.tweens.add({
                targets: shard,
                x: originX + vx,
                y: originY + vy,
                rotation: spinAmount,
                alpha: { from: 1, to: 0 },
                duration: dur,
                ease: 'Quart.out', // Fast launch -> graceful slow-mo hang time
                onComplete: () => shard.destroy()
            });

            this.tweens.add({
                targets: shard,
                scaleY: { from: 1, to: -0.85 },
                duration: Phaser.Math.Between(180, 320),
                yoyo: true,
                repeat: 3,
                ease: 'Sine.inOut'
            });
        }

        // --- LAYER 3B: Glowing Flying Musical Notes (♪ / ♫ / ♬) ---
        const noteGlyphs = ['♪', '♫', '♬'];
        const noteHexColors = theme === 'OVERLOAD'
            ? ['#fffbeb', '#fde047', '#fb923c', '#f87171']
            : theme === 'IAI'
                ? ['#ffffff', '#67e8f9', '#fef08a', '#38bdf8']
                : ['#ffffff', '#67e8f9', '#fde047', '#f472b6'];

        const noteCount = theme === 'OVERLOAD' ? 22 : 14;
        for (let n = 0; n < noteCount; n++) {
            const ang = (n / noteCount) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.22, 0.22);
            const dist = Phaser.Math.FloatBetween(160, 440);
            const colorHex = noteHexColors[n % noteHexColors.length];
            const note = this.add.text(originX, originY, noteGlyphs[n % noteGlyphs.length], {
                fontFamily: 'monospace',
                fontSize: `${Phaser.Math.Between(20, 34)}px`,
                fontStyle: 'bold',
                color: colorHex,
                shadow: { offsetX: 0, offsetY: 0, color: colorHex, blur: 12, fill: true, stroke: true }
            }).setOrigin(0.5).setDepth(104).setBlendMode(Phaser.BlendModes.ADD);

            this.tweens.add({
                targets: note,
                x: originX + Math.cos(ang) * dist,
                y: originY + Math.sin(ang) * dist + Phaser.Math.FloatBetween(30, 120),
                rotation: Phaser.Math.FloatBetween(-1.4, 1.4),
                scale: { from: 0.6, to: 1.25 },
                alpha: { from: 1, to: 0 },
                duration: Phaser.Math.Between(1100, 1750),
                ease: 'Quart.out',
                onComplete: () => note.destroy()
            });
        }

        // --- LAYER 4: 32-Bar Radial EQ Sonic Shockwave + Enemy Bullet Stardust Purification ---
        const maxRadius = Math.hypot(width, height) * 0.98;
        const purifyEmitter = this.add.particles(0, 0, 'flare_fringe', {
            speed: { min: 45, max: 190 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.05, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: { min: 420, max: 850 },
            blendMode: 'ADD',
            tint: sparkPalette,
            maxAliveParticles: 320,
            emitting: false
        }).setDepth(101);

        const primaryRing = this.add.graphics({ x: originX, y: originY }).setDepth(101).setBlendMode(Phaser.BlendModes.ADD);
        const primaryData = { radius: 24, alpha: 1 };
        const eqBars = 32;
        const eqPhases = Array.from({ length: eqBars }, (_, i) => i * 0.65 + Phaser.Math.FloatBetween(0, 1.5));
        const primaryAuraColor = theme === 'OVERLOAD' ? 0xff5500 : 0x22d3ee;
        const primaryEqColor = theme === 'OVERLOAD' ? 0xffd700 : 0x67e8f9;
        let purifiedCount = 0;

        this.tweens.add({
            targets: primaryData,
            radius: maxRadius,
            alpha: 0,
            duration: 840,
            ease: 'Cubic.out',
            onUpdate: () => {
                primaryRing.clear();
                // Outer sonic aura
                primaryRing.lineStyle(14 * primaryData.alpha + 2, primaryAuraColor, primaryData.alpha * 0.42);
                primaryRing.strokeCircle(0, 0, primaryData.radius);
                // Crisp bright sonic crest
                primaryRing.lineStyle(3.5 * primaryData.alpha + 1, 0xffffff, primaryData.alpha * 0.95);
                primaryRing.strokeCircle(0, 0, primaryData.radius);

                // 32 Radial EQ Frequency Spikes pulsing around the expanding sonic wave!
                const tNow = this.time.now * 0.014;
                primaryRing.lineStyle(3, primaryEqColor, primaryData.alpha * 0.85);
                primaryRing.beginPath();
                for (let b = 0; b < eqBars; b++) {
                    const a = (b / eqBars) * Math.PI * 2;
                    const barHeight = (14 + 28 * (0.5 + 0.5 * Math.sin(tNow + eqPhases[b]))) * primaryData.alpha;
                    const r0 = primaryData.radius + 3;
                    const r1 = r0 + barHeight;
                    primaryRing.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
                    primaryRing.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
                }
                primaryRing.strokePath();

                // Sweep & purify every frozen enemy bullet inside the shockwave front!
                if (this.bulletManager) {
                    const rSq = primaryData.radius * primaryData.radius;
                    const children = this.bulletManager.getGroup().getChildren();
                    for (let i = 0; i < children.length; i++) {
                        const b = children[i] as any;
                        if (!b.visible) continue;
                        const bdx = b.x - originX;
                        const bdy = b.y - originY;
                        if (bdx * bdx + bdy * bdy <= rSq) {
                            const bx = b.x;
                            const by = b.y;
                            if (typeof b.disableBody === 'function') {
                                b.disableBody(true, true);
                            } else {
                                b.setVisible(false);
                                b.setActive(false);
                            }
                            purifiedCount++;
                            if (purifiedCount <= 100 || purifiedCount % 2 === 0) {
                                purifyEmitter.explode(3, bx, by);
                            }
                        }
                    }
                }
            },
            onComplete: () => {
                primaryRing.destroy();
                this.time.delayedCall(900, () => purifyEmitter.destroy());
            }
        });

        // Secondary harmonic echo ripple (+90ms delay for OVERLOAD, +110ms otherwise)
        this.time.delayedCall(theme === 'OVERLOAD' ? 90 : 110, () => {
            const echoRing = this.add.graphics({ x: originX, y: originY }).setDepth(101).setBlendMode(Phaser.BlendModes.ADD);
            const echoData = { radius: 18, alpha: 0.9 };
            const echoOuterColor = theme === 'OVERLOAD' ? 0xef2300 : 0xf472b6;
            this.tweens.add({
                targets: echoData,
                radius: maxRadius * (theme === 'OVERLOAD' ? 1.02 : 0.88),
                alpha: 0,
                duration: theme === 'OVERLOAD' ? 1050 : 940,
                ease: 'Quart.out',
                onUpdate: () => {
                    echoRing.clear();
                    echoRing.lineStyle((theme === 'OVERLOAD' ? 11 : 7) * echoData.alpha + 1, echoOuterColor, echoData.alpha * 0.55);
                    echoRing.strokeCircle(0, 0, echoData.radius);
                    echoRing.lineStyle(theme === 'OVERLOAD' ? 3 : 2, 0xfef08a, echoData.alpha * 0.88);
                    echoRing.strokeCircle(0, 0, Math.max(4, echoData.radius - 6));
                },
                onComplete: () => echoRing.destroy()
            });
        });

        // OVERLOAD Exclusive Third Segmented Mach-Diamond Golden Shockwave (+185ms)
        if (theme === 'OVERLOAD') {
            this.time.delayedCall(185, () => {
                const machRing = this.add.graphics({ x: originX, y: originY }).setDepth(102).setBlendMode(Phaser.BlendModes.ADD);
                const machData = { radius: 22, alpha: 0.95, rot: 0 };
                this.tweens.add({
                    targets: machData,
                    radius: maxRadius * 0.92,
                    alpha: 0,
                    rot: 0.65,
                    duration: 1120,
                    ease: 'Quart.out',
                    onUpdate: () => {
                        machRing.clear();
                        const segs = 12;
                        const span = (Math.PI * 2) / segs;
                        machRing.lineStyle(5 * machData.alpha + 1, 0xffd700, machData.alpha * 0.85);
                        for (let s = 0; s < segs; s++) {
                            const a0 = machData.rot + s * span + 0.07;
                            const a1 = machData.rot + (s + 1) * span - 0.14;
                            machRing.beginPath();
                            machRing.arc(0, 0, machData.radius, a0, a1, false);
                            machRing.strokePath();
                        }
                        machRing.lineStyle(2, 0xffffff, machData.alpha * 0.9);
                        machRing.strokeCircle(0, 0, machData.radius * 0.96);
                    },
                    onComplete: () => machRing.destroy()
                });
            });
        }
    }

    private spawnFlashComboMeteor(startX: number, startY: number, scoreAward: number, initialAngle?: number) {
        // Visually Explosive Muzzle Flash at Spawn Point
        const flash = this.add.image(startX, startY, 'flare_fringe')
            .setTint(0xffaa00) // Golden/Orange
            .setBlendMode('ADD')
            .setDepth(84)
            .setScale(1);
        this.activeTransientVfx.add(flash);

        this.tweens.add({
            targets: flash,
            scale: 2.0,
            alpha: 0,
            duration: 250,
            ease: 'Expo.out',
            onComplete: () => {
                this.activeTransientVfx.delete(flash);
                flash.destroy();
            }
        });

        // Create Graphic (Meteor Core)
        const projectile = this.add.graphics({ x: startX, y: startY }).setDepth(85);
        this.activeTransientVfx.add(projectile);
        const coreColors = [0xff0000, 0x0055ff, 0x00ff00, 0xaa00ff, 0xffff00, 0xffffff]; // Red, Blue, Green, Purple, Yellow, White
        const coreColor = Phaser.Utils.Array.GetRandom(coreColors) as number;

        projectile.fillStyle(coreColor, 1);
        projectile.fillCircle(0, 0, 4);
        projectile.lineStyle(2, 0xffaa00, 1); // Keep golden halo
        projectile.strokeCircle(0, 0, 6);

        // Calculate Flight Path
        const dist = Phaser.Math.Distance.Between(startX, startY, this.BOSS_TARGET_X, this.BOSS_TARGET_Y);
        const duration = (dist / 1200) * 1000; // Fast!
        let trailTick = 0;

        if (initialAngle !== undefined) {
            // Apply randomized spread cone
            const spreadAngle = initialAngle + (Math.random() - 0.5) * (Math.PI / 1.5); // ~120 degree cone
            const spreadDist = Phaser.Math.Between(150, 400); // Shoot out by 150~400 px

            const ctrlX = startX + Math.cos(spreadAngle) * spreadDist;
            const ctrlY = startY + Math.sin(spreadAngle) * spreadDist;

            const curve = new Phaser.Curves.QuadraticBezier(
                new Phaser.Math.Vector2(startX, startY),
                new Phaser.Math.Vector2(ctrlX, ctrlY),
                new Phaser.Math.Vector2(this.BOSS_TARGET_X, this.BOSS_TARGET_Y)
            );

            const pathConfig = { t: 0 };
            const curveDur = duration + 300 + Math.random() * 200; // Extra time for the curve

            this.tweens.add({
                targets: pathConfig,
                t: 1,
                duration: curveDur,
                ease: 'Sine.inOut',
                onUpdate: () => {
                    const point = curve.getPoint(pathConfig.t);
                    projectile.setPosition(point.x, point.y);
                    if (++trailTick % 2 === 0 && this.meteorTrailEmitter) {
                        this.meteorTrailEmitter.emitParticleAt(point.x, point.y);
                    }
                },
                onComplete: () => {
                    this.activeTransientVfx.delete(projectile);
                    projectile.destroy();
                    if (this.player && this.player.active) {
                        musicManager.playMeteorImpactSound();
                        this.triggerBossHitVisuals(scoreAward, false, 'FLASH_GRAZE');
                    }
                }
            });
        } else {
            this.tweens.add({
                targets: projectile,
                x: this.BOSS_TARGET_X,
                y: this.BOSS_TARGET_Y,
                duration: duration,
                ease: 'Power2', // Accelerate slightly
                onUpdate: () => {
                    if (++trailTick % 2 === 0 && this.meteorTrailEmitter) {
                        this.meteorTrailEmitter.emitParticleAt(projectile.x, projectile.y);
                    }
                },
                onComplete: () => {
                    this.activeTransientVfx.delete(projectile);
                    projectile.destroy();
                    if (this.player && this.player.active) {
                        musicManager.playMeteorImpactSound();
                        this.triggerBossHitVisuals(scoreAward, false, 'FLASH_GRAZE');
                    }
                }
            });
        }
    }

    private processSniperLogic(time: number) {
        if (!this.player.active) return;

        // SAFETY CHECK: No bullets in first 2 seconds
        if (this.isSafetyActive) return;

        if (time < this.nextSniperTime) return;

        // Config Check
        const trackId = musicManager.getCurrentTrackId() || 'default';
        const config = this.getActiveLevelConfig(trackId);
        const sched = config.patternSchedule['SNIPER'];

        // If disabled or not ready, skip
        if (sched === undefined) return;
        let start = -1;
        let end: number | undefined;
        if (typeof sched === 'number') {
            start = sched;
        } else if (typeof sched === 'object' && sched !== null) {
            start = sched.start;
            end = sched.end;
        }

        const survivalSec = this.getSurvivalTime() / 1000;
        if (start < 0 || survivalSec < start) return;
        if (end !== undefined && end >= 0 && survivalSec > end) return;

        const bpm = musicManager.getBPM();

        // Map BPM to Difficulty
        // 80 BPM -> t=0 :: 120 BPM -> t=0.4 :: 180 BPM -> t=1
        // Scaling: (bpm - 80) / 100.
        const t = Phaser.Math.Clamp((bpm - 80) / 100, 0, 1);

        // Interval: 80bpm -> 3s-5s; 180bpm -> 5s-10s
        const minInt = Phaser.Math.Linear(3000, 5000, t);
        const maxInt = Phaser.Math.Linear(5000, 10000, t);
        const interval = Phaser.Math.FloatBetween(minInt, maxInt);

        this.nextSniperTime = time + interval;

        // Count: 80bpm -> 16 bullets; 180bpm -> 2 bullets
        // Inverse Lerp: 1.0 - t is incorrect for Linear(16, 2, t)
        // Linear(16, 2, t) means at t=0 (80bpm) -> 16. at t=1 (180bpm) -> 2.
        const count = Math.round(Phaser.Math.Linear(16, 2, t));

        // Fire Salvo
        this.fireSniperSalvo(count);
    }

    private fireSniperSalvo(count: number) {
        if (!this.player) return;

        // Cap count at 12
        if (count > 12) count = 12;

        const { width, height } = this.scale;

        // Pick edge for spawning
        const edge = Phaser.Math.Between(0, 3);
        let sx = 0, sy = 0;

        // Spawn slightly visible so '!' can be seen
        switch (edge) {
            case 0: sx = Phaser.Math.Between(50, width - 50); sy = 40; break; // Top
            case 1: sx = Phaser.Math.Between(50, width - 50); sy = height - 40; break; // Bottom
            case 2: sx = 40; sy = Phaser.Math.Between(50, height - 50); break; // Left
            case 3: sx = width - 40; sy = Phaser.Math.Between(50, height - 50); break; // Right
        }

        // WARNING INDICATOR (Caution Sign Style)
        const container = this.add.container(sx, sy);

        // 1. Yellow Triangle Background (Rounded Tips)
        const signGraphics = this.add.graphics();
        signGraphics.fillStyle(0xFFCC00, 1); // Amber

        // Draw Solid Rounded Equilateral Triangle (Standard arcTo Algorithm)
        const radius = 45;
        const cornerRadius = 10;
        const cx = 0;
        const cy = 0;

        signGraphics.beginPath();

        // Vertices (Upward Triangle): Top(-90deg), Bottom-Right(30deg), Bottom-Left(150deg)
        const angles = [-90, 30, 150].map(deg => Phaser.Math.DegToRad(deg));
        const vertices = angles.map(ang => ({
            x: cx + radius * Math.cos(ang),
            y: cy + radius * Math.sin(ang)
        }));

        // Standard Round Regular Polygon Algorithm (Approximation with Quadratic Bezier)
        // 1. Move to midpoint of the last edge (between V2 and V0)
        const lastV = vertices[vertices.length - 1];
        const firstV = vertices[0];
        const midX = (lastV.x + firstV.x) / 2;
        const midY = (lastV.y + firstV.y) / 2;

        signGraphics.moveTo(midX, midY);

        // Helper for Quadratic Bezier
        // Q(t) = (1-t)^2 P0 + 2(1-t)t P1 + t^2 P2
        const drawQuad = (x1: number, y1: number, cx: number, cy: number, x2: number, y2: number) => {
            const steps = 6; // Low poly is fine for this size
            for (let t = 1; t <= steps; t++) {
                const k = t / steps;
                const invK = 1 - k;

                const px = (invK * invK * x1) + (2 * invK * k * cx) + (k * k * x2);
                const py = (invK * invK * y1) + (2 * invK * k * cy) + (k * k * y2);

                signGraphics.lineTo(px, py);
            }
        };

        // 2. Proceeed to each vertex 
        for (let i = 0; i < vertices.length; i++) {
            const curr = vertices[i];
            const next = vertices[(i + 1) % vertices.length];

            // "Chaikin's Algorithm" style smoothing
            const prev = vertices[(i - 1 + vertices.length) % vertices.length];
            const vPrevX = prev.x - curr.x;
            const vPrevY = prev.y - curr.y;
            const distPrev = Math.sqrt(vPrevX * vPrevX + vPrevY * vPrevY);

            const vNextX = next.x - curr.x;
            const vNextY = next.y - curr.y;
            const distNext = Math.sqrt(vNextX * vNextX + vNextY * vNextY);

            // Limit corner radius
            const r = Math.min(cornerRadius, distPrev / 2, distNext / 2);

            // Point A (Start of Curve)
            const startX = curr.x + (vPrevX / distPrev) * r;
            const startY = curr.y + (vPrevY / distPrev) * r;

            // Point B (End of Curve)
            const endX = curr.x + (vNextX / distNext) * r;
            const endY = curr.y + (vNextY / distNext) * r;

            // Draw Line from current Pen Position to StartX,Y
            signGraphics.lineTo(startX, startY);

            // Draw Manual Quad Curve
            drawQuad(startX, startY, curr.x, curr.y, endX, endY);
        }

        signGraphics.closePath();
        signGraphics.fillPath();

        // 2. Red Exclamation Mark
        const text = this.add.text(0, -5, '!', {
            fontFamily: '"Arial Black", Arial, sans-serif',
            fontSize: '36px',
            color: '#FF0000',
            fontStyle: 'bold'
        }).setOrigin(0.5, 0.5);

        container.add([signGraphics, text]);

        // Flicker Effect (1s total duration)
        this.tweens.add({
            targets: container,
            alpha: 0,
            scale: 1.5,
            duration: 250,
            yoyo: true,
            repeat: 3,
            onComplete: () => {
                container.destroy();

                // FIRE SEQUENCE
                const event = this.time.addEvent({
                    delay: 100, // 0.1s interval
                    repeat: count - 1,
                    callback: () => {
                        if (!this.player || !this.player.active) {
                            if (event) event.remove();
                            return;
                        }

                        // Re-aim at player
                        const angleToPlayer = Phaser.Math.RadToDeg(
                            Phaser.Math.Angle.Between(sx, sy, this.player.x, this.player.y)
                        );

                        // Fire Sniper (High-Danger Hazard-Framed Geometry in Neon Energy mode)
                        this.bulletManager.fireBullet(sx, sy, angleToPlayer, 675, 'spindle', 0xff2a4b, 'NORMAL', null, {
                            isDanger: true,
                        });
                    }
                });
            }
        });
    }



    public getSurvivalTime() {
        if (this.sceneStartTime < 0 || this._gameStartTime < 0) return 0;
        return Math.max(0, this.gameplayElapsedMs);
    }

    private triggerPlasma() {
        if (!this.player.active) return;

        // 1. Check Unlock
        if (!StatsHelper.isPlasmaUnlocked()) return;

        // 2. Check Cost
        const cost = StatsHelper.getPlasmaHeatCost();
        const currentHeat = this.heatManager.getHeat();
        if (currentHeat < cost) return;

        // 3. Check Cooldown
        if (this.time.now - this.lastPlasmaTime < this.PLASMA_COOLDOWN) return;

        // 4. EXECUTE
        this.heatManager.addHeat(-cost);

        this.lastPlasmaTime = this.time.now;
        this.PLASMA_COOLDOWN = StatsHelper.getPlasmaCooldown();

        this.isPlasmaActive = true;
        this.plasmaStartTime = this.time.now;
        this.plasmaX = this.player.x;
        this.plasmaY = this.player.y;
        useGameSaveStore.getState().unlockAchievement('ACH_FIRST_PLASMA');

        console.log("PLASMA TRIGGERED! Heat consumed.");

        // Audio & Mascot Reaction
        musicManager.playPlasmaSound(); // New Louder Sound
        window.dispatchEvent(new CustomEvent('mascot:plasma'));

        // Clear Bullets - Use Dynamic Radius AND Capture Positions
        const radius = StatsHelper.getPlasmaRadius();
        const clearedBullets = this.bulletManager.clearBulletsInRadius(this.plasmaX, this.plasmaY, radius);

        // CHECK PLASMA TRANSFER SKILL & DEFAULT SPAWN
        // If transfer locked, we just get points? Or do we ALWAYS spawn orbs?
        // Wait, original code strictly checked `isPlasmaTransferUnlocked()` before spawning anything from bullets?
        // "clearedBullets" was only used inside that block.
        // If Transfer is LOCKED, bullets just vanish?
        // Let's assume user wants duplication to apply to WHATEVER happens when bullets are cleared.
        // If Transfer is the only source of orbs effectively, then I modify that block.

        if (StatsHelper.isPlasmaTransferUnlocked()) {
            const duplicateChance = StatsHelper.getPlasmaDuplicateChance();
            const duplicate2Chance = StatsHelper.getPlasmaDuplicate2Chance();
            const gemChance = StatsHelper.getPlasmaGemChance();

            // Safety limit to prevent crashing from massive bullet clears (e.g. 1000 bullets)
            const MAX_ORBS_ALLOWED = 50; // Increased cap to 50 for satisfying visual, but avoids crash
            let orbsSpawned = 0;

            clearedBullets.forEach(pos => {
                if (orbsSpawned >= MAX_ORBS_ALLOWED) return;

                // Helper to spawn Orb OR Gem at position
                const trySpawn = (x: number, y: number) => {
                    if (orbsSpawned >= MAX_ORBS_ALLOWED) return;
                    if (Math.random() < gemChance) {
                        const gem = this.gemOrbs.get(x, y) as GemOrb;
                        if (gem) {
                            gem.spawn(x, y, this.player, this.heatManager);
                            orbsSpawned++;
                        }
                    } else {
                        const orb = this.goldOrbs.get(x, y) as GoldOrb;
                        if (orb) {
                            orb.spawn(x, y, this.player, this.heatManager);
                            orbsSpawned++;
                        }
                    }
                };

                // 1. Primary Spawn
                trySpawn(pos.x, pos.y);

                // 2. Chance for Duplicate (2nd)
                if (Math.random() < duplicateChance) {
                    const angle1 = Math.random() * Math.PI * 2;
                    const offset = 20;
                    const dx1 = Math.cos(angle1) * offset;
                    const dy1 = Math.sin(angle1) * offset;

                    trySpawn(pos.x + dx1, pos.y + dy1);

                    // 3. Chance for Duplicate II (3rd) - Only check if 2nd succeeded (chained)
                    if (Math.random() < duplicate2Chance) {
                        const angle2 = angle1 + Math.PI + (Math.random() * 0.5 - 0.25);
                        const dx2 = Math.cos(angle2) * offset;
                        const dy2 = Math.sin(angle2) * offset;

                        trySpawn(pos.x + dx2, pos.y + dy2);
                    }
                }
            });

            if (clearedBullets.length > 0) {
                // console.log(`[Plasma] Spawned from ${clearedBullets.length}. Chance1: ${duplicateChance}, Chance2: ${duplicate2Chance}, Gem: ${gemChance}`);
            }
        }


    }

    private showBeatComboBanner(combo: number, comboMult: number) {
        if (!this.beatComboContainer || !this.beatComboBg) return;

        // Tier-escalating cyberpunk color palette: Gold (1-2) -> Solar Orange (3-5) -> Overdrive Crimson-Gold (6+)
        const isHigh = combo >= 6;
        const isMid = combo >= 3 && combo < 6;
        const borderHex = isHigh ? 0xf43f5e : isMid ? 0xf97316 : 0xfbbf24;
        const glowColor = isHigh ? '#fb7185' : isMid ? '#fb923c' : '#fbbf24';
        const strokeColor = isHigh ? '#881337' : isMid ? '#7c2d12' : '#78350f';
        const kickerColor = isHigh ? '#fecdd3' : isMid ? '#fed7aa' : '#fde68a';

        this.beatComboText.setText(`x${combo}`);
        this.beatComboText.setStyle({
            fontFamily: "'Bahnschrift', 'Segoe UI', system-ui, sans-serif",
            fontSize: combo >= 10 ? '30px' : '28px',
            fontStyle: 'bold italic',
            color: '#fffbeb',
            stroke: strokeColor,
            strokeThickness: 4,
            shadow: { offsetX: 0, offsetY: 0, color: glowColor, blur: 14, fill: true, stroke: true }
        });

        this.beatComboMultText.setText(`×${comboMult.toFixed(2)}`);
        this.beatComboMultText.setStyle({
            fontFamily: "ui-monospace, 'Cascadia Mono', 'Consolas', monospace",
            fontSize: '14px',
            fontStyle: 'bold',
            color: kickerColor,
            stroke: '#1c1917',
            strokeThickness: 3,
            shadow: { offsetX: 0, offsetY: 0, color: glowColor, blur: 8, fill: true }
        });

        this.beatComboKicker.setColor(kickerColor);

        // Dynamic horizontal spacing so x1..x99 and ×1.05..×3.00 stay perfectly balanced
        const numW = Math.max(36, this.beatComboText.width);
        const multW = Math.max(54, this.beatComboMultText.width);
        const gap = 14;
        const totalContentW = numW + gap + multW;
        const leftEdge = -totalContentW / 2;
        this.beatComboText.setPosition(leftEdge + numW / 2, 5);
        this.beatComboMultText.setPosition(leftEdge + numW + gap + multW / 2, 6);

        // Draw sleek skewed neon backplate + cyber accent brackets
        const halfW = Math.max(96, totalContentW / 2 + 28);
        const skew = 10;
        const topY = -26;
        const botY = 23;
        const g = this.beatComboBg;
        g.clear();

        // Translucent obsidian-amber skewed fill
        g.fillStyle(0x090d16, 0.72);
        g.beginPath();
        g.moveTo(-halfW + skew, topY);
        g.lineTo(halfW + skew, topY);
        g.lineTo(halfW - skew, botY);
        g.lineTo(-halfW - skew, botY);
        g.closePath();
        g.fillPath();

        // Top & bottom neon hairline glow borders
        g.lineStyle(1.6, borderHex, 0.85);
        g.beginPath();
        g.moveTo(-halfW + skew, topY);
        g.lineTo(halfW + skew, topY);
        g.moveTo(-halfW - skew, botY);
        g.lineTo(halfW - skew, botY);
        g.strokePath();

        // Twin angled side cyber slashes (// ... //)
        g.lineStyle(3, borderHex, 0.95);
        g.beginPath();
        g.moveTo(-halfW + skew - 5, topY + 2);
        g.lineTo(-halfW - skew - 5, botY - 2);
        g.moveTo(halfW + skew + 5, topY + 2);
        g.lineTo(halfW - skew + 5, botY - 2);
        g.strokePath();

        // Subtle vertical divider between xN and ×M.MM
        const divX = leftEdge + numW + gap / 2;
        g.lineStyle(1, borderHex, 0.45);
        g.beginPath();
        g.moveTo(divX + 2, -4);
        g.lineTo(divX - 2, 16);
        g.strokePath();

        // Crisp arcade pop-in animation
        if (this.beatComboTween) {
            this.beatComboTween.stop();
        }
        this.beatComboContainer.setPosition(this.scale.width / 2, 204);
        this.beatComboContainer.setAlpha(1);
        this.beatComboContainer.setScale(1.28);
        this.beatComboTween = this.tweens.add({
            targets: this.beatComboContainer,
            y: 196,
            scale: 1.0,
            duration: 210,
            ease: 'Back.out'
        });
    }

    private hideBeatComboBanner() {
        if (!this.beatComboContainer || this.beatComboContainer.alpha <= 0) return;
        if (this.beatComboTween) {
            this.beatComboTween.stop();
        }
        this.beatComboTween = this.tweens.add({
            targets: this.beatComboContainer,
            alpha: 0,
            y: 190,
            duration: 200,
            ease: 'Sine.out'
        });
    }

    public getFlashHudState(): { isActive: boolean; cost: number; inComboWindow: boolean; combo: number; comboMultiplier: number } {
        const beatUnlocked = StatsHelper.isBeatFlashUnlocked();
        let cost = StatsHelper.getFlashCost();
        const inComboWindow = beatUnlocked && this.flashPhase === 'COMBO_WINDOW';
        if (inComboWindow) {
            const nextCombo = this.beatFlashCombo + 1;
            const reductionPerStack = StatsHelper.getBeatFlashCostReductionPerStack();
            const minRatio = StatsHelper.getBeatFlashMinCostRatio();
            const costMult = Math.max(minRatio, 1.0 - nextCombo * reductionPerStack);
            cost *= costMult;
        }
        const combo = beatUnlocked ? this.beatFlashCombo : 0;
        const comboMultiplier = combo > 0 ? 1 + combo * StatsHelper.getBeatFlashScoreBonusPerStack() : 1.0;
        return {
            isActive: this.isFlashActive,
            cost,
            inComboWindow,
            combo,
            comboMultiplier
        };
    }

    private triggerFlash() {
        if (!this.player.active || this.isFlashActive) return;

        // 1. Check Unlock
        if (!StatsHelper.isFlashUnlocked()) return;

        // 2. Check Cost & BEAT FLASH Logic
        const maxHeat = StatsHelper.getMaxHeat();
        if (maxHeat <= 0) return;

        const beatUnlocked = StatsHelper.isBeatFlashUnlocked();
        let baseCost = StatsHelper.getFlashCost();
        const currentHeat = this.heatManager.getHeat();

        // Compute candidate combo & discounted cost BEFORE committing state
        let isChainSuccess = false;
        let nextCombo = 0;
        if (beatUnlocked && this.flashPhase === 'COMBO_WINDOW') {
            nextCombo = this.beatFlashCombo + 1;
            isChainSuccess = true;
            const reductionPerStack = StatsHelper.getBeatFlashCostReductionPerStack();
            const minRatio = StatsHelper.getBeatFlashMinCostRatio();
            const costMult = Math.max(minRatio, 1.0 - nextCombo * reductionPerStack);
            baseCost *= costMult;
        }

        // Check Affordability BEFORE mutating combo counter or UI!
        if (currentHeat < baseCost) {
            return;
        }

        // Commit combo state
        if (isChainSuccess) {
            this.beatFlashCombo = nextCombo;
            console.log(`[Flash] Chain Success! Combo: ${this.beatFlashCombo}`);
            const comboMult = 1 + this.beatFlashCombo * StatsHelper.getBeatFlashScoreBonusPerStack();
            this.showBeatComboBanner(this.beatFlashCombo, comboMult);
        } else {
            if (this.beatFlashCombo > 0) {
                console.log("[Flash] Combo Dropped.");
            }
            this.beatFlashCombo = 0;
            this.hideBeatComboBanner();
        }

        // Consumables
        this.heatManager.addHeat(-baseCost);
        this.isFlashActive = true;
        this.isInvulnerable = true;
        this.flashInvulnOverlap = 0;
        this.player.setFlashComboVisuals(false);
        if (this.activeFlashBlinkTween) {
            this.activeFlashBlinkTween.stop();
            this.activeFlashBlinkTween = null;
        }
        this.player.alpha = 1;
        window.dispatchEvent(new CustomEvent('mascot:flash'));
        useGameSaveStore.getState().unlockAchievement('ACH_FIRST_FLASH');
        if (this.beatFlashCombo >= 3) {
            useGameSaveStore.getState().unlockAchievement('ACH_BEAT_FLASH_3');
        }

        // SET PHASE: INVULNERABLE START (respects full Phase Shift I/II/III duration!)
        this.flashPhase = 'INVULNERABLE';
        this.flashPhaseTimer = StatsHelper.getFlashDuration();

        // 3. DETERMINE DIRECTION (IME-safe physical keys + gamepad)
        let { dx, dy } = this.player.getKeyboardMoveVector();
        const padMove = gamepadManager.getCombatMovement();
        if (Math.abs(padMove.x) > 0.1 || Math.abs(padMove.y) > 0.1) {
            dx = padMove.x;
            dy = padMove.y;
        }

        let vec: Phaser.Math.Vector2;
        if (dx === 0 && dy === 0) {
            vec = this.player.getLastFacing();
        } else {
            vec = new Phaser.Math.Vector2(dx, dy).normalize();
        }

        const distance = 250;
        const targetX = Phaser.Math.Clamp(this.player.x + vec.x * distance, 20, this.scale.width - 20);
        const targetY = Phaser.Math.Clamp(this.player.y + vec.y * distance, 50, this.scale.height - 50);

        // 4. EXECUTE & VISUALS
        // Disable Physics
        if (this.player.body) (this.player.body as Phaser.Physics.Arcade.Body).enable = false;
        if (this.player.grazeSensor && this.player.grazeSensor.body) (this.player.grazeSensor.body as Phaser.Physics.Arcade.Body).enable = false;

        // The actual Dash
        window.dispatchEvent(new CustomEvent('game:dash-start'));
        this.tweens.add({
            targets: this.player,
            scaleX: 0.1,
            scaleY: 0.1,
            duration: 50,
            onComplete: () => {
                if (isChainSuccess) {
                    musicManager.playBeatFlashSuccess(); // High pitch success

                    // Cross Star Visuals (Stationary at Start Pos)
                    const starGraphics = this.add.graphics({ x: this.player.x, y: this.player.y });
                    const starSize = 50; // Radius
                    const starColor = 0xFFD700;

                    // Draw 4-Point Star (Diamond / Cross Shape)
                    starGraphics.fillStyle(starColor, 1.0);

                    // Horizontal Arm
                    starGraphics.fillTriangle(
                        -starSize, 0,
                        0, -5,
                        0, 5
                    );
                    starGraphics.fillTriangle(
                        starSize, 0,
                        0, -5,
                        0, 5
                    );

                    // Vertical Arm
                    starGraphics.fillTriangle(
                        0, -starSize,
                        -5, 0,
                        5, 0
                    );
                    starGraphics.fillTriangle(
                        0, starSize,
                        -5, 0,
                        5, 0
                    );

                    // Center Core
                    starGraphics.fillStyle(0xFFFFFF, 1.0);
                    starGraphics.fillCircle(0, 0, 10);

                    // Fade Out & Scale Down slightly
                    this.tweens.add({
                        targets: starGraphics,
                        alpha: 0,
                        scale: 0.5,
                        duration: 600,
                        ease: 'Power2',
                        onComplete: () => {
                            starGraphics.destroy();
                        }
                    });
                }

                // Graphics
                this.flashGraphics.clear();
                const beamColor = isChainSuccess ? 0xFFD700 : 0x00FFFF;

                // 1. BEAM LINES
                // Outer
                this.flashGraphics.lineStyle(16, beamColor, 0.3);
                this.flashGraphics.lineBetween(this.player.x, this.player.y, targetX, targetY);
                // Core
                this.flashGraphics.lineStyle(6, beamColor, 0.8);
                this.flashGraphics.lineBetween(this.player.x, this.player.y, targetX, targetY);
                // Inner
                this.flashGraphics.lineStyle(2, 0xFFFFFF, 1);
                this.flashGraphics.lineBetween(this.player.x, this.player.y, targetX, targetY);

                // 2. START CAP (Round)
                this.flashGraphics.fillStyle(beamColor, 0.8);
                this.flashGraphics.fillCircle(this.player.x, this.player.y, 8); // Outer Glow
                this.flashGraphics.fillStyle(0xFFFFFF, 1);
                this.flashGraphics.fillCircle(this.player.x, this.player.y, 3); // Core

                // 3. END CAP (Spindle / 梭形)
                const angle = vec.angle(); // Radians

                // Helper to rotate points around target
                const getRotated = (offsetLen: number, offsetSide: number) => {
                    const c = Math.cos(angle);
                    const s = Math.sin(angle);
                    return {
                        x: targetX + (offsetLen * c - offsetSide * s),
                        y: targetY + (offsetLen * s + offsetSide * c)
                    };
                };

                // Draw Spindle (Outer)
                const pFront = getRotated(35, 0);
                const pBack = getRotated(-35, 0);
                const pRight = getRotated(0, 12);
                const pLeft = getRotated(0, -12);

                this.flashGraphics.fillStyle(beamColor, 0.9);
                this.flashGraphics.beginPath();
                this.flashGraphics.moveTo(pFront.x, pFront.y);
                this.flashGraphics.lineTo(pRight.x, pRight.y);
                this.flashGraphics.lineTo(pBack.x, pBack.y);
                this.flashGraphics.lineTo(pLeft.x, pLeft.y);
                this.flashGraphics.closePath();
                this.flashGraphics.fillPath();

                // Draw Spindle (Inner Core)
                const pFrontIn = getRotated(25, 0);
                const pBackIn = getRotated(-25, 0);
                const pRightIn = getRotated(0, 5);
                const pLeftIn = getRotated(0, -5);

                this.flashGraphics.fillStyle(0xFFFFFF, 1);
                this.flashGraphics.beginPath();
                this.flashGraphics.moveTo(pFrontIn.x, pFrontIn.y);
                this.flashGraphics.lineTo(pRightIn.x, pRightIn.y);
                this.flashGraphics.lineTo(pBackIn.x, pBackIn.y);
                this.flashGraphics.lineTo(pLeftIn.x, pLeftIn.y);
                this.flashGraphics.closePath();
                this.flashGraphics.fillPath();

                // Dash Collision: Destroy bullets along the path!
                if (StatsHelper.isBeatFlashUnlocked()) {
                    const bullets = this.bulletManager.getGroup().getChildren() as Bullet[];
                    let destroyedCount = 0;
                    let totalMeteorsSpawned = 0;

                    bullets.forEach(bullet => {
                        if (bullet.active) {
                            // Math: Distance from point (bullet) to line segment (start -> target)
                            const lineVec = new Phaser.Math.Vector2(targetX - this.player.x, targetY - this.player.y);
                            const ptVec = new Phaser.Math.Vector2(bullet.x - this.player.x, bullet.y - this.player.y);
                            const lineLenSq = lineVec.lengthSq();

                            let t = Math.max(0, Math.min(1, ptVec.dot(lineVec) / lineLenSq));
                            const projX = this.player.x + t * lineVec.x;
                            const projY = this.player.y + t * lineVec.y;

                            const distSq = Phaser.Math.Distance.BetweenPointsSquared(
                                { x: bullet.x, y: bullet.y },
                                { x: projX, y: projY }
                            );

                            if (distSq <= 2500) { // 50px radius (50^2 = 2500), slightly more generous
                                const comboBonus = 1 + this.beatFlashCombo * StatsHelper.getBeatFlashScoreBonusPerStack();
                                const scoreReward = StatsHelper.getGrazeScoreReward() * StatsHelper.getFlashMeteorMultiplier() * comboBonus; // Base score from tech tree * Multiplier * Flash Combo bonus
                                // attribute to plasma handled inside meteor hit
                                const reverseAngle = vec.angle() + Math.PI;
                                const meteorCount = Math.min(10, StatsHelper.getFlashMeteorCount(this.beatFlashCombo));

                                for (let i = 0; i < meteorCount; i++) {
                                    const angleOffset = (i === 0) ? 0 : (Math.random() - 0.5) * 0.5;
                                    this.spawnFlashComboMeteor(bullet.x, bullet.y, scoreReward, reverseAngle + angleOffset);
                                    totalMeteorsSpawned++;
                                }


                                bullet.setActive(false);
                                bullet.setVisible(false);
                                if (bullet.body) bullet.body.enable = false;
                                destroyedCount++;
                            }
                        }
                    });
                    if (destroyedCount > 0) {
                        musicManager.playMeteorLaunchSound(totalMeteorsSpawned);
                        if (totalMeteorsSpawned >= 8) {
                            useGameSaveStore.getState().unlockAchievement('ACH_METEOR_BARRAGE');
                        }
                    }
                }

                // Teleport Player Logic
                this.player.setPosition(targetX, targetY);

                // Phase 3: Fade Out & Expand + Invulnerability
                // User Request: 0.5s Invulnerability + Basic Flash Clear
                this.isInvulnerable = true;

                if (StatsHelper.isFlashMeteorUnlocked() && !StatsHelper.isBeatFlashUnlocked()) {
                    const clearRadius = StatsHelper.getGrazeRadius() * 3; // Give it a decent explosion radius ~90px
                    const clearedBullets = this.bulletManager.clearBulletsInRadius(targetX, targetY, clearRadius);
                    const forwardAngle = vec.angle(); // Dash direction
                    const baseScore = StatsHelper.getGrazeScoreReward() * StatsHelper.getFlashMeteorMultiplier(); // Parameterized multiplier
                    const meteorCount = Math.min(10, StatsHelper.getFlashMeteorCount(this.beatFlashCombo));

                    clearedBullets.forEach(pos => {
                        for (let i = 0; i < meteorCount; i++) {
                            const angleOffset = (i === 0) ? 0 : (Math.random() - 0.5) * 0.5;
                            this.spawnFlashComboMeteor(pos.x, pos.y, baseScore, forwardAngle + angleOffset);
                        }
                    });
                    if (clearedBullets.length > 0) {
                        const launched = clearedBullets.length * meteorCount;
                        musicManager.playMeteorLaunchSound(launched);
                        if (launched >= 8) {
                            useGameSaveStore.getState().unlockAchievement('ACH_METEOR_BARRAGE');
                        }
                    }
                }

                // Flashing Invulnerability Effect (managed cleanly by flashPhaseTimer — no hardcoded 500ms cutoff!)
                if (this.activeFlashBlinkTween) {
                    this.activeFlashBlinkTween.stop();
                }
                this.activeFlashBlinkTween = this.tweens.add({
                    targets: this.player,
                    alpha: 0.25,
                    duration: 55,
                    yoyo: true,
                    repeat: -1
                });

                // Expand Player (Pop effect)
                this.tweens.add({
                    targets: this.player,
                    scaleX: 1,
                    scaleY: 1,
                    duration: 250,
                    ease: 'Back.out',
                    onComplete: () => {
                        this.isFlashActive = false;
                        // RE-ENABLE COLLISION (Main Hitbox)
                        if (this.player.body) (this.player.body as Phaser.Physics.Arcade.Body).enable = true;
                        if (this.player.grazeSensor && this.player.grazeSensor.body) (this.player.grazeSensor.body as Phaser.Physics.Arcade.Body).enable = true;
                    }
                });

                // Fade out beam graphics
                this.tweens.add({
                    targets: this.flashGraphics,
                    alpha: 0,
                    duration: 250,
                    onComplete: () => {
                        this.flashGraphics.clear();
                        this.flashGraphics.alpha = 1;
                    }
                });
            }
        });
    }

    // --- BOSS HIT FEEDBACK MODULE ---
    public triggerBossHitVisuals(scoreAmount: number, isPlasma = false, scoreType: ScoreType = 'OTHER', sparkCountOverride?: number) {
        if (scoreAmount > 0 && this.heatManager) {
            this.heatManager.addScore(scoreAmount, scoreType);
        }

        // 1. Dispatch DOM Event for React UI (BossWidget Shake/Flash & Floating Damage)
        window.dispatchEvent(new CustomEvent('boss:hit', {
            detail: { isPlasma, scoreAmount }
        }));

        // Determine Strike position based on attack type
        let strikeX = this.BOSS_TARGET_X;
        let strikeY = this.BOSS_TARGET_Y;
        if (scoreType === 'SURVIVAL') {
            strikeX = this.BOSS_TARGET_X + 45; // Hit right edge (from right-side Survival panel)
            strikeY = this.BOSS_TARGET_Y - 36; // Hit right edge at center height (100 - 36 = 64)
        }

        // 2. Play Particles
        const sparkCount = sparkCountOverride !== undefined ? sparkCountOverride : (isPlasma ? 30 : 10);
        if (sparkCount > 0) {
            this.hitSparks.setPosition(strikeX, strikeY);
            this.hitSparks.explode(sparkCount);
        }
    }

    private spawnSurvivalProjectile(startX: number, startY: number, scoreAward: number) {
        // --- 雷鳴風暴 (Thunderstorm) 獨立判定 ---
        if (StatsHelper.isThunderstormUnlocked() && Math.random() <= StatsHelper.getThunderstormChance()) {
            // Apply 0.5x base (weaker per-bolt than Time Thunder) × Time Thunder's upgrade multiplier
            this.spawnThunderstorm(startX, startY, scoreAward * 0.5 * StatsHelper.getTimeThunderMultiplier(), StatsHelper.getThunderstormCount());
        }

        // --- 時間雷鳴 (Time Thunder) 獨立判定 ---
        if (StatsHelper.isTimeThunderUnlocked() && Math.random() <= StatsHelper.getTimeThunderChance()) {
            this.spawnTimeThunder(startX, startY, scoreAward * StatsHelper.getTimeThunderMultiplier());
            return;
        }

        // 1. Visually Explosive Muzzle Flash at Spawn Point
        const flash = this.add.image(startX, startY, 'flare_fringe')
            .setTint(0x00ffff) // Cyan
            .setBlendMode('ADD')
            .setDepth(84)
            .setScale(1);
        this.activeTransientVfx.add(flash);

        this.tweens.add({
            targets: flash,
            scale: 2.5,
            alpha: 0,
            duration: 300,
            ease: 'Expo.out',
            onComplete: () => {
                this.activeTransientVfx.delete(flash);
                flash.destroy();
            }
        });

        // 2. Create Graphic (Orb)
        const projectile = this.add.graphics({ x: startX, y: startY }).setDepth(85);
        this.activeTransientVfx.add(projectile);
        projectile.fillStyle(0x00ffff, 1); // Cyan
        projectile.fillCircle(0, 0, 3);
        projectile.lineStyle(1, 0xffffff, 0.8);
        projectile.strokeCircle(0, 0, 4);

        // Calculate flight using a slight Bezier Curve (Right -> Boss Right Edge)
        const targetX = this.BOSS_TARGET_X + 45;
        const targetY = this.BOSS_TARGET_Y - 36; // Right edge center

        const dist = Phaser.Math.Distance.Between(startX, startY, targetX, targetY);
        const duration = dist * 1.5; // Fixed speed

        const angleToBoss = Phaser.Math.Angle.Between(startX, startY, targetX, targetY);
        // Slight random offset for organic flight path (perpendicular bump)
        const offsetDist = dist * Phaser.Math.FloatBetween(0.08, 0.15);
        const spreadAngle = angleToBoss + (Math.random() > 0.5 ? 1 : -1) * Phaser.Math.FloatBetween(0.2, 0.4);

        const ctrlX = startX + Math.cos(spreadAngle) * offsetDist;
        const ctrlY = startY + Math.sin(spreadAngle) * offsetDist;

        const curve = new Phaser.Curves.QuadraticBezier(
            new Phaser.Math.Vector2(startX, startY),
            new Phaser.Math.Vector2(ctrlX, ctrlY),
            new Phaser.Math.Vector2(targetX, targetY)
        );

        const pathConfig = { t: 0 };
        let trailTick = 0;
        this.tweens.add({
            targets: pathConfig,
            t: 1,
            duration: duration,
            ease: 'Sine.inOut',
            onUpdate: () => {
                const point = curve.getPoint(pathConfig.t);
                projectile.setPosition(point.x, point.y);
                if (++trailTick % 2 === 0 && this.survivalTrailEmitter) {
                    this.survivalTrailEmitter.emitParticleAt(point.x, point.y);
                }
            },
            onComplete: () => {
                this.activeTransientVfx.delete(projectile);
                projectile.destroy();
                if (this.player && this.player.active) {
                    this.triggerBossHitVisuals(scoreAward, false, 'SURVIVAL');
                }
            }
        });
    }

    private pushThunderBolt(
        sx: number,
        sy: number,
        tx: number,
        ty: number,
        jaggedSpread: number,
        glowColor: number,
        glowWidth: number,
        glowAlpha: number,
        coreWidth: number,
        duration: number
    ) {
        const segments = 10;
        const points: number[] = new Array((segments + 1) * 2);
        points[0] = sx;
        points[1] = sy;

        const dx = (tx - sx) / segments;
        const dy = (ty - sy) / segments;
        const len = Math.hypot(dx, dy);
        const perpX = len > 0 ? -dy / len : 0;
        const perpY = len > 0 ? dx / len : 0;

        let cx = sx;
        let cy = sy;
        for (let i = 1; i < segments; i++) {
            cx += dx;
            cy += dy;
            const offset = (Math.random() * 2 - 1) * jaggedSpread;
            points[i * 2] = cx + perpX * offset;
            points[i * 2 + 1] = cy + perpY * offset;
        }
        points[segments * 2] = tx;
        points[segments * 2 + 1] = ty;

        // Keep active bolt list bounded under extreme overlap
        if (this.activeThunderBolts.length >= 16) {
            this.activeThunderBolts.shift();
        }
        this.activeThunderBolts.push({
            points,
            glowColor,
            glowWidth,
            glowAlpha,
            coreWidth,
            impactX: tx,
            impactY: ty,
            age: 0,
            duration
        });
    }

    private renderThunderBolts(delta: number) {
        if (!this.thunderGraphics) return;
        if (this.activeThunderBolts.length === 0) return;

        this.thunderGraphics.clear();

        let writeIdx = 0;
        for (let b = 0; b < this.activeThunderBolts.length; b++) {
            const bolt = this.activeThunderBolts[b];
            bolt.age += delta;
            if (bolt.age >= bolt.duration) continue;

            const t = bolt.age / bolt.duration;
            // Quadratic ease-out fade
            const fade = (1 - t) * (1 - t);
            const pts = bolt.points;

            // Outer colored glow
            this.thunderGraphics.lineStyle(bolt.glowWidth, bolt.glowColor, bolt.glowAlpha * fade);
            this.thunderGraphics.beginPath();
            this.thunderGraphics.moveTo(pts[0], pts[1]);
            for (let i = 2; i < pts.length; i += 2) {
                this.thunderGraphics.lineTo(pts[i], pts[i + 1]);
            }
            this.thunderGraphics.strokePath();

            // Inner white-hot core
            this.thunderGraphics.lineStyle(bolt.coreWidth, 0xffffff, fade);
            this.thunderGraphics.beginPath();
            this.thunderGraphics.moveTo(pts[0], pts[1]);
            for (let i = 2; i < pts.length; i += 2) {
                this.thunderGraphics.lineTo(pts[i], pts[i + 1]);
            }
            this.thunderGraphics.strokePath();

            // Lightweight expanding impact flash ring (zero extra GameObjects/Sprites)
            const flashRadius = 18 + t * 56;
            this.thunderGraphics.fillStyle(bolt.glowColor, 0.32 * fade);
            this.thunderGraphics.fillCircle(bolt.impactX, bolt.impactY, flashRadius);
            this.thunderGraphics.fillStyle(0xffffff, 0.45 * fade);
            this.thunderGraphics.fillCircle(bolt.impactX, bolt.impactY, flashRadius * 0.42);

            this.activeThunderBolts[writeIdx++] = bolt;
        }
        this.activeThunderBolts.length = writeIdx;
    }

    private spawnTimeThunder(startX: number, startY: number, scoreAward: number) {
        const targetX = this.BOSS_TARGET_X + 45; // Hit right edge (from right-side Survival panel)
        const targetY = this.BOSS_TARGET_Y - 36;

        this.pushThunderBolt(startX, startY, targetX, targetY, 40, 0x00ffff, 6, 0.7, 2, 180);

        // Single spark burst (avoid double explode)
        this.triggerBossHitVisuals(scoreAward, false, 'TIME_THUNDER', 0);
        this.hitSparks.setPosition(targetX, targetY);
        this.hitSparks.explode(Phaser.Math.Between(16, 26));
    }

    private spawnThunderstorm(startX: number, startY: number, baseScoreAward: number, count: number) {
        if (count <= 0) return;
        const interval = 1000 / count;
        // Scale per-bolt sparks inversely with bolt density so high-level storms stay silky smooth
        const sparksPerBolt = Math.max(6, Math.round(22 / Math.sqrt(count)));

        this.time.addEvent({
            delay: interval,
            repeat: count - 1,
            callback: () => {
                if (!this.player || !this.player.active) return; // Safety check

                const tx = this.BOSS_TARGET_X + Phaser.Math.Between(-10, 45);
                const ty = this.BOSS_TARGET_Y - 36 + Phaser.Math.Between(-30, 30); // Centered on record (Y-36), +/- 30px spread

                this.pushThunderBolt(startX, startY, tx, ty, 60, 0xff0000, 12, 0.8, 3, 180);

                // Score + Boss feedback without double-exploding particles
                this.triggerBossHitVisuals(baseScoreAward, false, 'THUNDER_STORM', 0);
                this.hitSparks.setPosition(tx, ty);
                this.hitSparks.explode(sparksPerBolt);
            }
        });
    }

    // --- DISCHARGE BURST ULTIMATE SKILL ---
    private triggerDischarge() {
        if (!StatsHelper.isOverloadBusterUnlocked()) {
            console.log("[Discharge Failed] Overload Buster Not Unlocked");
            return;
        }
        if (!this.heatManager || this.heatManager.getHeat() < 1000) {
            console.log(`[Discharge Failed] Insufficient Heat`);
            return;
        }
        if (this.isDischargeActive || this.isLevelClearing || !this.player.active) {
            return;
        }

        console.log("[Discharge Success] Stopping Time & Charging Shockwave!");
        this.isDischargeActive = true;
        useGameSaveStore.getState().unlockAchievement('ACH_MEGA_LASER');
        window.dispatchEvent(new CustomEvent('discharge:fire'));
        window.dispatchEvent(new CustomEvent('mascot:buster', { detail: { durationMs: 2500 } }));
        this.isSafetyActive = true; // Stop enemy fire
        this.isInvulnerable = true; // Player is invincible

        this.player.setForceTarget(new Phaser.Math.Vector2(this.BOSS_TARGET_X, this.BOSS_TARGET_Y));

        if (this.overloadChargeEmitter.emitting) {
            this.overloadChargeEmitter.stop();
        }

        // Pause all bullets
        if (this.bulletManager) {
            this.bulletManager.setGlobalSpeedMultiplier(0.0);
        }

        if (this.overloadLaserStyle === 'CLASSIC_BACKUP') {
            musicManager.playExplosion();
            // Classic Backup: Emitting Black Shockwave
            const shockwave = this.add.graphics({ x: this.player.x, y: this.player.y }).setDepth(100);
            this.tweens.addCounter({
                from: 10,
                to: 1200,
                duration: 600,
                ease: 'Expo.out',
                onUpdate: (tween) => {
                    const r = tween.getValue() || 0;
                    shockwave.clear();
                    shockwave.lineStyle(20 * (1 - tween.progress), 0x000000, 1 - tween.progress);
                    shockwave.strokeCircle(0, 0, r);
                },
                onComplete: () => {
                    shockwave.destroy();
                    this.executeDischargeLaser();
                }
            });
        } else {
            // Enhanced Red-Gold: Crimson-Gold Void Singularity + Inward Gravity Collapse + Synced Charge SFX
            musicManager.playOverloadChargeSound();
            const singularity = this.add.graphics({ x: this.player.x, y: this.player.y }).setDepth(100);
            const singFx = this.add.graphics({ x: this.player.x, y: this.player.y }).setDepth(101).setBlendMode(Phaser.BlendModes.ADD);
            const streakAngles = Array.from({ length: 14 }, (_, idx) => (idx / 14) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.12, 0.12));

            this.tweens.addCounter({
                from: 0,
                to: 1,
                duration: 580,
                ease: 'Cubic.inOut',
                onUpdate: (tween) => {
                    const p = tween.getValue() || 0;
                    singularity.clear();
                    singFx.clear();

                    // 1. Outward crimson-gold shock pulse
                    const shockR = 20 + Phaser.Math.Easing.Expo.Out(p) * 900;
                    const shockA = Math.max(0, 1 - p);
                    singFx.lineStyle(18 * shockA, 0xef2300, shockA * 0.45);
                    singFx.strokeCircle(0, 0, shockR);
                    singFx.lineStyle(5 * shockA, 0xffd700, shockA * 0.85);
                    singFx.strokeCircle(0, 0, shockR * 0.96);

                    // 2. Three inward-collapsing gravity rings converging onto the ship
                    for (let i = 0; i < 3; i++) {
                        const localP = Phaser.Math.Clamp((p - i * 0.12) / 0.76, 0, 1);
                        if (localP <= 0 || localP >= 1) continue;
                        const collapseR = Phaser.Math.Linear(340 - i * 45, 14, Phaser.Math.Easing.Cubic.In(localP));
                        const ringAlpha = Math.sin(localP * Math.PI);
                        const color = i === 0 ? 0xdc2626 : i === 1 ? 0xff9500 : 0xfffbeb;
                        singFx.lineStyle(4 + (1 - localP) * 4, color, ringAlpha * 0.85);
                        singFx.strokeCircle(0, 0, collapseR);
                    }

                    // 3. Radial suction energy streaks pulled toward the core
                    for (let i = 0; i < streakAngles.length; i++) {
                        const ang = streakAngles[i] + p * 0.55;
                        const outer = Phaser.Math.Linear(260, 22, p);
                        const inner = Math.max(10, outer - (75 * (1 - p * 0.6)));
                        singFx.lineStyle(2.5, i % 2 === 0 ? 0xffd700 : 0xff4500, Math.sin(p * Math.PI) * 0.9);
                        singFx.beginPath();
                        singFx.moveTo(Math.cos(ang) * outer, Math.sin(ang) * outer);
                        singFx.lineTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
                        singFx.strokePath();
                    }

                    // 4. Dark void singularity core with blazing molten red-gold rim
                    const coreR = p < 0.75
                        ? Phaser.Math.Linear(14, 48, Phaser.Math.Easing.Back.Out(p / 0.75))
                        : Phaser.Math.Linear(48, 8, (p - 0.75) / 0.25);
                    singularity.fillStyle(0x0b0205, 0.94);
                    singularity.fillCircle(0, 0, coreR);
                    singFx.lineStyle(7, 0xff2a00, 0.75);
                    singFx.strokeCircle(0, 0, coreR + 3);
                    singFx.lineStyle(3, 0xffd700, 0.95);
                    singFx.strokeCircle(0, 0, coreR);
                    singFx.lineStyle(1.5, 0xffffff, 1.0);
                    singFx.strokeCircle(0, 0, Math.max(2, coreR - 2));
                },
                onComplete: () => {
                    singularity.destroy();
                    singFx.destroy();
                    this.executeDischargeLaser();
                }
            });
        }
    }

    private executeDischargeLaser() {

        // Replaced expanding Gravity Ring with direct bullet absorption
        this.absorbBullets();
    }

    private absorbBullets() {
        if (!this.bulletManager) return;
        const bullets = this.bulletManager.getBullets();
        let absorbedCount = 0;

        bullets.forEach((b: any) => {
            if (b.active && !b.getData('isBeingAbsorbed')) {
                b.setData('isBeingAbsorbed', true);
                if (b.body) b.body.setVelocity(0, 0); // Stop moving
                absorbedCount++;

                // Tween bullets into the player
                this.tweens.add({
                    targets: b,
                    x: this.player.x,
                    y: this.player.y,
                    duration: Phaser.Math.Between(400, 800),
                    ease: 'Back.in',
                    onComplete: () => {
                        b.setActive(false).setVisible(false);
                        if (b.body) b.body.enable = false;
                        b.setData('isBeingAbsorbed', false);
                    }
                });
            }
        });

        // Fire Laser right as the last few bullets are flying in
        this.time.addEvent({
            delay: 600,
            callback: () => {
                this.fireMegaLaser(absorbedCount);
            }
        });
    }

    private fireMegaLaser(absorbedCount: number) {
        // Heavy sustained beam sound (synced with 3.0s Enhanced Red-Gold railgun or classic backup)
        if (this.overloadLaserStyle === 'CLASSIC_BACKUP') {
            musicManager.playPlasmaSound();
        } else {
            musicManager.playOverloadLaserBeamSound(3.0);
        }

        // Ensure Particles exist and recreate to update angle
        if (this.dischargeParticlesEmitter) {
            this.dischargeParticlesEmitter.stop();
            this.dischargeParticlesEmitter.destroy();
        }

        const angleToBoss = Phaser.Math.Angle.Between(this.player.x, this.player.y, this.BOSS_TARGET_X, this.BOSS_TARGET_Y);
        const degAngle = Phaser.Math.RadToDeg(angleToBoss);

        this.dischargeParticlesEmitter = this.add.particles(0, 0, 'flare_fringe', {
            speed: { min: 800, max: 2500 },
            scale: { start: 1.5, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: 600,
            blendMode: 'ADD',
            tint: this.overloadLaserStyle === 'CLASSIC_BACKUP'
                ? [0xffffff, 0xff0000, 0xff5555]
                : [0xffffff, 0xffd700, 0xff6b00, 0xef2300],
            emitting: false,
            gravityY: 0,
            angle: { min: degAngle - 10, max: degAngle + 10 }
        }).setDepth(90);

        const laser = this.add.graphics().setDepth(85);
        const laserFx = this.add.graphics().setDepth(87).setBlendMode(Phaser.BlendModes.ADD);
        const drainDuration = 3000;

        const initialTipPos = this.player.getTipPosition();
        this.dischargeParticlesEmitter.setPosition(initialTipPos.x, initialTipPos.y);

        // Modulate particle quantity by absorbed bullets
        const pFrequency = Math.max(10, 50 - (absorbedCount / 10)); // tighter frequency for more bullets
        this.dischargeParticlesEmitter.setFrequency(pFrequency);
        this.dischargeParticlesEmitter.start();

        // Calculate total score pool
        // Using Graze base reward equivalent (scaled by StatsHelper internally via addScore multiplier)
        const baseScorePerBullet = StatsHelper.getGrazeScoreReward();
        const baseLaserScore = 50000; // Mega laser direct damage
        const totalScorePool = (absorbedCount * baseScorePerBullet) + baseLaserScore;

        let lastT = 0;
        let megaLaserCurrentWidth = 100;
        let isMegaLaserActive = true;

        // Elevate canvas for the entire duration of the laser!
        window.dispatchEvent(new CustomEvent('game:dash-start'));

        // Initial Massive Hit Shockwave
        const shockTargetY = this.BOSS_TARGET_Y === 100 ? 64 : this.BOSS_TARGET_Y;
        const shockRing = this.add.graphics().setDepth(89);
        this.tweens.addCounter({
            from: 0,
            to: 1,
            duration: 500,
            ease: 'Quint.out',
            onUpdate: (tween) => {
                const v = tween.getValue() || 0;
                if (v >= 1) return;
                shockRing.clear();
                shockRing.lineStyle(20 * (1 - v), 0xffffff, 1 - v);
                shockRing.strokeEllipse(this.BOSS_TARGET_X, shockTargetY, v * 800, v * 200);
                shockRing.lineStyle(40 * (1 - v), 0xff0000, Math.max(0, (1 - v) * 0.5));
                shockRing.strokeEllipse(this.BOSS_TARGET_X, shockTargetY, v * 1200, v * 300);
            },
            onComplete: () => {
                shockRing.destroy();
            }
        });

        // Continuous Light Particles at Hit Point
        (this as any).hitLightParticlesEmitter = this.add.particles(0, 0, 'flare_fringe', {
            speed: { min: 400, max: 1200 },
            scale: { start: 0.8, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: { min: 300, max: 700 }, // short life
            blendMode: 'ADD',
            tint: [0xffffff, 0xffff00, 0xffaa00],
            gravityY: 1000,
            angle: { min: 0, max: 180 }, // Downward arc
            emitting: false
        }).setDepth(86);
        (this as any).hitLightParticlesEmitter.start();

        const drawRotatedEllipseOn = (
            g: Phaser.GameObjects.Graphics,
            cx: number,
            cy: number,
            rx: number,
            ry: number,
            angle: number,
            steps: number = 32
        ) => {
            const cosA = Math.cos(angle);
            const sinA = Math.sin(angle);
            g.beginPath();
            for (let step = 0; step <= steps; step++) {
                const theta = (step / steps) * Math.PI * 2;
                const ux = Math.cos(theta) * rx;
                const uy = Math.sin(theta) * ry;
                const px = cx + ux * cosA - uy * sinA;
                const py = cy + ux * sinA + uy * cosA;
                if (step === 0) g.moveTo(px, py);
                else g.lineTo(px, py);
            }
            g.strokePath();
        };

        // Classic Backup Renderer (preserved intact as fallback)
        const renderClassicMegaLaser = (progress: number, tipPos: Phaser.Math.Vector2, targetY: number) => {
            laser.clear();
            laserFx.clear();

            const powerCurve = Math.sin(progress * Math.PI);
            const coreWidth = (60 * powerCurve + 20 * progress);
            const innerAuraWidth = (120 * powerCurve + 40 * progress);
            const outerAuraWidth = (250 * powerCurve);
            megaLaserCurrentWidth = innerAuraWidth;

            laser.lineStyle(outerAuraWidth, 0x8b0000, 0.3 * progress);
            laser.beginPath();
            laser.moveTo(tipPos.x, tipPos.y);
            laser.lineTo(this.BOSS_TARGET_X, targetY);
            laser.strokePath();
            laser.fillStyle(0x8b0000, 0.3 * progress);
            laser.fillCircle(tipPos.x, tipPos.y, outerAuraWidth / 2);
            laser.fillCircle(this.BOSS_TARGET_X, targetY, outerAuraWidth / 2);

            laser.lineStyle(innerAuraWidth, 0xff3300, 0.7 * progress);
            laser.beginPath();
            laser.moveTo(tipPos.x, tipPos.y);
            laser.lineTo(this.BOSS_TARGET_X, targetY);
            laser.strokePath();
            laser.fillStyle(0xff3300, 0.7 * progress);
            laser.fillCircle(tipPos.x, tipPos.y, innerAuraWidth / 2);
            laser.fillCircle(this.BOSS_TARGET_X, targetY, innerAuraWidth / 2);

            laser.lineStyle(coreWidth, 0xffffff, 1.0);
            laser.beginPath();
            laser.moveTo(tipPos.x, tipPos.y);
            laser.lineTo(this.BOSS_TARGET_X, targetY);
            laser.strokePath();
            laser.fillStyle(0xffffff, 1.0);
            laser.fillCircle(tipPos.x, tipPos.y, coreWidth / 2);
            laser.fillCircle(this.BOSS_TARGET_X, targetY, coreWidth / 2);

            const breatheMultiplier = 1.0 + 0.15 * Math.sin(this.time.now / 50);
            const laserAngle = Phaser.Math.Angle.Between(tipPos.x, tipPos.y, this.BOSS_TARGET_X, targetY);

            const ringSizes = [coreWidth * 1.8 * breatheMultiplier, innerAuraWidth * 1.6 * breatheMultiplier, outerAuraWidth * 1.2 * breatheMultiplier];
            ringSizes.forEach((r, idx) => {
                if (r < 5) return;
                const radiusY = r;
                const radiusX = Math.max(r / 4, 4);
                laser.lineStyle(8, 0xffffff, Math.min(0.9 * progress + 0.1, 1.0));
                if (idx === 2) laser.lineStyle(10, 0xff5500, Math.min(0.6 * progress, 1.0));
                drawRotatedEllipseOn(laser, tipPos.x, tipPos.y, radiusX, radiusY, laserAngle, 36);
                if (!this.isLevelClearing) {
                    drawRotatedEllipseOn(laser, this.BOSS_TARGET_X, targetY, radiusX * 1.5, radiusY * 1.5, laserAngle, 36);
                }
            });

            const ringCount = 4;
            for (let i = 0; i < ringCount; i++) {
                const t = ((this.time.now + i * 250) % 1000) / 1000;
                const scale = Phaser.Math.Easing.Cubic.Out(t);
                const radiusY = 200 * scale * progress * breatheMultiplier;
                const radiusX = 50 * scale * progress * breatheMultiplier;
                const alpha = (1.0 - t) * progress;
                if (radiusY > 2) {
                    laser.lineStyle(8 * (1.0 - t), 0xffffff, alpha);
                    drawRotatedEllipseOn(laser, tipPos.x, tipPos.y, radiusX, radiusY, laserAngle, 36);
                    laser.lineStyle(16 * (1.0 - t), 0xff0000, alpha * 0.5);
                    drawRotatedEllipseOn(laser, tipPos.x, tipPos.y, radiusX * 0.9, radiusY * 0.9, laserAngle, 36);
                }
            }
        };

        // Plan 2 Enhanced Red-Gold Overload Buster Renderer:
        // 4-Layer Shimmering Crimson-Gold Core + Double-Helix Plasma Ribbons +
        // Rotating Cyber Muzzle Reticle + 5 Racing Railgun Accelerator Rings + Impact Shock Cone
        const renderEnhancedMegaLaser = (progress: number, tipPos: Phaser.Math.Vector2, targetY: number) => {
            laser.clear();
            laserFx.clear();

            if (progress <= 0.005) return;

            const now = this.time.now;
            const powerCurve = Math.sin(progress * Math.PI);
            const shimmer = 1.0 + 0.055 * Math.sin(now * 0.05) + 0.035 * Math.cos(now * 0.11);

            const coreWidth = (54 * powerCurve + 18 * progress) * shimmer;
            const goldAuraWidth = (98 * powerCurve + 32 * progress) * shimmer;
            const crimsonAuraWidth = (156 * powerCurve + 48 * progress) * shimmer;
            const outerGlowWidth = (260 * powerCurve + 30 * progress) * shimmer;
            megaLaserCurrentWidth = crimsonAuraWidth;

            const tx = this.BOSS_TARGET_X;
            const ty = targetY;
            const dx = tx - tipPos.x;
            const dy = ty - tipPos.y;
            const beamLen = Math.max(1, Math.hypot(dx, dy));
            const ux = dx / beamLen;
            const uy = dy / beamLen;
            const nx = -uy;
            const ny = ux;
            const laserAngle = Math.atan2(dy, dx);

            // 1. Deep Crimson Outer Halo
            laser.lineStyle(outerGlowWidth, 0x7f0a0a, 0.28 * progress);
            laser.beginPath();
            laser.moveTo(tipPos.x, tipPos.y);
            laser.lineTo(tx, ty);
            laser.strokePath();
            laser.fillStyle(0x7f0a0a, 0.28 * progress);
            laser.fillCircle(tipPos.x, tipPos.y, outerGlowWidth * 0.48);

            // 2. Blazing Crimson-Orange Plasma Mantle
            laser.lineStyle(crimsonAuraWidth, 0xef2300, 0.65 * progress);
            laser.beginPath();
            laser.moveTo(tipPos.x, tipPos.y);
            laser.lineTo(tx, ty);
            laser.strokePath();
            laser.fillStyle(0xef2300, 0.65 * progress);
            laser.fillCircle(tipPos.x, tipPos.y, crimsonAuraWidth * 0.48);

            // 3. Molten Gold Inner Envelope
            laser.lineStyle(goldAuraWidth, 0xffb703, 0.85 * Math.min(1, progress * 1.15));
            laser.beginPath();
            laser.moveTo(tipPos.x, tipPos.y);
            laser.lineTo(tx, ty);
            laser.strokePath();
            laser.fillStyle(0xffb703, 0.85 * Math.min(1, progress * 1.15));
            laser.fillCircle(tipPos.x, tipPos.y, goldAuraWidth * 0.48);

            // 4. Incandescent White-Gold Core + Pure White Spine
            laser.lineStyle(coreWidth, 0xfffbeb, 0.96);
            laser.beginPath();
            laser.moveTo(tipPos.x, tipPos.y);
            laser.lineTo(tx, ty);
            laser.strokePath();
            laser.lineStyle(Math.max(4, coreWidth * 0.52), 0xffffff, 1.0);
            laser.beginPath();
            laser.moveTo(tipPos.x, tipPos.y);
            laser.lineTo(tx, ty);
            laser.strokePath();
            laser.fillStyle(0xffffff, 1.0);
            laser.fillCircle(tipPos.x, tipPos.y, coreWidth * 0.56);

            // --- ADDITIVE HDR OVERLAYS (laserFx) ---

            // 5. Counter-Rotating Double-Helix Molten Gold & Crimson Plasma Ribbons
            const helixSteps = 28;
            const helixAmp = (crimsonAuraWidth * 0.46) * Math.min(1, progress * 1.25);
            const helixFreq = Math.max(2.6, beamLen / 150) * Math.PI * 2;
            const helixPhase = now * 0.018;

            for (let strand = 0; strand < 2; strand++) {
                const phaseOffset = strand * Math.PI;
                const outerColor = strand === 0 ? 0xffd700 : 0xff3b00;
                const innerColor = strand === 0 ? 0xffffff : 0xffe066;

                // Soft glowing ribbon pass
                laserFx.lineStyle(Math.max(4, coreWidth * 0.24), outerColor, 0.72 * progress);
                laserFx.beginPath();
                for (let s = 0; s <= helixSteps; s++) {
                    const frac = s / helixSteps;
                    const env = Math.sin(Math.min(1, frac * 6) * Math.PI * 0.5); // smooth launch taper at muzzle
                    const wave = Math.sin(frac * helixFreq - helixPhase + phaseOffset) * helixAmp * env;
                    const px = tipPos.x + dx * frac + nx * wave;
                    const py = tipPos.y + dy * frac + ny * wave;
                    if (s === 0) laserFx.moveTo(px, py);
                    else laserFx.lineTo(px, py);
                }
                laserFx.strokePath();

                // Razor bright core filament
                laserFx.lineStyle(Math.max(1.5, coreWidth * 0.09), innerColor, 0.95 * progress);
                laserFx.beginPath();
                for (let s = 0; s <= helixSteps; s++) {
                    const frac = s / helixSteps;
                    const env = Math.sin(Math.min(1, frac * 6) * Math.PI * 0.5);
                    const wave = Math.sin(frac * helixFreq - helixPhase + phaseOffset) * helixAmp * env;
                    const px = tipPos.x + dx * frac + nx * wave;
                    const py = tipPos.y + dy * frac + ny * wave;
                    if (s === 0) laserFx.moveTo(px, py);
                    else laserFx.lineTo(px, py);
                }
                laserFx.strokePath();
            }

            // 6. Muzzle Geometric Cyber Reticle (Dual Counter-Rotating Perspective Rings + Ticks)
            const reticleBase = Math.max(24, crimsonAuraWidth * 0.85);
            const muzzleX = tipPos.x + ux * 18;
            const muzzleY = tipPos.y + uy * 18;
            const cosA = Math.cos(laserAngle);
            const sinA = Math.sin(laserAngle);

            const drawReticlePolygon = (cx: number, cy: number, rx: number, ry: number, sides: number, spin: number, color: number, width: number, alpha: number) => {
                laserFx.lineStyle(width, color, alpha);
                laserFx.beginPath();
                for (let i = 0; i <= sides; i++) {
                    const theta = spin + (i / sides) * Math.PI * 2;
                    const lx = Math.cos(theta) * rx;
                    const ly = Math.sin(theta) * ry;
                    const px = cx + lx * cosA - ly * sinA;
                    const py = cy + lx * sinA + ly * cosA;
                    if (i === 0) laserFx.moveTo(px, py);
                    else laserFx.lineTo(px, py);
                }
                laserFx.strokePath();
            };

            drawReticlePolygon(muzzleX, muzzleY, reticleBase * 0.24, reticleBase * 1.05, 6, now * 0.005, 0xffd700, 3.5, 0.9 * progress);
            drawReticlePolygon(muzzleX + ux * 26, muzzleY + uy * 26, reticleBase * 0.18, reticleBase * 0.78, 8, -now * 0.007, 0xff5500, 3, 0.8 * progress);
            drawRotatedEllipseOn(laserFx, muzzleX, muzzleY, reticleBase * 0.28, reticleBase * 1.22, laserAngle, 32);

            // 7. 5 Forward-Racing Railgun Accelerator Rings (Muzzle -> Boss)
            const accelCount = 5;
            for (let i = 0; i < accelCount; i++) {
                const cycleT = ((now * 0.0016 + i / accelCount) % 1);
                const travelFrac = 0.04 + Phaser.Math.Easing.Cubic.Out(cycleT) * 0.90;
                const rxCenter = tipPos.x + dx * travelFrac;
                const ryCenter = tipPos.y + dy * travelFrac;

                const ringRadY = (goldAuraWidth * 0.82 + cycleT * 46) * (0.85 + 0.15 * shimmer);
                const ringRadX = Math.max(5, ringRadY * 0.24);
                const ringAlpha = Math.sin(cycleT * Math.PI) * progress;

                if (ringRadY > 4 && ringAlpha > 0.02) {
                    laserFx.lineStyle(7 * (1 - cycleT * 0.5), 0xff4500, ringAlpha * 0.55);
                    drawRotatedEllipseOn(laserFx, rxCenter, ryCenter, ringRadX * 1.05, ringRadY * 1.08, laserAngle, 28);
                    laserFx.lineStyle(3 * (1 - cycleT * 0.35), 0xfff5cc, ringAlpha * 0.95);
                    drawRotatedEllipseOn(laserFx, rxCenter, ryCenter, ringRadX, ringRadY, laserAngle, 28);
                }
            }

            // 8. Boss Impact Shock Cone & Blazing Hot-Spot (when slamming into intact Boss vinyl)
            if (!this.isLevelClearing) {
                const impactR = Math.max(26, crimsonAuraWidth * 0.92);
                // Cupped shock cone flaring outward around impact point
                for (let c = 0; c < 3; c++) {
                    const conePulse = ((now * 0.0024 + c / 3) % 1);
                    const coneDist = conePulse * 72;
                    const cx = tx - ux * coneDist;
                    const cy = ty - uy * coneDist;
                    const coneRy = impactR * (0.7 + conePulse * 1.25);
                    const coneRx = Math.max(6, coneRy * 0.28);
                    const coneAlpha = (1 - conePulse) * progress;
                    laserFx.lineStyle(6 * (1 - conePulse), c === 0 ? 0xffd700 : 0xff3b00, coneAlpha * 0.72);
                    drawRotatedEllipseOn(laserFx, cx, cy, coneRx, coneRy, laserAngle, 30);
                }

                // Incandescent white-gold starburst core on the vinyl
                laserFx.fillStyle(0xffaa00, 0.55 * progress);
                laserFx.fillCircle(tx, ty, coreWidth * 1.35);
                laserFx.fillStyle(0xffffff, 0.95 * progress);
                laserFx.fillCircle(tx, ty, coreWidth * 0.7);

                // Crisp 4-point mini flare at impact center
                const flareLen = coreWidth * 2.4 * shimmer;
                laserFx.lineStyle(3.5, 0xfffbeb, 0.9 * progress);
                laserFx.beginPath();
                laserFx.moveTo(tx - nx * flareLen, ty - ny * flareLen);
                laserFx.lineTo(tx + nx * flareLen, ty + ny * flareLen);
                laserFx.moveTo(tx - ux * flareLen * 0.65, ty - uy * flareLen * 0.65);
                laserFx.lineTo(tx + ux * flareLen * 0.65, ty + uy * flareLen * 0.65);
                laserFx.strokePath();
            }
        };

        const renderLaserFn = (progress: number, dt: number) => {
            const tipPos = this.player.getTipPosition();
            if (this.dischargeParticlesEmitter && this.dischargeParticlesEmitter.emitting) {
                this.dischargeParticlesEmitter.setPosition(tipPos.x, tipPos.y);
            }

            const targetY = this.BOSS_TARGET_Y - 36; // Adjust 36px up to hit exact center of the record

            if (this.overloadLaserStyle === 'CLASSIC_BACKUP') {
                renderClassicMegaLaser(progress, tipPos, targetY);
            } else {
                renderEnhancedMegaLaser(progress, tipPos, targetY);
            }

            if (this.heatManager && dt > 0) {
                // Drain Heat
                this.heatManager.setHeat(progress * 1000);

                // Add score
                const scoreTick = totalScorePool * dt;

                // Direct score add to bypass triggerBossHitVisuals overload
                this.heatManager.addScore(scoreTick, 'OVERLOAD_BUSTER');

                // Continuous heavy sparks on impact
                if (Math.random() < 0.8) { // 80% chance to spray sparks continuously
                    this.hitSparks.setPosition(this.BOSS_TARGET_X, targetY);
                    this.hitSparks.explode(Phaser.Math.Between(10, 25)); // Lots of sparks

                    if ((this as any).hitLightParticlesEmitter) {
                        (this as any).hitLightParticlesEmitter.setPosition(this.BOSS_TARGET_X, targetY);
                        (this as any).hitLightParticlesEmitter.explode(Phaser.Math.Between(5, 12));
                    }

                    // Only trigger textual score UI occasionally (25%) to prevent React/DOM lag
                    if (Math.random() < 0.25) {
                        window.dispatchEvent(new CustomEvent('boss:hit', { detail: { isPlasma: true, scoreAmount: scoreTick * 4 } }));
                    }
                }
            }
        };

        // Independent Lightning Spawner (No wavy envelope!)
        const lightningTimer = this.time.addEvent({
            delay: 70, // Lightning flash interval
            loop: true,
            callback: () => {
                if (!isMegaLaserActive) return;

                // Cut off lightning if we are in the converging (shrinking) phase of the pierce animation
                if (this.isLevelClearing && (this as any).megaLaserPierceProgress !== undefined && (this as any).megaLaserPierceProgress < 0.99) return;

                const targetY = this.BOSS_TARGET_Y - 36;
                const tipPos = this.player.getTipPosition();
                const lightningGraphics = this.add.graphics().setDepth(86);
                const lightningSegments = 6;
                const dxL = this.BOSS_TARGET_X - tipPos.x;
                const dyL = targetY - tipPos.y;
                const lengthL = Math.sqrt(dxL * dxL + dyL * dyL);
                const nxL = -dyL / lengthL;
                const nyL = dxL / lengthL;

                // Draw 2 electric arcs (top edge & bottom edge) with golden plasma glow + blinding white core
                for (let side = 0; side < 2; side++) {
                    const sideMultiplier = side === 0 ? 1 : -1;
                    const arcs = Phaser.Math.Between(1, 3);
                    for (let b = 0; b < arcs; b++) {
                        const pts: Array<{ x: number; y: number }> = [{ x: tipPos.x, y: tipPos.y }];
                        const baseRadius = megaLaserCurrentWidth * 0.45;

                        for (let i = 1; i <= lightningSegments; i++) {
                            const lt = i / lightningSegments;
                            const bx = tipPos.x + dxL * lt;
                            const by = tipPos.y + dyL * lt;

                            const wiggle = Phaser.Math.FloatBetween(-0.6, 0.6);
                            let offsetMag = (sideMultiplier + wiggle) * baseRadius;

                            let taper = 1.0;
                            if (lt < 0.1) taper = lt * 10;

                            if (i === lightningSegments) {
                                offsetMag = (sideMultiplier * baseRadius) + Phaser.Math.Between(-10, 10);
                            }

                            pts.push({
                                x: bx + nxL * (offsetMag * taper),
                                y: by + nyL * (offsetMag * taper),
                            });
                        }

                        if (this.overloadLaserStyle !== 'CLASSIC_BACKUP') {
                            lightningGraphics.setBlendMode(Phaser.BlendModes.ADD);
                            lightningGraphics.lineStyle(Phaser.Math.Between(5, 8), 0xffb703, 0.72);
                            lightningGraphics.beginPath();
                            pts.forEach((pt, idx) => (idx === 0 ? lightningGraphics.moveTo(pt.x, pt.y) : lightningGraphics.lineTo(pt.x, pt.y)));
                            lightningGraphics.strokePath();
                        }

                        lightningGraphics.lineStyle(Phaser.Math.Between(2, 4), 0xffffff, 1.0);
                        lightningGraphics.beginPath();
                        pts.forEach((pt, idx) => (idx === 0 ? lightningGraphics.moveTo(pt.x, pt.y) : lightningGraphics.lineTo(pt.x, pt.y)));
                        lightningGraphics.strokePath();
                    }
                }

                // Flash decays over 100ms and sits completely stationary
                this.tweens.add({
                    targets: lightningGraphics,
                    alpha: 0,
                    duration: 100,
                    onComplete: () => lightningGraphics.destroy()
                });
            }
        });

        // Massive Camera Shake
        this.cameras.main.shake(drainDuration, 0.02);

        this.tweens.addCounter({
            from: 1,
            to: 0,
            duration: drainDuration,
            onUpdate: (tween) => {
                let progress = tween.getValue() || 0; // 1 to 0
                const t = 1 - progress; // Linear time 0 to 1
                const dt = t - lastT;
                lastT = t;

                // PIERCE EFFECT: Override progress if level is cleared during laser
                if (this.isLevelClearing) {
                    // Progress is manually controlled during pierce via megaLaserPierceProgress (default 0.5 for true maximum visual thickness)
                    progress = (this as any).megaLaserPierceProgress !== undefined ? (this as any).megaLaserPierceProgress : 0.5;
                }

                renderLaserFn(progress, dt);
            },
            onComplete: () => {
                if (this.isLevelClearing) {
                    // Start a persistent loop to render the shrinking laser until the scene restarts
                    this.time.addEvent({
                        delay: 16, // ~60 FPS
                        loop: true,
                        callback: () => {
                            const p = (this as any).megaLaserPierceProgress !== undefined ? (this as any).megaLaserPierceProgress : 0.5;
                            // DT is 0 here to prevent further scoring/heat drain during the fade out phase
                            renderLaserFn(p, 0);
                        }
                    });
                    return;
                }

                isMegaLaserActive = false;
                musicManager.stopOverloadLaserBeamSound(0.18);
                lightningTimer.remove();
                laser.destroy();
                laserFx.destroy();
                this.dischargeParticlesEmitter.stop();
                this.player.setForceTarget(null);
                if ((this as any).hitLightParticlesEmitter) {
                    (this as any).hitLightParticlesEmitter.stop();
                }
                this.isDischargeActive = false;
                this.isSafetyActive = false; // resume enemies
                this.isInvulnerable = false; // remove invincibility

                // Restore Freeze scaling if applicable
                this.updateFreezeSlow();

                // If boss was not killed, drop the canvas UI depth back down
                window.dispatchEvent(new CustomEvent('game:dash-end'));

                if (this.heatManager) {
                    const recovery = StatsHelper.getEnergyRecoveryRate();
                    this.heatManager.setHeat(recovery);
                }
            }
        });
    }

    private renderPlasmaVisuals(x: number, y: number, alpha: number) {
        const g = this.plasmaGraphics;
        g.clear();

        const radius = StatsHelper.getPlasmaRadius();

        // 1. Inner Glow (Blue-ish)
        g.fillStyle(0x0000FF, alpha * 0.15);
        g.fillCircle(x, y, radius);

        // 2. Main Ring (Thicker Dark Purple)
        g.lineStyle(4, 0x4B0082, alpha * 0.8);
        g.strokeCircle(x, y, radius);

        // 3. Thin Bright Purple Edge (User Request: "Beautiful and more visible")
        g.lineStyle(2, 0xD000FF, alpha);
        g.strokeCircle(x, y, radius);

        // 4. Lightning Bolts (Thicker, Brighter)
        // Neon Purple/White mix
        g.lineStyle(3, 0xE080FF, alpha);

        const count = Phaser.Math.Between(5, 8); // More bolts (was 3-5)
        for (let i = 0; i < count; i++) {
            const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
            // End point on ring
            const edgeX = x + Math.cos(angle) * (radius * 0.9); // Stay slightly inside
            const edgeY = y + Math.sin(angle) * (radius * 0.9);

            // Double Jagged for more chaotic look
            const midX1 = x + (edgeX - x) * 0.33 + Phaser.Math.Between(-20, 20);
            const midY1 = y + (edgeY - y) * 0.33 + Phaser.Math.Between(-20, 20);

            const midX2 = x + (edgeX - x) * 0.66 + Phaser.Math.Between(-20, 20);
            const midY2 = y + (edgeY - y) * 0.66 + Phaser.Math.Between(-20, 20);

            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(midX1, midY1);
            g.lineTo(midX2, midY2);
            g.lineTo(edgeX, edgeY);
            g.strokePath();
        }
    }
    private triggerFreeze() {
        if (!this.player || !this.player.active || this.deathTime > 0 || this.isLevelClearing) return;
        const isUnlocked = StatsHelper.isFreezeUnlocked();

        // 1. Check Unlock
        if (!isUnlocked) return;

        const now = this.time.now;
        const cooldownDuration = StatsHelper.getFreezeCooldown();
        const cooldownRemaining = now - this.lastFreezeTime;

        if (cooldownRemaining < cooldownDuration) {
            console.log(`[FREEZE] Failed: Cooldown (${((cooldownDuration - cooldownRemaining) / 1000).toFixed(1)}s)`);
            return;
        }

        let cost = StatsHelper.getFreezeHeatCost();

        // Allow free Freeze chaining when Overload is fully charged (1000%)
        if (this.heatManager.getHeat() >= 1000 && StatsHelper.isOverloadUnlocked()) {
            cost = 0;
            console.log("[FREEZE] Free cast at 1000% Heat for Discharge Combo!");
        }

        if (this.heatManager.getHeat() < cost) {
            console.log(`[FREEZE] Failed: Insufficient Heat (Need ${cost})`);
            return;
        }

        console.log("[FREEZE] ACTIVATED! Stack: " + (this.freezeStack + 1));

        // Deduct Heat
        if (cost > 0) {
            this.heatManager.addHeat(-cost);
        }

        // Update State
        this.freezeStack++;
        this.isFreezeActive = true;
        this.lastFreezeTime = now;
        useGameSaveStore.getState().unlockAchievement('ACH_FIRST_FREEZE');

        // Visuals (Update based on stack)
        this.updateFreezeVisuals();

        // Audio
        musicManager.playFreezeStart();

        // Slow Bullets (Multiplicative Stacking)
        this.updateFreezeSlow();

        // Schedule End of *this instance* of Freeze
        const duration = StatsHelper.getFreezeDuration();
        window.dispatchEvent(new CustomEvent('mascot:freeze', { detail: { durationMs: duration } }));
        this.time.delayedCall(duration, () => {
            this.endFreeze();
        });
    }

    private endFreeze() {
        if (this.freezeStack > 0) {
            this.freezeStack--;

            if (this.freezeStack <= 0) {
                this.freezeStack = 0;
                this.isFreezeActive = false;
                window.dispatchEvent(new CustomEvent('mascot:freeze-end'));
                console.log("[FREEZE] All Stacks Ended");
                // Play shatter sound precisely when freeze effect ends
                if (this.player.active) {
                    musicManager.playFreezeShatter();
                }
            } else {
                console.log(`[FREEZE] Stack Ended. Remaining: ${this.freezeStack}`);
            }

            this.updateFreezeVisuals();
            this.updateFreezeSlow();
        }
    }

    private updateFreezeVisuals() {
        this.freezeOverlay.clear();
        if (this.freezeStack > 0) {
            // Darker blue based on stack
            // Base 0.15, +0.1 per extra stack
            const alpha = Math.min(0.6, 0.15 + (this.freezeStack - 1) * 0.15);
            this.freezeOverlay.fillStyle(0x33CCFF, 1); // Use 1.0 here, control via object alpha
            this.freezeOverlay.fillRect(0, 0, this.scale.width, this.scale.height);

            // Pulse animation only on first activation if needed, or re-trigger?
            // Let's just tween alpha to the new target
            this.tweens.add({
                targets: this.freezeOverlay,
                alpha: alpha, // Ensure it stays at this alpha
                duration: 200,
                ease: 'Power2'
            });
        } else {
            this.freezeOverlay.clear();
        }
    }

    private updateFreezeSlow() {
        const modeBase = StatsHelper.getBaseBulletSpeedMultiplier();
        if (this.freezeStack > 0) {
            const baseFactor = StatsHelper.getFreezeSlowFactor(); // e.g., 0.8
            // Multiplicative: modeBase * (0.8 ^ stack)
            const finalFactor = modeBase * Math.pow(baseFactor, this.freezeStack);
            this.bulletManager.setGlobalSpeedMultiplier(finalFactor);
            console.log(`[Freeze] Speed Factor: ${finalFactor.toFixed(3)} (Base: ${baseFactor}, Stack: ${this.freezeStack})`);
        } else {
            this.bulletManager.setGlobalSpeedMultiplier(modeBase);
        }
    }



    public changeGear(delta: number) {
        if (!this.player || !this.player.active || this.deathTime > 0 || this.isLevelClearing) return;
        this.setGear(this.currentGear + delta);
    }

    public setGear(targetGear: number) {
        const oldGear = this.currentGear;
        const min = StatsHelper.getMinGear();
        const max = StatsHelper.getMaxGear();

        this.currentGear = Phaser.Math.Clamp(targetGear, min, max);

        if (this.currentGear !== oldGear) {
            console.log(`GEAR Shifted: ${this.currentGear}`);
            useGameSaveStore.getState().setLastSelectedGear(this.currentGear);
            this.runGearShiftCount++;
            if (this.runGearShiftCount >= 10) {
                useGameSaveStore.getState().unlockAchievement('ACH_GEAR_SHIFTER');
            }

            if (this.player) {
                this.player.setSpeedMultiplier(this.GEAR_SPEED_MULTIPLIERS[this.currentGear - 1]);
            }
            if (this.heatManager) {
                this.heatManager.setGear(this.currentGear);
            }
            window.dispatchEvent(new CustomEvent('game:gear-change', { detail: { gear: this.currentGear } }));

            // Directional Audio
            if (this.currentGear > oldGear) {
                musicManager.playGearUp();
            } else {
                musicManager.playGearDown();
            }
        }
    }

    private renderBackgroundGrid(delta: number) {
        if (!this.bgGridGraphics) return;

        const g = this.bgGridGraphics;
        g.clear();

        const { width, height } = this.scale;

        // Gear 1-5 Speeds
        const gearDisplaySpeeds = [0.4, 0.7, 1.0, 1.8, 2.5];
        let visualSpeedMult = gearDisplaySpeeds[this.currentGear - 1] || 1.0;

        // Apply dynamic level clear multiplier
        visualSpeedMult *= this.levelClearBgSpeedMult;

        // Apply Freeze slow down to background
        if (this.freezeStack > 0) {
            visualSpeedMult *= Math.pow(StatsHelper.getFreezeSlowFactor(), this.freezeStack);
        }

        for (let i = 0; i < this.stars.length; i++) {
            const star = this.stars[i];

            // Move block down
            const speed = star.baseSpeed * star.z * visualSpeedMult;
            star.y += speed * (delta / 1000);

            // Wrap around
            if (star.y > height) {
                star.y = 0;
                star.x = Phaser.Math.Between(0, width);
            }

            // Draw as Matrix-style faint green rectangles
            // Higher z = closer/brighter/larger, Lower z = further/fainter/smaller
            const alpha = Phaser.Math.Clamp(star.z * 0.8, 0.05, 0.6); // High transparency
            const rectWidth = Math.max(2, star.z * 4); // Matrix characters are usually taller than wide
            const rectHeight = Math.max(6, star.z * 12);

            // To simulate "a string of text flowing", we can draw a few trailing blocks
            // only for the larger/closer ones to save performance

            const isOverloading = this.heatManager && this.heatManager.getHeat() >= 900 && StatsHelper.isOverloadUnlocked();
            const rainColor = isOverloading ? 0x444444 : 0x00ff88; // Dark Grey in hacker space

            g.fillStyle(rainColor, alpha); // Cyberpunk Neon Green or Hacker Grey

            // Main head block
            g.fillRect(star.x, star.y, rectWidth, rectHeight);

            // Trailing blocks (fading out)
            if (star.z > 0.5) {
                const trailSpacing = rectHeight * 1.5;
                g.fillStyle(0x00ff88, alpha * 0.5);
                g.fillRect(star.x, star.y - trailSpacing, rectWidth, rectHeight);

                g.fillStyle(0x00ff88, alpha * 0.2);
                g.fillRect(star.x, star.y - (trailSpacing * 2), rectWidth, rectHeight);
            }
        }
    }

    /**
     * Anti-Camp Protocol (Option A + Option B):
     * - Option B (Edge Penalty): Hugging any wall (<= 76px) for >= 2.0s halves survival score & adds gentle heat drain.
     * - Option A (Lock-On Sniper Laser): At >= 2.5s near wall, locks onto player's exact position 1.0s before firing
     *   a brief high-speed laser beam (160ms active + 140ms fade). Staying near the wall accelerates firing cadence.
     */
    private updateAntiCampSystem(delta: number) {
        if (!this.antiCampLaserGraphics) return;
        const g = this.antiCampLaserGraphics;
        g.clear();

        if (this.isSafetyActive || this.isLevelClearing || !this.player || !this.player.active) {
            return;
        }

        const { width, height } = this.scale;
        const EDGE_MARGIN = 76;
        const PENALTY_START_MS = 2000;
        const FIRST_LASER_MS = 2500;
        const ESCALATION_INTERVALS = [2400, 1800, 1300, 950, 750];

        const px = this.player.x;
        const py = this.player.y;
        const nearLeft = px <= EDGE_MARGIN;
        const nearRight = px >= width - EDGE_MARGIN;
        const nearTop = py <= EDGE_MARGIN;
        const nearBottom = py >= height - EDGE_MARGIN;
        const inEdgeZone = nearLeft || nearRight || nearTop || nearBottom;

        if (inEdgeZone) {
            this.edgeCampTimeMs += delta;
        } else {
            this.edgeCampTimeMs = Math.max(0, this.edgeCampTimeMs - delta * 2.2);
            if (this.edgeCampTimeMs <= 0) {
                this.edgeEscalationLevel = 0;
                this.edgeNextLaserAtMs = FIRST_LASER_MS;
            }
        }

        // Option B: Edge Penalty Toggle & Gentle Heat Drain
        const shouldPenalize = inEdgeZone && this.edgeCampTimeMs >= PENALTY_START_MS;
        if (shouldPenalize !== this.edgePenaltyActive) {
            this.edgePenaltyActive = shouldPenalize;
            useGameStore.getState().setEdgePenalty(shouldPenalize);
        }
        if (this.edgePenaltyActive) {
            this.heatManager.applyEdgePenaltyDecay(delta, 6);

            // Subtle pulsing red danger glow along whichever wall(s) player is hugging
            const wallPulse = 0.25 + 0.2 * Math.sin(this.time.now / 110);
            g.fillStyle(0xef4444, wallPulse);
            if (nearLeft) g.fillRect(0, 0, 10, height);
            if (nearRight) g.fillRect(width - 10, 0, 10, height);
            if (nearTop) g.fillRect(0, 0, width, 10);
            if (nearBottom) g.fillRect(0, height - 10, width, 10);
        }

        // Option A: Spawn Escalating Lock-On Sniper Laser when continuing to hug walls
        if (inEdgeZone && this.edgeCampTimeMs >= this.edgeNextLaserAtMs) {
            this.spawnAntiCampSniperLaser(px, py, nearLeft, nearRight, nearTop, nearBottom);
            const interval = ESCALATION_INTERVALS[Math.min(this.edgeEscalationLevel, ESCALATION_INTERVALS.length - 1)];
            this.edgeEscalationLevel++;
            this.edgeNextLaserAtMs = this.edgeCampTimeMs + interval;
        }

        // Update & Render Active Sniper Lasers
        const WARNING_MS = 1000; // Locked 1.0s before firing
        const FIRING_MS = 160;   // Ultra-short high-speed lethal beam
        const FADING_MS = 140;   // Quick clean dissipation

        const hitboxRadius = StatsHelper.getPlayerHitboxSize() / 2;
        const grazeRadius = StatsHelper.getGrazeRadius();

        for (let i = this.activeAntiCampLasers.length - 1; i >= 0; i--) {
            const laser = this.activeAntiCampLasers[i];
            laser.elapsedMs += delta;

            if (laser.phase === 'WARNING') {
                const t = Math.min(1, laser.elapsedMs / WARNING_MS);

                // Converging dual crimson laser sightlines narrowing onto exact axis
                const dx = laser.endX - laser.startX;
                const dy = laser.endY - laser.startY;
                const len = Math.hypot(dx, dy) || 1;
                const nx = -dy / len;
                const ny = dx / len;
                const spread = (1 - t) * 26;

                // Center lock line (brighter & sharper as firing approaches)
                g.lineStyle(1.2 + t * 1.4, 0xff2a55, 0.28 + t * 0.58);
                g.lineBetween(laser.startX, laser.startY, laser.endX, laser.endY);

                // Converging rail lines
                if (spread > 1) {
                    g.lineStyle(1, 0xff6b81, 0.25 + t * 0.35);
                    g.lineBetween(
                        laser.startX + nx * spread, laser.startY + ny * spread,
                        laser.endX + nx * spread, laser.endY + ny * spread
                    );
                    g.lineBetween(
                        laser.startX - nx * spread, laser.startY - ny * spread,
                        laser.endX - nx * spread, laser.endY - ny * spread
                    );
                }

                // Cyber Lock-On Reticle at locked (targetX, targetY)
                const reticleR = 34 - t * 20;
                g.lineStyle(2, 0xff2a55, 0.55 + t * 0.45);
                g.strokeCircle(laser.targetX, laser.targetY, reticleR);
                const tick = reticleR + 6;
                g.lineBetween(laser.targetX - tick, laser.targetY, laser.targetX - reticleR + 3, laser.targetY);
                g.lineBetween(laser.targetX + reticleR - 3, laser.targetY, laser.targetX + tick, laser.targetY);
                g.lineBetween(laser.targetX, laser.targetY - tick, laser.targetX, laser.targetY - reticleR + 3);
                g.lineBetween(laser.targetX, laser.targetY + reticleR - 3, laser.targetX, laser.targetY + tick);

                if (laser.elapsedMs >= WARNING_MS) {
                    laser.phase = 'FIRING';
                    laser.elapsedMs = 0;
                    musicManager.playSniperFire();
                }
            } else if (laser.phase === 'FIRING') {
                // High-speed razor-sharp crimson-white laser beam
                g.lineStyle(22, 0xff1e56, 0.28);
                g.lineBetween(laser.startX, laser.startY, laser.endX, laser.endY);
                g.lineStyle(10, 0xff3864, 0.85);
                g.lineBetween(laser.startX, laser.startY, laser.endX, laser.endY);
                g.lineStyle(4, 0xffffff, 1.0);
                g.lineBetween(laser.startX, laser.startY, laser.endX, laser.endY);

                // Exact Line-vs-Circle Hit / Graze Check
                const line = new Phaser.Geom.Line(laser.startX, laser.startY, laser.endX, laser.endY);
                const hitCircle = new Phaser.Geom.Circle(this.player.x, this.player.y, hitboxRadius + 4);

                if (!this.isFlashActive && !this.isInvulnerable && !this.isDischargeActive &&
                    Phaser.Geom.Intersects.LineToCircle(line, hitCircle)) {
                    this.handleHit(this.player);
                    return;
                }

                // Reward skillful dodging with a clean Sniper Laser Graze!
                if (!laser.grazed && StatsHelper.isGrazeUnlocked() && !this.isFlashActive) {
                    const grazeCircle = new Phaser.Geom.Circle(this.player.x, this.player.y, grazeRadius);
                    if (Phaser.Geom.Intersects.LineToCircle(line, grazeCircle)) {
                        laser.grazed = true;
                        this.heatManager.addHeat(StatsHelper.getGrazeHeatReward());
                        this.heatManager.addScore(StatsHelper.getGrazeScoreReward(), 'GRAZE');
                        this.player.pulseGrazeRing();
                        musicManager.playGrazeSound();
                        window.dispatchEvent(new CustomEvent('mascot:graze'));
                    }
                }

                if (laser.elapsedMs >= FIRING_MS) {
                    laser.phase = 'FADING';
                    laser.elapsedMs = 0;
                }
            } else {
                // Quick clean fade-out
                const alpha = Math.max(0, 1 - laser.elapsedMs / FADING_MS);
                g.lineStyle(12 * alpha, 0xff2a55, 0.5 * alpha);
                g.lineBetween(laser.startX, laser.startY, laser.endX, laser.endY);
                g.lineStyle(3 * alpha, 0xffffff, 0.8 * alpha);
                g.lineBetween(laser.startX, laser.startY, laser.endX, laser.endY);

                if (laser.elapsedMs >= FADING_MS) {
                    this.activeAntiCampLasers.splice(i, 1);
                }
            }
        }
    }

    private spawnAntiCampSniperLaser(
        targetX: number,
        targetY: number,
        nearLeft: boolean,
        nearRight: boolean,
        nearTop: boolean,
        nearBottom: boolean
    ) {
        const { width, height } = this.scale;
        const diag = Math.hypot(width, height) + 80;

        // Alternate beam orientation so sliding along the same wall also gets flushed out:
        // Even shots: slice from arena center straight into player's camped spot
        // Odd shots: slice along the wall / angled across the corner through player's locked spot
        let ux = targetX - width / 2;
        let uy = targetY - height / 2;
        const mag = Math.hypot(ux, uy);
        if (mag < 1) {
            ux = 0;
            uy = 1;
        } else {
            ux /= mag;
            uy /= mag;
        }

        if (this.edgeEscalationLevel % 2 === 1) {
            // If hugging a single vertical wall, sweep vertically; single horizontal wall, sweep horizontally; corner -> rotate 35 deg
            const verticalOnly = (nearLeft || nearRight) && !nearTop && !nearBottom;
            const horizontalOnly = (nearTop || nearBottom) && !nearLeft && !nearRight;
            if (verticalOnly) {
                ux = 0.08;
                uy = 1;
            } else if (horizontalOnly) {
                ux = 1;
                uy = 0.08;
            } else {
                const angle = Math.atan2(uy, ux) + (this.edgeEscalationLevel % 4 === 1 ? 0.6 : -0.6);
                ux = Math.cos(angle);
                uy = Math.sin(angle);
            }
            const m2 = Math.hypot(ux, uy) || 1;
            ux /= m2;
            uy /= m2;
        }

        this.activeAntiCampLasers.push({
            startX: targetX - ux * diag,
            startY: targetY - uy * diag,
            endX: targetX + ux * diag,
            endY: targetY + uy * diag,
            targetX,
            targetY,
            phase: 'WARNING',
            elapsedMs: 0,
            grazed: false,
        });

        musicManager.playSniperLock();
    }

    private clearPendingMouseSkill() {
        if (this.pendingMouseSkillTimer !== null) {
            window.clearTimeout(this.pendingMouseSkillTimer);
            this.pendingMouseSkillTimer = null;
        }
        this.pendingMouseSkill = null;
    }

    public startGame() {
        console.trace(`[MainScene] startGame Triggered. isWaitingForStart=${this.isWaitingForStart}`);
        if (!this.isWaitingForStart) return;

        console.log("GAME START TRIGGERED!");
        this.isWaitingForStart = false;
        this.isPausedOverride = false;
        this._lastPauseStart = -1;
        this.mouseInputLockUntil = performance.now() + 200;
        gamepadManager.lockCombatBriefly(260);

        // Resume Physics & Time & Scene unconditionally (clears any leftover tutorial/pause lock)
        if (this.physics && this.physics.world) {
            this.physics.world.resume();
        }
        this.time.paused = false;
        this.scene.resume();

        // Reset unified gameplay clock cleanly so update() latches frame 0
        this._gameStartTime = -1;
        this.gameplayElapsedMs = 0;
        musicManager.resetTrackEndedFlag();
        if (useGameStore.getState().gameMode === 'CHALLENGE') {
            const activeTrackId = musicManager.getCurrentTrackId();
            const fallbackDurMs = getStageDurationSec(activeTrackId) * 1000;
            const decodedDurSec = musicManager.getTrackDurationSec();
            this.challengeDurationMs = decodedDurSec > 1 ? decodedDurSec * 1000 : fallbackDurMs;
            useGameStore.getState().setChallengeProgress(0, this.challengeDurationMs);
        }
        this.isSafetyActive = true;
        this.lastAudioEventTime = 0;
        this.lastSurvivalScoreTime = 0;
        this.lastPunishmentTime = 0;
        this.lastSpawnSec = -1;
        this.spawnCountThisSec = 0;
        this.nextSniperTime = 2000;
        this.triggeredChoreographyIndices.clear();
        this.difficultyManager?.reset();
        this.bulletManager?.setGlobalSpeedMultiplier(StatsHelper.getBaseBulletSpeedMultiplier());

        // Resume Music (if still loading, MusicManager automatically defers and starts immediately on decode!)
        musicManager.resume();
    }
}

