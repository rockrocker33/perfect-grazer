import Phaser from 'phaser';
// import * as Tone from 'tone'; // Refactored to MusicManager
import Player from '../entities/Player';
import BulletManager from '../managers/BulletManager';
import HeatManager from '../managers/HeatManager';
import { StatsHelper } from '../data/StatsHelper';
import { useGameSaveStore } from '../managers/GameSaveStore';
import Bullet from '../entities/Bullet';
import { musicManager } from '../audio/MusicManager';
import { DifficultyManager } from '../managers/DifficultyManager';
import GoldOrb from '../entities/GoldOrb';

export default class MainScene extends Phaser.Scene {
    private player!: Player;
    private bulletManager!: BulletManager;
    private heatManager!: HeatManager;
    private difficultyManager!: DifficultyManager;

    // Pattern State
    private nextSniperTime = 0;
    private sceneStartTime = -1; // Safety Delay Tracker
    private isSafetyActive = true; // Flag for initial safety delay
    private deathTime = 0; // Track when player died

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
    private goldOrbs!: Phaser.Physics.Arcade.Group;

    // PLASMA State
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
    public isFreezeActive = false;
    public lastFreezeTime = 0;
    public readonly FREEZE_COOLDOWN = 3000;
    private freezeOverlay!: Phaser.GameObjects.Graphics;
    private readonly FREEZE_SLOW_FACTOR = 0.8;

    // GEAR State
    public currentGear = 3; // 1-5
    private readonly GEAR_SPEED_MULTIPLIERS = [0.6, 0.8, 1.0, 1.25, 1.5];

    // Time Latch & Cleanup
    private _gameStartTime = -1;
    // Start Buffer State
    // Start Buffer State
    public isWaitingForStart = true;
    private _audioListener: ((type: string, intensity: number) => void) | null = null;

    // Engine Time Latch
    private _gameStartEngineTime = 0;



    public getPlayer() {
        return this.player;
    }

    constructor() {
        super('MainScene');
    }

    create() {
        try {
            // Reset state for restart
            this.isWaitingForStart = true;

            // Reset Static State
            Bullet.SpeedMultiplier = 1.0;
            // Reset Instance State (Fix Restart Bug)
            this.isFreezeActive = false;

            const { width, height } = this.scale;
            // ... existing ...

            // Init Graphics
            this.plasmaGraphics = this.add.graphics().setDepth(10);
            this.flashGraphics = this.add.graphics().setDepth(20);
            this.freezeOverlay = this.add.graphics().setDepth(5); // Filter layer
            this.freezeOverlay.setScrollFactor(0);

            // ... key listeners ...
            this.input.keyboard!.on('keydown-L', () => {
                this.triggerFreeze();
            });

            this.sceneStartTime = this.time.now;
            this._gameStartTime = -1; // Wait for first update
            this.lastAudioEventTime = this.sceneStartTime;
            this.deathTime = 0;

            // Reset Difficulty State
            this.lastSpawnSec = 0;
            this.spawnCountThisSec = 0;
            this.nextSniperTime = this.time.now + 2000; // Delay sniper slightly

            console.log(`MainScene CREATED. InitTime=${this.sceneStartTime}`);

            // Safety Start Logic
            this.isSafetyActive = true;
            this.time.delayedCall(1000, () => {
                this.isSafetyActive = false;
            });

            // CHECK FOR INTRO TUTORIAL
            // If intro not seen, pause immediately to wait for UI
            const introSeen = useGameSaveStore.getState().tutorials.introSeen;
            if (!introSeen) {
                console.log("Intro not seen, pausing for tutorial...");
                this.time.paused = true;
                this.physics.world.pause();
                this.scene.pause();

                // Track Pause Start (Wall Clock)
                this.isPausedOverride = true;
                this._lastPauseStart = Date.now();

                musicManager.pause();
            } else {
                // Only start session if NOT showing intro (Intro causes pause anyway)
                // Or we can start it Standby?
                // Let's start Standby. Pause() just pauses transport.
                // startSession() loads and prepares.
                musicManager.startSession();
            }

            // Ensure Physics world bounds match
            this.physics.world.setBounds(0, 0, width, height);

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
                // Ignore if game over or already paused
                if (!this.player.active || this.scene.isPaused()) return;

                console.log("Game Paused");

                this.physics.world.pause();
                this.time.paused = true;
                this.scene.pause();

                this.isPausedOverride = true;
                this._lastPauseStart = Date.now();

                musicManager.pause();
                window.dispatchEvent(new CustomEvent('game:pause'));
            });

