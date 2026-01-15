import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';
import { musicManager } from '../audio/MusicManager';

export class SpiralPattern implements BulletPattern {
    id = 'SPIRAL';
    tier: PatternTier = 'ADVANCED'; // Mandalas are usually showpieces

    // State maintained in Scene is better, but pattern can store state if we use a persistent instance for specific logic
    // For now, we will assume state (lastBurstPos) is passed or managed. 
    // Actually, `MainScene` tracked `lastBurstPos`. 
    // To be purely modular, this pattern should manage its own position OR accept it.
    // Let's internally track it for now, since patterns are instantiated once per Registry usually.
    private lastBurstPos: Phaser.Math.Vector2 | null = null;

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void {
        const { width, height } = scene.scale;

        if (!this.lastBurstPos) {
            this.lastBurstPos = new Phaser.Math.Vector2(width / 2, 100);
        }

        // MANDALA BURST (Double Shot)
        const bpm = musicManager.getBPM();
        const jumpDistance = Phaser.Math.Clamp(350 - (bpm - 120) * 5, 50, 350);

        const jumpAngle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        let newX = this.lastBurstPos.x + Math.cos(jumpAngle) * jumpDistance;
        let newY = this.lastBurstPos.y + Math.sin(jumpAngle) * jumpDistance;

        newX = Phaser.Math.Clamp(newX, 50, width - 50);
        newY = Phaser.Math.Clamp(newY, 50, height / 2);

        this.lastBurstPos.set(newX, newY);

        // Base count 12, scaling with intensity
        let count = 12 + Math.floor(intensity * 4);

        const speed = 150 * intensity;

        // Define firing function
        const fireRing = () => {
            const offset = Phaser.Math.Between(0, 360);
            for (let i = 0; i < count; i++) {
                const angle = offset + (360 / count) * i;
                manager.fireBullet(newX, newY, angle, speed, 'bullet', 0x00FFFF);
            }
        };

        // Fire Twice with 150ms delay
        fireRing();
        scene.time.delayedCall(150, fireRing);
    }
}
