import Phaser from 'phaser';
import Player from './Player';
import { musicManager } from '../audio/MusicManager';
import HeatManager from '../managers/HeatManager'; // Kept for method signature just in case
import { StatsHelper } from '../data/StatsHelper';

export default class GemOrb extends Phaser.Physics.Arcade.Image {
    private player: Player | null = null;
    private scoreValue: number = 50000;
    private speed: number = 1200;

    constructor(scene: Phaser.Scene) {
        super(scene, 0, 0, 'gem_orb');
    }

    private waitTimer: number = 0;
    private isHoming: boolean = false;

    spawn(x: number, y: number, player: Player, _heatManager: HeatManager) {
        this.player = player;
        // Dynamic 5x Gold Orb jackpot (min 150,000)
        this.scoreValue = StatsHelper.getPlasmaGemScore();

        this.setActive(true);
        this.setVisible(true);
        this.setPosition(x, y);
        this.setAlpha(0);
        this.setScale(0.5); // Slightly larger than typical orb

        // Reset Logic
        this.waitTimer = 300;
        this.isHoming = false;

        // Appear Animation
        this.scene.tweens.add({
            targets: this,
            alpha: 1,
            scale: 0.6,
            duration: 200,
            ease: 'Back.out'
        });

        // Initial Scatter 
        const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const force = Phaser.Math.FloatBetween(30, 80); // Higher scatter for Gem
        this.setVelocity(Math.cos(angle) * force, Math.sin(angle) * force);
        this.setDrag(0.9);

        // Physics Body
        if (this.body) {
            this.body.reset(x, y);
            this.setVelocity(Math.cos(angle) * force, Math.sin(angle) * force);
            this.setDrag(50);
            this.body.enable = true;
            (this.body as Phaser.Physics.Arcade.Body).moves = true;
        }
    }

    update(time: number, delta: number) {
        if (!this.player || !this.player.active) {
            this.destroy();
            return;
        }

        // Rainbow Effect
        const hue = (time * 0.2) % 360; // Rotating color
        this.setTint(Phaser.Display.Color.HSLToColor(hue / 360, 1, 0.8).color);

        if (this.waitTimer > 0) {
            this.waitTimer -= delta;
            if (this.waitTimer <= 0) {
                this.isHoming = true;
                if (this.body) {
                    this.body.enable = true;
                    (this.body as Phaser.Physics.Arcade.Body).moves = true;
                }
            }
            return;
        }

        if (this.isHoming) {
            const mainScene = this.scene as any;
            const targetX = mainScene.BOSS_TARGET_X;
            const targetY = mainScene.BOSS_TARGET_Y;

            const dx = targetX - this.x;
            const dy = targetY - this.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < 900) {
                this.collect();
                return;
            }

            const angle = Math.atan2(dy, dx);

            if (this.body) {
                const b = this.body as Phaser.Physics.Arcade.Body;
                if (!b.enable) b.enable = true;
                b.acceleration.set(0);
                b.drag.set(0);

                this.speed += delta * 2;
                b.velocity.setToPolar(angle, this.speed);
            }
        }
    }

    collect() {
        if (!this.active) return;

        // Play Gem Sound
        musicManager.playGemSound();

        // Trigger Boss Visuals via MainScene (Which now adds score)
        const mainScene = this.scene as any;
        if (mainScene.triggerBossHitVisuals) {
            mainScene.triggerBossHitVisuals(this.scoreValue, true, 'PLASMA');
        }

        this.setActive(false);
        this.setVisible(false);
        if (this.body) this.body.enable = false;
    }
}
