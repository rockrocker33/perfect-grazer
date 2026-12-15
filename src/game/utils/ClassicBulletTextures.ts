import Phaser from 'phaser';

/**
 * Archived original enemy bullet texture definitions (Classic geometric shapes).
 * Preserved so enemy visuals can be switched back to classic shapes at any time
 * via `BulletManager.VisualStyle = 'classic'`.
 */
export class ClassicBulletTextures {
    public static ensureClassicTextures(scene: Phaser.Scene): void {
        const tm = scene.textures;

        // 1. Standard Bullet (20x20 white circle, radius 8)
        if (!tm.exists('bullet')) {
            const g = scene.make.graphics({ x: 0, y: 0 });
            g.fillStyle(0xffffff, 1);
            g.fillCircle(10, 10, 8);
            g.generateTexture('bullet', 20, 20);
            g.destroy();
        }

        // 2. Homing Missile (24x24 solid triangle pointing right)
        if (!tm.exists('missile')) {
            const g = scene.make.graphics({ x: 0, y: 0 });
            g.fillStyle(0xffffff, 1);
            g.beginPath();
            g.moveTo(24, 12);
            g.lineTo(0, 24);
            g.lineTo(0, 0);
            g.closePath();
            g.fillPath();
            g.generateTexture('missile', 24, 24);
            g.destroy();
        }

        // 3. Curving Wave Laser (32x4 horizontal bar)
        if (!tm.exists('laser')) {
            const g = scene.make.graphics({ x: 0, y: 0 });
            g.fillStyle(0xffffff, 1);
            g.fillRect(0, 0, 32, 4);
            g.generateTexture('laser', 32, 4);
            g.destroy();
        }

        // 4. Sniper Spindle (30x10 cyan diamond)
        if (!tm.exists('spindle')) {
            const g = scene.make.graphics({ x: 0, y: 0 });
            g.fillStyle(0x00ffff, 1);
            g.beginPath();
            g.moveTo(0, 5);
            g.lineTo(15, 0);
            g.lineTo(30, 5);
            g.lineTo(15, 10);
            g.closePath();
            g.fillPath();
            g.generateTexture('spindle', 30, 10);
            g.destroy();
        }

        // 5. Core Bullet e.g. Prism Core (16x16 white circle)
        if (!tm.exists('flare_core')) {
            const g = scene.make.graphics({ x: 0, y: 0 });
            g.fillStyle(0xffffff, 1);
            g.fillCircle(8, 8, 8);
            g.generateTexture('flare_core', 16, 16);
            g.destroy();
        }
    }
}
