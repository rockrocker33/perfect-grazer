import Phaser from 'phaser';
import Player from './Player';
import { StatsHelper } from '../data/StatsHelper';
import { musicManager } from '../audio/MusicManager';
import HeatManager from '../managers/HeatManager';

export default class GoldOrb extends Phaser.Physics.Arcade.Image {
    private static readonly INITIAL_SPEED = 900;
    private static readonly MAX_SPEED = 2200;
    private static readonly MAX_LIFE_MS = 3200;

    private player: Player | null = null;
    private scoreValue: number = 500;
    private speed: number = GoldOrb.INITIAL_SPEED;
    private waitTimer: number = 0;
    private lifeElapsed: number = 0;
    private isHoming: boolean = false;

    constructor(scene: Phaser.Scene) {
        // Needs a texture. We will generate one later or use a fallback.
        super(scene, 0, 0, 'gold_orb');
    }

    spawn(x: number, y: number, player: Player, _heatManager: HeatManager) {
        this.player = player;
        this.scoreValue = StatsHelper.getPlasmaOrbScore();

        // Kill any leftover tween from a previous pool reuse before resetting visuals
        this.scene.tweens.killTweensOf(this);

        this.setActive(true);
        this.setVisible(true);
        this.setPosition(x, y);
        this.setAlpha(0);
        this.setScale(0.3); // Small start (User requested smaller)

        // Reset Logic (CRITICAL: reset speed & lifetime so recycled orbs never tunnel past the Boss)
        this.speed = GoldOrb.INITIAL_SPEED;
        this.waitTimer = Phaser.Math.Between(300, 500); // 0.3s - 0.5s delay
        this.lifeElapsed = 0;
        this.isHoming = false;

        // Appear Animation
        this.scene.tweens.add({
            targets: this,
            alpha: 1,
            scale: 0.4, // Target size slightly larger than start
            duration: 200,
            ease: 'Back.out'
        });

        // Initial Scatter (Random velocity to pop out)
        const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const force = Phaser.Math.FloatBetween(20, 60); // Reduced scatter force
        this.setVelocity(Math.cos(angle) * force, Math.sin(angle) * force);
        this.setDrag(0.9); // Slow down quickly

        // Physics Body
        if (this.body) {
            this.body.reset(x, y);
            // Re-apply velocity after reset
            this.setVelocity(Math.cos(angle) * force, Math.sin(angle) * force);
            this.setDrag(50); // Add drag to stop it
            this.body.enable = true; // FORCE ENABLE
            (this.body as Phaser.Physics.Arcade.Body).moves = true; // FORCE MOVES
        }
    }

    update(_time: number, delta: number) {
        if (!this.active) return;

        if (!this.player || !this.player.active) {
            this.deactivate();
            return;
        }

        const clampedDelta = Math.min(Math.max(delta, 0), 50);
        this.lifeElapsed += clampedDelta;

        if (this.waitTimer > 0) {
            this.waitTimer -= clampedDelta;
            if (this.waitTimer <= 0) {
                this.isHoming = true;
                // Force wake up physics if it went to sleep
                if (this.body) {
                    this.body.enable = true;
                    (this.body as Phaser.Physics.Arcade.Body).moves = true;
                }
            }
            // Friction/Drag handles slowing down scatter
            return;
        }

        if (this.isHoming) {
            // Homing Logic: Direct Flight to BOSS
            const mainScene = this.scene as any;
            const targetX = mainScene.BOSS_TARGET_X;
            const targetY = mainScene.BOSS_TARGET_Y;

            const dx = targetX - this.x;
            const dy = targetY - this.y;
            const dist = Math.hypot(dx, dy);

            // Capped acceleration for snappy Boss attack without tunneling
            this.speed = Math.min(GoldOrb.MAX_SPEED, this.speed + clampedDelta * 1.8);
            const stepDist = this.speed * (clampedDelta / 1000);

            // Swept Anti-Tunneling Collection Check + Hard Max-Life Failsafe
            // If this frame's step reaches the Boss (or lifetime cap hits), collect immediately!
            if (dist <= Math.max(36, stepDist * 1.15) || this.lifeElapsed >= GoldOrb.MAX_LIFE_MS) {
                this.collect();
                return;
            }

            const angle = Math.atan2(dy, dx);

            // Set Velocity Directly
            if (this.body) {
                const b = this.body as Phaser.Physics.Arcade.Body;
                if (!b.enable) b.enable = true; // Safety check
                b.acceleration.set(0); // Clear accel
                b.drag.set(0); // Clear drag
                b.velocity.setToPolar(angle, this.speed);
            }
        }
    }

    private deactivate() {
        this.scene?.tweens?.killTweensOf(this);
        this.setActive(false);
        this.setVisible(false);
        if (this.body) {
            (this.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
            this.body.enable = false;
        }
    }

    collect() {
        if (!this.active) return;

        // Play Impact Sound
        musicManager.playCoinSound();

        // Add Score and trigger Boss Visuals
        const mainScene = this.scene as any;
        if (mainScene.triggerBossHitVisuals) {
            mainScene.triggerBossHitVisuals(this.scoreValue, true, 'PLASMA');
        }

        this.deactivate();
    }
}
