import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';

export class DnaPattern implements BulletPattern {
    id = 'DNA';
    tier: PatternTier = 'ADVANCED';

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void {
        const { width, height } = scene.scale;

        // Random Start X (Top)
        const startX = Phaser.Math.Between(width * 0.3, width * 0.7);
        const startY = -50;

        const duration = 3000; // 3s stream
        const interval = 80;
        const total = duration / interval;
        const speed = 250 + (intensity * 50);

        // Wave Config
        const freq = 3;
        const amp = 45;

        for (let i = 0; i < total; i++) {
            scene.time.delayedCall(i * interval, () => {
                // Strand A (Cyan)
                manager.fireBullet(
                    startX,
                    startY,
                    90, // Down
                    speed,
                    'bullet',
                    0x00FFFF,
                    'WAVE',
                    null,
                    {
                        waveFreq: freq,
                        waveAmp: amp,
                        wavePhase: 0
                    }
                );

                // Strand B (Magenta) - Phase Shift Math.PI
                manager.fireBullet(
                    startX,
                    startY,
                    90, // Down
                    speed,
                    'bullet',
                    0xFF00FF,
                    'WAVE',
                    null,
                    {
                        waveFreq: freq,
                        waveAmp: amp,
                        wavePhase: Math.PI
                    }
                );
            });
        }
    }
}
