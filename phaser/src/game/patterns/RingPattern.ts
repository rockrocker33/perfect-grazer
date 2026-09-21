import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';

export class RingPattern implements BulletPattern {
    id = 'RING_PATTERN';
    tier: PatternTier = 'SPECIAL';

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void {
        const { width, height } = scene.scale;

        // Position: 70% chance center, 30% random
        let cx = width / 2;
        let cy = height / 3;

        if (Math.random() < 0.3) {
            cx = Phaser.Math.Between(100, width - 100);
            cy = Phaser.Math.Between(50, height / 2);
        }

        // Count: Very dense ring
        const count = 24 + Math.floor(intensity * 12);

        // Color: Pink / Magenta
        const tint = 0xFF00FF;

        // 2 Layers (Fast and Slow)
        const speeds = [180 + intensity * 60, 120 + intensity * 40];

        speeds.forEach((spd, idx) => {
            // Offset angle for second ring to cover gaps
            const angleOffset = (idx * (360 / count)) / 2;

            for (let i = 0; i < count; i++) {
                const angle = angleOffset + (i * (360 / count));

                manager.fireBullet(cx, cy, angle, spd, 'bullet', tint, 'NORMAL', null, {
                    scale: 0.7,
                    hitbox: { type: 'circle', radius: 5 }
                });
            }
        });
    }
}
