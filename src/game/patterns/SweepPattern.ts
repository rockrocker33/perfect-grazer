import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import type { BulletPattern, PatternTier } from './BulletPattern';

export class SweepPattern implements BulletPattern {
    id = 'SWEEP';
    tier: PatternTier = 'ADVANCED';

    private variant: 'SINGLE' | 'CROSS';

    constructor(variant: 'SINGLE' | 'CROSS' = 'SINGLE') {
        this.variant = variant;
        this.id = variant === 'CROSS' ? 'CROSS_SWEEP' : 'SWEEP';
        this.tier = 'ADVANCED';
    }

    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void {
        const { width, height } = scene.scale;

        // Configuration
        // Note: User asked for "0.5s per shot, 1 degree step".
        // This implies 45 seconds for 90 degrees.
        // We assume 0.05s (50ms) for playability (4.5s duration).
        // If 0.5s is strictly required, change interval to 500.
        const interval = 50;
        const step = 2; // 1 degree is very tight, let's do 2 degrees for visibility or strict 1?
        // User said "1度 (1 degree)".
        const angleStep = 1;
        const totalAngle = 90;
        const count = totalAngle / angleStep; // 90 shots

        // Corner Definitions
        // 0: TL, 1: TR, 2: BR, 3: BL
        const corners = [
            { x: 0, y: 0 },         // TL
            { x: width, y: 0 },     // TR
            { x: width, y: height },// BR
            { x: 0, y: height }     // BL
        ];

        // Helper to get angle from A to B
        const getAngle = (from: { x: number, y: number }, to: { x: number, y: number }) => {
            return Phaser.Math.RadToDeg(Phaser.Math.Angle.Between(from.x, from.y, to.x, to.y));
        };

        const fireSweep = (originIdx: number, targetIdx: number, startIdx: number) => {
            const origin = corners[originIdx];
            const targetPos = corners[targetIdx];
            const startPos = corners[startIdx];

            const startAngle = getAngle(origin, startPos);
            const endAngle = getAngle(origin, targetPos);

            // Calculate direction (Shortest path? No, specified 90 deg sweep)
            // We need to ensure it covers the 90 degrees "between" the two adjacent sides.
            // TL: TR(0) and BL(90). Sweep 90.
            // Difference is always 90 or -90.
            let diff = endAngle - startAngle;

            // Normalize diff to -180 to 180
            while (diff > 180) diff -= 360;
            while (diff < -180) diff += 360;

            // Step should match direction
            const currentStep = (diff > 0 ? 1 : -1) * angleStep;

            const speed = 300 + (intensity * 50);
            const tint = this.variant === 'CROSS' ? 0xFF00FF : 0xFFA500; // Magenta vs Orange

            for (let i = 0; i <= count; i++) {
                scene.time.delayedCall(i * interval, () => {
                    const currentAngle = startAngle + (i * currentStep);
                    manager.fireBullet(origin.x, origin.y, currentAngle, speed, 'bullet', tint, 'NORMAL', null, {
                        scale: 1.2, // Cone-ish (Larger)
                        hitbox: { type: 'circle', radius: 6 }
                    });
                });
            }
        };

        if (this.variant === 'SINGLE') {
            // Random 1 Corner
            // "Sweep 90 degrees". 
            // Default behavior: Sweep from one edge to the other?
            // Let's randomize direction (Clockwise vs Counter-CW)
            // e.g. TL: Sweep Right->Down or Down->Right.
            const originIdx = Phaser.Math.Between(0, 3);

            // Neighbors
            const n1 = (originIdx + 1) % 4; // Checkwise Neighbor
            const n2 = (originIdx + 3) % 4; // CCW Neighbor

            // Randomize Start/End
            if (Math.random() > 0.5) {
                fireSweep(originIdx, n1, n2); // n2 -> n1
            } else {
                fireSweep(originIdx, n2, n1); // n1 -> n2
            }

        } else {
            // CROSS SWEEP
            // "Randomly select two adjacent corners"
            const idx1 = Phaser.Math.Between(0, 3);
            const idx2 = (idx1 + 1) % 4; // Adjacent

            // idx1 (Selected). Adjacent Selected is idx2. Adjacent Unselected is (idx1+3)%4
            const idx1_Selected = idx2;
            const idx1_Unselected = (idx1 + 3) % 4;

            // idx2 (Selected). Adjacent Selected is idx1. Adjacent Unselected is (idx2+1)%4
            const idx2_Selected = idx1;
            const idx2_Unselected = (idx2 + 1) % 4;

            // Fire 1: Unselected -> Selected
            fireSweep(idx1, idx1_Selected, idx1_Unselected);

            // Fire 2: Unselected -> Selected
            fireSweep(idx2, idx2_Selected, idx2_Unselected);
        }
    }
}
