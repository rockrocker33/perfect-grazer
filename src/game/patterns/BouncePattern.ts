import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';

export class BouncePattern implements BulletPattern {
    id = 'BOUNCE_PATTERN';
    tier: PatternTier = 'SPECIAL';

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void {
        const { width, height } = scene.scale;

        // Count: Lower count but dangerous because they stay
        const count = 4 + Math.floor(intensity * 2);

        // Color: Orange / Red
        const tint = 0xFF4500;

        for (let i = 0; i < count; i++) {
            // Random Edge spawn
            const edge = Phaser.Math.Between(0, 2); // Top, Left, Right
            let x = 0, y = 0;
            let aimAngle = 0;

            switch (edge) {
                case 0: // Top
                    x = Phaser.Math.Between(50, width - 50);
                    y = -10;
                    aimAngle = Phaser.Math.Between(45, 135); // Downwards
                    break;
                case 1: // Left
                    x = -10;
                    y = Phaser.Math.Between(50, height / 2);
                    aimAngle = Phaser.Math.Between(-45, 45); // Rightwards
                    break;
                case 2: // Right
                    x = width + 10;
                    y = Phaser.Math.Between(50, height / 2);
                    aimAngle = Phaser.Math.Between(135, 225); // Leftwards
                    break;
            }

            // High Speed
            const speed = 250 + (intensity * 50);

            // Bounces: 1 to 3
            const bounces = Phaser.Math.Between(2, 4); // Increased slightly

            manager.fireBullet(x, y, aimAngle, speed, 'bullet', tint, 'BOUNCE', null, {
                scale: 0.9,
                bounceCount: bounces,
                hitbox: { type: 'circle', radius: 6 }
            });
        }
    }
}
