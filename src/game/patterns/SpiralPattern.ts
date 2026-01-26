import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';

export class SpiralPattern implements BulletPattern {
    id = 'SPIRAL';
    tier: PatternTier = 'ADVANCED';

    private currentAngle: number = 0;

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void {
        const { width, height } = scene.scale;

        // Center Spawn
        const cx = width / 2;
        const cy = height / 3;

        // SPIRAL: Rotating Multi-Way Stream
        // 3-Way or 4-Way based on intensity
        const ways = 3 + Math.floor(intensity * 2); // 3 to 5 arms
        const duration = 1000; // Fire for 1 second
        const interval = 50; // Every 50ms
        const count = duration / interval;
        const speed = 200 + (intensity * 100);

        // Rotation Speed (Degrees per tick)
        const rotationSpeed = 12;

        // Cyan/Blue
        const tint = 0x00BFFF; // Deep Sky Blue

        for (let i = 0; i < count; i++) {
            scene.time.delayedCall(i * interval, () => {
                // Update local angle for this sequence (or use persistent global angle)
                // Using persistent angle ensures continuity across triggers if they overlap close enough, 
                // but local increment looks cleaner for isolated bursts.
                // Let's rotate the GLOBAL currentAngle to allow seamless flow.
                this.currentAngle += rotationSpeed;

                for (let w = 0; w < ways; w++) {
                    const angle = this.currentAngle + (w * (360 / ways));
                    manager.fireBullet(cx, cy, angle, speed, 'bullet', tint, 'NORMAL', null, {
                        scale: 0.8
                    });
                }
            });
        }
    }
}
