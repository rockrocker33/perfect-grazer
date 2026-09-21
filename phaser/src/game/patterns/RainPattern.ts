import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';

export class RainPattern implements BulletPattern {
    id = 'RAIN';
    tier: PatternTier = 'BASIC'; // Default tier, chaotic can be conditional usage or separate ID

    private isChaotic: boolean;

    constructor(isChaotic: boolean = false) {
        this.isChaotic = isChaotic;
        this.id = isChaotic ? 'CHAOTIC_RAIN' : 'RAIN';
        this.tier = isChaotic ? 'ADVANCED' : 'BASIC';
    }

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void {
        const { width, height } = scene.scale;

        if (this.isChaotic) {
            // 30% Chance Chaotic Rain if > 50s (Logic checks moved to Manager/Selector, here we just execute)
            // Fire a burst of chaos
            // Reusing the logic: fireRainPattern(20 + rampBoost)
            // We need to implement the actual loop here
            const count = 20 + Math.floor(intensity * 10);
            for (let i = 0; i < count; i++) {
                const x = Phaser.Math.Between(0, width);
                const speed = Phaser.Math.Between(300, 600);
                const angle = 90 + Phaser.Math.Between(-20, 20); // More angled
                manager.fireBullet(x, -20, angle, speed, 'bullet', 0x00FF00); // Green Chaos
            }
        } else {
            // Regular Rain Drop
            let count = (Math.random() > 0.8 ? 4 : 1) + Math.ceil(intensity * 2);
            // Cap budget check skipped/handled by manager check or accepted overhead

            for (let i = 0; i < count; i++) {
                const x = Phaser.Math.Between(0, width);
                const speed = Phaser.Math.Between(300, 500);
                const angle = 90 + Phaser.Math.Between(-5, 5);
                manager.fireBullet(x, -20, angle, speed); // Default Blue/Cyan
            }
        }
    }
}
