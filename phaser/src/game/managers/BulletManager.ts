import Phaser from 'phaser';
import Bullet from '../entities/Bullet';

export default class BulletManager {
    private scene: Phaser.Scene;
    private bullets: Phaser.Physics.Arcade.Group;
    public globalSpeedMultiplier: number = 1.0;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;

        // Create a texture for the bullet if it doesn't exist (Placeholder)
        if (!scene.textures.exists('bullet')) {
            const graphics = scene.make.graphics({ x: 0, y: 0 });
            graphics.fillStyle(0xffffff, 1); // White base for proper tinting
            graphics.fillCircle(10, 10, 8); // 8px radius
            graphics.generateTexture('bullet', 20, 20);
        }

        this.bullets = scene.physics.add.group({
            classType: Bullet,
            maxSize: 2000,
            runChildUpdate: true,
        });
    }

    fireBullet(x: number, y: number, angle: number, speed: number, texture: string = 'bullet', tint: number = 0xffffff, behavior: 'NORMAL' | 'HOMING' | 'WAVE' | 'CURVE' | 'BOUNCE' = 'NORMAL', target: Phaser.GameObjects.Components.Transform | null = null, options?: { curveRate?: number, scale?: number, turnRate?: number, homingDuration?: number, waveFreq?: number, waveAmp?: number, wavePhase?: number, bounceCount?: number, bodySize?: { width: number, height: number }, hitbox?: { type: 'circle' | 'rectangle', width?: number, height?: number, radius?: number } }) {
        const bullet = this.bullets.get(x, y);
        if (bullet) {
            (bullet as Bullet).fire(x, y, angle, speed, texture, tint, behavior, target, options);

            // Hitbox Logic
            if (options?.hitbox) {
                if (options.hitbox.type === 'rectangle' && options.hitbox.width && options.hitbox.height) {
                    bullet.setSize(options.hitbox.width, options.hitbox.height);
                } else if (options.hitbox.type === 'circle' && options.hitbox.radius) {
                    // Auto-center circle based on current gameobject size
                    const w = bullet.width;
                    const h = bullet.height;
                    const r = options.hitbox.radius;
                    // Center offset
                    const ox = (w / 2) - r;
                    const oy = (h / 2) - r;
                    bullet.setCircle(r, ox, oy);
                }
            } else if (options?.bodySize) {
                // Rectangular Hitbox
                bullet.setSize(options.bodySize.width, options.bodySize.height);
            } else if (options?.scale) {
                // Scaled Circular Hitbox (Assuming 20x20 base sprite for 'bullet')
                // Base radius 6, offset 4 (Center 10,10)
                // If scaled, we want strictly visual match?
                // setCircle parameters are relative to unscaled texture coordinates usually?
                // Actually Phaser Arcade Body size is separate from scale.
                // If we scale the GameObject, the body scales too? Yes.
                // So setCircle(6) results in 6 * scale radius in world space? Yes.
                bullet.setCircle(6, 4, 4);
            } else {
                bullet.setCircle(6, 4, 4);
            }
            return bullet;
        }
        return null;
    }
    public getBullets(): Phaser.GameObjects.GameObject[] {
        return this.bullets.getChildren();
    }

    clearBullets() {
        this.bullets.clear(true, true);
    }

    clearBulletsInRadius(x: number, y: number, radius: number): Phaser.Math.Vector2[] {
        const margin = 15; // Account for bullet radius + generosity
        const effectiveRadius = radius + margin;
        const radiusSq = effectiveRadius * effectiveRadius;

        const clearedPositions: Phaser.Math.Vector2[] = [];

        this.bullets.getChildren().forEach((child: any) => {
            if (!child.active) return;
            // Simple distance check
            const dx = child.x - x;
            const dy = child.y - y;
            if (dx * dx + dy * dy <= radiusSq) {
                clearedPositions.push(new Phaser.Math.Vector2(child.x, child.y));
                child.disableBody(true, true);
            }
        });

        return clearedPositions;
    }

    freezeBullets() {
        this.bullets.getChildren().forEach((child: any) => {
            child.setActive(false); // Disable logic (prevents preUpdate from restarting movement)
            if (child.body) {
                child.body.setVelocity(0, 0);
            }
        });
    }

    public setGlobalSpeedMultiplier(factor: number) {
        this.globalSpeedMultiplier = factor;
        Bullet.SpeedMultiplier = factor;

        this.bullets.getChildren().forEach((child: any) => {
            const b = child as Bullet;
            if (b.active) {
                // Instantly update velocity for all bullets
                const currentSpeed = b.speed * factor;
                const radians = b.rotation;

                b.setVelocity(
                    Math.cos(radians) * currentSpeed,
                    Math.sin(radians) * currentSpeed
                );
            }
        });
    }

    getGroup() {
        return this.bullets;
    }
}
