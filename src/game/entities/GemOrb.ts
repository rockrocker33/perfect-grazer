import Phaser from 'phaser';
import Player from './Player';
import { musicManager } from '../audio/MusicManager';
import HeatManager from '../managers/HeatManager'; // Kept for method signature just in case
import { StatsHelper } from '../data/StatsHelper';

export default class GemOrb extends Phaser.Physics.Arcade.Image {
    private static readonly INITIAL_SPEED = 900;
    private static readonly MAX_SPEED = 2200;
    private static readonly MAX_LIFE_MS = 3200;

    private player: Player | null = null;
    private scoreValue: number = 50000;
    private speed: number = GemOrb.INITIAL_SPEED;
    private waitTimer: number = 0;
    private lifeElapsed: number = 0;
    private isHoming: boolean = false;

    constructor(scene: Phaser.Scene) {
        super(scene, 0, 0, 'gem_orb');
    }

    spawn(x: number, y: number, player: Player, _heatManager: HeatManager) {
        this.player = player;
        // Dynamic 5x Gold Orb jackpot (min 150,000)
        this.scoreValue = StatsHelper.getPlasmaGemScore();

        // Kill any leftover tween from a previous pool reuse
        this.scene.tweens.killTweensOf(this);

        this.setActive(true);
        this.setVisible(true);
        this.setPosition(x, y);
        this.setAlpha(0);
        this.setScale(0.5); // Slightly larger than typical orb

        // Reset Logic (CRITICAL: reset speed & lifetime so recycled gems never tunnel past the Boss)
        this.speed = GemOrb.INITIAL_SPEED;
        this.waitTimer = 300;
        this.lifeElapsed = 0;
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
        if (!this.active) return;

        if (!this.player || !this.player.active) {
            this.deactivate();
            return;
        }

        const clampedDelta = Math.min(Math.max(delta, 0), 50);
        this.lifeElapsed += clampedDelta;

        // Rainbow Effect
        const hue = (time * 0.2) % 360; // Rotating color
        this.setTint(Phaser.Display.Color.HSLToColor(hue / 360, 1, 0.8).color);

        if (this.waitTimer > 0) {
            this.waitTimer -= clampedDelta;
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
            const dist = Math.hypot(dx, dy);

            this.speed = Math.min(GemOrb.MAX_SPEED, this.speed + clampedDelta * 1.8);
            const stepDist = this.speed * (clampedDelta / 1000);

            if (dist <= Math.max(36, stepDist * 1.15) || this.lifeElapsed >= GemOrb.MAX_LIFE_MS) {
                this.collect();
                return;
            }

            const angle = Math.atan2(dy, dx);

            if (this.body) {
                const b = this.body as Phaser.Physics.Arcade.Body;
                if (!b.enable) b.enable = true;
                b.acceleration.set(0);
                b.drag.set(0);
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

        // Play Gem Sound
        musicManager.playGemSound();

        // Trigger Boss Visuals via MainScene (Which now adds score)
        const mainScene = this.scene as any;
        if (mainScene.triggerBossHitVisuals) {
            mainScene.triggerBossHitVisuals(this.scoreValue, true, 'PLASMA');
        }

        this.deactivate();
    }
}
