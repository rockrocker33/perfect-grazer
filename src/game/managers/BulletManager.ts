import Phaser from 'phaser';
import Bullet from '../entities/Bullet';
import { BulletGlyphFactory } from '../utils/BulletGlyphFactory';
import { ClassicBulletTextures } from '../utils/ClassicBulletTextures';

export type BulletVisualStyle = 'glyph' | 'classic';

export default class BulletManager {
    /** Switch between 'glyph' (corrupted symbols) and 'classic' (archived original shapes) */
    public static VisualStyle: BulletVisualStyle = 'glyph';

    private scene: Phaser.Scene;
    private bullets: Phaser.Physics.Arcade.Group;
    public globalSpeedMultiplier: number = 1.0;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;

        // Always keep archived classic shapes available alongside corrupted glyph textures
        ClassicBulletTextures.ensureClassicTextures(scene);
        BulletGlyphFactory.ensureGlyphTextures(scene);

        this.bullets = scene.physics.add.group({
            classType: Bullet,
            maxSize: 2000,
            runChildUpdate: true,
        });
    }

    fireBullet(
        x: number,
        y: number,
        angle: number,
        speed: number,
        texture: string = 'bullet',
        tint: number = 0xffffff,
        behavior: 'NORMAL' | 'HOMING' | 'WAVE' | 'CURVE' | 'BOUNCE' = 'NORMAL',
        target: Phaser.GameObjects.Components.Transform | null = null,
        options?: {
            curveRate?: number;
            scale?: number;
            turnRate?: number;
            homingDuration?: number;
            waveFreq?: number;
            waveAmp?: number;
            wavePhase?: number;
            bounceCount?: number;
            bodySize?: { width: number; height: number };
            hitbox?: { type: 'circle' | 'rectangle'; width?: number; height?: number; radius?: number };
        }
    ) {
        const bullet = this.bullets.get(x, y) as Bullet | null;
        if (bullet) {
            const requestedScale = options?.scale ?? 1;
            const useGlyph = BulletManager.VisualStyle === 'glyph';

            const resolved = useGlyph
                ? BulletGlyphFactory.resolveGlyph(this.scene, texture, requestedScale)
                : { textureKey: texture, displayScale: requestedScale, retinaFactor: 1.0 };

            const fireOptions = options
                ? { ...options, scale: resolved.displayScale }
                : { scale: resolved.displayScale };

            bullet.fire(x, y, angle, speed, resolved.textureKey, tint, behavior, target, fireOptions);

            // Hitbox Logic — exact world-space hitbox for both 'glyph' (2x retina) and 'classic' (1x)
            const w = bullet.width;
            const h = bullet.height;
            const rf = resolved.retinaFactor;

            if (options?.hitbox) {
                if (options.hitbox.type === 'rectangle' && options.hitbox.width && options.hitbox.height) {
                    bullet.setSize(options.hitbox.width * rf, options.hitbox.height * rf, true);
                } else if (options.hitbox.type === 'circle' && options.hitbox.radius) {
                    const r = options.hitbox.radius * rf;
                    bullet.setCircle(r, (w / 2) - r, (h / 2) - r);
                }
            } else if (options?.bodySize) {
                bullet.setSize(options.bodySize.width * rf, options.bodySize.height * rf, true);
            } else {
                const r = 6 * rf;
                bullet.setCircle(r, (w / 2) - r, (h / 2) - r);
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