            // Resume Logic Helper
            const performResume = () => {
                console.log("Game Resumed");
                this.time.paused = false;
                this.physics.world.resume();
                this.scene.resume();


                // Calculate Pause Duration (Wall Clock)
                if (this._lastPauseStart >= 0) {
                    const duration = Date.now() - this._lastPauseStart;
                    this._accPausedTime += duration;
                    this._lastPauseStart = -1;
                    console.log(`[TimeSystem] Resumed. Added ${duration.toFixed(0)}ms to paused time. Total: ${this._accPausedTime.toFixed(0)}ms`);
                }

                this.isPausedOverride = false;
                // Only resume Music if we are NOT waiting for start buffer
                if (!this.isWaitingForStart) {
                    musicManager.resume();
                } else {
                    // If hidden behind buffer, ensure we play IF we have a track?
                    // No, buffer means "Wait for Key".
                    // So we do NOT resume music.
                    console.log("Game Resumed, but waiting for START Key. Music remains Standby.");
                }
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
                console.log("Pausing Game for Tutorial...");
                this.physics.world.pause();
                this.time.paused = true;
                this.scene.pause();

                this.isPausedOverride = true;
                this._lastPauseStart = Date.now();

                musicManager.pause();
            };
            window.addEventListener('game:tutorial-open', tutorialOpenHandler);

            // RESTART HANDLER
            const restartHandler = () => {
                console.log("MainScene: Restart Triggered");
                this.scene.restart();
            };
            window.addEventListener('game:trigger-restart', restartHandler);

