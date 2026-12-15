import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';

export class BasicSpreadPattern implements BulletPattern {
    id = 'BASIC_SPREAD';
    tier: PatternTier = 'BASIC';

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, _difficulty: number, _time: number): void {
        const { width, height } = scene.scale;

        // STANDARD RANDOM BURST (8 Bullets, Random Edge, Slower)
        let count = 8;
        // Note: Cap logic handled by Manager loosely, or we can implement budget here if passed
        // For modularity, we assume the manager decides IF to call this, and we just execute.

        const speed = 150 + (intensity * 80);

        for (let i = 0; i < count; i++) {
            // Random Edge (0:Top, 1:Left, 2:Right) - Avoid Bottom
            const edge = Phaser.Math.Between(0, 2);
            let x = 0, y = 0;

            switch (edge) {
                case 0: // Top
                    x = Phaser.Math.Between(0, width);
                    y = -20;
                    break;
                case 1: // Left
                    x = -20;
                    y = Phaser.Math.Between(0, height * 0.7);
                    break;
                case 2: // Right
                    x = width + 20;
                    y = Phaser.Math.Between(0, height * 0.7);
                    break;
            }

            const angleToCenter = Phaser.Math.RadToDeg(Phaser.Math.Angle.Between(x, y, width / 2, height / 2));
            const angle = angleToCenter + Phaser.Math.Between(-60, 60);

            // Bright Yellow (0xFFF033) for crisp visibility on dark background, 4px Radius (Scale 0.5)
            manager.fireBullet(x, y, angle, speed, 'bullet', 0xFFF033, 'NORMAL', null, {
                scale: 0.5,
                hitbox: { type: 'circle', radius: 4 }
            });
        }
    }
}
