import Phaser from 'phaser';
import Player from './Player';
import { StatsHelper } from '../data/StatsHelper';
import { musicManager } from '../audio/MusicManager';
import HeatManager from '../managers/HeatManager';

export default class GoldOrb extends Phaser.Physics.Arcade.Image {
    private player: Player | null = null;
    private heatManager: HeatManager | null = null;
    private scoreValue: number = 500;
    private speed: number = 800;
    private acc: number = 50;

    constructor(scene: Phaser.Scene) {
        // Needs a texture. We will generate one later or use a fallback.
        super(scene, 0, 0, 'gold_orb');
    }

    spawn(x: number, y: number, player: Player, heatManager: HeatManager) {
        this.player = player;
        this.heatManager = heatManager;
        this.scoreValue = StatsHelper.getPlasmaOrbScore();
        
        this.setActive(true);
        this.setVisible(true);
        this.setPosition(x, y);
        this.setAlpha(0);
        this.setScale(0.5); // Small start
        
        // Appear Animation
        this.scene.tweens.add({
            targets: this,
            alpha: 1,
            scale: 1,
            duration: 200,
            ease: 'Back.out'
        });

        // Initial Scatter (Random velocity to pop out)
        const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const force = Phaser.Math.FloatBetween(50, 150);
        this.setVelocity(Math.cos(angle) * force, Math.sin(angle) * force);

        // Physics Body
        if (this.body) {
            this.body.reset(x, y);
            // Re-apply velocity after reset
            this.setVelocity(Math.cos(angle) * force, Math.sin(angle) * force);
        }
    }

    update(time: number, delta: number) {
        if (!this.player || !this.player.active) {
            this.destroy(); // Or disable
            return;
        }

        // Homing Logic
        const dx = this.player.x - this.x;
        const dy = this.player.y - this.y;
        const angle = Math.atan2(dy, dx);
        
        // Accelerate towards player
        // Simple steering or direct acceleration?
        // Direct acceleration for "magnet" feel
        if (this.body) {
            const b = this.body as Phaser.Physics.Arcade.Body;
            b.acceleration.setToPolar(angle, 1500); // High acceleration
            
            // Cap speed? 
            if (b.velocity.length() > this.speed) {
                b.velocity.scale(this.speed / b.velocity.length());
            }
        }
    }

    collect() {
        if (!this.active) return;

        // Play Sound
        // musicManager.playCoinSound(); // Need to implement or use existing
        musicManager.playUIHover(); // Fallback for now, will add specific sound
        
        // Add Score
        if (this.heatManager) {
            this.heatManager.addScore(this.scoreValue);
        }

        this.setActive(false);
        this.setVisible(false);
        // We disableBody in manager usually, but self-management here:
        if (this.body) this.body.enable = false;
        
        // Optional: Collection VFX
    }
}