            // GEAR SYSTEM (R1/L1 or [/] or Mouse Wheel)
            const gearUpKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.CLOSED_BRACKET);
            const gearDownKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.OPEN_BRACKET);

            this.input.on('wheel', (_pointer: any, _gameObjects: any, _deltaX: number, deltaY: number, _deltaZ: number) => {
                if (deltaY > 0) this.changeGear(-1);
                else if (deltaY < 0) this.changeGear(1);
            });

            gearUpKey.on('down', () => this.changeGear(1));
            gearDownKey.on('down', () => this.changeGear(-1));

            // Gamepad R1/L1
            const setupPad = (pad: Phaser.Input.Gamepad.Gamepad) => {
                pad.on('down', (index: number) => {
                    if (index === 5) this.changeGear(1);  // R1
                    if (index === 4) this.changeGear(-1); // L1
                });
            };

            if (this.input.gamepad && this.input.gamepad.total > 0) {
                setupPad(this.input.gamepad.getPad(0));
            } else {
                this.input.gamepad?.once('connected', setupPad);
            }

            this.events.once('shutdown', () => {
                window.removeEventListener('game:trigger-resume', uiResumeHandler);
                window.removeEventListener('game:trigger-resume', uiResumeHandler);
                window.removeEventListener('game:tutorial-close', tutorialResumeHandler);
                window.removeEventListener('game:tutorial-open', tutorialOpenHandler);
                window.removeEventListener('game:trigger-restart', restartHandler);
                console.log("MainScene SHUTDOWN: Cleanup");
                Bullet.SpeedMultiplier = 1.0;

                // Cleanup Music Listener
                if (this._audioListener) {
                    musicManager.removeAudioListener(this._audioListener);
                    this._audioListener = null;
                }
                musicManager.stop();
            });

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
                emitting: false
            });

            // VFX: Plasma Graphics
            this.plasmaGraphics = this.add.graphics({ x: 0, y: 0 });
            this.plasmaGraphics.setDepth(20); // Above bullets

            // VFX: Flash Graphics (Warp Beam)
            this.flashGraphics = this.add.graphics({ x: 0, y: 0 });
            this.flashGraphics.setDepth(21); // Top Layer

            // Player
            this.player = new Player(this, width / 2, height - 200);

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

                // SAFETY CHECK: No bullets in first 1 second OR if game hasn't really started
                if (this.isSafetyActive || this._gameStartTime < 0) return;

                // DIFFICULTY SCALING LOGIC
                // ------------------------
                const now = this.time.now;
                this.lastAudioEventTime = now; // Update heartbeat

                const survivalTime = now - this._gameStartTime;
                const survivalSec = survivalTime / 1000;

                // 1. Determine Rate Cap (Bullets Per Second)
                // 1. Determine Rate Cap (Bullets Per Second)
                let rateCap = 80; // Base for late game
                if (survivalSec < 10) rateCap = 8;
                else if (survivalSec < 20) rateCap = 20;
                else if (survivalSec < 30) rateCap = 40;
                else if (survivalSec < 40) rateCap = 80;
                else {
                    // Over 40s: Increase cap by 10 every 10 seconds
                    // e.g. 45s -> 80
                    // e.g. 50s -> 90
                    // e.g. 60s -> 100
                    const extraCap = Math.floor((survivalSec - 40) / 10) * 10;
                    rateCap = 80 + extraCap;
                }

                // Debug Log (Every 5s)
                if (now - this.lastDebugLogTime > 5000) {
                    console.log(`[DiffSystem] Time: ${survivalSec.toFixed(1)}s | RateCap: ${rateCap} | Boost: ${Math.floor(Math.max(0, survivalSec - 40) / 10)}`);
                    this.lastDebugLogTime = now;
                }

                // 2. Determine Ramp Booster (40s+)
                // Logic moved to DifficultyManager


                // 3. Rate Limit Check
                const currentSecStamp = Math.floor(now / 1000);
                if (currentSecStamp > this.lastSpawnSec) {
                    this.lastSpawnSec = currentSecStamp;
                    this.spawnCountThisSec = 0;
                }

                // Check if we hit the cap
                if (this.spawnCountThisSec >= rateCap) {
                    return; // Skip this burst
                }

                // Delegate to Difficulty Manager
                const count = this.difficultyManager.handleAudioEvent(
                    type,
                    intensity,
                    survivalTime,
                    this,
                    this.bulletManager,
                    rateCap,
                    this.spawnCountThisSec
                );

                this.spawnCountThisSec += count;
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

            // Add Overlap for Gold Orbs
            this.physics.add.overlap(this.player, this.goldOrbs, (p, orb) => {
                (orb as GoldOrb).collect();
            });
        } catch (e) {
            console.error("MainScene CREATE Failed:", e);
            alert("Game Engine Error: " + e);
        }
    }

    update(time: number, delta: number) {
        // 0. WAITING FOR START CHECK
        if (this.isWaitingForStart) {
            return;
        }

        if (!this.player || !this.player.active) return;

        // Safety check for manual pause
        if (this.isPausedOverride) return;

        // Latch Game Start Time on first active frame (Wall Clock & Engine Time)
        if (this._gameStartTime < 0) {
            this._gameStartTime = Date.now();
            this._gameStartEngineTime = time; // Latch Engine Time (Offset)

            // CRITICAL: Reset explicit pause accumulation because the game is just starting NOW.
            // Any "pause" before this point was pre-game setup (tutorial) and shouldn't be subtracted.
            this._accPausedTime = 0;

            // CORRECTED: Use Phaser's 'time' for game logic variables
            this.lastAudioEventTime = time;
            // Also reset Sniper timer to be relative to NOW
            this.nextSniperTime = time + 2000;

            console.log(`[MainScene] Game Loop Started at: ${this._gameStartTime} (WallClock). PhaserTime: ${time}`);
        }

        this.player.update(time, delta);

        // Sync Heat Visuals
        if (this.heatManager) {
            this.player.setHeatVisuals(this.heatManager.getHeat());
            this.heatManager.update(time, delta);
        }

        // Handle PLASMA Input
        if (Phaser.Input.Keyboard.JustDown(this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.J))) {
            this.triggerPlasma();
        }

        // Handle FLASH Input (K)
        if (Phaser.Input.Keyboard.JustDown(this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.K))) {
            this.triggerFlash();
        }

        // Update PLASMA Visuals
        if (this.isPlasmaActive) {
            const duration = StatsHelper.getPlasmaDuration();
            const progress = (time - this.plasmaStartTime) / duration;
            if (progress >= 1) {
                this.isPlasmaActive = false;
                this.plasmaGraphics.clear();
            } else {
                this.renderPlasmaVisuals(this.plasmaX, this.plasmaY, 1 - progress);
            }
        }

        // Poll MusicManager for analysis (File Playback Mode)
        musicManager.updateAnalysis();

        // Process Independent Sniper Logic
        this.processSniperLogic(time);

        // Survival Score (+10 every 100ms) - Reduced frequency to prevent React Render Lag
        // Use Phaser Time (pausable) instead of Date.now()
        if (!this.isSafetyActive && time - this.lastSurvivalScoreTime > 100) {
            this.heatManager?.addScore(StatsHelper.getSurvivalScoreRate(), 'SURVIVAL');
            this.lastSurvivalScoreTime = time;
        }

        const silenceDuration = time - this.lastAudioEventTime;
        const gameplayDuration = time - this._gameStartEngineTime;

        // SILENCE PUNISHMENT PROTOCOL (Anti-Cheese)
        // If no audio events for 12 seconds, fire chaos.
        // MUST also ensure game has been running for at least 2 seconds (offset logic)
        if (!this.isSafetyActive && gameplayDuration > 2000 && silenceDuration > 12000) {
            // Fire every 100ms (10 times a second)
            if (time - this.lastPunishmentTime > 100) {
                this.lastPunishmentTime = time;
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
            this.heatManager.addHeat(StatsHelper.getGrazeHeatReward());
            this.heatManager.addScore(StatsHelper.getGrazeScoreReward(), 'GRAZE');

            // Rate Limit Visuals (Every 20ms)
            // Use this.time.now for pausable timing
            const now = this.time.now;
            if (now - this.lastGrazeVfxTime > 20) {
                // Core Flash
                this.grazeCore.setPosition(bullet.x, bullet.y);
                this.grazeCore.explode(1);

                // Shower
                this.grazeParticles.setPosition(bullet.x, bullet.y);
                this.grazeParticles.explode(12); // More sparks!

                this.lastGrazeVfxTime = now;
            }

            // Rate Limit Audio (Every 50ms) - Prevents audio thread lock
            if (now - this.lastGrazeSfxTime > 50) {
                musicManager.playGrazeSound();
                this.lastGrazeSfxTime = now;
            }
        }
    }

    private handleHit(player: Player, _bullet: Bullet) {
        if (!this.player.active || this.isFlashActive || this.isInvulnerable) return;

        console.log("Player Hit! Game Over.");

        // Record Death Time (Game Clock)
        this.deathTime = this.time.now;

        // Kill Player
        this.player.setActive(false).setVisible(false);
        this.grazeParticles.setPosition(player.x, player.y);
        this.grazeParticles.explode(50); // Big explosion

        // Stop Audio
        musicManager.stop();

        // Stop all bullets
        // this.bulletManager.clearBullets(); // OLD: Clear
        this.bulletManager.freezeBullets();   // NEW: Freeze

        // Unlock Achievement: Bon Voyage! (First Death)
        useGameSaveStore.getState().unlockAchievement('ACH_FIRST_DEATH');

        // Game Over Text removed - handled by React Overlay
        const survivalTime = this.getSurvivalTime(); // Use the robust survival time calculation
        const score = this.heatManager.getScore();
        const { survival: survivalScore, graze: grazeScore } = this.heatManager.getSplitScores();

        // SAVE SCORE & CHECK NEW RECORD
        const trackId = musicManager.getCurrentTrackId();
        const savedScores = useGameSaveStore.getState().scores;
        const currentHighScore = savedScores[trackId]?.highScore || 0;
        const currentMaxTime = savedScores[trackId]?.maxSurvivalTime || 0;

        const isNewRecord = score > currentHighScore;
        const isNewTimeRecord = survivalTime > currentMaxTime;

        // Persist
        if (score > 0 || survivalTime > 0) {
            useGameSaveStore.getState().saveScore(trackId, score, survivalTime);
            console.log(`[MainScene] Score Saved for ${trackId}: ${score} (New? ${isNewRecord}) | Time: ${survivalTime} (New? ${isNewTimeRecord})`);
        }

        window.dispatchEvent(new CustomEvent('game:over', {
            detail: { survivalTime, score, survivalScore, grazeScore, isNewRecord, isNewTimeRecord }
        }));

        // Defined handlers for cleanup
        const onRestart = () => {
            cleanupListeners();
            this.scene.restart();
            musicManager.restart();
        };

        const onExit = () => {
            cleanupListeners();
            musicManager.stop();
            window.dispatchEvent(new CustomEvent('game:return-menu'));
        };

        const cleanupListeners = () => {
            this.input.keyboard!.off('keydown-R', onRestart);
            this.input.keyboard!.off('keydown-E', onExit);
            window.removeEventListener('game:trigger-restart', onRestart);
            window.removeEventListener('game:trigger-exit', onExit);
        };

        // Attach Listeners
        this.input.keyboard!.once('keydown-R', onRestart);
        this.input.keyboard!.once('keydown-E', onExit);
        window.addEventListener('game:trigger-restart', onRestart);
        window.addEventListener('game:trigger-exit', onExit);
    }

    private processSniperLogic(time: number) {
        if (!this.player.active) return;

        // SAFETY CHECK: No bullets in first 2 seconds
        if (this.isSafetyActive) return;

        if (time < this.nextSniperTime) return;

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

        // WARNING INDICATOR
        const warning = this.add.text(sx, sy, '!', {
            fontFamily: 'Arial',
            fontSize: '48px',
            color: '#ff0000',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // Flicker Effect (1s total duration)
        this.tweens.add({
            targets: warning,
            alpha: 0,
            scale: 1.5,
            duration: 150,
            yoyo: true,
            repeat: 3,
            onComplete: () => {
                warning.destroy();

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

                        // Fire Spindle
                        this.bulletManager.fireBullet(sx, sy, angleToPlayer, 675, 'spindle', 0x00ffff);
                    }
                });
            }
        });
    }



    public getSurvivalTime() {
        if (this.sceneStartTime < 0 || this._gameStartTime < 0) return 0;

        // Use Phaser Clock (Automatically handles pauses)
        const now = (this.deathTime > 0) ? this.deathTime : this.time.now;

        return Math.max(0, now - this._gameStartTime);
    }

    private triggerPlasma() {
        if (!this.player.active) return;

        // 1. Check Unlock
        if (!StatsHelper.isPlasmaUnlocked()) return;

        // 2. Check Cost
        const cost = StatsHelper.getPlasmaHeatCost();
        const currentHeat = this.heatManager.getHeat();
        if (currentHeat < cost) return;

        // 3. EXECUTE
        this.heatManager.addHeat(-cost);

        this.isPlasmaActive = true;
        this.plasmaStartTime = this.time.now;
        this.plasmaX = this.player.x;
        this.plasmaY = this.player.y;

        console.log("PLASMA TRIGGERED! Heat consumed.");

        // Audio
        musicManager.playBurstSound();

        // Clear Bullets - Use Dynamic Radius AND Capture Positions
        const radius = StatsHelper.getPlasmaRadius();
        const clearedBullets = this.bulletManager.clearBulletsInRadius(this.plasmaX, this.plasmaY, radius);

        // CHECK PLASMA TRANSFER SKILL
        if (StatsHelper.isPlasmaTransferUnlocked()) {
            clearedBullets.forEach(pos => {
                const orb = this.goldOrbs.get(pos.x, pos.y) as GoldOrb;
                if (orb) {
                    orb.spawn(pos.x, pos.y, this.player, this.heatManager);
                }
            });

            if (clearedBullets.length > 0) {
                console.log(`[Plasma Transfer] Spawned ${clearedBullets.length} Orbs!`);
            }
        }

        // CHECK PLASMA TRANSFER SKILL
        if (StatsHelper.isPlasmaTransferUnlocked()) {
            clearedBullets.forEach(pos => {
                const orb = this.goldOrbs.get(pos.x, pos.y) as GoldOrb;
                if (orb) {
                    orb.spawn(pos.x, pos.y, this.player, this.heatManager);
                }
            });

            if (clearedBullets.length > 0) {
                console.log(`[Plasma Transfer] Spawned ${clearedBullets.length} Orbs!`);
            }
        }
    }

    private triggerFlash() {
        if (!this.player.active || this.isFlashActive) return;

        // 1. Check Unlock
        if (!StatsHelper.isFlashUnlocked()) return;

        // 2. Check Cost (30% of Max Heat)
        const maxHeat = StatsHelper.getMaxHeat();
        if (maxHeat <= 0) return;

        const cost = maxHeat * 0.3;
        const currentHeat = this.heatManager.getHeat();

        if (currentHeat < cost) {
            // Optional: Fail Sound
            return;
        }

        // 3. DETERMINE DIRECTION (Input Based)
        let dx = 0;
        let dy = 0;

        // Check WASD / Arrow Keys
        const k = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as any;

        if (k.W.isDown || k.UP.isDown) dy = -1;
        if (k.S.isDown || k.DOWN.isDown) dy = 1;
        if (k.A.isDown || k.LEFT.isDown) dx = -1;
        if (k.D.isDown || k.RIGHT.isDown) dx = 1;

        let vec: Phaser.Math.Vector2;

        // Default to Last Facing if no input
        if (dx === 0 && dy === 0) {
            vec = this.player.getLastFacing();
        } else {
            // Normalize Input
            vec = new Phaser.Math.Vector2(dx, dy).normalize();
        }

        const distance = 250;

        // Calculate Target Position (Clamped to Screen)
        const targetX = Phaser.Math.Clamp(this.player.x + vec.x * distance, 20, this.scale.width - 20);
        const targetY = Phaser.Math.Clamp(this.player.y + vec.y * distance, 50, this.scale.height - 50);

        // 4. EXECUTE
        this.heatManager.addHeat(-cost);
        this.isFlashActive = true;

        // DISABLE COLLISION (Physics Body)
        if (this.player.body) (this.player.body as Phaser.Physics.Arcade.Body).enable = false;
        if (this.player.grazeSensor && this.player.grazeSensor.body) (this.player.grazeSensor.body as Phaser.Physics.Arcade.Body).enable = false;

        // 5. ANIMATION SEQUENCE
        // Phase 1: Shrink (Charge)
        this.tweens.add({
            targets: this.player,
            scaleX: 0.1,
            scaleY: 0.1,
            duration: 50,
            onComplete: () => {
                // Phase 2: Instant Warp Visuals
                musicManager.playFlashSound();

                // Draw Warp Line (Beam)
                this.flashGraphics.clear();

                // Outer Glow (Wider, Faint)
                this.flashGraphics.lineStyle(16, 0x00FFFF, 0.3);
                this.flashGraphics.lineBetween(this.player.x, this.player.y, targetX, targetY);

                // Core Beam (Cyan)
                this.flashGraphics.lineStyle(6, 0x00FFFF, 0.8);
                this.flashGraphics.lineBetween(this.player.x, this.player.y, targetX, targetY);

                // Inner Core (White)
                this.flashGraphics.lineStyle(2, 0xFFFFFF, 1);
                this.flashGraphics.lineBetween(this.player.x, this.player.y, targetX, targetY);

                // Teleport Player Logic
                this.player.setPosition(targetX, targetY);

                // Phase 3: Fade Out & Expand + Invulnerability
                // User Request: 0.5s Invulnerability instead of clearing bullets
                this.isInvulnerable = true;

                // Flashing Effect
                const flashTween = this.tweens.add({
                    targets: this.player,
                    alpha: 0.2,
                    duration: 50,
                    yoyo: true,
                    repeat: 9 // 50ms * 2 * 10 = 1000ms? No, 0.5s = 500ms. 50ms * 2 * 5 = 500ms.
                });

                this.time.delayedCall(500, () => {
                    this.isInvulnerable = false;
                    this.player.alpha = 1;
                    if (flashTween) flashTween.stop();
                });

                // Expand Player (Pop effect)
                this.tweens.add({
                    targets: this.player,
                    scaleX: 1,
                    scaleY: 1,
                    duration: 150,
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

    private renderPlasmaVisuals(x: number, y: number, alpha: number) {
        const g = this.plasmaGraphics;
        g.clear();

        const radius = StatsHelper.getPlasmaRadius();

        // Outer Ring (Dark Blue-Purple) - Reverted Color
        g.lineStyle(3, 0x4B0082, alpha);
        g.strokeCircle(x, y, radius);

        // Glowy Inner Fill (Blue) - Reverted Color
        g.fillStyle(0x0000FF, alpha * 0.1);
        g.fillCircle(x, y, radius);

        // Lightning Bolts (Purple) - Reverted Color
        // Fewer lines (3-5), Thick (2px)
        g.lineStyle(2, 0xA020F0, alpha); // Purple Lightning

        const count = Phaser.Math.Between(3, 5);
        for (let i = 0; i < count; i++) {
            const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
            // End point on ring
            const edgeX = x + Math.cos(angle) * radius;
            const edgeY = y + Math.sin(angle) * radius;

            // Jagged
            const midX = (x + edgeX) / 2 + Phaser.Math.Between(-15, 15);
            const midY = (y + edgeY) / 2 + Phaser.Math.Between(-15, 15);

            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(midX, midY);
            g.lineTo(edgeX, edgeY);
            g.strokePath();
        }
    }
    private triggerFreeze() {
        const isUnlocked = StatsHelper.isFreezeUnlocked();
        const heatRatio = this.heatManager.getHeatRatio();

        // 1. Check Unlock & Cooldown
        if (!isUnlocked) return;

        const now = this.time.now;
        const cooldownRemaining = now - this.lastFreezeTime;
        if (cooldownRemaining < this.FREEZE_COOLDOWN) {
            console.log(`[FREEZE] Failed: Cooldown (${((this.FREEZE_COOLDOWN - cooldownRemaining) / 1000).toFixed(1)}s)`);
            return;
        }

        if (heatRatio < 0.75) {
            console.log("[FREEZE] Failed: Insufficient Heat");
            return;
        }

        if (this.isFreezeActive) return;

        console.log("[FREEZE] ACTIVATED!");
        this.isFreezeActive = true;
        // this.lastFreezeTime = now; // MOVED TO endFreeze (User Request)

        // Visuals
        this.freezeOverlay.clear();

        // 1. Pale Tint (Base)
        this.freezeOverlay.fillStyle(0x33CCFF, 0.15); // Sky Blue
        this.freezeOverlay.fillRect(0, 0, this.scale.width, this.scale.height);

        this.tweens.add({
            targets: this.freezeOverlay,
            alpha: { from: 0, to: 1 },
            duration: 800,
            ease: 'Power2'
        });

        // Audio
        musicManager.playFreezeStart();

        // Slow Bullets
        this.bulletManager.setGlobalSpeedMultiplier(this.FREEZE_SLOW_FACTOR);

        // Timer
        this.time.delayedCall(3000, () => {
            this.endFreeze();
        });
    }

    private endFreeze() {
        if (!this.isFreezeActive) return;
        this.isFreezeActive = false;
        this.lastFreezeTime = this.time.now; // Start Cooldown NOW

        console.log("[FREEZE] ENDED");

        // CRITICAL FIX: Do not play shatter sound if dead (Game Over)
        if (this.player.active) {
            musicManager.playFreezeShatter();
        }

        this.bulletManager.setGlobalSpeedMultiplier(1.0);

        this.tweens.add({
            targets: this.freezeOverlay,
            alpha: 0,
            duration: 300,
            onComplete: () => {
                this.freezeOverlay.clear();
            }
        });
    }

    public changeGear(delta: number) {
        this.setGear(this.currentGear + delta);
    }

    public setGear(targetGear: number) {
        const oldGear = this.currentGear;
        const min = StatsHelper.getMinGear();
        const max = StatsHelper.getMaxGear();

        // Check if System is Unlocked? If not, force 3? 
        // Logic handled by getMin/Max (returns 3 if locked).

        this.currentGear = Phaser.Math.Clamp(targetGear, min, max);

        if (this.currentGear !== oldGear) {
            console.log(`GEAR Shifted: ${this.currentGear}`);
            if (this.player) {
                this.player.setSpeedMultiplier(this.GEAR_SPEED_MULTIPLIERS[this.currentGear - 1]);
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
    private showFloatingText(x: number, y: number, text: string) {
        const txt = this.add.text(x, y, text, {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#00ffff',
            stroke: '#000000',
            strokeThickness: 2,
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.tweens.add({
            targets: txt,
            y: y - 50,
            alpha: 0,
            scale: 1.5,
            duration: 800,
            ease: 'Power2',
            onComplete: () => txt.destroy()
        });
    }

    public startGame() {
        if (!this.isWaitingForStart) return;

        console.log("GAME START TRIGGERED!");
        this.isWaitingForStart = false;

        // Resume Physics & Time
        this.physics.world.resume();
        this.time.paused = false;

        // Start Time
        this._gameStartTime = this.time.now;

        // Resume Music
        musicManager.resume();
    }
}

