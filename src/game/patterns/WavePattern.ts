import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';

export class WavePattern implements BulletPattern {
    id = 'WAVE_PATTERN';
    tier: PatternTier = 'SPECIAL';

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void {
        const { width, height } = scene.scale;

        // WAVE: Top-down curtain of snaking bullets
        const count = 5 + Math.floor(intensity * 2);
        const spacing = width / (count + 1);

        // Color check: Cyan / Blue
        const tint = 0x00FFFF;

        // 3 Waves staggered
        for (let w = 0; w < 3; w++) {
            const yOffset = -20 - (w * 50);

            for (let i = 0; i < count; i++) {
                const x = (i + 1) * spacing + Phaser.Math.Between(-10, 10);
                const y = yOffset;

                // Speed is moderate
                const speed = 150 + (intensity * 50);

                // Alternating Frequency
                const freq = (i % 2 === 0) ? 3 : 5;
                const amp = 30 + (intensity * 5); // Degrees

                manager.fireBullet(x, y, 90, speed, 'bullet', tint, 'WAVE', null, {
                    scale: 0.8,
                    waveFreq: freq,
                    waveAmp: amp,
                    hitbox: { type: 'circle', radius: 6 }
                });
            }
        }
    }
}
