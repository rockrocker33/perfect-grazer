import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';

import type { BulletPattern, PatternTier } from './BulletPattern';

export class CrossfirePattern implements BulletPattern {
    id = 'CROSSFIRE';
    tier: PatternTier = 'ADVANCED'; // Lasers are generally harder

    private variant: 'LASER_WAVE' | 'CROSS_CHAOS';

    constructor(variant: 'LASER_WAVE' | 'CROSS_CHAOS' = 'LASER_WAVE') {
        this.variant = variant;
        this.id = variant;
        this.tier = variant === 'CROSS_CHAOS' ? 'BOSS' : 'ADVANCED';
    }

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, _difficulty: number, _time: number): void {
        const { width, height } = scene.scale;
        const player = (scene as any).getPlayer();

        if (this.variant === 'CROSS_CHAOS') {
            // Chaos Cross Pattern
            const count = 20 + Math.floor(intensity * 10);
            for (let i = 0; i < count; i++) {
                const side = Phaser.Math.Between(0, 3);
                let x = 0, y = 0, angle = 0;
                // logic for random edge firing towards center...
                // (Simplifying for brevity based on existing 'fireCrossPattern')
                // 0:Top, 1:Right, 2:Bottom, 3:Left
                switch (side) {
                    case 0: x = Phaser.Math.Between(0, width); y = -10; break;
                    case 1: x = width + 10; y = Phaser.Math.Between(0, height); break;
                    case 2: x = Phaser.Math.Between(0, width); y = height + 10; break;
                    case 3: x = -10; y = Phaser.Math.Between(0, height); break;
                }
                const angleToPlayer = Phaser.Math.RadToDeg(Phaser.Math.Angle.Between(x, y, player.x, player.y));
                angle = angleToPlayer + Phaser.Math.Between(-30, 30);
                const speed = Phaser.Math.Between(200, 450);
                manager.fireBullet(x, y, angle, speed, 'bullet', 0xFF00FF); // Magenta
            }
        } else {
            // CURVING LASERS
            let count = 5;

            const side = Phaser.Math.Between(0, 1);
            const spawnY = Phaser.Math.Between(100, height - 100);
            const spawnX = side === 0 ? -10 : width + 10;
            const baseAngle = side === 0 ? 0 : 180;

            for (let i = 0; i < count; i++) {
                const speed = 250 + (intensity * 50);
                scene.time.delayedCall(i * 50, () => {
                    if (!player.active) return;
                    manager.fireBullet(spawnX, spawnY, baseAngle, speed, 'laser', 0xffff00, 'WAVE', null, { bodySize: { width: 28, height: 4 } });
                });
            }
        }
    }
}
