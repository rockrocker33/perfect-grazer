import Phaser from 'phaser';
import Bullet from '../entities/Bullet';
import { BulletGlyphFactory } from '../utils/BulletGlyphFactory';
import { ClassicBulletTextures } from '../utils/ClassicBulletTextures';
import { NeonEnergyBulletFactory, type EnergyBulletKind } from '../utils/NeonEnergyBulletFactory';

export type BulletVisualStyle = 'neon_energy' | 'glyph' | 'classic';

export default class BulletManager {
    /** Switch between 'neon_energy' (default 3-layer energy geometry), 'glyph' (corrupted symbols), and 'classic' */
    public static VisualStyle: BulletVisualStyle = 'neon_energy';
    /** Temporarily set true while spawning fixed-timestamp geometric choreography to honor curated colors */
    public static ForcePreserveTint: boolean = false;

    public static get GlowIntensity(): number {
        return NeonEnergyBulletFactory.getGlowIntensity();
    }

    public static set GlowIntensity(val: number) {
        NeonEnergyBulletFactory.setGlowIntensity(val);
    }

    private scene: Phaser.Scene;
    private bullets: Phaser.Physics.Arcade.Group;
    public globalSpeedMultiplier: number = 1.0;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;

        // Keep all 3 visual bullet factories ready so settings toggle seamlessly
        ClassicBulletTextures.ensureClassicTextures(scene);
        BulletGlyphFactory.ensureGlyphTextures(scene);
        NeonEnergyBulletFactory.ensureTextures(scene);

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
        behavior: 'NORMAL' | 'HOMING' | 'WAVE' | 'CURVE' | 'BOUNCE' | 'SPLIT' = 'NORMAL',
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
            energyKind?: EnergyBulletKind;
            isBonus?: boolean;
            isDanger?: boolean;
            preserveTint?: boolean;
            splitDelayMs?: number;
            splitCount?: number;
            splitChildSpeed?: number;
        }
    ) {
        const bullet = this.bullets.get(x, y) as Bullet | null;
        if (bullet) {
            const requestedScale = options?.scale ?? 1;
            const style = BulletManager.VisualStyle;

            let resolvedTexture = texture;
            let resolvedScale = requestedScale;
            let resolvedTint = tint;
            let retinaFactor = 1.0;

            if (style === 'neon_energy') {
                const res = NeonEnergyBulletFactory.resolve(this.scene, {
                    texture,
                    tint,
                    behavior,
                    speed,
                    scale: requestedScale,
                    explicitKind: options?.energyKind,
                    isBonus: options?.isBonus,
                    isDanger: options?.isDanger,
                    preserveTint: options?.preserveTint || BulletManager.ForcePreserveTint,
                });
                resolvedTexture = res.textureKey;
                resolvedScale = res.displayScale;
                resolvedTint = res.tintOverride;
                retinaFactor = res.retinaFactor;
            } else if (style === 'glyph') {
                const res = BulletGlyphFactory.resolveGlyph(this.scene, texture, requestedScale);
                resolvedTexture = res.textureKey;
                resolvedScale = res.displayScale;
                retinaFactor = res.retinaFactor;
            }

            const onSplit = behavior === 'SPLIT'
                ? (parent: Bullet, count: number, childSpeed: number) => {
                    const baseDeg = Phaser.Math.RadToDeg(parent.rotation);
                    const step = 360 / Math.max(2, count);
                    for (let i = 0; i < count; i++) {
                        this.fireBullet(
                            parent.x,
                            parent.y,
                            baseDeg + i * step,
                            childSpeed,
                            'bullet',
                            0xff85c0,
                            'NORMAL',
                            null,
                            { scale: 0.78, energyKind: 'normal', preserveTint: true }
                        );
                    }
                }
                : undefined;

            const fireOptions = options
                ? { ...options, scale: resolvedScale, onSplit }
                : { scale: resolvedScale, onSplit };

            bullet.fire(x, y, angle, speed, resolvedTexture, resolvedTint, behavior, target, fireOptions);

            // Hitbox Logic — exact world-space hitbox for 2x-retina ('neon_energy'/'glyph') and 1x ('classic')
            const w = bullet.width;
            const h = bullet.height;
            const rf = retinaFactor;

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
