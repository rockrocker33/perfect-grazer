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
        this.waitTimer = 300; // 0.3 seconds delay (User requested 0.3s)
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

    update(time: number, delta: number) {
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
            // Homing Logic: Direct Flight (Velocity based, not acceleration)

            const dx = this.player.x - this.x;
            const dy = this.player.y - this.y;
            const distSq = dx * dx + dy * dy;

            // Manual Collection Check (Anti-Tunneling / Stuck Fix)
            // If within 30px (approx combined radius), force collect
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
                b.velocity.setToPolar(angle, this.speed);
            }
        }
    }

    collect() {
        if (!this.active) return;

        // Play Sound
        musicManager.playCoinSound();

        // Add Score
        if (this.heatManager) {
            this.heatManager.addScore(this.scoreValue, 'PLASMA');
        }

        this.setActive(false);
        this.setVisible(false);
        // We disableBody in manager usually, but self-management here:
        if (this.body) this.body.enable = false;

        // Optional: Collection VFX
    }
}
