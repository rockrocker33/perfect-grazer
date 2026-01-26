import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';
import { musicManager } from '../audio/MusicManager';

export class MandalaPattern implements BulletPattern {
    id = 'MANDALA';
    tier: PatternTier = 'ADVANCED';

    private lastBurstPos: Phaser.Math.Vector2 | null = null;

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void {
        const { width, height } = scene.scale;

        if (!this.lastBurstPos) {
            this.lastBurstPos = new Phaser.Math.Vector2(width / 2, 100);
        }

        // REDUCED TO RANDOM SHORT JUMP + SINGLE RING

        // Random Angle, Short Distance (50-150px)
        const jumpAngle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const jumpDistance = Phaser.Math.Between(50, 150);

        let newX = this.lastBurstPos.x + Math.cos(jumpAngle) * jumpDistance;
        let newY = this.lastBurstPos.y + Math.sin(jumpAngle) * jumpDistance;

        newX = Phaser.Math.Clamp(newX, 50, width - 50);
        newY = Phaser.Math.Clamp(newY, 50, height / 2);

        this.lastBurstPos.set(newX, newY);

        // Base count 12, scaling with intensity
        let count = 12 + Math.floor(intensity * 4);

        const speed = 150 * intensity;

        // Fire Single Ring
        const offset = Phaser.Math.Between(0, 360);
        for (let i = 0; i < count; i++) {
            const angle = offset + (360 / count) * i;
            manager.fireBullet(newX, newY, angle, speed, 'bullet', 0x00FFFF);
        }
    }
}
