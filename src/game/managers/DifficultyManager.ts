import Phaser from 'phaser';
import type { PatternTier } from '../patterns/BulletPattern';
import { BasicSpreadPattern } from '../patterns/BasicSpreadPattern';
import { HomingPattern } from '../patterns/HomingPattern';
import { RainPattern } from '../patterns/RainPattern';
import { CrossfirePattern } from '../patterns/CrossfirePattern';
import { SweepPattern } from '../patterns/SweepPattern';
import { SpiralPattern } from '../patterns/SpiralPattern';
import { MandalaPattern } from '../patterns/MandalaPattern';
import { WavePattern } from '../patterns/WavePattern';
import { RingPattern } from '../patterns/RingPattern';
import { BouncePattern } from '../patterns/BouncePattern';
import { FallbackPattern } from '../patterns/FallbackPattern';
import { LaserPattern } from '../patterns/LaserPattern'; // Added
import BulletManager from '../managers/BulletManager';
import LaserManager from '../managers/LaserManager'; // Added
import type { LevelConfig } from '../managers/LevelConfigStore';

export class DifficultyManager {
    // Registers
    private basicSpread = new BasicSpreadPattern();
    private homing = new HomingPattern();
    private rain = new RainPattern(false);
    private chaoticRain = new RainPattern(true);
    private crossfire = new CrossfirePattern('LASER_WAVE');
    private chaosCross = new CrossfirePattern('CROSS_CHAOS');

    private spiral = new SpiralPattern();
    private mandala = new MandalaPattern();
    private wave = new WavePattern();
    private ring = new RingPattern();
    private bounce = new BouncePattern();
    private fallback = new FallbackPattern();

    private sweep = new SweepPattern('SINGLE');
    private crossSweep = new SweepPattern('CROSS');

    private lockOnLaser = new LaserPattern('LOCK_ON'); // Added
    private multiLaser = new LaserPattern('MULTI'); // Added

    constructor() { }

    public handleAudioEvent(
        type: string,
        intensity: number,
        survivalTime: number, // ms
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        laserManager: LaserManager, // Added
        levelConfig?: LevelConfig
    ): number { // Returns spawned count this frame

        if (!levelConfig) return 0;

        const survivalSec = survivalTime / 1000;
        const schedule = levelConfig.patternSchedule;

        // Helper: Check if pattern is enabled (startTime <= currentSec)
        const isEnabled = (pid: string) => {
            const start = schedule[pid];
            return start !== undefined && start >= 0 && survivalSec >= start;
        };

        let spawnedCount = 0;

        // Intensity Multiplier (could be added to LevelConfig later, defaulting 1.0)
        const effectiveIntensity = intensity;

        try {
            switch (type) {
                case 'KICK':
                    // Ring (Burst) - High Priority / Rare
                    if (isEnabled('RING') && Math.random() < 0.2) {
                        this.ring.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 24;
                    }
                    // Advanced Homing
                    else if (isEnabled('HOMING') && Math.random() < 0.3) {
                        this.homing.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 4;
                    }
                    // Basic Spread
                    else if (isEnabled('BASIC')) {
                        this.basicSpread.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 8;
                    }
                    break;

                case 'HAT':
                    // Multi Laser (High Thread)
                    if (isEnabled('MULTI_LASER') && Math.random() < 0.3) {
                        this.multiLaser.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime, laserManager);
                        spawnedCount = 5;
                    }
                    // Bounce (Fast/Dangerous)
                    else if (isEnabled('BOUNCE') && Math.random() < 0.25) {
                        this.bounce.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 5;
                    }
                    // Chaotic Rain
                    else if (isEnabled('CHAOTIC_RAIN') && Math.random() < 0.3) {
                        this.chaoticRain.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 20;
                    }
                    // Standard Rain
                    else if (isEnabled('RAIN')) {
                        this.rain.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 4;
                    }
                    break;

                case 'PAD':
                    // Lock-On Laser (Direct Threat)
                    if (isEnabled('LOCK_ON_LASER') && Math.random() < 0.3) {
                        this.lockOnLaser.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime, laserManager);
                        spawnedCount = 1;
                    }
                    // Sweep Patterns (High Priority due to duration)
                    else if (isEnabled('CROSS_SWEEP') && Math.random() < 0.25) {
                        this.crossSweep.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 180; // 90 * 2
                    }
                    else if (isEnabled('SWEEP') && Math.random() < 0.3) {
                        this.sweep.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 90;
                    }
                    // User: "Crossfire" is Advanced (Chaos)
                    else if (isEnabled('CROSSFIRE') && Math.random() < 0.3) {
                        this.chaosCross.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 20;
                    }
                    // User: "Laser" is Basic (Standard Crossfire)
                    else if (isEnabled('LASER')) {
                        this.crossfire.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 5;
                    }
                    break;

                case 'VOCAL':
                    // Wave (Melodic - Snake)
                    if (isEnabled('WAVE') && Math.random() < 0.3) {
                        this.wave.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 15;
                    }
                    // Mandala (Jumping Burst - Default Bloom)
                    else if (isEnabled('MANDALA') && Math.random() < 0.6) {
                        this.mandala.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 12;
                    }
                    // Spiral (Rotating Stream - Intense)
                    else if (isEnabled('SPIRAL')) {
                        this.spiral.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 20; // Stream
                    }
                    break;

                case 'FALLBACK':
                    // Silence fallback
                    this.fallback.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                    spawnedCount = 10;
                    break;
            }
        } catch (e) {
            console.error("DifficultyManager Error:", e);
        }

        return spawnedCount;
    }
}
