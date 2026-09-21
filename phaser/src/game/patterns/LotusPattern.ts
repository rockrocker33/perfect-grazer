import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';

export class LotusPattern implements BulletPattern {
    id = 'LOTUS';
    tier: PatternTier = 'BASIC';

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void {
        const { width, height } = scene.scale;
        const center = new Phaser.Math.Vector2(width / 2, height / 3);

        // Parameters
        // k: Petal count (3, 4, 5, 6, 7/2?)
        // Let's pick a random integer for clear petals
        const petals = Phaser.Math.Between(3, 6);

        // Spin Speed
        const spinSpeed = 45; // Degrees per second

        // Duration
        const duration = 3000;
        const interval = 50; // High density

        // Base Speed
        const baseSpeed = 150 + (intensity * 50);

        // Start Angle (Random)
        let currentAngle = Phaser.Math.Between(0, 360);

        const totalShots = duration / interval;

        for (let i = 0; i < totalShots; i++) {
            scene.time.delayedCall(i * interval, () => {
                // Update Emitter Angle
                currentAngle += spinSpeed * (interval / 1000);

                // Modulate Speed based on Angle to form Flower
                // r = cos(k * theta) logic
                // But here we are setting velocity.
                // Distance traveled = speed * time.
                // If we want shape at distance R to be Lotus, then Speed must vary with Angle.

                // Normal modulation: speed = base * (1 + amp * cos(k * angle))
                const rad = Phaser.Math.DegToRad(currentAngle);

                // Use petals count
                const mod = Math.cos(petals * rad);

                // Map [-1, 1] to [0.5, 1.5] multiplier
                const speedMult = 1.0 + (0.5 * mod);

                const finalSpeed = baseSpeed * speedMult;

                manager.fireBullet(
                    center.x,
                    center.y,
                    currentAngle,
                    finalSpeed,
                    'bullet',
                    0xFF66FF, // Pink/Lotus Color
                    'NORMAL',
                    null,
                    { scale: 1.0 }
                );
            });
        }
    }
}
