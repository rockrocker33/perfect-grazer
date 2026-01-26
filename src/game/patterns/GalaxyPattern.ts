import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';

export class GalaxyPattern implements BulletPattern {
    id = 'GALAXY';
    tier: PatternTier = 'BOSS'; // Or Advanced

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void {
        const { width, height } = scene.scale;

        // Pseudo-target for Center
        const centerTarget = { x: width / 2, y: height / 2, active: true };

        const count = 40 + Math.floor(intensity * 20); // High density
        const radius = 600; // Outside screen
        const speed = 200 + (intensity * 50);

        // Homing turn rate - Key to spiraling
        // Tune this: Too high = straight to center. Too low = orbit forever/fly away.
        // We want spiral in.
        const spiralTurnRate = 0.5 + (intensity * 0.2);

        for (let i = 0; i < count; i++) {
            // Spiral Arms distribution or Uniform Ring?
            // Spiral arms look better.
            const angle = (360 / count) * i;

            // Bullets starts at Edge
            const rad = Phaser.Math.DegToRad(angle);
            const startX = width / 2 + Math.cos(rad) * radius;
            const startY = height / 2 + Math.sin(rad) * radius;

            // Velocity Angle: Tangent (Angle + 90)
            const velocityAngle = angle + 90;

            manager.fireBullet(
                startX,
                startY,
                velocityAngle,
                speed,
                'bullet',
                0x5500FF, // Deep Purple/Galaxy
                'HOMING',
                centerTarget as any, // Cast to satisfy type
                {
                    homingDuration: 5000,
                    turnRate: spiralTurnRate,
                    scale: 0.8 // Small stars
                }
            );
        }
    }
}
