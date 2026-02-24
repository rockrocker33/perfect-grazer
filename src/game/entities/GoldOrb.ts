import Phaser from 'phaser';
import Player from './Player';
import { StatsHelper } from '../data/StatsHelper';
import { musicManager } from '../audio/MusicManager';
import HeatManager from '../managers/HeatManager';

export default class GoldOrb extends Phaser.Physics.Arcade.Image {
    private player: Player | null = null;
    private heatManager: HeatManager | null = null;
    private scoreValue: number = 500;
    private speed: number = 1200; // 1200 px/s for Direct Flight

    constructor(scene: Phaser.Scene) {
        // Needs a texture. We will generate one later or use a fallback.
        super(scene, 0, 0, 'gold_orb');
    }

    private waitTimer: number = 0;
    private isHoming: boolean = false;

    spawn(x: number, y: number, player: Player, heatManager: HeatManager) {
        this.player = player;
        this.heatManager = heatManager;
        this.scoreValue = StatsHelper.getPlasmaOrbScore();

        this.setActive(true);
        this.setVisible(true);
        this.setPosition(x, y);
        this.setAlpha(0);
        this.setScale(0.3); // Small start (User requested smaller)

        // Reset Logic
        this.waitTimer = Phaser.Math.Between(300, 500); // 0.3s - 0.5s delay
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
        if (!this.player || !this.player.active) {
            this.destroy(); // Or disable
            return;
        }

        if (this.waitTimer > 0) {
            this.waitTimer -= delta;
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
            // Homing Logic: Direct Flight to BOSS instead of player
            // Boss Target Coordinates are now on MainScene
            const mainScene = this.scene as any;
            const targetX = mainScene.BOSS_TARGET_X;
            const targetY = mainScene.BOSS_TARGET_Y;

            const dx = targetX - this.x;
            const dy = targetY - this.y;
            const distSq = dx * dx + dy * dy;

            // Manual Collection Check (Anti-Tunneling / Stuck Fix)
            // If within 30px, explode on Boss
            if (distSq < 900) { // 30 * 30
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

                // Acceleration effect for Boss attack (start slow, get fast)
                this.speed += delta * 2; // Increase speed over time
                b.velocity.setToPolar(angle, this.speed);
            }
        }
    }

    collect() {
        if (!this.active) return;

        // Play Impact Sound (Use a punchier sound than coin)
        // You may need to add playBossHitSound to MusicManager later, using coin for now
        musicManager.playCoinSound();

        // Add Score and trigger Boss Visuals
        if (this.heatManager) {
            // Get Plasma Score value
            const amount = this.scoreValue;
            this.heatManager.addScore(amount, 'PLASMA');

            // Trigger Visuals via MainScene
            const mainScene = this.scene as any;
            if (mainScene.triggerBossHitVisuals) {
                mainScene.triggerBossHitVisuals(amount, true);
            }
        }

        this.setActive(false);
        this.setVisible(false);
        // We disableBody in manager usually, but self-management here:
        if (this.body) this.body.enable = false;

        // Optional: Collection VFX
    }
}
