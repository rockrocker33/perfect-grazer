import Phaser from 'phaser';
import type { BulletPattern } from './BulletPattern';
import BulletManager from '../managers/BulletManager';
import LaserManager from '../managers/LaserManager';

export class LaserPattern implements BulletPattern {
    id = "LASER_PATTERN";
    tier: 'BASIC' | 'ADVANCED' | 'BOSS' = 'ADVANCED'; // Updated to lowercase to match existing

    // We can handle both types here based on difficulty or time
    private mode: 'LOCK_ON' | 'MULTI';

    constructor(mode: 'LOCK_ON' | 'MULTI') {
        this.mode = mode;
        this.id = mode === 'LOCK_ON' ? 'LOCK_ON_LASER_PATTERN' : 'MULTI_LASER_PATTERN';
        this.tier = mode === 'LOCK_ON' ? 'BASIC' : 'BOSS'; // Lock-On is simpler
    }

    spawn(scene: Phaser.Scene, bulletManager: BulletManager, intensity: number, difficulty: number, time: number, laserManager?: LaserManager): void {
        const { width, height } = scene.scale;

        // Determine Spawn Point logic
        // "Random edge point"
        const side = Phaser.Math.Between(0, 3);
        let x = 0, y = 0;
        const buffer = 50;

        switch (side) {
            case 0: // Top
                x = Phaser.Math.Between(buffer, width - buffer);
                y = buffer;
                break;
            case 1: // Bottom
                x = Phaser.Math.Between(buffer, width - buffer);
                y = height - buffer;
                break;
            case 2: // Left
                x = buffer;
                y = Phaser.Math.Between(buffer, height - buffer);
                break;
            case 3: // Right
                x = width - buffer;
                y = Phaser.Math.Between(buffer, height - buffer);
                break;
        }

        // Aim at Player (at that instant)
        const player = (scene as any).getPlayer(); // MainScene.getPlayer()
        if (!player) return;

        const angle = Phaser.Math.Angle.Between(x, y, player.x, player.y);
        const deg = Phaser.Math.RadToDeg(angle);

        if (this.mode === 'LOCK_ON') {
            laserManager.fireLockOnLaser(x, y, angle, 1500); // 1500 length
        } else {
            // Multi: Fan
            const count = 3 + Math.floor(difficulty * 2); // Dynamic count? Or fixed 5?
            // User said "扇狀雷射" (Fan Laser)
            laserManager.fireMultiLaser(x, y, deg, 5, 60, 1500);
            // Note: fireMultiLaser uses DEGREES based on my LaserManager implementation plan.
            // Wait, in previous step I wrote: `fireMultiLaser` calls `fire` with `Math.DegToRad(angle)`.
            // And `fire` calls `setRotation` (which expects Rads).
            // So `fireMultiLaser` EXPECTS DEGREES.
            // `deg` is Degrees. Correct.
        }
    }
}
