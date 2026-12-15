import Phaser from 'phaser';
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
import { LaserPattern } from '../patterns/LaserPattern';
import { LotusPattern } from '../patterns/LotusPattern';
import { DnaPattern } from '../patterns/DnaPattern';
import { PrismPattern } from '../patterns/PrismPattern';
import { GalaxyPattern } from '../patterns/GalaxyPattern';
import {
    GeometricChoreographyPattern,
    type ChoreographyEvent,
} from '../patterns/GeometricChoreographyPattern';
import BulletManager from '../managers/BulletManager';
import LaserManager from '../managers/LaserManager';
import type { LevelConfig } from '../managers/LevelConfigStore';

export class DifficultyManager {
    // Registered Bullet Patterns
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

    private lockOnLaser = new LaserPattern('LOCK_ON');
    private multiLaser = new LaserPattern('MULTI');

    // Previously unconnected artistic / epic patterns — now wired!
    private lotus = new LotusPattern();
    private dna = new DnaPattern();
    private prism = new PrismPattern();
    private galaxy = new GalaxyPattern();

    // Fixed-Timestamp Geometric Choreography Engine
    private choreography = new GeometricChoreographyPattern();

    constructor() { }

    public triggerChoreographyEvent(
        event: ChoreographyEvent,
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        laserManager: LaserManager,
        bpm: number
    ): number {
        try {
            return this.choreography.spawn(
                event.pattern,
                scene,
                bulletManager,
                laserManager,
                bpm,
                event.params
            );
        } catch (e) {
            console.error('DifficultyManager Choreography Error:', e);
            return 0;
        }
    }

    public handleAudioEvent(
        type: string,
        intensity: number,
        survivalTime: number, // ms
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        laserManager: LaserManager,
        levelConfig?: LevelConfig
    ): number { // Returns spawned count this frame

        if (!levelConfig) return 0;

        const survivalSec = survivalTime / 1000;
        const schedule = levelConfig.patternSchedule;

        // Helper: Check if pattern is enabled (startTime <= currentSec <= endTime)
        const isEnabled = (pid: string) => {
            const sched = schedule[pid];
            if (sched === undefined) return false;

            let start = -1;
            let end: number | undefined;

            if (typeof sched === 'number') {
                start = sched;
            } else if (typeof sched === 'object' && sched !== null) {
                start = sched.start;
                end = sched.end;
            }

            if (start < 0 || survivalSec < start) return false;
            if (end !== undefined && end >= 0 && survivalSec > end) return false;

            return true;
        };

        let spawnedCount = 0;
        const effectiveIntensity = intensity;

        try {
            switch (type) {
                case 'KICK':
                    // Galaxy (Epic Vortex) - Rare high-impact kick
                    if (isEnabled('GALAXY') && Math.random() < 0.14) {
                        this.galaxy.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 45;
                    }
                    // Prism (Rainbow Core Shatter)
                    else if (isEnabled('PRISM') && Math.random() < 0.22) {
                        this.prism.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 26;
                    }
                    // Ring (Burst)
                    else if (isEnabled('RING') && Math.random() < 0.22) {
                        this.ring.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 24;
                    }
                    // Advanced Homing
                    else if (isEnabled('HOMING') && Math.random() < 0.28) {
                        this.homing.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 4;
                    }
                    // Basic Spread
                    else if (isEnabled('BASIC')) {
                        this.basicSpread.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 8;
                    }
                    // Early-stage fallback if only RAIN is active
                    else if (isEnabled('RAIN')) {
                        this.rain.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 4;
                    }
                    break;

                case 'HAT':
                    // Multi Laser (High Threat)
                    if (isEnabled('MULTI_LASER') && Math.random() < 0.22) {
                        this.multiLaser.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime, laserManager);
                        spawnedCount = 5;
                    }
                    // DNA Double Helix Stream
                    else if (isEnabled('DNA') && Math.random() < 0.18) {
                        this.dna.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 24;
                    }
                    // Bounce (Fast/Dangerous)
                    else if (isEnabled('BOUNCE') && Math.random() < 0.24) {
                        this.bounce.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 5;
                    }
                    // Chaotic Rain
                    else if (isEnabled('CHAOTIC_RAIN') && Math.random() < 0.28) {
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
                    if (isEnabled('LOCK_ON_LASER') && Math.random() < 0.26) {
                        this.lockOnLaser.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime, laserManager);
                        spawnedCount = 1;
                    }
                    // Sweep Patterns (High Priority due to duration)
                    else if (isEnabled('CROSS_SWEEP') && Math.random() < 0.18) {
                        this.crossSweep.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 90;
                    }
                    else if (isEnabled('SWEEP') && Math.random() < 0.22) {
                        this.sweep.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 60;
                    }
                    // Crossfire (Chaos)
                    else if (isEnabled('CROSSFIRE') && Math.random() < 0.28) {
                        this.chaosCross.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 20;
                    }
                    // Laser Wave (Standard Crossfire)
                    else if (isEnabled('LASER')) {
                        this.crossfire.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 5;
                    }
                    // Early-stage fallback: keep ambient/pad intros lively on the beat
                    else if (isEnabled('RAIN')) {
                        this.rain.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 4;
                    }
                    break;

                case 'VOCAL':
                    // Lotus (Artistic Floral Petal Burst)
                    if (isEnabled('LOTUS') && Math.random() < 0.24) {
                        this.lotus.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 24;
                    }
                    // Wave (Melodic - Snake)
                    else if (isEnabled('WAVE') && Math.random() < 0.3) {
                        this.wave.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 15;
                    }
                    // Mandala (Jumping Burst - Default Bloom)
                    else if (isEnabled('MANDALA') && Math.random() < 0.55) {
                        this.mandala.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 12;
                    }
                    // Spiral (Rotating Stream - Intense)
                    else if (isEnabled('SPIRAL')) {
                        this.spiral.spawn(scene, bulletManager, effectiveIntensity, 1, survivalTime);
                        spawnedCount = 20;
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
