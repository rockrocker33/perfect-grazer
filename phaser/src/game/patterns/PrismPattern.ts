import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';
import Bullet from '../entities/Bullet';

export class PrismPattern implements BulletPattern {
    id = 'PRISM';
    tier: PatternTier = 'ADVANCED';

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void {
        const { width, height } = scene.scale;

        // Random Start X
        const startX = Phaser.Math.Between(width * 0.2, width * 0.8);
        const startY = 100;

        // Core Properties
        const coreSpeed = 100;
        const flightTime = 1500; // 1.5s

        // Fire Core
        const core = manager.fireBullet(
            startX,
            startY,
            90, // Down
            coreSpeed,
            'flare_core', // Use larger texture if available, or scale bullet
            0xFFFFFF,
            'NORMAL',
            null,
            { scale: 2.5 }
        ) as Bullet; // Cast to Bullet

        if (core) {
            // Schedule Shatter
            scene.time.delayedCall(flightTime, () => {
                if (!core.active) return; // Already grazed/destroyed

                // Save Position
                const bx = core.x;
                const by = core.y;

                // "Destroy" Core (Hide/Deactivate)
                core.setActive(false);
                core.setVisible(false);
                if (core.body) core.body.stop();

                // Explosion logic
                const count = 24 + Math.floor(intensity * 12);
                const burstSpeed = 300 + (intensity * 100);

                // Rainbow Loop
                for (let i = 0; i < count; i++) {
                    const hue = i / count;
                    const color = Phaser.Display.Color.HSLToColor(hue, 1, 0.5).color;
                    const angle = (360 / count) * i;

                    manager.fireBullet(
                        bx,
                        by,
                        angle,
                        burstSpeed,
                        'bullet',
                        color,
                        'NORMAL'
                    );
                }
            });
        }
    }
}
