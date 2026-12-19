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
import { getStageDurationSec, getStageNumberFromTrackId, getTokkun99LevelConfig } from '../data/BuiltInLevels';
import { gamepadManager, GAMEPAD_BUTTON } from '../managers/GamepadManager';
import { onboardingTelemetry } from '../managers/OnboardingTelemetry';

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
    private grazeSparkAngleMin = 0;
    private grazeSparkAngleMax = 360;
    private lastGrazePopupTime = 0;
    private activeGrazePopups = 0;
    private suppressMicroGrazePopupUntilMs = 0;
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
    // Proposal A v2 (Silk Starlight) — Low-Glare Batched Counter Meteor System (rendered BELOW enemy bullets!)
    private counterMeteorGraphics!: Phaser.GameObjects.Graphics;
    private counterMeteorImpactGraphics!: Phaser.GameObjects.Graphics;
    private activeCounterMeteors: Array<{
        p0x: number; p0y: number;
        p1x: number; p1y: number;
        p2x: number; p2y: number;
        ageSec: number;
        durSec: number;
        scoreAward: number;
        hit: boolean;
        trail: Array<{ x: number; y: number; ang: number; age: number }>;
    }> = [];
    private counterMeteorLaunches: Array<{ x: number; y: number; ang: number; age: number; dur: number }> = [];
    private counterMeteorImpacts: Array<{ x: number; y: number; ang: number; age: number; dur: number }> = [];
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

    // Anti-Camp & Anti-Flash-Spam Hazard Laser System (Plasma-immune & pierces Flash invulnerability!)
    private antiCampLaserGraphics!: Phaser.GameObjects.Graphics;
    private edgeCampTimeMs = 0;
    private edgePenaltyActive = false;
    private edgeNextLaserAtMs = 2500;
    private edgeEscalationLevel = 0;
    private flashSpamTimestamps: number[] = [];
    private flashAntiSpamEscalation = 0;
    private nextFlashLaserAllowedAtMs = 0;
    private activeAntiCampLasers: Array<{
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        targetX: number;
        targetY: number;
        phase: 'WARNING' | 'FIRING' | 'FADING';
        elapsedMs: number;
        firingDurationMs: number;
        source: 'EDGE_CAMP' | 'ANTI_FLASH';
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
    private isOverloadImpactFrozen = false;
    private dischargeParticlesEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
    /** Switch to 'CLASSIC_BACKUP' to restore the original 3-layer Overload Laser visual */
    private overloadLaserStyle: 'ENHANCED_RED_GOLD' | 'CLASSIC_BACKUP' = 'ENHANCED_RED_GOLD';

    // First-Run Onboarding (0–10s guided slow bullets + one-time First Graze slow-mo highlight!)
    private firstRunIntroActive = false;
    private firstRunIntroStep = 0;
    private firstGrazeSlowMoTimer: number | null = null;
    private deathSettlementTimer: number | null = null;
    private firstGrazeAtGameplayMs: number | null = null;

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
        // Ignore if waiting for start, clearing, dead, or already explicitly paused by US
        if (this.isWaitingForStart || this.isLevelClearing || !this.player || !this.player.active || this.isPausedOverride) return;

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
            this.isOverloadImpactFrozen = false;
            this.firstRunIntroActive = false;
            this.firstRunIntroStep = 0;
            this.firstGrazeAtGameplayMs = null;
            if (this.firstGrazeSlowMoTimer !== null) {
                window.clearTimeout(this.firstGrazeSlowMoTimer);
                this.firstGrazeSlowMoTimer = null;
            }
            if (this.deathSettlementTimer !== null) {
                window.clearTimeout(this.deathSettlementTimer);
                this.deathSettlementTimer = null;
            }

            const { width, height } = this.scale;
            Bullet.updateBounds(width, height); // Cache screen bounds for bullet OOB checks

            // Infinity Grid & EQ Background (depth -2 so low-glare Counter Meteors sit cleanly at -1 BELOW enemy bullets at 0!)
            this.bgGridGraphics = this.add.graphics().setDepth(-2);
            this.bgGridGraphics.setAlpha(0.6);

            // Proposal A v2 Silk Starlight Counter Meteor Layers (below enemy bullets + compact impact on Boss Vinyl)
            this.counterMeteorGraphics = this.add.graphics().setDepth(-1);
            this.counterMeteorImpactGraphics = this.add.graphics().setDepth(18);
            this.activeCounterMeteors = [];
            this.counterMeteorLaunches = [];
            this.counterMeteorImpacts = [];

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
            this.flashSpamTimestamps = [];
            this.flashAntiSpamEscalation = 0;
            this.nextFlashLaserAllowedAtMs = 0;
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
            this.input.keyboard!.removeCapture(Phaser.Input.Keyboard.KeyCodes.TAB);
            tabKey.on('down', () => {
                this.pauseGame();
            });
            const escKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
            escKey.on('down', () => {
                this.pauseGame();
            });
            // Physical window Escape fallback (works even if canvas loses focus or IME is active)
            const onWindowEscapePause = (e: KeyboardEvent) => {
                if (e.repeat) return;
                if (e.code === 'Escape' || e.key === 'Escape') {
                    if (!this.isPausedOverride && !this.isWaitingForStart && !this.isLevelClearing && this.player?.active) {
                        e.preventDefault();
                        this.pauseGame();
                    }
                }
            };
            window.addEventListener('keydown', onWindowEscapePause);
            this.events.once('shutdown', () => window.removeEventListener('keydown', onWindowEscapePause));
            this.events.once('destroy', () => window.removeEventListener('keydown', onWindowEscapePause));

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
                this.isOverloadImpactFrozen = false;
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
                if (this.firstGrazeSlowMoTimer !== null) {
                    window.clearTimeout(this.firstGrazeSlowMoTimer);
                    this.firstGrazeSlowMoTimer = null;
                }
                if (this.deathSettlementTimer !== null) {
                    window.clearTimeout(this.deathSettlementTimer);
                    this.deathSettlementTimer = null;
                }
                if (this.time) this.time.timeScale = 1.0;
                this.activeAntiCampLasers = [];
                this.edgeCampTimeMs = 0;
                this.edgePenaltyActive = false;
                this.flashSpamTimestamps = [];
                this.flashAntiSpamEscalation = 0;
                this.nextFlashLaserAllowedAtMs = 0;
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

            // Pre-render HDR CanvasTextures for Proposal A v6 Orbital Buster & Light-Orb Supernova Explosion
            this.ensureOverloadVfxTextures();

            // Managers
            this.bulletManager = new BulletManager(this);
            this.bulletManager.setGlobalSpeedMultiplier(StatsHelper.getBaseBulletSpeedMultiplier());
            this.heatManager = new HeatManager();
            this.difficultyManager = new DifficultyManager();

            // VFX: Tactile Directional Graze Sparks (Crisp, restrained under dense curtains)
            this.lastGrazePopupTime = 0;
            this.activeGrazePopups = 0;
            this.suppressMicroGrazePopupUntilMs = 0;

            // 1. The Hot Contact Pinprick Flash
            this.grazeCore = this.add.particles(0, 0, 'flare_core', {
                speed: 0,
                scale: { start: 0.92, end: 0 }, // Crisp contact glint without blinding bloom
                alpha: { start: 0.95, end: 0 },
                lifespan: 75,
                blendMode: 'ADD',
                tint: 0xffffff,
                emitting: false
            });

            // 2. Directional Grazing Sparks (sprays tightly along the bullet's skim trajectory)
            this.grazeParticles = this.add.particles(0, 0, 'flare_fringe', {
                speed: { min: 230, max: 470 },
                angle: {
                    onEmit: () => Phaser.Math.FloatBetween(this.grazeSparkAngleMin, this.grazeSparkAngleMax),
                },
                scale: { start: 0.78, end: 0 },
                alpha: { start: 0.92, end: 0 },
                lifespan: { min: 155, max: 275 },
                gravityY: 160,
                blendMode: 'ADD',
                // Crisp metallic palette: White -> Warm Gold -> Electric Cyan highlight
                tint: [0xffffff, 0xfff08a, 0xffb733, 0x7dd3fc],
                maxAliveParticles: 110,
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
                if (this.firstRunIntroActive && this.gameplayElapsedMs < 10000) return;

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

            // Activate gentle 0–10s guided first-run sequence ONLY on a fresh player's very first Stage 1 run
            const initStageNum = getStageNumberFromTrackId(musicManager.getCurrentTrackId() || '');
            const initMode = useGameStore.getState().gameMode;
            const grazeAlreadySeen = Boolean(useGameSaveStore.getState().tutorials?.grazeSeen);
            this.firstRunIntroActive = initStageNum === 1 && initMode === 'NORMAL' && !grazeAlreadySeen;
            this.firstRunIntroStep = 0;

            console.log(`[MainScene] Game Loop Started cleanly at gameplayElapsedMs=0 (PhaserTime=${time.toFixed(0)})`);
        }

        // Advance unified active-gameplay clock (clamped against tab-resume frame spikes)
        const clampedDelta = Math.min(Math.max(delta, 0), 100);
        this.gameplayElapsedMs += clampedDelta;
        onboardingTelemetry.tickCombat(clampedDelta);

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

        // Update Batched Thunder / Thunderstorm Bolts & Low-Glare Silk Starlight Counter Meteors
        this.renderThunderBolts(delta);
        this.renderCounterMeteors(delta);

        // Poll MusicManager for analysis (File Playback Mode)
        musicManager.updateAnalysis();

        // Process Independent Sniper Logic, Geometric Choreography & Anti-Camp Protocol
        if (this.firstRunIntroActive) {
            this.updateFirstRunIntroSequence();
        }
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
            let vfxIntensity = 5; // Restrained directional spark burst (keeps dense patterns crystal clear)

            // FREEZE BONUS: x2 Base Graze Score when Time is Slowed
            if (this.isFreezeActive) {
                scoreReward *= 2;
            }

            // SPECIAL BONUS STAR-NOTE BULLET: 3x Graze Score + 3x Heat + Golden Chime & ♪ x3 Feedback!
            if (bullet.isBonus) {
                scoreReward *= 3;
                heatGain *= 3;
                vfxIntensity = Math.max(vfxIntensity, 12);
                musicManager.playBonusGrazeChime();
                this.spawnBonusNoteGrazePopup(bullet.x, bullet.y);
            }

            // SKILL: Ice and Fire
            if (this.isFreezeActive && StatsHelper.isIceAndFireUnlocked()) {
                heatGain *= StatsHelper.getIceAndFireHeatBonus();
                const scoreMult = StatsHelper.getIceAndFireScoreMultiplier();
                scoreReward *= scoreMult;

                // Enhanced VFX for Ice & Fire (disciplined count)
                vfxIntensity = Math.max(vfxIntensity, 10);
            }

            // Exact contact angle & perimeter position on the player's graze ring
            const contactAngle = Phaser.Math.Angle.Between(this.player.x, this.player.y, bullet.x, bullet.y);
            const grazeR = StatsHelper.getGrazeRadius();
            const contactX = this.player.x + Math.cos(contactAngle) * grazeR;
            const contactY = this.player.y + Math.sin(contactAngle) * grazeR;

            this.heatManager.addHeat(heatGain);
            this.player.pulseGrazeRing(contactAngle, Boolean(bullet.isBonus));

            // FIRST-EVER GRAZE HIGHLIGHT (Once per save: 0.15s slow-mo + golden ring + big popup + Mascot hype speech!)
            const isFirstEverGraze = !useGameSaveStore.getState().tutorials?.grazeSeen;
            if (isFirstEverGraze) {
                // Suppress duplicate micro graze popups for 420ms real-time even if multiple tutorial bullets graze on the same frame
                this.suppressMicroGrazePopupUntilMs = performance.now() + 420;
                this.triggerFirstGrazeHighlight(contactX, contactY, scoreReward);
            }

            // Graze Achievements
            this.runGrazeCount++;
            if (this.runGrazeCount === 50) {
                useGameSaveStore.getState().unlockAchievement('ACH_GRAZE_50');
            } else if (this.runGrazeCount === 200) {
                useGameSaveStore.getState().unlockAchievement('ACH_GRAZE_200');
            }

            // Rate Limit Visuals (Every 24ms) — directional sparks sprayed along the bullet's skim direction
            const now = this.time.now;
            if (now - this.lastGrazeVfxTime > 24) {
                const bBody = bullet.body as Phaser.Physics.Arcade.Body | undefined;
                const vx = bBody?.velocity?.x ?? 0;
                const vy = bBody?.velocity?.y ?? 0;
                const dirDeg = (vx * vx + vy * vy > 100)
                    ? Phaser.Math.RadToDeg(Math.atan2(vy, vx))
                    : Phaser.Math.RadToDeg(contactAngle + Math.PI / 2);

                this.grazeSparkAngleMin = dirDeg - 22;
                this.grazeSparkAngleMax = dirDeg + 22;

                // Crisp contact flash on the graze perimeter
                this.grazeCore.setPosition(contactX, contactY);
                this.grazeCore.explode(1);

                // Tight directional spark jet following the skimming bullet
                this.grazeParticles.setPosition(contactX, contactY);
                this.grazeParticles.explode(vfxIntensity);

                this.lastGrazeVfxTime = now;
            }

            // Crisp micro score popup right outside the grazed arc (suppressed for 420ms after first-ever graze so hero popup stands alone!)
            if (
                !bullet.isBonus &&
                !isFirstEverGraze &&
                performance.now() >= this.suppressMicroGrazePopupUntilMs &&
                now - this.lastGrazePopupTime > 85 &&
                this.activeGrazePopups < 6
            ) {
                this.lastGrazePopupTime = now;
                const popX = contactX + Math.cos(contactAngle) * 10;
                const popY = contactY + Math.sin(contactAngle) * 10 - 6;
                this.spawnMicroGrazeScorePopup(popX, popY, scoreReward, this.isFreezeActive);
            }

            // Rate Limit Audio & Mascot Snap Trigger (Every 50ms) - Prevents audio/DOM lock
            if (now - this.lastGrazeSfxTime > 50) {
                musicManager.playGrazeSound();
                window.dispatchEvent(new CustomEvent('mascot:graze'));
                this.lastGrazeSfxTime = now;
            }

            // --- GRAZE COUNTER-ATTACK (Spark Line to Boss from exact graze contact point) ---
            // Every grazed bullet ALWAYS awards its full score; only the visual attack line is throttled (32ms)
            if (!this.lastGrazeAttackTime) this.lastGrazeAttackTime = 0; // Ensure initialized
            if (now - this.lastGrazeAttackTime > 32) {
                this.spawnGrazeAttackLine(contactX, contactY, scoreReward);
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
            // Crisp Tapered Counter-Beam: bright razor-hot head + fast-decaying energy tail from graze contact point
            line.setBlendMode(Phaser.BlendModes.ADD);
            line.rotation = angleToBoss;
            this.activeTransientVfx.add(line);

            // Fast-decaying tapered tail (far faint amber -> mid bright gold -> near white-hot core)
            line.lineStyle(1.4, 0xf59e0b, 0.22);
            line.lineBetween(-46, 0, -26, 0);

            line.lineStyle(2.2, 0xfde047, 0.62);
            line.lineBetween(-26, 0, -10, 0);

            line.lineStyle(3.0, 0xffffff, 0.96);
            line.lineBetween(-10, 0, 0, 0);

            // Bright leading spearhead with tight cyan-gold halo
            line.fillStyle(0x38bdf8, 0.34);
            line.fillCircle(0, 0, 5.4);
            line.fillStyle(0xffffff, 1.0);
            line.beginPath();
            line.moveTo(5.5, 0);
            line.lineTo(-1, -2.5);
            line.lineTo(-4.5, 0);
            line.lineTo(-1, 2.5);
            line.closePath();
            line.fillPath();

            const dist = Phaser.Math.Distance.Between(startX, startY, this.BOSS_TARGET_X, this.BOSS_TARGET_Y);
            const duration = (dist / 4800) * 1000; // VERY FAST: 4800 px/sec

            this.tweens.add({
                targets: line,
                x: this.BOSS_TARGET_X,
                y: this.BOSS_TARGET_Y,
                duration: duration,
                ease: 'Linear',
                onComplete: () => {
                    this.activeTransientVfx.delete(line);
                    line.destroy();
                    if (this.player && this.player.active) {
                        this.triggerBossHitVisuals(scoreAward, false, 'GRAZE');
                    }
                }
            });
        }
    }

    private spawnMicroGrazeScorePopup(x: number, y: number, scoreAmount: number, isFreeze: boolean) {
        this.activeGrazePopups++;
        const clampedX = Phaser.Math.Clamp(x, 36, this.scale.width - 36);
        const clampedY = Phaser.Math.Clamp(y, 40, this.scale.height - 28);
        const formatted = `+${Math.round(scoreAmount).toLocaleString()}`;
        const label = this.add.text(clampedX, clampedY, formatted, {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: isFreeze ? '#a5f3fc' : '#fef08a',
            stroke: '#090d16',
            strokeThickness: 3,
        }).setOrigin(0.5).setDepth(94).setAlpha(0.95);
        this.activeTransientVfx.add(label);

        this.tweens.add({
            targets: label,
            y: clampedY - 22,
            alpha: 0,
            duration: 330,
            ease: 'Cubic.out',
            onComplete: () => {
                this.activeGrazePopups = Math.max(0, this.activeGrazePopups - 1);
                this.activeTransientVfx.delete(label);
                label.destroy();
            }
        });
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

    private handleHit(player: Player, _bullet?: Bullet, options?: { bypassFlashInvuln?: boolean }) {
        const bypassFlashInvuln = options?.bypassFlashInvuln === true;

        // Flash Combo Counter-Attack Logic (cannot counter unblockable Hazard Lasers!)
        if (!bypassFlashInvuln && this.isFlashActive && StatsHelper.isBeatFlashUnlocked()) {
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

        if (!this.player.active || this.isDischargeActive || this.isLevelClearing || this.isSafetyActive) return;
        if (!bypassFlashInvuln && (this.isFlashActive || this.isInvulnerable)) return;

        console.log("Player Hit! Game Over.");

        // Record Death Time (Game Clock) & Onboarding Telemetry
        this.deathTime = this.time.now;
        onboardingTelemetry.recordMilestone('firstDeath');
        if (this.firstGrazeAtGameplayMs !== null) {
            onboardingTelemetry.recordSurvivalAfterFirstGraze(
                Math.max(0, (this.gameplayElapsedMs - this.firstGrazeAtGameplayMs) / 1000)
            );
            this.firstGrazeAtGameplayMs = null;
        }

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
        if (this.counterMeteorGraphics) this.counterMeteorGraphics.clear();
        if (this.counterMeteorImpactGraphics) this.counterMeteorImpactGraphics.clear();
        if (this.antiCampLaserGraphics) this.antiCampLaserGraphics.clear();
        this.activeThunderBolts = [];
        this.activeCounterMeteors = [];
        this.counterMeteorLaunches = [];
        this.counterMeteorImpacts = [];
        this.activeAntiCampLasers = [];
        this.edgeCampTimeMs = 0;
        this.edgeEscalationLevel = 0;
        this.flashSpamTimestamps = [];
        this.flashAntiSpamEscalation = 0;
        this.nextFlashLaserAllowedAtMs = 0;
        if (this.edgePenaltyActive) {
            this.edgePenaltyActive = false;
            useGameStore.getState().setEdgePenalty(false);
        }
        if (this.overloadChargeEmitter && this.overloadChargeEmitter.emitting) {
            this.overloadChargeEmitter.stop();
        }
        this.grazeSparkAngleMin = 0;
        this.grazeSparkAngleMax = 360;
        this.activeGrazePopups = 0;
        this.grazeParticles.setPosition(player.x, player.y);
        this.grazeParticles.explode(42); // Omnidirectional death burst

        // Smoothly dip BGM on death (0.36s fade + vinyl slowdown) instead of a jarring hard cut
        musicManager.fadeOutOnDeath(0.36);

        // Cancel all scheduled bullet patterns, sniper volleys, thunderstorms, and in-flight tweens
        if (this.firstGrazeSlowMoTimer !== null) {
            window.clearTimeout(this.firstGrazeSlowMoTimer);
            this.firstGrazeSlowMoTimer = null;
        }
        if (this.deathSettlementTimer !== null) {
            window.clearTimeout(this.deathSettlementTimer);
            this.deathSettlementTimer = null;
        }
        if (this.time) this.time.timeScale = 1.0;
        Bullet.SpeedMultiplier = StatsHelper.getBaseBulletSpeedMultiplier();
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

        // Brief 260ms breath so the player feels the impact & BGM fade-out dip before Settlement appears
        const gameOverPayload = {
            survivalTime,
            score,
            isNewRecord,
            isNewTimeRecord,
            scoreDetails: splitScores,
            isCleared
        };
        this.deathSettlementTimer = window.setTimeout(() => {
            this.deathSettlementTimer = null;
            window.dispatchEvent(new CustomEvent('game:over', { detail: gameOverPayload }));
        }, 260);

        // Settlement screen handles all post-run keyboard/gamepad inputs (skip, retry, upgrade, menu).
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
        if (this.counterMeteorGraphics) this.counterMeteorGraphics.clear();
        if (this.counterMeteorImpactGraphics) this.counterMeteorImpactGraphics.clear();
        this.activeAntiCampLasers = [];
        this.flashSpamTimestamps = [];
        this.flashAntiSpamEscalation = 0;
        this.nextFlashLaserAllowedAtMs = 0;
        this.activeCounterMeteors = [];
        this.counterMeteorLaunches = [];
        this.counterMeteorImpacts = [];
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
        const stageNum = getStageNumberFromTrackId(trackId || '');
        const isFirstStage1Clear = mode === 'NORMAL' && stageNum === 1 && !useGameSaveStore.getState().firstStage1ClearBonusClaimed;
        if (mode === 'NORMAL') {
            useGameSaveStore.getState().unlockAchievement('ACH_FIRST_CLEAR');
            if (stageNum === 1) {
                onboardingTelemetry.recordMilestone('firstStage1Clear');
            }
            if (this.firstGrazeAtGameplayMs !== null) {
                onboardingTelemetry.recordSurvivalAfterFirstGraze(
                    Math.max(0, (this.gameplayElapsedMs - this.firstGrazeAtGameplayMs) / 1000)
                );
                this.firstGrazeAtGameplayMs = null;
            }
            if (trackId.startsWith('10')) {
                useGameSaveStore.getState().unlockAchievement('ACH_STAGE_10_CLEAR');
            }
        }
        window.dispatchEvent(new CustomEvent('mascot:celebrate', { detail: { durationMs: isFirstStage1Clear ? 4800 : 3000 } }));
        if (isFirstStage1Clear) {
            const lang = useGameSaveStore.getState().settings?.language || 'zh';
            const clearCheer = lang === 'zh'
                ? '初次擊破唱片！太神啦！'
                : lang === 'zh-CN'
                    ? '初次击破唱片！太神啦！'
                    : lang === 'ja'
                        ? '初レコード撃破！最高だよ！'
                        : 'FIRST RECORD SHATTERED! AMAZING!';
            window.dispatchEvent(new CustomEvent('mascot:speech', {
                detail: { text: clearCheer, action: 'HYPE', durationMs: 4200 }
            }));
        }
        const savedScores = this.getModeSavedBucket(mode);
        const currentHighScore = savedScores[trackId]?.highScore || 0;
        const currentMaxTime = savedScores[trackId]?.maxSurvivalTime || 0;
        const isNewRecord = score > currentHighScore;
        const isNewTimeRecord = survivalTime > currentMaxTime;

        if (score > 0 || survivalTime > 0) {
            useGameSaveStore.getState().saveModeScore(mode, trackId, score, survivalTime, true);
        }

        // STAGE 2: Hyper-Dash / Overload Buster Breakthrough / 30% Iai Slash
        const dispatchClearSettlement = (centerX: number, centerY: number) => {
            this.playSoftClearTransition(centerX, centerY, () => {
                // Re-read authoritative final score AFTER the clear sequence completes so any
                // in-flight Overload Buster / meteor / plasma hits during the clear animation are
                // persisted 1:1 with the Settlement screen total!
                const finalSplitScores = this.heatManager.getSplitScores();
                const splitTotal = Object.values(finalSplitScores).reduce((sum, v) => sum + (v || 0), 0);
                const finalScore = Math.max(this.heatManager.getScore(), splitTotal);
                const finalIsNewRecord = finalScore > currentHighScore;

                if (finalScore > 0 || survivalTime > 0) {
                    useGameSaveStore.getState().saveModeScore(mode, trackId, finalScore, survivalTime, true);
                }

                window.dispatchEvent(new CustomEvent('game:over', {
                    detail: {
                        survivalTime,
                        score: finalScore,
                        isNewRecord: finalIsNewRecord,
                        isNewTimeRecord,
                        scoreDetails: finalSplitScores,
                        isCleared: true
                    }
                }));
                this.scene.pause();
            });
        };

        const finishClearTransition = (centerX: number, centerY: number) => {
            if (!isFirstStage1Clear) {
                dispatchClearSettlement(centerX, centerY);
                return;
            }

            // FIRST-EVER STAGE 1 CLEAR CLIMAX:
            // Data stream particles surge from shattered vinyl into Player + Stage 2 Vinyl rises from fragments + Unlock Banner!
            const px = this.player ? this.player.x : this.scale.width * 0.5;
            const py = this.player ? this.player.y : this.scale.height * 0.7;

            // 1. 28 Golden-Cyan Data Particles flying from shattered vinyl into the player!
            for (let i = 0; i < 28; i++) {
                const ang = (i / 28) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.2, 0.2);
                const burstR = Phaser.Math.FloatBetween(65, 175);
                const midX = centerX + Math.cos(ang) * burstR;
                const midY = centerY + Math.sin(ang) * burstR;
                const orb = this.add.circle(centerX, centerY, Phaser.Math.FloatBetween(3, 6), i % 3 === 0 ? 0x38bdf8 : 0xfde047, 0.95)
                    .setDepth(108)
                    .setBlendMode(Phaser.BlendModes.ADD);
                this.tweens.add({
                    targets: orb,
                    x: midX,
                    y: midY,
                    duration: Phaser.Math.Between(260, 420),
                    ease: 'Cubic.out',
                    onComplete: () => {
                        this.tweens.add({
                            targets: orb,
                            x: px,
                            y: py,
                            scale: 0.25,
                            alpha: 0.1,
                            duration: Phaser.Math.Between(420, 680),
                            ease: 'Quart.in',
                            onComplete: () => orb.destroy()
                        });
                    }
                });
            }

            // 2. Second Miniature Vinyl (02. Across The City) emerging & spinning up from shattered shards!
            const vinyl2 = this.add.container(centerX, centerY).setDepth(109).setScale(0.05).setAlpha(0);
            const disc = this.add.graphics();
            disc.fillStyle(0x0f172a, 0.98);
            disc.fillCircle(0, 0, 44);
            disc.lineStyle(2.5, 0x38bdf8, 0.95);
            disc.strokeCircle(0, 0, 44);
            disc.lineStyle(1, 0x94a3b8, 0.35);
            disc.strokeCircle(0, 0, 32);
            disc.strokeCircle(0, 0, 24);
            disc.fillStyle(0x22d3ee, 0.95);
            disc.fillCircle(0, 0, 16);
            disc.fillStyle(0x020617, 1);
            disc.fillCircle(0, 0, 4);
            vinyl2.add(disc);

            this.tweens.add({
                targets: vinyl2,
                scale: 1.08,
                alpha: 1,
                y: centerY + 34,
                duration: 750,
                delay: 320,
                ease: 'Back.out'
            });
            this.tweens.add({
                targets: vinyl2,
                rotation: Math.PI * 3.5,
                duration: 2100,
                delay: 320,
                ease: 'Sine.inOut'
            });

            // 3. Trigger Ceremonial TRACK CLEARED / NEW TRACK UNLOCKED UI Overlay in GameCanvas!
            window.dispatchEvent(new CustomEvent('game:first-clear-banner', {
                detail: {
                    clearedTitle: '01. Neon Space',
                    nextTitle: '02. Across The City',
                    bonusBlue: 50
                }
            }));

            this.time.delayedCall(2250, () => {
                window.dispatchEvent(new CustomEvent('game:first-clear-banner', { detail: null }));
                vinyl2.destroy();
                dispatchClearSettlement(centerX, centerY);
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

                // STAGE 3A: 1.00s Frozen Negative-Color Anime Hitstop + Dynamically-Thinning Feathered Cross-Starburst!
                this.isOverloadImpactFrozen = true;
                musicManager.stopOverloadLaserBeamSound(0.06);
                musicManager.playOverloadImpactFrameSound(1.0);
                this.spawnOverloadImpactFrame(originX, originY, () => {
                    this.isOverloadImpactFrozen = false;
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
     * Proposal A v6 Anime Impact Frame + Zero-Color-Block Feathered Cross-Starburst (十字閃焰爆炸)
     * Exclusive to Overload Buster finishing kills:
     * - Full 1,000ms (1.00s) dramatic multi-beat hitstop while the full-power Orbital Buster beam freezes dead-still:
     *     0–550ms: Pure negative-color freeze (invert + high contrast) over the frozen beam & Boss Vinyl
     *   550–740ms: Stark pitch-black manga ink cut with molten gold/crimson speedlines
     *   740–910ms: Blinding white-gold inverse cut with pitch-black ink speedlines
     *   910–1000ms: Sharp negative-color electric rebound snap before detonation
     * - Followed by a 1,350ms GPU-accelerated Gaussian-feathered Cross-Starburst whose blades dynamically thin
     *   in height as they fade out — ZERO color blocks, ZERO hard cutoffs!
     */
    private spawnOverloadImpactFrame(originX: number, originY: number, onComplete: () => void) {
        const { width, height } = this.scale;
        const maxSpan = Math.hypot(width, height) * 1.24;
        const canvas = this.game?.canvas;
        this.ensureOverloadVfxTextures();

        // 1. Stark Ink Contrast Backdrop + Radial Anime Speedlines + Spatial Fractures
        const impactBg = this.add.graphics().setDepth(110);
        const starArcs = this.add.graphics().setDepth(113).setBlendMode(Phaser.BlendModes.ADD);
        const speedlineAngles = Array.from({ length: 48 }, (_, i) => (i / 48) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.032, 0.032));
        const crackAngles = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.18, 0.18));

        // 2. Pre-allocated GPU Gaussian-Feathered Cross-Starburst Sprites (ZERO flat polygons!)
        const burstSprites: Phaser.GameObjects.Image[] = [];
        const makeBurstSprite = (tex: string, tint: number, depth: number): Phaser.GameObjects.Image => {
            const img = this.add.image(originX, originY, tex)
                .setDepth(depth)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setTint(tint)
                .setAlpha(0);
            burstSprites.push(img);
            return img;
        };

        const bloomOuter = makeBurstSprite('overload_soft_orb', 0xff3b00, 111);
        const bloomMid = makeBurstSprite('overload_soft_orb', 0xffb830, 111);
        const bloomCore = makeBurstSprite('overload_soft_orb', 0xffffff, 113);

        // Primary Horizon-Splitting Cross Blades (Crimson-Orange Outer + White-Gold Core)
        const rayHOuter = makeBurstSprite('overload_feathered_ray', 0xff4d00, 112);
        const rayVOuter = makeBurstSprite('overload_feathered_ray', 0xff4d00, 112);
        const rayHMid = makeBurstSprite('overload_feathered_ray', 0xffd700, 112);
        const rayVMid = makeBurstSprite('overload_feathered_ray', 0xffd700, 112);
        const rayHCore = makeBurstSprite('overload_feathered_ray', 0xfffef5, 113);
        const rayVCore = makeBurstSprite('overload_feathered_ray', 0xfffef5, 113);

        // Subtle Pale-Cyan Prismatic Anamorphic Fringe
        const rayCyan = makeBurstSprite('overload_feathered_ray', 0x7dd3fc, 112);

        // Rotating Diagonal X-Axis Blades
        const rayD1Outer = makeBurstSprite('overload_feathered_ray', 0xff8c00, 112);
        const rayD2Outer = makeBurstSprite('overload_feathered_ray', 0xff8c00, 112);
        const rayD1Core = makeBurstSprite('overload_feathered_ray', 0xffffff, 113);
        const rayD2Core = makeBurstSprite('overload_feathered_ray', 0xffffff, 113);

        // 8 Fine Rotating Sunburst Corona Needles
        const sunburstRays = Array.from({ length: 8 }, (_, i) => ({
            sprite: makeBurstSprite('overload_feathered_ray', i % 2 === 0 ? 0xffd700 : 0xfff3c4, 112),
            baseAngle: (i / 8) * Math.PI,
            lenFactor: i % 2 === 0 ? 0.56 : 0.38,
            baseH: i % 2 === 0 ? 18 : 11
        }));

        // 6 Soft Cinema Anamorphic Bokeh Orbs (3 symmetric pairs)
        const bokehSpecs = [
            { dist: 155, r: 44, tint: 0xffd700, a: 0.44 },
            { dist: 295, r: 28, tint: 0xff8c00, a: 0.42 },
            { dist: 455, r: 52, tint: 0x7dd3fc, a: 0.30 }
        ];
        const bokehNodes: Array<{ sprite: Phaser.GameObjects.Image; dir: number; dist: number; r: number; a: number }> = [];
        for (const b of bokehSpecs) {
            for (const dir of [-1, 1]) {
                bokehNodes.push({
                    sprite: makeBurstSprite('overload_soft_orb', b.tint, 112),
                    dir,
                    dist: b.dist,
                    r: b.r,
                    a: b.a
                });
            }
        }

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

        // Update all Gaussian-feathered Cross-Starburst sprites with dynamic height thinning (zero color blocks!)
        const updateFeatheredStarburst = (
            lenScale: number,
            thickScale: number,
            alpha: number,
            rotRad: number,
            arcAlpha: number,
            arcSeed: number,
            showBokeh: boolean
        ) => {
            starArcs.clear();
            if (lenScale <= 0.01 || alpha <= 0.005) {
                burstSprites.forEach(s => s.setAlpha(0));
                return;
            }

            const hSpan = width * 2.15 * lenScale;
            const vSpan = height * 2.15 * lenScale;
            const dSpan = maxSpan * 1.15 * lenScale;

            // 1. Silky Gaussian Supernova Bloom Core
            bloomOuter.setDisplaySize(370 * lenScale, 370 * lenScale).setAlpha(Math.min(1, alpha * 0.56));
            bloomMid.setDisplaySize(220 * lenScale, 220 * lenScale).setAlpha(Math.min(1, alpha * 0.78));
            bloomCore.setDisplaySize(118 * (0.55 + 0.45 * thickScale), 118 * (0.55 + 0.45 * thickScale)).setAlpha(Math.min(1, alpha));

            // 2. Primary Horizon-Splitting Feathered Cross Blades (dynamically thinning in height!)
            rayHOuter.setRotation(0).setDisplaySize(hSpan, Math.max(1.5, 96 * thickScale)).setAlpha(alpha * 0.68);
            rayVOuter.setRotation(Math.PI * 0.5).setDisplaySize(vSpan, Math.max(1.5, 92 * thickScale)).setAlpha(alpha * 0.66);

            rayHMid.setRotation(0).setDisplaySize(hSpan * 0.96, Math.max(1.2, 48 * thickScale)).setAlpha(alpha * 0.88);
            rayVMid.setRotation(Math.PI * 0.5).setDisplaySize(vSpan * 0.96, Math.max(1.2, 46 * thickScale)).setAlpha(alpha * 0.85);

            rayHCore.setRotation(0).setDisplaySize(hSpan * 0.92, Math.max(1.0, 20 * thickScale)).setAlpha(alpha);
            rayVCore.setRotation(Math.PI * 0.5).setDisplaySize(vSpan * 0.92, Math.max(1.0, 18 * thickScale)).setAlpha(alpha * 0.98);

            // Subtle anamorphic pale-cyan edge accent
            rayCyan.setRotation(0).setDisplaySize(hSpan * 0.84, Math.max(1.0, 14 * thickScale)).setAlpha(alpha * 0.34);

            // 3. Rotating Diagonal Flame Blades
            const diagRot = rotRad * 0.36;
            rayD1Outer.setRotation(Math.PI * 0.25 + diagRot).setDisplaySize(dSpan, Math.max(1.2, 46 * thickScale)).setAlpha(alpha * 0.64);
            rayD2Outer.setRotation(-Math.PI * 0.25 + diagRot).setDisplaySize(dSpan, Math.max(1.2, 46 * thickScale)).setAlpha(alpha * 0.64);
            rayD1Core.setRotation(Math.PI * 0.25 + diagRot).setDisplaySize(dSpan * 0.88, Math.max(0.8, 15 * thickScale)).setAlpha(alpha * 0.92);
            rayD2Core.setRotation(-Math.PI * 0.25 + diagRot).setDisplaySize(dSpan * 0.88, Math.max(0.8, 15 * thickScale)).setAlpha(alpha * 0.92);

            // 4. 8 Fine Rotating Sunburst Corona Needles
            for (const sr of sunburstRays) {
                sr.sprite
                    .setRotation(sr.baseAngle + rotRad * 0.52)
                    .setDisplaySize(maxSpan * sr.lenFactor * lenScale, Math.max(0.8, sr.baseH * thickScale))
                    .setAlpha(alpha * 0.44);
            }

            // 5. Soft Gaussian Anamorphic Bokeh Orbs
            for (const bn of bokehNodes) {
                if (!showBokeh) {
                    bn.sprite.setAlpha(0);
                    continue;
                }
                const bx = originX + bn.dir * bn.dist * (0.76 + 0.30 * lenScale);
                const size = bn.r * (0.72 + 0.35 * lenScale);
                bn.sprite.setPosition(bx, originY).setDisplaySize(size, size).setAlpha(alpha * bn.a);
            }

            // 6. Crisp Crackling High-Voltage White-Gold Plasma Arcs (fast fade so zero hard artifacts linger)
            if (arcAlpha > 0.02) {
                for (let k = 0; k < 6; k++) {
                    const a = (k / 6) * Math.PI * 2 + rotRad * 0.85;
                    const boltLen = (135 + (k % 3) * 65) * lenScale;
                    drawJaggedBolt(starArcs, a, 20 * lenScale, boltLen, 6, 20 * lenScale, 3.2, 0xff9500, arcAlpha * 0.65, arcSeed + k * 4.1);
                    drawJaggedBolt(starArcs, a, 20 * lenScale, boltLen * 0.92, 6, 16 * lenScale, 1.4, 0xffffff, arcAlpha * 0.92, arcSeed + k * 4.1);
                }
            }
        };

        // Dramatic Hitstop Camera Punch-In (zoom 1.08 -> 1.15) & Sustained Pressure Rumble
        this.tweens.add({
            targets: this.cameras.main,
            zoom: 1.15,
            duration: 180,
            ease: 'Expo.out'
        });
        this.cameras.main.shake(980, 0.012);

        const state = { t: 0 };
        this.tweens.add({
            targets: state,
            t: 1,
            duration: 1000, // Full 1.00-second negative-color anime freeze-frame climax!
            ease: 'Linear',
            onUpdate: () => {
                const t = state.t;
                impactBg.clear();

                // v6 1.00s Cadence:
                // Phase A (0.00..0.55, 550ms): Pure negative-color freeze showing the frozen Orbital Buster & Boss Vinyl
                // Phase B (0.55..0.74, 190ms): Stark pitch-black manga ink frame with golden/crimson/white speedlines
                // Phase C (0.74..0.91, 170ms): Blinding white-gold inverse frame with pitch-black/crimson speedlines
                // Phase D (0.91..1.00,  90ms): Final sharp negative-color electric rebound snap before full-color supernova!
                const isNegativeA = t < 0.55;
                const isBlackInkB = t >= 0.55 && t < 0.74;
                const isWhiteInverseC = t >= 0.74 && t < 0.91;
                const isNegativeD = t >= 0.91;

                if (canvas) {
                    if (isNegativeA) {
                        canvas.style.filter = 'invert(1) contrast(1.58) saturate(1.28)';
                    } else if (isNegativeD) {
                        canvas.style.filter = 'invert(0.95) contrast(1.65) saturate(1.30)';
                    } else {
                        canvas.style.filter = '';
                    }
                }

                // Backdrop fill
                if (isBlackInkB) {
                    impactBg.fillStyle(0x04010a, 0.94);
                    impactBg.fillRect(0, 0, width, height);
                } else if (isWhiteInverseC) {
                    impactBg.fillStyle(0xfff9ea, 0.96);
                    impactBg.fillRect(0, 0, width, height);
                } else if (isNegativeA) {
                    // Subtle tint so the frozen negative-color beam & vinyl pop razor-sharp!
                    impactBg.fillStyle(0x0a0414, 0.16);
                    impactBg.fillRect(0, 0, width, height);
                } else {
                    impactBg.fillStyle(0xffffff, 0.36);
                    impactBg.fillRect(0, 0, width, height);
                }

                // Twin Chromatic RGB Edge Slashes
                const edgeW = isWhiteInverseC ? 16 : 11;
                impactBg.fillStyle(0xff1e00, isNegativeA ? 0.42 : 0.34);
                impactBg.fillRect(0, 0, edgeW, height);
                impactBg.fillStyle(0x00f5ff, isNegativeA ? 0.42 : 0.30);
                impactBg.fillRect(width - edgeW, 0, edgeW, height);

                // 48 Razor Radial Anime Speedlines focusing on the Boss Vinyl
                // Frozen dead-still during Phase A (negative hold), then snapping sharply across B/C/D!
                const lineJitter = isNegativeA ? 0 : Math.floor((t - 0.55) * 28) * 0.008;
                for (let i = 0; i < speedlineAngles.length; i++) {
                    const ang = speedlineAngles[i] + (i % 2 === 0 ? lineJitter : -lineJitter);
                    const innerR = (isWhiteInverseC ? 52 : isNegativeA ? 82 : 62) + (i % 4) * 26;
                    const outerR = maxSpan;
                    let lineColor: number;
                    if (isWhiteInverseC) {
                        lineColor = i % 5 === 0 ? 0xdc2626 : 0x07030c;
                    } else if (isBlackInkB) {
                        lineColor = i % 3 === 0 ? 0xffd700 : i % 3 === 1 ? 0xffffff : 0xff2a00;
                    } else {
                        lineColor = i % 2 === 0 ? 0xffffff : 0xffd700;
                    }
                    const lineW = i % 4 === 0 ? 4.8 : i % 2 === 0 ? 2.6 : 1.4;
                    const lineAlpha = isNegativeA ? 0.56 : 0.92;
                    impactBg.lineStyle(lineW, lineColor, lineAlpha);
                    impactBg.beginPath();
                    impactBg.moveTo(originX + Math.cos(ang) * innerR, originY + Math.sin(ang) * innerR);
                    impactBg.lineTo(originX + Math.cos(ang) * outerR, originY + Math.sin(ang) * outerR);
                    impactBg.strokePath();
                }

                // Stark Silhouette Vinyl Core + Fracture Rings during Manga Ink Cuts (B & C)
                const coreR = 48 + Math.max(0, t - 0.50) * 105;
                if (isBlackInkB || isWhiteInverseC) {
                    impactBg.fillStyle(isWhiteInverseC ? 0x07020c : 0xffffff, 0.96);
                    impactBg.fillCircle(originX, originY, coreR * 0.76);
                    impactBg.lineStyle(6.5, isWhiteInverseC ? 0xef2300 : 0xffd700, 0.98);
                    impactBg.strokeCircle(originX, originY, coreR);
                    impactBg.lineStyle(2.2, isWhiteInverseC ? 0x07020c : 0xffffff, 0.9);
                    impactBg.strokeCircle(originX, originY, coreR * 1.48);
                }

                // 10 Jagged Spatial Crack Bolts growing as pressure spikes across the 1.00s freeze
                const crackLen = isNegativeA
                    ? 85 + (t / 0.55) * 115
                    : 200 + ((t - 0.55) / 0.45) * 190;
                const crackColor = isWhiteInverseC ? 0x09030e : 0xffffff;
                const crackGlow = isWhiteInverseC ? 0xef2300 : 0xffd700;
                const crackStep = isNegativeA ? 0 : Math.floor((t - 0.55) * 18);
                for (let c = 0; c < crackAngles.length; c++) {
                    drawJaggedBolt(impactBg, crackAngles[c], 22, crackLen, 5, 18, 4.8, crackGlow, isNegativeA ? 0.65 : 0.88, c * 3.1 + crackStep);
                    drawJaggedBolt(impactBg, crackAngles[c], 22, crackLen * 0.95, 5, 14, 2.0, crackColor, isNegativeA ? 0.85 : 0.98, c * 3.1 + crackStep);
                }

                // Feathered Cross-Starburst ignition crescendo (taut glint in A -> blinding ignition across B/C/D)
                let lenScale = 0.24 + (t / 0.55) * 0.16;
                let thickScale = 0.28 + (t / 0.55) * 0.14;
                let starAlpha = 0.58;
                if (isBlackInkB) {
                    const pB = (t - 0.55) / 0.19;
                    const eB = Phaser.Math.Easing.Cubic.Out(pB);
                    lenScale = Phaser.Math.Linear(0.42, 0.94, eB);
                    thickScale = Phaser.Math.Linear(0.45, 0.95, eB);
                    starAlpha = 0.95;
                } else if (isWhiteInverseC) {
                    const pC = (t - 0.74) / 0.17;
                    const eC = Phaser.Math.Easing.Back.Out(pC);
                    lenScale = Phaser.Math.Linear(0.94, 1.18, eC);
                    thickScale = Phaser.Math.Linear(0.95, 1.15, eC);
                    starAlpha = 1.0;
                } else if (isNegativeD) {
                    lenScale = 1.22;
                    thickScale = 1.20;
                    starAlpha = 1.0;
                }
                updateFeatheredStarburst(lenScale, thickScale, starAlpha, t * 0.28, isNegativeA ? 0.25 : 0.85, t * 14, !isNegativeA);
            },
            onComplete: () => {
                if (canvas) {
                    canvas.style.filter = '';
                }
                impactBg.destroy();

                // Live-Animated 1,350ms Dynamically-Thinning Feathered Cross-Starburst Afterglow (ZERO Color Blocks!)
                const flareState = { p: 0 };
                this.tweens.add({
                    targets: flareState,
                    p: 1,
                    duration: 1350,
                    ease: 'Cubic.out',
                    onUpdate: () => {
                        const p = flareState.p;
                        const inv = Math.max(0, 1 - p);
                        // Blades stretch gracefully while dynamically thinning to razor silk filaments!
                        const lenScale = Phaser.Math.Linear(1.22, 1.52, p);
                        const thickScale = Math.pow(inv, 1.35) * 1.18;
                        const flareAlpha = Math.pow(inv, 1.75);
                        const arcAlpha = Math.pow(Math.max(0, 1 - p * 2.4), 1.6);
                        const rot = 0.28 + p * 0.42;
                        updateFeatheredStarburst(lenScale, thickScale, flareAlpha, rot, arcAlpha, 14 + p * 20, true);
                    },
                    onComplete: () => {
                        starArcs.destroy();
                        burstSprites.forEach(s => s.destroy());
                    }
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

        // OVERLOAD Exclusive Silky Gaussian Supernova Nebula + Motion-Blurred Ember Streaks + Residual Arcs (ZERO Color Blocks!)
        if (theme === 'OVERLOAD') {
            this.ensureOverloadVfxTextures();
            const nebOuter = this.add.image(originX, originY, 'overload_soft_orb')
                .setDepth(103).setBlendMode(Phaser.BlendModes.ADD).setTint(0xd92600);
            const nebMid = this.add.image(originX, originY, 'overload_soft_orb')
                .setDepth(103).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff9220);
            const nebCore = this.add.image(originX, originY, 'overload_soft_orb')
                .setDepth(104).setBlendMode(Phaser.BlendModes.ADD).setTint(0xfffdf2);
            const shockCrest = this.add.graphics({ x: originX, y: originY }).setDepth(103).setBlendMode(Phaser.BlendModes.ADD);
            const novaState = { p: 0 };
            this.tweens.add({
                targets: novaState,
                p: 1,
                duration: 1150,
                ease: 'Expo.out',
                onUpdate: () => {
                    const p = novaState.p;
                    const inv = Math.max(0, 1 - p);
                    const rOuter = 90 + p * 680;
                    const rMid = 64 + p * 440;
                    const rCore = 44 + p * 230;
                    nebOuter.setDisplaySize(rOuter, rOuter).setAlpha(Math.pow(inv, 1.85) * 0.65);
                    nebMid.setDisplaySize(rMid, rMid).setAlpha(Math.pow(inv, 1.65) * 0.78);
                    nebCore.setDisplaySize(rCore, rCore).setAlpha(Math.pow(inv, 2.2) * 0.96);

                    shockCrest.clear();
                    if (inv > 0.08) {
                        shockCrest.lineStyle(5 * inv + 0.8, 0xffd700, Math.pow(inv, 1.8) * 0.72);
                        shockCrest.strokeCircle(0, 0, rOuter * 0.44);
                    }
                },
                onComplete: () => {
                    nebOuter.destroy();
                    nebMid.destroy();
                    nebCore.destroy();
                    shockCrest.destroy();
                }
            });

            // 65 Motion-Blurred Tapered Ember Streaks bursting smoothly outward
            const streakTints = [0xffffff, 0xfff3b0, 0xffd700, 0xff8c2b, 0xff4518];
            for (let s = 0; s < 65; s++) {
                const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
                const dist = Phaser.Math.FloatBetween(180, 740);
                const len = Phaser.Math.FloatBetween(26, 78);
                const thick = Phaser.Math.FloatBetween(2.2, 5.2);
                const streak = this.add.image(originX, originY, 'overload_streak')
                    .setDepth(103)
                    .setBlendMode(Phaser.BlendModes.ADD)
                    .setRotation(ang)
                    .setTint(streakTints[s % streakTints.length])
                    .setDisplaySize(len, thick)
                    .setAlpha(0.95);
                const sState = { p: 0 };
                const dur = Phaser.Math.Between(750, 1550);
                const biasX = pierceDir ? pierceDir.x * Phaser.Math.FloatBetween(60, 180) : 0;
                const biasY = pierceDir ? pierceDir.y * Phaser.Math.FloatBetween(60, 180) : 0;
                this.tweens.add({
                    targets: sState,
                    p: 1,
                    duration: dur,
                    ease: 'Quart.out',
                    onUpdate: () => {
                        const p = sState.p;
                        const inv = Math.max(0, 1 - p);
                        streak.setPosition(
                            originX + Math.cos(ang) * dist * p + biasX * p,
                            originY + Math.sin(ang) * dist * p + biasY * p
                        );
                        streak.setDisplaySize(Math.max(4, len * (1 - p * 0.65)), Math.max(0.8, thick * Math.pow(inv, 1.2)));
                        streak.setAlpha(Math.pow(inv, 1.55));
                    },
                    onComplete: () => streak.destroy()
                });
            }

            // 6 Brief Residual High-Voltage Discharge Arcs whipping out from the shattered core
            const arcGfx = this.add.graphics({ x: originX, y: originY }).setDepth(104).setBlendMode(Phaser.BlendModes.ADD);
            const arcAngles = Array.from({ length: 6 }, (_, k) => (k / 6) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.25, 0.25));
            const arcState = { p: 0 };
            this.tweens.add({
                targets: arcState,
                p: 1,
                duration: 380,
                ease: 'Quad.out',
                onUpdate: () => {
                    const p = arcState.p;
                    const inv = Math.max(0, 1 - p);
                    arcGfx.clear();
                    const seed = Math.floor(p * 12);
                    for (let k = 0; k < arcAngles.length; k++) {
                        const a = arcAngles[k];
                        const ca = Math.cos(a);
                        const sa = Math.sin(a);
                        const nx = -sa;
                        const ny = ca;
                        const maxR = 110 + p * 185;
                        arcGfx.lineStyle(2.8 * inv + 0.6, 0xffaa2b, inv * 0.72);
                        arcGfx.beginPath();
                        for (let j = 0; j <= 6; j++) {
                            const f = j / 6;
                            const r = 18 + (maxR - 18) * f;
                            const jig = (j === 0 || j === 6) ? 0 : Math.sin(seed * 3.1 + k * 5.7 + j * 2.9) * 18 * Math.sin(f * Math.PI);
                            if (j === 0) arcGfx.moveTo(ca * r + nx * jig, sa * r + ny * jig);
                            else arcGfx.lineTo(ca * r + nx * jig, sa * r + ny * jig);
                        }
                        arcGfx.strokePath();
                    }
                },
                onComplete: () => arcGfx.destroy()
            });
        }

        const sparkPalette = theme === 'OVERLOAD'
            ? [0xffffff, 0xffd700, 0xff6b35, 0xef2300]
            : theme === 'IAI'
                ? [0xffffff, 0x22d3ee, 0xfef08a, 0x38bdf8]
                : [0xffffff, 0x67e8f9, 0xfde047, 0xff6b35];

        const shatterSparks = this.add.particles(originX, originY, 'flare_fringe', {
            speed: theme === 'OVERLOAD' ? { min: 180, max: 1250 } : { min: 260, max: 1450 },
            angle: { min: 0, max: 360 },
            scaleX: theme === 'OVERLOAD' ? { start: 2.8, end: 0 } : { start: 3.2, end: 0 },
            scaleY: theme === 'OVERLOAD' ? { start: 0.42, end: 0 } : { start: 0.45, end: 0 },
            blendMode: 'ADD',
            lifespan: theme === 'OVERLOAD' ? { min: 550, max: 1350 } : { min: 550, max: 1350 },
            gravityY: 0,
            alpha: { start: 0.9, end: 0 },
            tint: sparkPalette,
            emitting: false
        }).setDepth(100);
        shatterSparks.explode(theme === 'OVERLOAD' ? 140 : 220);
        this.time.delayedCall(theme === 'OVERLOAD' ? 1500 : 1500, () => shatterSparks.destroy());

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

        // --- LAYER 3B: OVERLOAD uses 34 Varied-Size Floating Glowing Light Orbs; STANDARD/IAI keep Flying Musical Notes ---
        if (theme === 'OVERLOAD') {
            this.ensureOverloadVfxTextures();
            const orbPalette = [0xfffbeb, 0xfde047, 0xffa94d, 0xff6b35, 0xbae6fd];
            const orbCount = 34;
            for (let n = 0; n < orbCount; n++) {
                const ang = (n / orbCount) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.24, 0.24);
                // Mix of small (12-22px), medium (26-44px), and large (50-76px) Gaussian bokeh halos + crisp white-gold core
                const tier = n % 5;
                const haloDiam = tier === 0
                    ? Phaser.Math.FloatBetween(52, 78)
                    : tier <= 2
                        ? Phaser.Math.FloatBetween(28, 46)
                        : Phaser.Math.FloatBetween(14, 24);
                const coreDiam = haloDiam * 0.36;
                const dist = tier === 0
                    ? Phaser.Math.FloatBetween(140, 390)
                    : Phaser.Math.FloatBetween(180, 560);
                const driftY = Phaser.Math.FloatBetween(-55, 65);
                const tint = orbPalette[n % orbPalette.length];
                const twinkleFreq = Phaser.Math.FloatBetween(5.5, 11.5);
                const twinklePhase = Phaser.Math.FloatBetween(0, Math.PI * 2);

                const halo = this.add.image(originX, originY, 'overload_soft_orb')
                    .setDepth(104)
                    .setBlendMode(Phaser.BlendModes.ADD)
                    .setTint(tint)
                    .setDisplaySize(haloDiam * 0.4, haloDiam * 0.4)
                    .setAlpha(0.92);
                const core = this.add.image(originX, originY, 'overload_soft_orb')
                    .setDepth(104)
                    .setBlendMode(Phaser.BlendModes.ADD)
                    .setTint(0xffffff)
                    .setDisplaySize(coreDiam * 0.4, coreDiam * 0.4)
                    .setAlpha(0.98);

                const oState = { p: 0 };
                const dur = Phaser.Math.Between(1350, 2250);
                const targetX = originX + Math.cos(ang) * dist + (pierceDir ? pierceDir.x * 75 : 0);
                const targetY = originY + Math.sin(ang) * dist + driftY + (pierceDir ? pierceDir.y * 75 : 0);

                this.tweens.add({
                    targets: oState,
                    p: 1,
                    duration: dur,
                    ease: 'Quart.out',
                    onUpdate: () => {
                        const p = oState.p;
                        const inv = Math.max(0, 1 - p);
                        const px = Phaser.Math.Linear(originX, targetX, p);
                        const py = Phaser.Math.Linear(originY, targetY, p);
                        const twinkle = 0.78 + 0.22 * Math.sin(p * twinkleFreq + twinklePhase);
                        const growth = 0.45 + 0.75 * Math.min(1, p * 3.5) * (0.72 + 0.28 * inv);
                        const hSize = haloDiam * growth * (0.9 + 0.1 * twinkle);
                        const cSize = coreDiam * growth * twinkle;
                        const alphaFade = Math.pow(inv, 1.55) * twinkle;

                        halo.setPosition(px, py).setDisplaySize(hSize, hSize).setAlpha(alphaFade * 0.78);
                        core.setPosition(px, py).setDisplaySize(cSize, cSize).setAlpha(alphaFade);
                    },
                    onComplete: () => {
                        halo.destroy();
                        core.destroy();
                    }
                });
            }
        } else {
            const noteGlyphs = ['♪', '♫', '♬'];
            const noteHexColors = theme === 'IAI'
                ? ['#ffffff', '#67e8f9', '#fef08a', '#38bdf8']
                : ['#ffffff', '#67e8f9', '#fde047', '#f472b6'];

            const noteCount = 14;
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
        const eqBars = theme === 'OVERLOAD' ? 36 : 32;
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

    /**
     * Proposal A v2: Silk Starlight Counter Meteor (細絲星塵針)
     * - Batched single-Graphics rendering strictly BELOW enemy bullets (depth -1) with NORMAL blending
     *   and automatic density ducking so nonstop late-game Flash Combo chains NEVER wash out enemy bullets!
     * - Minimal micro-star launch glint, ultra-fine golden-white tapered silk ribbon, crisp miniature 4-point star head,
     *   and compact localized impact sparkle on the Boss Vinyl.
     */
    private spawnFlashComboMeteor(startX: number, startY: number, scoreAward: number, initialAngle?: number) {
        // Hard-cap active visual trajectories at 64 (settle oldest score cleanly so zero damage/score is ever lost!)
        if (this.activeCounterMeteors.length >= 64) {
            const oldest = this.activeCounterMeteors.shift();
            if (oldest && !oldest.hit && this.player && this.player.active) {
                this.triggerBossHitVisuals(oldest.scoreAward, false, 'FLASH_GRAZE');
            }
        }

        const { width, height } = this.scale;
        const targetX = this.BOSS_TARGET_X + Phaser.Math.FloatBetween(-16, 16);
        const targetY = this.BOSS_TARGET_Y + Phaser.Math.FloatBetween(-14, 14);
        const dist = Phaser.Math.Distance.Between(startX, startY, targetX, targetY);

        let ctrlX: number;
        let ctrlY: number;
        let durSec: number;
        let launchAng: number;

        if (initialAngle !== undefined) {
            const spreadAngle = initialAngle + (Math.random() - 0.5) * (Math.PI / 1.5);
            const spreadDist = Phaser.Math.Between(140, 340);
            ctrlX = Phaser.Math.Clamp(startX + Math.cos(spreadAngle) * spreadDist, 18, width - 18);
            ctrlY = Phaser.Math.Clamp(startY + Math.sin(spreadAngle) * spreadDist, 36, height - 18);
            durSec = Math.max(0.36, dist / 1350 + 0.22 + Math.random() * 0.16);
            launchAng = Math.atan2(ctrlY - startY, ctrlX - startX);
        } else {
            const midX = (startX + targetX) * 0.5 + Phaser.Math.FloatBetween(-45, 45);
            const midY = (startY + targetY) * 0.5;
            ctrlX = Phaser.Math.Clamp(midX, 18, width - 18);
            ctrlY = Phaser.Math.Clamp(midY, 36, height - 18);
            durSec = Math.max(0.28, dist / 1350);
            launchAng = Math.atan2(ctrlY - startY, ctrlX - startX);
        }

        // Minimal micro-star launch glint (zero blinding flash over the player's dodge zone!)
        if (this.counterMeteorLaunches.length < 36) {
            this.counterMeteorLaunches.push({
                x: startX,
                y: startY,
                ang: launchAng,
                age: 0,
                dur: 0.18
            });
        }

        this.activeCounterMeteors.push({
            p0x: startX,
            p0y: startY,
            p1x: ctrlX,
            p1y: ctrlY,
            p2x: targetX,
            p2y: targetY,
            ageSec: 0,
            durSec,
            scoreAward,
            hit: false,
            trail: [{ x: startX, y: startY, ang: launchAng, age: 0 }]
        });
    }

    private drawCrispStar4(
        g: Phaser.GameObjects.Graphics,
        x: number,
        y: number,
        lenH: number,
        lenV: number,
        thick: number,
        rot: number,
        color: number,
        alpha: number
    ) {
        if (lenH < 1 || thick < 0.25 || alpha <= 0.01) return;
        const ca = Math.cos(rot);
        const sa = Math.sin(rot);
        const pt = (lx: number, ly: number) => ({
            x: x + lx * ca - ly * sa,
            y: y + lx * sa + ly * ca
        });
        const p0 = pt(lenH, 0);
        const p1 = pt(thick, thick);
        const p2 = pt(0, lenV);
        const p3 = pt(-thick, thick);
        const p4 = pt(-lenH, 0);
        const p5 = pt(-thick, -thick);
        const p6 = pt(0, -lenV);
        const p7 = pt(thick, -thick);

        g.fillStyle(color, alpha);
        g.beginPath();
        g.moveTo(p0.x, p0.y);
        g.lineTo(p1.x, p1.y);
        g.lineTo(p2.x, p2.y);
        g.lineTo(p3.x, p3.y);
        g.lineTo(p4.x, p4.y);
        g.lineTo(p5.x, p5.y);
        g.lineTo(p6.x, p6.y);
        g.lineTo(p7.x, p7.y);
        g.closePath();
        g.fillPath();
    }

    private renderCounterMeteors(deltaMs: number) {
        if (!this.counterMeteorGraphics || !this.counterMeteorImpactGraphics) return;
        if (
            this.activeCounterMeteors.length === 0 &&
            this.counterMeteorLaunches.length === 0 &&
            this.counterMeteorImpacts.length === 0
        ) {
            return;
        }

        const dt = Math.min(Math.max(deltaMs, 0), 50) / 1000;
        const g = this.counterMeteorGraphics;
        const gImp = this.counterMeteorImpactGraphics;
        g.clear();
        gImp.clear();

        // Automatic Density Ducking: softens ribbon opacity when >4 meteors are in flight simultaneously!
        const densityScale = Phaser.Math.Clamp(
            1.08 - Math.max(0, this.activeCounterMeteors.length - 4) * 0.038,
            0.46,
            1.0
        );

        // 1. Minimal Micro-Star Launch Glints (depth -1, below enemy bullets)
        let launchWrite = 0;
        for (let i = 0; i < this.counterMeteorLaunches.length; i++) {
            const l = this.counterMeteorLaunches[i];
            l.age += dt;
            if (l.age >= l.dur) continue;
            const p = l.age / l.dur;
            const inv = 1 - p;
            const a = inv * 0.42 * densityScale;
            this.drawCrispStar4(g, l.x, l.y, 4 + p * 6, 4 + p * 6, 1.15 * inv, l.ang, 0xfef08a, a);
            this.counterMeteorLaunches[launchWrite++] = l;
        }
        this.counterMeteorLaunches.length = launchWrite;

        // 2. Update & Render Silk Starlight Trails + Crisp Miniature 4-Point Star Heads
        const maxTrailLife = 0.19;
        let meteorWrite = 0;
        for (let i = 0; i < this.activeCounterMeteors.length; i++) {
            const m = this.activeCounterMeteors[i];
            m.ageSec += dt;

            const rawT = Math.min(1, m.ageSec / m.durSec);
            // Smooth Sine-inOut curve acceleration (graceful fan-out -> crisp whip into Boss Vinyl)
            const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
            const mt = 1 - t;

            const px = mt * mt * m.p0x + 2 * mt * t * m.p1x + t * t * m.p2x;
            const py = mt * mt * m.p0y + 2 * mt * t * m.p1y + t * t * m.p2y;
            const tx = 2 * mt * (m.p1x - m.p0x) + 2 * t * (m.p2x - m.p1x);
            const ty = 2 * mt * (m.p1y - m.p0y) + 2 * t * (m.p2y - m.p1y);
            const ang = Math.atan2(ty, tx);

            if (!m.hit) {
                m.trail.push({ x: px, y: py, ang, age: 0 });
            }

            // Age & prune tail points cleanly
            let trailWrite = 0;
            for (let k = 0; k < m.trail.length; k++) {
                const pt = m.trail[k];
                pt.age += dt;
                if (pt.age <= maxTrailLife) {
                    m.trail[trailWrite++] = pt;
                }
            }
            m.trail.length = trailWrite;

            // Trigger Boss hit on arrival (tail gracefully finishes dissolving over remaining 0.19s!)
            if (rawT >= 1 && !m.hit) {
                m.hit = true;
                if (this.player && this.player.active) {
                    musicManager.playMeteorImpactSound();
                    this.triggerBossHitVisuals(m.scoreAward, false, 'FLASH_GRAZE');
                }
                if (this.counterMeteorImpacts.length < 28) {
                    this.counterMeteorImpacts.push({
                        x: m.p2x,
                        y: m.p2y,
                        ang,
                        age: 0,
                        dur: 0.24
                    });
                }
            }

            // Draw ultra-fine tapered golden-white silk ribbon
            const pts = m.trail;
            const n = pts.length;
            if (n >= 2) {
                for (let k = 1; k < n; k++) {
                    const frac = k / (n - 1);
                    const fade = Math.pow(frac, 1.75) * densityScale;
                    const pPrev = pts[k - 1];
                    const pCurr = pts[k];

                    // Outer champagne-gold silk halo (subtle, zero additive glare)
                    g.lineStyle(Math.max(0.5, 3.6 * frac), 0xfbbf24, fade * 0.34);
                    g.beginPath();
                    g.moveTo(pPrev.x, pPrev.y);
                    g.lineTo(pCurr.x, pCurr.y);
                    g.strokePath();

                    // Inner warm ivory hair-line
                    g.lineStyle(Math.max(0.4, 1.2 * frac), 0xfffdf0, fade * 0.62);
                    g.beginPath();
                    g.moveTo(pPrev.x, pPrev.y);
                    g.lineTo(pCurr.x, pCurr.y);
                    g.strokePath();
                }
            }

            // Draw crisp miniature 4-point star head while flying
            if (!m.hit && n > 0) {
                const head = pts[n - 1];
                const headAlpha = Math.min(0.92, 0.45 + 0.48 * densityScale);
                this.drawCrispStar4(g, head.x, head.y, 7.8, 4.9, 1.5, head.ang, 0xfef08a, headAlpha * 0.86);
                this.drawCrispStar4(g, head.x, head.y, 4.6, 2.8, 0.9, head.ang, 0xffffff, headAlpha);
            }

            if (!m.hit || m.trail.length > 0) {
                this.activeCounterMeteors[meteorWrite++] = m;
            }
        }
        this.activeCounterMeteors.length = meteorWrite;

        // 3. Compact Localized Impacts on the Boss Vinyl (depth 18, far from player dodge zone)
        let impWrite = 0;
        for (let i = 0; i < this.counterMeteorImpacts.length; i++) {
            const imp = this.counterMeteorImpacts[i];
            imp.age += dt;
            if (imp.age >= imp.dur) continue;
            const p = imp.age / imp.dur;
            const inv = 1 - p;
            const easeOut = 1 - inv * inv * inv;
            const a = Math.pow(inv, 1.5) * 0.72 * densityScale;

            this.drawCrispStar4(gImp, imp.x, imp.y, 7 + p * 11, 5 + p * 8, 1.4 * inv, imp.ang + 0.3, 0xfef08a, a);
            gImp.lineStyle(Math.max(0.4, 1.2 * inv), 0xfffbeb, a * 0.65);
            gImp.strokeCircle(imp.x, imp.y, 4 + easeOut * 14);
            this.counterMeteorImpacts[impWrite++] = imp;
        }
        this.counterMeteorImpacts.length = impWrite;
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
        const startX = this.player.x;
        const startY = this.player.y;
        const targetX = Phaser.Math.Clamp(startX + vec.x * distance, 20, this.scale.width - 20);
        const targetY = Phaser.Math.Clamp(startY + vec.y * distance, 50, this.scale.height - 50);

        // Track consecutive Flash usage to spawn sustained Anti-Flash Hazard Lasers against mindless Flash-farming!
        this.recordFlashForAntiSpam(startX, startY, targetX, targetY);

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
                // UNBLOCKABLE HAZARD LASER CHECK: Flashing through ANY active Anti-Camp or Anti-Flash Laser kills the player!
                const hitboxRadius = StatsHelper.getPlayerHitboxSize() / 2;
                const laserIntercept = this.findActiveHazardLaserIntercept(
                    this.player.x,
                    this.player.y,
                    targetX,
                    targetY,
                    hitboxRadius + 4
                );
                if (laserIntercept && !this.isDischargeActive && !this.isLevelClearing && !this.isSafetyActive) {
                    this.player.setPosition(laserIntercept.x, laserIntercept.y);
                    this.player.setScale(1, 1);
                    this.flashGraphics.clear();
                    this.handleHit(this.player, undefined, { bypassFlashInvuln: true });
                    return;
                }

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
            // Proposal A v6 Orbital Buster Charge:
            // Battlefield dim + 2 gossamer optical convergence rings + pinpoint radial bloom + hairline targeting sight
            musicManager.playOverloadChargeSound();
            const { width, height } = this.scale;
            const dimVignette = this.add.image(width * 0.5, height * 0.5, 'overload_dim_vignette')
                .setDisplaySize(width, height)
                .setDepth(82)
                .setAlpha(0);
            const chargeRingFx = this.add.graphics({ x: this.player.x, y: this.player.y })
                .setDepth(101)
                .setBlendMode(Phaser.BlendModes.ADD);
            const chargeCoreGlow = this.add.image(this.player.x, this.player.y, 'overload_soft_orb')
                .setDepth(102)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setTint(0xffd27d)
                .setScale(0.25)
                .setAlpha(0);
            const chargeStarH = this.add.image(this.player.x, this.player.y, 'overload_feathered_ray')
                .setDepth(103)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setTint(0xfffbeb)
                .setDisplaySize(16, 4)
                .setAlpha(0);
            const chargeStarV = this.add.image(this.player.x, this.player.y, 'overload_feathered_ray')
                .setDepth(103)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setTint(0xffd700)
                .setRotation(Math.PI * 0.5)
                .setDisplaySize(16, 4)
                .setAlpha(0);
            const lockSight = this.add.graphics()
                .setDepth(102)
                .setBlendMode(Phaser.BlendModes.ADD);

            // Store charge vignette so fireMegaLaser inherits it seamlessly
            (this as any)._activeOverloadDimVignette = dimVignette;

            this.tweens.addCounter({
                from: 0,
                to: 1,
                duration: 580,
                ease: 'Linear',
                onUpdate: (tween) => {
                    const p = tween.getValue() || 0;
                    const tipPos = this.player.getTipPosition();
                    chargeRingFx.setPosition(tipPos.x, tipPos.y);
                    chargeRingFx.clear();

                    dimVignette.setAlpha(p * 0.45);

                    // 1. Two gossamer optical convergence rings collapsing cleanly into the muzzle
                    for (let k = 0; k < 2; k++) {
                        const lp = Phaser.Math.Clamp((p - k * 0.14) / 0.78, 0, 1);
                        if (lp <= 0 || lp >= 1) continue;
                        const r = Phaser.Math.Linear(210 - k * 45, 10, Phaser.Math.Easing.Cubic.In(lp));
                        const a = Math.sin(lp * Math.PI) * 0.88;
                        chargeRingFx.lineStyle(k === 0 ? 2.4 : 1.5, k === 0 ? 0xff8c28 : 0xfff5d2, k === 0 ? a * 0.72 : a * 0.95);
                        chargeRingFx.strokeCircle(0, 0, r);
                    }

                    // 2. Pinpoint radial bloom condensing at ship nose
                    chargeCoreGlow.setPosition(tipPos.x, tipPos.y);
                    chargeCoreGlow.setScale(0.35 + p * 0.65);
                    chargeCoreGlow.setAlpha(Math.min(1, p * 1.15));

                    // 3. Growing jewel star glint
                    const starSpan = 36 + p * 95;
                    chargeStarH.setPosition(tipPos.x, tipPos.y).setDisplaySize(starSpan, 6 + p * 8).setAlpha(p * 0.9);
                    chargeStarV.setPosition(tipPos.x, tipPos.y).setDisplaySize(starSpan, 6 + p * 8).setAlpha(p * 0.8);
                },
                onComplete: () => {
                    chargeRingFx.destroy();
                    // Keep pinpoint bloom & stretch hairline optical targeting sight during the 600ms bullet suction!
                    this.tweens.addCounter({
                        from: 0,
                        to: 1,
                        duration: 590,
                        ease: 'Cubic.out',
                        onUpdate: (tw) => {
                            const sp = tw.getValue() || 0;
                            const tipPos = this.player.getTipPosition();
                            const targetY = this.BOSS_TARGET_Y - 36;
                            dimVignette.setAlpha(0.45 + sp * 0.25);

                            lockSight.clear();
                            // Soft golden outer sight glow + razor white targeting thread
                            lockSight.lineStyle(5.5 * (0.4 + 0.6 * sp), 0xffb703, sp * 0.35);
                            lockSight.beginPath();
                            lockSight.moveTo(tipPos.x, tipPos.y);
                            lockSight.lineTo(this.BOSS_TARGET_X, targetY);
                            lockSight.strokePath();

                            lockSight.lineStyle(1.8 + sp * 1.2, 0xfffbeb, sp * 0.96);
                            lockSight.beginPath();
                            lockSight.moveTo(tipPos.x, tipPos.y);
                            lockSight.lineTo(this.BOSS_TARGET_X, targetY);
                            lockSight.strokePath();

                            chargeCoreGlow.setPosition(tipPos.x, tipPos.y).setScale(0.95 + sp * 0.35).setAlpha(1);
                            const starSpan = 130 + sp * 65;
                            chargeStarH.setPosition(tipPos.x, tipPos.y).setDisplaySize(starSpan, 14 + sp * 6).setAlpha(1);
                            chargeStarV.setPosition(tipPos.x, tipPos.y).setDisplaySize(starSpan, 14 + sp * 6).setAlpha(0.92);
                        },
                        onComplete: () => {
                            lockSight.destroy();
                            chargeCoreGlow.destroy();
                            chargeStarH.destroy();
                            chargeStarV.destroy();
                        }
                    });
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
        const isEnhanced = this.overloadLaserStyle !== 'CLASSIC_BACKUP';
        const { width: viewW, height: viewH } = this.scale;

        const initialTipPos = this.player.getTipPosition();
        this.dischargeParticlesEmitter.setPosition(initialTipPos.x, initialTipPos.y);

        // Classic mode keeps heavy muzzle particles; Proposal A v6 replaces noisy dots with sleek HDR streaks & optical glow!
        if (!isEnhanced) {
            const pFrequency = Math.max(10, 50 - (absorbedCount / 10));
            this.dischargeParticlesEmitter.setFrequency(pFrequency);
            this.dischargeParticlesEmitter.start();
        }

        // Inherit charge dim vignette or create fresh for Proposal A v6 (high-contrast cinema dimming)
        let dimVignette: Phaser.GameObjects.Image | null = (this as any)._activeOverloadDimVignette || null;
        (this as any)._activeOverloadDimVignette = null;
        if (isEnhanced) {
            if (!dimVignette || !dimVignette.scene) {
                dimVignette = this.add.image(viewW * 0.5, viewH * 0.5, 'overload_dim_vignette')
                    .setDisplaySize(viewW, viewH)
                    .setDepth(82)
                    .setAlpha(0.68);
            } else {
                dimVignette.setAlpha(0.68);
            }
        } else if (dimVignette) {
            dimVignette.destroy();
            dimVignette = null;
        }

        // Pre-allocate Proposal A v6 GPU-accelerated HDR sprites (zero per-frame allocations!)
        const orbitalSprites: Phaser.GameObjects.Image[] = [];
        let beamBodySprite: Phaser.GameObjects.Image | null = null;
        let muzzleGlowSprite: Phaser.GameObjects.Image | null = null;
        let muzzleShimmerSprite: Phaser.GameObjects.Image | null = null;
        let impactGlowSprite: Phaser.GameObjects.Image | null = null;
        let impactStarH: Phaser.GameObjects.Image | null = null;
        let impactStarV: Phaser.GameObjects.Image | null = null;
        let impactCyanRay: Phaser.GameObjects.Image | null = null;
        const innerFilaments: Array<{ sprite: Phaser.GameObjects.Image; laneFrac: number; speed: number; phase: number; isWhite: boolean }> = [];
        const edgeMotes: Array<{ sprite: Phaser.GameObjects.Image; along: number; side: number; speed: number; size: number; phase: number; warm: boolean }> = [];
        const impactPlumeSprites: Array<{ sprite: Phaser.GameObjects.Image; dir: number; angOff: number; speed: number; phase: number; len: number }> = [];

        if (isEnhanced) {
            beamBodySprite = this.add.image(initialTipPos.x, initialTipPos.y, 'overload_beam_body')
                .setOrigin(0.055, 0.5)
                .setDepth(86)
                .setBlendMode(Phaser.BlendModes.ADD);
            muzzleGlowSprite = this.add.image(initialTipPos.x, initialTipPos.y, 'overload_soft_orb')
                .setDepth(88)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setTint(0xffdf99);
            muzzleShimmerSprite = this.add.image(initialTipPos.x, initialTipPos.y, 'overload_feathered_ray')
                .setDepth(89)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setTint(0xfff4cc);
            impactGlowSprite = this.add.image(this.BOSS_TARGET_X, this.BOSS_TARGET_Y - 36, 'overload_soft_orb')
                .setDepth(88)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setTint(0xffcc66);
            impactStarH = this.add.image(this.BOSS_TARGET_X, this.BOSS_TARGET_Y - 36, 'overload_feathered_ray')
                .setDepth(89)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setTint(0xfffbeb);
            impactStarV = this.add.image(this.BOSS_TARGET_X, this.BOSS_TARGET_Y - 36, 'overload_feathered_ray')
                .setDepth(89)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setTint(0xffd700);
            impactCyanRay = this.add.image(this.BOSS_TARGET_X, this.BOSS_TARGET_Y - 36, 'overload_feathered_ray')
                .setDepth(89)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setTint(0xbae6fd);

            orbitalSprites.push(
                beamBodySprite, muzzleGlowSprite, muzzleShimmerSprite,
                impactGlowSprite, impactStarH, impactStarV, impactCyanRay
            );

            // 9 High-velocity internal flowing light filaments (1.5x speed!)
            for (let i = 0; i < 9; i++) {
                const isWhite = i % 2 === 0;
                const sp = this.add.image(initialTipPos.x, initialTipPos.y, 'overload_streak')
                    .setDepth(88)
                    .setBlendMode(Phaser.BlendModes.ADD)
                    .setTint(isWhite ? 0xffffff : 0xffe182);
                orbitalSprites.push(sp);
                innerFilaments.push({
                    sprite: sp,
                    laneFrac: (i % 2 === 0 ? 1 : -1) * (0.20 + ((i * 31) % 68) / 100),
                    speed: (1.7 + (i % 3) * 0.45) * 1.875,
                    phase: i * 0.23,
                    isWhite
                });
            }

            // 24 High-velocity beam-edge streaming light motes (1.5x speed!)
            for (let i = 0; i < 24; i++) {
                const warm = i % 3 !== 0;
                const sp = this.add.image(initialTipPos.x, initialTipPos.y, 'overload_streak')
                    .setDepth(88)
                    .setBlendMode(Phaser.BlendModes.ADD)
                    .setTint(warm ? 0xffeb96 : 0xffffff);
                orbitalSprites.push(sp);
                edgeMotes.push({
                    sprite: sp,
                    along: i / 24,
                    side: ((i * 47) % 100 - 50) / 50,
                    speed: (0.55 + (i % 6) * 0.19) * 1.35,
                    size: 1.0 + (i % 4) * 0.65,
                    phase: i * 1.17,
                    warm
                });
            }

            // 16 Sweeping feathered impact plasma plumes curving past the vinyl boss
            for (let i = 0; i < 16; i++) {
                const sp = this.add.image(this.BOSS_TARGET_X, this.BOSS_TARGET_Y - 36, 'overload_streak')
                    .setDepth(88)
                    .setBlendMode(Phaser.BlendModes.ADD)
                    .setTint(i % 2 === 0 ? 0xfff5cc : 0xffb74d);
                orbitalSprites.push(sp);
                impactPlumeSprites.push({
                    sprite: sp,
                    dir: i % 2 === 0 ? 1 : -1,
                    angOff: 0.24 + (i % 6) * 0.16,
                    speed: 0.85 + (i % 5) * 0.28,
                    phase: i / 16,
                    len: 36 + (i % 4) * 20
                });
            }
        }

        // Calculate total score pool
        // Using Graze base reward equivalent (scaled by StatsHelper internally via addScore multiplier)
        const baseScorePerBullet = StatsHelper.getGrazeScoreReward();
        const baseLaserScore = 50000; // Mega laser direct damage
        const totalScorePool = (absorbedCount * baseScorePerBullet) + baseLaserScore;

        let lastT = 0;
        let megaLaserCurrentWidth = 100;
        let isMegaLaserActive = true;
        let frozenTimeSec: number | null = null;
        const beamStartMs = this.time.now;

        // Elevate canvas for the entire duration of the laser!
        window.dispatchEvent(new CustomEvent('game:dash-start'));

        // Initial Massive Hit Shockwave (softened optical burst for Enhanced mode, classic ellipse for backup)
        const shockTargetY = this.BOSS_TARGET_Y === 100 ? 64 : this.BOSS_TARGET_Y - 36;
        if (!isEnhanced) {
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
        } else {
            const initBurst = this.add.image(this.BOSS_TARGET_X, shockTargetY, 'overload_soft_orb')
                .setDepth(89)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setTint(0xffe08a)
                .setScale(0.6)
                .setAlpha(0.95);
            this.tweens.add({
                targets: initBurst,
                scale: 4.8,
                alpha: 0,
                duration: 420,
                ease: 'Expo.out',
                onComplete: () => initBurst.destroy()
            });
        }

        // Continuous Light Particles at Hit Point (classic mode only; Proposal A v6 uses feathered impact plumes!)
        (this as any).hitLightParticlesEmitter = this.add.particles(0, 0, 'flare_fringe', {
            speed: { min: 400, max: 1200 },
            scale: { start: 0.8, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: { min: 300, max: 700 },
            blendMode: 'ADD',
            tint: [0xffffff, 0xffff00, 0xffaa00],
            gravityY: 1000,
            angle: { min: 0, max: 180 },
            emitting: false
        }).setDepth(86);
        if (!isEnhanced) {
            (this as any).hitLightParticlesEmitter.start();
        }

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

        // Proposal A v6: ORBITAL BUSTER (Film-Grade HDR Volumetric Beam + 1.5x Stream Speed + C-Style Radiant Impact)
        const renderEnhancedMegaLaser = (progress: number, tipPos: Phaser.Math.Vector2, targetY: number) => {
            laser.clear();
            laserFx.clear();

            if (progress <= 0.004) {
                orbitalSprites.forEach(s => s.setVisible(false));
                if (dimVignette) dimVignette.setAlpha(0);
                return;
            }

            // Freeze internal animation clock cleanly during the 1.00s negative-color impact hitstop!
            let nowSec: number;
            if (this.isOverloadImpactFrozen) {
                if (frozenTimeSec === null) frozenTimeSec = (this.time.now - beamStartMs) / 1000;
                nowSec = frozenTimeSec;
            } else {
                frozenTimeSec = null;
                nowSec = (this.time.now - beamStartMs) / 1000;
            }

            // Anime Cannon Envelope: Instant explosive snap open (0.09s) -> rock-solid rising pressure -> razor shutoff!
            const elapsedFrac = Phaser.Math.Clamp(1 - progress, 0, 1);
            let wMult = 1.0;
            let alpha = 1.0;

            if (this.isOverloadImpactFrozen) {
                // Hold full peak power completely frozen during the 1.00s negative-color freeze!
                wMult = 1.15;
                alpha = 1.0;
            } else if (this.isLevelClearing) {
                // Post-shatter breakthrough pierce & smooth high-pressure converge
                const pScale = Phaser.Math.Clamp(progress * 2, 0, 1);
                wMult = 0.14 + 1.02 * pScale;
                alpha = Phaser.Math.Clamp(pScale * 1.35, 0, 1);
            } else if (elapsedFrac < 0.032) {
                // 0..95ms: explosive snap open from hairline to over-expanded peak!
                const pIgnite = elapsedFrac / 0.032;
                wMult = Phaser.Math.Linear(0.18, 1.26, Phaser.Math.Easing.Expo.Out(pIgnite));
                alpha = 1.0;
            } else if (elapsedFrac < 0.91) {
                // Full-power sustain surging slightly stronger with subtle optical shimmer
                const pMid = (elapsedFrac - 0.032) / (0.91 - 0.032);
                wMult = 1.02 + 0.12 * pMid + 0.024 * Math.sin(nowSec * 38);
                alpha = 1.0;
            } else {
                // Crisp high-voltage shutoff in final 9%
                const endCut = Math.max(0, 1 - (elapsedFrac - 0.91) / 0.09);
                wMult = 0.14 + 0.96 * endCut;
                alpha = Phaser.Math.Clamp(endCut * 1.4, 0, 1);
            }

            if (dimVignette) {
                dimVignette.setAlpha(this.isLevelClearing && !this.isOverloadImpactFrozen ? alpha * 0.42 : 0.68 * alpha);
            }

            const tx = this.BOSS_TARGET_X;
            const ty = targetY;
            const dx = tx - tipPos.x;
            const dy = ty - tipPos.y;
            const beamLen = Math.max(12, Math.hypot(dx, dy));
            const ux = dx / beamLen;
            const uy = dy / beamLen;
            const nx = -uy;
            const ny = ux;
            const laserAngle = Math.atan2(dy, dx);

            megaLaserCurrentWidth = 140 * wMult;

            // 1. Sculpted Volumetric HDR Beam Sprite (zero flat blocks, zero scissor-cut ends!)
            if (beamBodySprite) {
                const beamHeight = 204 * wMult * (1 + 0.015 * Math.sin(nowSec * 52));
                beamBodySprite
                    .setVisible(true)
                    .setPosition(tipPos.x, tipPos.y)
                    .setRotation(laserAngle)
                    .setDisplaySize(beamLen * 1.11, Math.max(8, beamHeight))
                    .setAlpha(alpha);
            }

            // 2. 9 High-Speed Internal Flowing Light Filaments (1.5x velocity!)
            for (const f of innerFilaments) {
                const cyc = (nowSec * f.speed + f.phase) % 1;
                const frac = 0.04 + cyc * 0.90;
                const wobble = Math.sin(nowSec * 18 + f.phase * 9) * 6;
                const laneOffset = f.laneFrac * (42 * wMult) + wobble;
                const fx = tipPos.x + dx * frac + nx * laneOffset;
                const fy = tipPos.y + dy * frac + ny * laneOffset;
                const fa = Math.sin(cyc * Math.PI) * alpha * 0.88;
                f.sprite
                    .setVisible(fa > 0.02)
                    .setPosition(fx, fy)
                    .setRotation(laserAngle)
                    .setDisplaySize(Math.min(beamLen * 0.34, 155), (f.isWhite ? 5 : 8) * wMult)
                    .setAlpha(fa);
            }

            // 3. 24 High-Speed Beam-Edge Streaming Light Motes (1.5x velocity!)
            for (const m of edgeMotes) {
                const prog = (m.along + nowSec * m.speed) % 1;
                const fade = Math.sin(prog * Math.PI);
                const fa = fade * alpha * 0.92;
                if (fa <= 0.02) {
                    m.sprite.setVisible(false);
                    continue;
                }
                const spread = 66 * wMult * (0.65 + 0.50 * prog);
                const lateral = m.side * spread + Math.sin(nowSec * 6 + m.phase) * 6;
                const mx = tipPos.x + dx * prog + nx * lateral;
                const my = tipPos.y + dy * prog + ny * lateral;
                m.sprite
                    .setVisible(true)
                    .setPosition(mx, my)
                    .setRotation(laserAngle)
                    .setDisplaySize(44 * m.size, 3.6 * m.size)
                    .setAlpha(fa);
            }

            // 4. Clean Muzzle Optical Lens Collar (soft radial bloom + 3 delicate hairline optical rings + anamorphic flare)
            const muzzleX = tipPos.x + ux * 8;
            const muzzleY = tipPos.y + uy * 8;
            if (muzzleGlowSprite) {
                muzzleGlowSprite
                    .setVisible(true)
                    .setPosition(muzzleX, muzzleY)
                    .setDisplaySize(175 * wMult, 175 * wMult)
                    .setAlpha(alpha * 0.92);
            }
            if (muzzleShimmerSprite) {
                muzzleShimmerSprite
                    .setVisible(true)
                    .setPosition(muzzleX, muzzleY)
                    .setRotation(laserAngle + Math.PI * 0.5)
                    .setDisplaySize(290 * wMult, 16 * wMult)
                    .setAlpha(alpha * 0.72);
            }

            // Delicate gossamer optical collar ellipses (warm ivory, soft vermilion, subtle pale-cyan lens fringe!)
            laserFx.lineStyle(2.0, 0xfff5cd, 0.88 * alpha);
            drawRotatedEllipseOn(laserFx, tipPos.x + ux * 14, tipPos.y + uy * 14, 12 * wMult, 58 * wMult, laserAngle, 36);
            laserFx.lineStyle(4.0, 0xff781e, 0.42 * alpha);
            drawRotatedEllipseOn(laserFx, tipPos.x + ux * 14, tipPos.y + uy * 14, 16 * wMult, 68 * wMult, laserAngle, 36);
            laserFx.lineStyle(1.4, 0xbae6fd, 0.52 * alpha);
            drawRotatedEllipseOn(laserFx, tipPos.x + ux * 34, tipPos.y + uy * 34, 9 * wMult, 44 * wMult, laserAngle, 36);

            // 5. Seamless C-Style Radiant Collision Bloom + Feathered Plasma Plumes + Optical Jewel Star at Boss Vinyl!
            const showImpact = !this.isLevelClearing || this.isOverloadImpactFrozen;
            if (showImpact) {
                const ix = tx - ux * 6;
                const iy = ty - uy * 6;
                if (impactGlowSprite) {
                    impactGlowSprite
                        .setVisible(true)
                        .setPosition(ix, iy)
                        .setDisplaySize(215 * wMult, 215 * wMult)
                        .setAlpha(alpha * 0.95);
                }
                if (impactStarH) {
                    impactStarH
                        .setVisible(true)
                        .setPosition(ix, iy)
                        .setRotation(laserAngle + Math.PI * 0.5)
                        .setDisplaySize(230 * wMult, 22 * wMult)
                        .setAlpha(alpha);
                }
                if (impactStarV) {
                    impactStarV
                        .setVisible(true)
                        .setPosition(ix, iy)
                        .setRotation(laserAngle)
                        .setDisplaySize(175 * wMult, 18 * wMult)
                        .setAlpha(alpha * 0.92);
                }
                if (impactCyanRay) {
                    impactCyanRay
                        .setVisible(true)
                        .setPosition(ix, iy)
                        .setRotation(laserAngle + Math.PI * 0.5)
                        .setDisplaySize(210 * wMult, 10 * wMult)
                        .setAlpha(alpha * 0.48);
                }

                // 16 Sweeping feathered plasma spray plumes fanning cleanly past the vinyl
                for (const p of impactPlumeSprites) {
                    const cyc = (nowSec * p.speed + p.phase) % 1;
                    const pAlpha = (1 - cyc) * alpha * 0.85;
                    if (pAlpha <= 0.02) {
                        p.sprite.setVisible(false);
                        continue;
                    }
                    const spreadAng = laserAngle + p.dir * (p.angOff + cyc * 0.34);
                    const dist = (22 + cyc * 68) * wMult;
                    p.sprite
                        .setVisible(true)
                        .setPosition(ix + Math.cos(spreadAng) * dist, iy + Math.sin(spreadAng) * dist)
                        .setRotation(spreadAng)
                        .setDisplaySize(p.len * (1.1 - cyc * 0.35) * wMult, (5.5 * (1 - cyc) + 1.2) * wMult)
                        .setAlpha(pAlpha);
                }
            } else {
                impactGlowSprite?.setVisible(false);
                impactStarH?.setVisible(false);
                impactStarV?.setVisible(false);
                impactCyanRay?.setVisible(false);
                impactPlumeSprites.forEach(p => p.sprite.setVisible(false));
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

                // Continuous heavy sparks on impact (Classic Backup uses raw dot bursts; Proposal A v6 uses clean C-style feathered plumes!)
                if (Math.random() < 0.8) {
                    if (!isEnhanced) {
                        this.hitSparks.setPosition(this.BOSS_TARGET_X, targetY);
                        this.hitSparks.explode(Phaser.Math.Between(10, 25));

                        if ((this as any).hitLightParticlesEmitter) {
                            (this as any).hitLightParticlesEmitter.setPosition(this.BOSS_TARGET_X, targetY);
                            (this as any).hitLightParticlesEmitter.explode(Phaser.Math.Between(5, 12));
                        }
                    }

                    // Only trigger textual score UI occasionally (25%) to prevent React/DOM lag
                    if (Math.random() < 0.25) {
                        window.dispatchEvent(new CustomEvent('boss:hit', { detail: { isPlasma: true, scoreAmount: scoreTick * 4 } }));
                    }
                }
            }
        };

        // Independent Lightning Spawner (Classic Backup mode ONLY — Proposal A v6 stays razor-clean!)
        const lightningTimer = isEnhanced ? null : this.time.addEvent({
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

                        lightningGraphics.lineStyle(Phaser.Math.Between(2, 4), 0xffffff, 1.0);
                        lightningGraphics.beginPath();
                        pts.forEach((pt, idx) => (idx === 0 ? lightningGraphics.moveTo(pt.x, pt.y) : lightningGraphics.lineTo(pt.x, pt.y)));
                        lightningGraphics.strokePath();
                    }
                }

                this.tweens.add({
                    targets: lightningGraphics,
                    alpha: 0,
                    duration: 100,
                    onComplete: () => lightningGraphics.destroy()
                });
            }
        });

        // Subtle high-power camera rumble (clean & controlled)
        this.cameras.main.shake(drainDuration, isEnhanced ? 0.011 : 0.02);

        // Immediately align all beam sprites/filaments/plumes to the Boss on Frame 0 (prevents 1-frame rotation=0 rightward flash!)
        renderLaserFn(1, 0);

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
                    progress = (this as any).megaLaserPierceProgress !== undefined ? (this as any).megaLaserPierceProgress : 0.5;
                }

                renderLaserFn(progress, this.isLevelClearing ? 0 : dt);
            },
            onComplete: () => {
                if (this.isLevelClearing) {
                    // Start a persistent loop to render the frozen / piercing / converging laser until scene ends
                    this.time.addEvent({
                        delay: 16, // ~60 FPS
                        loop: true,
                        callback: () => {
                            const p = (this as any).megaLaserPierceProgress !== undefined ? (this as any).megaLaserPierceProgress : 0.5;
                            renderLaserFn(p, 0);
                        }
                    });
                    return;
                }

                isMegaLaserActive = false;
                musicManager.stopOverloadLaserBeamSound(0.18);
                if (lightningTimer) lightningTimer.remove();
                laser.destroy();
                laserFx.destroy();
                orbitalSprites.forEach(s => s.destroy());
                if (dimVignette) dimVignette.destroy();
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

    /**
     * Pre-renders GPU-accelerated HDR gradient CanvasTextures for Proposal A v6 Orbital Buster
     * and the zero-color-block Light-Orb Supernova Vinyl Explosion.
     */
    private ensureOverloadVfxTextures() {
        // 1. Sculpted Volumetric HDR Beam Texture (512 x 256) — zero flat color blocks & zero scissor-cut ends!
        if (!this.textures.exists('overload_beam_body')) {
            const cTex = this.textures.createCanvas('overload_beam_body', 512, 256);
            const ctx = cTex?.getContext();
            if (cTex && ctx) {
                const W = 512, H = 256, cy = H * 0.5;
                ctx.clearRect(0, 0, W, H);

                const drawSculptedBand = (rMuzzle: number, rMid: number, rEnd: number, stops: Array<[number, string]>) => {
                    const maxR = Math.max(rMuzzle, rMid, rEnd) + 2;
                    ctx.beginPath();
                    // Parabolic teardrop throat at left muzzle
                    ctx.moveTo(2, cy);
                    ctx.quadraticCurveTo(10, cy - rMuzzle * 0.94, 48, cy - rMuzzle);
                    ctx.bezierCurveTo(150, cy - rMid, 330, cy - rMid, 468, cy - rEnd);
                    // Rounded collision cap at right target
                    ctx.quadraticCurveTo(510, cy, 468, cy + rEnd);
                    ctx.bezierCurveTo(330, cy + rMid, 150, cy + rMid, 48, cy + rMuzzle);
                    ctx.quadraticCurveTo(10, cy + rMuzzle * 0.94, 2, cy);
                    ctx.closePath();

                    const g = ctx.createLinearGradient(0, cy - maxR, 0, cy + maxR);
                    for (const [pos, col] of stops) g.addColorStop(pos, col);
                    ctx.fillStyle = g;
                    ctx.fill();
                };

                ctx.globalCompositeOperation = 'lighter';

                // Outer crimson-vermilion atmospheric scatter
                drawSculptedBand(72, 114, 124, [
                    [0, 'rgba(190, 15, 10, 0)'],
                    [0.18, 'rgba(220, 30, 10, 0.22)'],
                    [0.36, 'rgba(255, 85, 15, 0.50)'],
                    [0.50, 'rgba(255, 155, 45, 0.68)'],
                    [0.64, 'rgba(255, 85, 15, 0.50)'],
                    [0.82, 'rgba(220, 30, 10, 0.22)'],
                    [1, 'rgba(190, 15, 10, 0)']
                ]);

                // Molten gold optical sheath
                drawSculptedBand(40, 56, 62, [
                    [0, 'rgba(255, 175, 25, 0)'],
                    [0.16, 'rgba(255, 195, 50, 0.64)'],
                    [0.34, 'rgba(255, 236, 155, 0.96)'],
                    [0.50, 'rgba(255, 255, 255, 1)'],
                    [0.66, 'rgba(255, 236, 155, 0.96)'],
                    [0.84, 'rgba(255, 195, 50, 0.64)'],
                    [1, 'rgba(255, 175, 25, 0)']
                ]);

                // Incandescent pure-white core filament
                drawSculptedBand(22, 28, 30, [
                    [0, 'rgba(255, 255, 255, 0)'],
                    [0.24, 'rgba(255, 252, 238, 0.88)'],
                    [0.50, 'rgba(255, 255, 255, 1)'],
                    [0.76, 'rgba(255, 252, 238, 0.88)'],
                    [1, 'rgba(255, 255, 255, 0)']
                ]);

                cTex.refresh();
            }
        }

        // 2. Pure Gaussian Soft Glow Orb (128 x 128) — zero harsh circle rim!
        if (!this.textures.exists('overload_soft_orb')) {
            const cTex = this.textures.createCanvas('overload_soft_orb', 128, 128);
            const ctx = cTex?.getContext();
            if (cTex && ctx) {
                const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
                g.addColorStop(0, 'rgba(255,255,255,1)');
                g.addColorStop(0.22, 'rgba(255,255,255,0.72)');
                g.addColorStop(0.50, 'rgba(255,255,255,0.28)');
                g.addColorStop(0.78, 'rgba(255,255,255,0.06)');
                g.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, 128, 128);
                cTex.refresh();
            }
        }

        // 3. 2D Gaussian-Feathered Optical Flare Ray (512 x 64) — zero color-block edge when fading!
        if (!this.textures.exists('overload_feathered_ray')) {
            const cTex = this.textures.createCanvas('overload_feathered_ray', 512, 64);
            const ctx = cTex?.getContext();
            if (cTex && ctx) {
                const W = 512, H = 64, cy = H * 0.5;
                const gLen = ctx.createLinearGradient(0, 0, W, 0);
                gLen.addColorStop(0, 'rgba(255,255,255,0)');
                gLen.addColorStop(0.22, 'rgba(255,255,255,0.25)');
                gLen.addColorStop(0.42, 'rgba(255,255,255,0.75)');
                gLen.addColorStop(0.50, 'rgba(255,255,255,1)');
                gLen.addColorStop(0.58, 'rgba(255,255,255,0.75)');
                gLen.addColorStop(0.78, 'rgba(255,255,255,0.25)');
                gLen.addColorStop(1, 'rgba(255,255,255,0)');

                const layers = [
                    { hw: 31, a: 0.24 },
                    { hw: 16, a: 0.48 },
                    { hw: 6,  a: 0.96 },
                ];
                for (const ly of layers) {
                    ctx.save();
                    ctx.globalAlpha = ly.a;
                    ctx.fillStyle = gLen;
                    ctx.beginPath();
                    ctx.moveTo(W, cy);
                    ctx.quadraticCurveTo(W * 0.64, cy + ly.hw * 0.38, W * 0.5, cy + ly.hw);
                    ctx.quadraticCurveTo(W * 0.36, cy + ly.hw * 0.38, 0, cy);
                    ctx.quadraticCurveTo(W * 0.36, cy - ly.hw * 0.38, W * 0.5, cy - ly.hw);
                    ctx.quadraticCurveTo(W * 0.64, cy - ly.hw * 0.38, W, cy);
                    ctx.closePath();
                    ctx.fill();
                    ctx.restore();
                }
                cTex.refresh();
            }
        }

        // 4. Motion-Blurred Tapered Light Streak (128 x 16) — powers 1.5x streaming motes & ember trails!
        if (!this.textures.exists('overload_streak')) {
            const cTex = this.textures.createCanvas('overload_streak', 128, 16);
            const ctx = cTex?.getContext();
            if (cTex && ctx) {
                const g = ctx.createLinearGradient(0, 8, 128, 8);
                g.addColorStop(0, 'rgba(255,255,255,0)');
                g.addColorStop(0.60, 'rgba(255,255,255,0.68)');
                g.addColorStop(0.88, 'rgba(255,255,255,1)');
                g.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.moveTo(0, 8);
                ctx.quadraticCurveTo(96, 1, 128, 8);
                ctx.quadraticCurveTo(96, 15, 0, 8);
                ctx.closePath();
                ctx.fill();
                cTex.refresh();
            }
        }

        // 5. Cinema Battlefield Dimming Vignette (256 x 256)
        if (!this.textures.exists('overload_dim_vignette')) {
            const cTex = this.textures.createCanvas('overload_dim_vignette', 256, 256);
            const ctx = cTex?.getContext();
            if (cTex && ctx) {
                const g = ctx.createRadialGradient(128, 128, 24, 128, 128, 175);
                g.addColorStop(0, 'rgba(4, 2, 10, 0.52)');
                g.addColorStop(1, 'rgba(2, 1, 6, 0.94)');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, 256, 256);
                cTex.refresh();
            }
        }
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

        // Update & Render Active Hazard Lasers (Edge Anti-Camp & Sustained Anti-Flash)
        const WARNING_MS = 1000; // Locked 1.0s before firing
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
                // High-speed razor-sharp crimson-white laser beam (subtle live energy shimmer during sustained hold)
                const isSustained = laser.firingDurationMs >= 1000;
                const shimmer = isSustained ? Math.sin(this.time.now * 0.045) * 2.0 : 0;
                g.lineStyle(22 + shimmer, 0xff1e56, 0.28);
                g.lineBetween(laser.startX, laser.startY, laser.endX, laser.endY);
                g.lineStyle(10 + shimmer * 0.4, 0xff3864, 0.85);
                g.lineBetween(laser.startX, laser.startY, laser.endX, laser.endY);
                g.lineStyle(4, 0xffffff, 1.0);
                g.lineBetween(laser.startX, laser.startY, laser.endX, laser.endY);

                // UNBLOCKABLE Exact Line-vs-Circle Hit Check:
                // Pierces Flash / Phase-Shift invulnerability & cannot be cleared by Plasma!
                const line = new Phaser.Geom.Line(laser.startX, laser.startY, laser.endX, laser.endY);
                const hitCircle = new Phaser.Geom.Circle(this.player.x, this.player.y, hitboxRadius + 4);

                if (!this.isDischargeActive && !this.isLevelClearing && !this.isSafetyActive &&
                    Phaser.Geom.Intersects.LineToCircle(line, hitCircle)) {
                    this.handleHit(this.player, undefined, { bypassFlashInvuln: true });
                    return;
                }

                // Reward skillful non-Flash dodging with a clean Sniper Laser Graze!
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

                if (laser.elapsedMs >= laser.firingDurationMs) {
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

    /**
     * Checks if a Flash warp segment (x1,y1 -> x2,y2) crosses or lands inside any active FIRING hazard laser.
     * Both Edge Anti-Camp Lasers and Sustained Anti-Flash Lasers pierce Flash invulnerability!
     */
    private findActiveHazardLaserIntercept(
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        hitRadius: number
    ): { x: number; y: number } | null {
        if (this.activeAntiCampLasers.length === 0) return null;
        const warpLine = new Phaser.Geom.Line(x1, y1, x2, y2);
        const startCircle = new Phaser.Geom.Circle(x1, y1, hitRadius);
        const endCircle = new Phaser.Geom.Circle(x2, y2, hitRadius);
        const outPt = new Phaser.Geom.Point();

        for (let i = 0; i < this.activeAntiCampLasers.length; i++) {
            const laser = this.activeAntiCampLasers[i];
            if (laser.phase !== 'FIRING') continue;

            const laserLine = new Phaser.Geom.Line(laser.startX, laser.startY, laser.endX, laser.endY);
            if (Phaser.Geom.Intersects.LineToLine(warpLine, laserLine, outPt)) {
                return { x: outPt.x, y: outPt.y };
            }
            if (Phaser.Geom.Intersects.LineToCircle(laserLine, endCircle)) {
                return { x: x2, y: y2 };
            }
            if (Phaser.Geom.Intersects.LineToCircle(laserLine, startCircle)) {
                return { x: x1, y: y1 };
            }
        }
        return null;
    }

    /**
     * Anti-Flash-Spam Monitor:
     * Detects rapid consecutive Flashes (>= 3 within 4.5s) and deploys a sustained (1.1s–1.5s)
     * unblockable crimson laser that bisects or sweeps the player's Flash lane, forcing real movement!
     */
    private recordFlashForAntiSpam(startX: number, startY: number, targetX: number, targetY: number) {
        if (this.isSafetyActive || this.isLevelClearing || this.isDischargeActive) return;

        // Only active from Stage 15 onward (Stages 15..20) as a late-game anti-spam countermeasure
        const stageNum = getStageNumberFromTrackId(musicManager.getCurrentTrackId() || '');
        if (stageNum === null || stageNum < 15) return;

        const WINDOW_MS = 4500;
        const TRIGGER_COUNT = 3;
        const nowMs = this.gameplayElapsedMs;

        // Prune old flashes outside the rolling window
        this.flashSpamTimestamps = this.flashSpamTimestamps.filter(t => nowMs - t <= WINDOW_MS);
        if (this.flashSpamTimestamps.length === 0) {
            this.flashAntiSpamEscalation = 0;
        }
        this.flashSpamTimestamps.push(nowMs);

        if (this.flashSpamTimestamps.length >= TRIGGER_COUNT && nowMs >= this.nextFlashLaserAllowedAtMs) {
            this.spawnAntiFlashSustainedLaser(startX, startY, targetX, targetY);
            const cooldownMs = Math.max(1500, 2200 - this.flashAntiSpamEscalation * 200);
            this.flashAntiSpamEscalation++;
            this.nextFlashLaserAllowedAtMs = nowMs + cooldownMs;
        }
    }

    /**
     * Spawns a sustained (1.0s–1.5s) crimson hazard laser matching the Anti-Camp Laser visual:
     * - Even shots: Perpendicular barrier slicing right across the Flash midpoint (blocks back-and-forth Flash looping!)
     * - Odd shots: Sweeps directly along the Flash axis through the landing point (forces moving off that lane!)
     */
    private spawnAntiFlashSustainedLaser(startX: number, startY: number, targetX: number, targetY: number) {
        const { width, height } = this.scale;
        const diag = Math.hypot(width, height) + 80;

        let fx = targetX - startX;
        let fy = targetY - startY;
        const mag = Math.hypot(fx, fy);
        if (mag < 1) {
            fx = 1;
            fy = 0;
        } else {
            fx /= mag;
            fy /= mag;
        }

        const isBarrierShot = this.flashAntiSpamEscalation % 2 === 0;
        let ux: number;
        let uy: number;
        let lockX: number;
        let lockY: number;

        if (isBarrierShot) {
            // Perpendicular barrier across the midpoint between start & target -> blocks immediate Flash return!
            ux = -fy;
            uy = fx;
            lockX = (startX + targetX) * 0.5;
            lockY = (startY + targetY) * 0.5;
        } else {
            // Along the Flash lane through the landing point -> forces moving vertically/perpendicularly!
            ux = fx;
            uy = fy;
            lockX = targetX;
            lockY = targetY;
        }

        const sustainedMs = Phaser.Math.Between(1100, 1500); // Persists 1.1s–1.5s on the field!
        this.activeAntiCampLasers.push({
            startX: lockX - ux * diag,
            startY: lockY - uy * diag,
            endX: lockX + ux * diag,
            endY: lockY + uy * diag,
            targetX: lockX,
            targetY: lockY,
            phase: 'WARNING',
            elapsedMs: 0,
            firingDurationMs: sustainedMs,
            source: 'ANTI_FLASH',
            grazed: false,
        });

        musicManager.playSniperLock();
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
            firingDurationMs: 160,
            source: 'EDGE_CAMP',
            grazed: false,
        });

        musicManager.playSniperLock();
    }

    /**
     * First-Run 0–10s Guided Bullet Sequence (Stage 1 Normal, strictly before first Graze is achieved):
     * 0–3s: Invite movement; 3–6s: calm low-speed bullets; 6–10s: grazing-friendly slow bullets skimming near player;
     * 10s+: seamless handoff to normal Stage 1 gameplay.
     */
    private updateFirstRunIntroSequence() {
        const ms = this.gameplayElapsedMs;
        if (ms >= 10000) {
            this.firstRunIntroActive = false;
            return;
        }
        if (!this.player || !this.player.active || !this.bulletManager) return;

        const lang = useGameSaveStore.getState().settings?.language || 'zh';
        const ox = this.BOSS_TARGET_X;
        const oy = this.BOSS_TARGET_Y;

        if (this.firstRunIntroStep === 0 && ms >= 400) {
            this.firstRunIntroStep = 1;
            const moveMsg = lang === 'zh'
                ? '用 WASD 或方向鍵自由移動戰機！'
                : lang === 'zh-CN'
                    ? '用 WASD 或方向键自由移动战机！'
                    : lang === 'ja'
                        ? 'WASDや矢印キーで機体を動かそう！'
                        : 'Move freely with WASD or Arrow Keys!';
            window.dispatchEvent(new CustomEvent('mascot:speech', {
                detail: { text: moveMsg, action: 'DANCE', durationMs: 2600 }
            }));
        } else if (this.firstRunIntroStep === 1 && ms >= 3000) {
            this.firstRunIntroStep = 2;
            // Convert radians -> degrees (BulletManager.fireBullet expects degrees!) and omit center-aimed shot so standing still is safe
            const baseDeg = Phaser.Math.RadToDeg(Phaser.Math.Angle.Between(ox, oy, this.player.x, this.player.y));
            for (const offDeg of [-20, 20]) {
                this.bulletManager.fireBullet(ox, oy, baseDeg + offDeg, 140, 'bullet', 0xfef08a, 'NORMAL', null, { energyKind: 'NORMAL' });
            }
        } else if (this.firstRunIntroStep === 2 && ms >= 5200) {
            this.firstRunIntroStep = 3;
            const baseDeg = Phaser.Math.RadToDeg(Phaser.Math.Angle.Between(ox, oy, this.player.x, this.player.y));
            for (const offDeg of [-15, 15]) {
                this.bulletManager.fireBullet(ox, oy, baseDeg + offDeg, 148, 'bullet', 0xfef08a, 'NORMAL', null, { energyKind: 'NORMAL' });
            }
            if (!useGameSaveStore.getState().tutorials?.grazeSeen) {
                const hintMsg = lang === 'zh'
                    ? '試著讓光彈掠過外圍光環「擦彈」得分！'
                    : lang === 'zh-CN'
                        ? '试着让光弹掠过外围光环“擦弹”得分！'
                        : lang === 'ja'
                            ? 'リングに弾をかすらせて「グレイズ」しよう！'
                            : 'Let a bullet skim your outer ring to GRAZE!';
                window.dispatchEvent(new CustomEvent('mascot:speech', {
                    detail: { text: hintMsg, action: 'SNAP', durationMs: 2600 }
                }));
            }
        } else if (this.firstRunIntroStep === 3 && ms >= 6800) {
            this.firstRunIntroStep = 4;
            // Deliberately aim 28px to the left & right of player center (in DEGREES!) to invite an effortless first Graze!
            for (const dxOff of [-28, 28]) {
                const deg = Phaser.Math.RadToDeg(Phaser.Math.Angle.Between(ox, oy, this.player.x + dxOff, this.player.y));
                this.bulletManager.fireBullet(ox, oy, deg, 145, 'bullet', 0xfde047, 'NORMAL', null, { energyKind: 'NORMAL' });
            }
        } else if (this.firstRunIntroStep === 4 && ms >= 8600) {
            this.firstRunIntroStep = 5;
            if (!useGameSaveStore.getState().tutorials?.grazeSeen) {
                for (const dxOff of [-25, 25]) {
                    const deg = Phaser.Math.RadToDeg(Phaser.Math.Angle.Between(ox, oy, this.player.x + dxOff, this.player.y));
                    this.bulletManager.fireBullet(ox, oy, deg, 152, 'bullet', 0xfde047, 'NORMAL', null, { energyKind: 'NORMAL' });
                }
            }
        }
    }

    /**
     * One-time First-Ever Graze Celebration Highlight:
     * 0.15s slow-motion impact + expanding golden shockwave + prominent golden score popup
     * + celebratory chime + excited Mascot speech bubble!
     */
    private triggerFirstGrazeHighlight(bulletX: number, bulletY: number, scoreReward: number) {
        useGameSaveStore.getState().markTutorialSeen('grazeSeen');
        this.firstGrazeAtGameplayMs = this.gameplayElapsedMs;
        onboardingTelemetry.recordMilestone('firstGraze');
        musicManager.playFirstGrazeHighlightSound();

        const lang = useGameSaveStore.getState().settings?.language || 'zh';
        const speech = lang === 'zh'
            ? '對！就是這麼近！再靠近一點！'
            : lang === 'zh-CN'
                ? '对！就是这么近！再靠近一点！'
                : lang === 'ja'
                    ? 'そう！そのギリギリ！もっと近づいて！'
                    : 'YES! That close! Get even closer!';
        window.dispatchEvent(new CustomEvent('mascot:speech', {
            detail: { text: speech, action: 'HYPE', durationMs: 3600 }
        }));

        // 0.15s Dramatic Slow-Motion (wall-clock timer safely restored even on death/restart)
        const baseMult = StatsHelper.getBaseBulletSpeedMultiplier();
        if (!this.isFreezeActive && !this.isDischargeActive && !this.isLevelClearing) {
            this.time.timeScale = 0.28;
            Bullet.SpeedMultiplier = baseMult * 0.22;
            if (this.firstGrazeSlowMoTimer !== null) window.clearTimeout(this.firstGrazeSlowMoTimer);
            this.firstGrazeSlowMoTimer = window.setTimeout(() => {
                this.firstGrazeSlowMoTimer = null;
                if (!this.sys || !this.scene || !this.scene.isActive()) return;
                this.time.timeScale = 1.0;
                this.updateFreezeSlow();
            }, 150);
        }

        // Expanding Golden Graze Shockwave Ring centered on Player
        const px = this.player.x;
        const py = this.player.y;
        const ringGfx = this.add.graphics().setDepth(97).setBlendMode(Phaser.BlendModes.ADD);
        this.activeTransientVfx.add(ringGfx);
        const ringState = { r: StatsHelper.getGrazeRadius(), alpha: 1 };
        this.tweens.add({
            targets: ringState,
            r: 155,
            alpha: 0,
            duration: 420,
            ease: 'Expo.out',
            onUpdate: () => {
                ringGfx.clear();
                ringGfx.lineStyle(5 * ringState.alpha + 1, 0xfde047, ringState.alpha * 0.9);
                ringGfx.strokeCircle(px, py, ringState.r);
                ringGfx.lineStyle(2, 0xffffff, ringState.alpha * 0.95);
                ringGfx.strokeCircle(px, py, ringState.r * 0.94);
            },
            onComplete: () => {
                this.activeTransientVfx.delete(ringGfx);
                ringGfx.destroy();
            }
        });

        // Prominent Golden Score Popup (+XXX GRAZE!)
        const popup = this.add.text(
            (px + bulletX) * 0.5,
            Math.min(py, bulletY) - 34,
            `+${Math.round(scoreReward)} GRAZE!`,
            {
                fontFamily: "'Bahnschrift', 'Segoe UI', monospace",
                fontSize: '26px',
                fontStyle: 'bold',
                color: '#fef08a',
                stroke: '#92400e',
                strokeThickness: 5,
                shadow: { offsetX: 0, offsetY: 0, color: '#fbbf24', blur: 16, fill: true, stroke: true }
            }
        ).setOrigin(0.5).setDepth(98).setScale(0.65);
        this.activeTransientVfx.add(popup);
        this.tweens.add({
            targets: popup,
            y: popup.y - 44,
            scale: 1.18,
            alpha: { from: 1, to: 0 },
            duration: 950,
            ease: 'Cubic.out',
            onComplete: () => {
                this.activeTransientVfx.delete(popup);
                popup.destroy();
            }
        });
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

        // Dedicated event fired ONLY when real combat actually starts (never during scene initialization)
        window.dispatchEvent(new CustomEvent('game:combat-start'));
    }
}

