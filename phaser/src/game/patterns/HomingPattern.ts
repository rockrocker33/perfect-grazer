import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';

import type { BulletPattern, PatternTier } from './BulletPattern';

export class HomingPattern implements BulletPattern {
    id = 'HOMING_MISSILE';
    tier: PatternTier = 'ADVANCED';

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, _difficulty: number, _time: number): void {
        const { width, height } = scene.scale;
        const player = (scene as any).getPlayer(); // Safer access
        if (!player || !player.active) return;

        // ADVANCED HOMING (Arrow, 4 Corners, Fast, Max 4)
        const count = 4;
        // Faster than normal (150 -> 300)
        const speed = 300 + (intensity * 100);

        const corners = [
            { x: 0, y: 0 },
            { x: width, y: 0 },
            { x: 0, y: height },
            { x: width, y: height }
        ];

        Phaser.Utils.Array.Shuffle(corners);

        for (let i = 0; i < count; i++) {
            const spawn = corners[i % 4];
            const angle = Phaser.Math.RadToDeg(Phaser.Math.Angle.Between(spawn.x, spawn.y, player.x, player.y));

            manager.fireBullet(
                spawn.x, spawn.y,
                angle, speed,
                'missile', 0xC0C0C0, // Arrow (Missile), Silver
                'HOMING', player,
                { turnRate: 0.015, homingDuration: 4000 }
            );
        }
    }
}
