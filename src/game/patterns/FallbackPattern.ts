import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';
import { SpiralPattern } from './SpiralPattern';
import { RainPattern } from './RainPattern';
import { CrossfirePattern } from './CrossfirePattern';

export class FallbackPattern implements BulletPattern {
    id = 'FALLBACK';
    tier: PatternTier = 'BASIC';

    // Sub-patterns
    private spiral = new SpiralPattern();
    private rain = new RainPattern(true); // Chaotic
    private cross = new CrossfirePattern('CROSS_CHAOS');

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void {
        // SILENCE FALLBACK: Randomize Pattern to avoid monotony
        const variant = Phaser.Math.RND.pick(['SPIRAL', 'RAIN', 'CROSS']);

        switch (variant) {
            case 'SPIRAL':
                this.spiral.spawn(scene, manager, intensity, difficulty, time);
                break;
            case 'RAIN':
                this.rain.spawn(scene, manager, intensity, difficulty, time);
                break;
            case 'CROSS':
                this.cross.spawn(scene, manager, intensity, difficulty, time);
                break;
        }
    }
}
