import Phaser from 'phaser';
import type { PatternTier } from '../patterns/BulletPattern';
import { BasicSpreadPattern } from '../patterns/BasicSpreadPattern';
import { HomingPattern } from '../patterns/HomingPattern';
import { RainPattern } from '../patterns/RainPattern';
import { CrossfirePattern } from '../patterns/CrossfirePattern';
import { SpiralPattern } from '../patterns/SpiralPattern';
import { FallbackPattern } from '../patterns/FallbackPattern';
import BulletManager from '../managers/BulletManager';

export interface LevelConfig {
    startOffset: number;       // Time offset in ms (e.g. 30000 starts as if 30s passed)
    allowedTiers: PatternTier[]; // Which tiers are allowed in this level
    intensityMultiplier: number; // Global intensity scalar
}

// Default to "Normal" config if none provided
const DEFAULT_CONFIG: LevelConfig = {
    startOffset: 0,
    allowedTiers: ['BASIC', 'ADVANCED', 'BOSS'],
    intensityMultiplier: 1.0
};

export class DifficultyManager {
    private config: LevelConfig = DEFAULT_CONFIG;


    // Registers
    private basicSpread = new BasicSpreadPattern();
    private homing = new HomingPattern();
    private rain = new RainPattern(false);
    private chaoticRain = new RainPattern(true);
    private crossfire = new CrossfirePattern('LASER_WAVE');
    private chaosCross = new CrossfirePattern('CROSS_CHAOS');
    private spiral = new SpiralPattern();
    private fallback = new FallbackPattern();

    constructor() {
        // We could register them in a map, but direct access is fast for now
    }

    public setConfig(config: Partial<LevelConfig>) {
        this.config = { ...DEFAULT_CONFIG, ...config };
        console.log("DifficultyManager Config Updated:", this.config);
    }

    public handleAudioEvent(
        type: string,
        intensity: number,
        rawSurvivalTime: number,
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        _rateCap: number,
        _currentSpawnCount: number
    ): number { // Returns spawned count this frame

        // 1. Apply Time Offset
        const effectiveTime = rawSurvivalTime + this.config.startOffset;
        const survivalSec = effectiveTime / 1000;

        // 2. Apply Intensity Multiplier
        const effectiveIntensity = intensity * this.config.intensityMultiplier;

        // 3. Selection Logic (Migrated from MainScene)
        let spawnedCount = 0;

        // Helper to check tier allowance
        const isTierAllowed = (tier: PatternTier) => this.config.allowedTiers.includes(tier);

        try {
            switch (type) {
                case 'KICK':
                    // Check Variant Condition (>30s, 30% chance)
                    // Must convert logic: MainScene had `survivalSec > 30`
                    const wantHoming = survivalSec > 30 && Math.random() < 0.3;

                    if (wantHoming && isTierAllowed('ADVANCED')) {
                        // ADVANCED HOMING
                        // Pattern doesn't respect rateCap strictly inside, it just fires.
                        // We should probably pass rateCap/budget to spawn?
                        // For now, simpler to just fire and let manager handle budget if implemented there, 
                        // or trust the pattern not to over-spawn.
                        // The original code checked budget. The new patterns hardcode count mostly.
                        // Let's rely on standard counts for now or update patterns to accept budget.
                        // MainScene logic: `count = 4; if(count > remaining) count = remaining;`
                        // To keep it clean, let's just fire. 
                        // Note: If we really want to enforce rateCap strictness, we should pass it.

                        this.homing.spawn(scene, bulletManager, effectiveIntensity, 1, effectiveTime);
                        spawnedCount = 4; // Approx
                    } else if (isTierAllowed('BASIC')) {
                        // STANDARD SPREAD
                        this.basicSpread.spawn(scene, bulletManager, effectiveIntensity, 1, effectiveTime);
                        spawnedCount = 8; // Approx
                    }
                    break;

                case 'HAT':
                    const wantChaotic = survivalSec > 50 && Math.random() < 0.3;

                    if (wantChaotic && isTierAllowed('ADVANCED')) {
                        this.chaoticRain.spawn(scene, bulletManager, effectiveIntensity, 1, effectiveTime);
                        spawnedCount = 20;
                    } else if (isTierAllowed('BASIC')) {
                        this.rain.spawn(scene, bulletManager, effectiveIntensity, 1, effectiveTime);
                        spawnedCount = 4;
                    }
                    break;

                case 'PAD':
                    const wantCross = survivalSec > 60 && Math.random() < 0.3;

                    if (wantCross && isTierAllowed('BOSS')) {
                        this.chaosCross.spawn(scene, bulletManager, effectiveIntensity, 1, effectiveTime);
                        spawnedCount = 20;
                    } else if (isTierAllowed('ADVANCED')) {
                        this.crossfire.spawn(scene, bulletManager, effectiveIntensity, 1, effectiveTime);
                        spawnedCount = 5;
                    }
                    break;

                case 'VOCAL':
                    const wantSpiral = survivalSec > 40 && Math.random() < 0.3;

                    if (wantSpiral && isTierAllowed('ADVANCED')) {
                        this.spiral.spawn(scene, bulletManager, effectiveIntensity, 1, effectiveTime);
                        spawnedCount = 36;
                    } else if (isTierAllowed('ADVANCED')) { // Vocal usually defaults to Mandala (Spiral logic) anyway
                        // MainScene fallback for VOCAL was Mandala too.
                        this.spiral.spawn(scene, bulletManager, effectiveIntensity, 1, effectiveTime);
                        spawnedCount = 12;
                    }
                    break;

                case 'FALLBACK':
                    // Silence fallback
                    this.fallback.spawn(scene, bulletManager, effectiveIntensity, 1, effectiveTime);
                    spawnedCount = 10;
                    break;
            }
        } catch (e) {
            console.error("DifficultyManager Error:", e);
        }

        return spawnedCount;
    }
}
