import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import LaserManager from '../managers/LaserManager';
import {
    ALL_GEOMETRIC_PATTERNS,
    estimateChoreographyBullets,
    type ChoreographyEvent,
    type ChoreographyParams,
    type GeometricPatternId,
} from './GeometricChoreographyTypes';

export {
    ALL_GEOMETRIC_PATTERNS,
    estimateChoreographyBullets,
    type ChoreographyEvent,
    type ChoreographyParams,
    type GeometricPatternId,
};

/**
 * Pure mathematical geometric danmaku generator synced to track BPM.
 * Uses Bullet's existing NORMAL and CURVE physics modes for 60fps zero-GC rendering.
 */
export class GeometricChoreographyPattern {
    public spawn(
        pattern: GeometricPatternId,
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        laserManager: LaserManager,
        bpm: number,
        params: ChoreographyParams = {}
    ): number {
        const beatMs = 60000 / Math.max(60, bpm || 128);
        switch (pattern) {
            case 'ROSE_BLOOM':
                return this.spawnRoseBloom(scene, bulletManager, beatMs, params);
            case 'DOUBLE_VORTEX':
                return this.spawnDoubleVortex(scene, bulletManager, beatMs, params);
            case 'STAR_POLYGON':
                return this.spawnStarPolygon(scene, bulletManager, beatMs, params);
            case 'HEARTBEAT_RIPPLE':
                return this.spawnHeartbeatRipple(scene, bulletManager, beatMs, params);
            case 'CLOCKWORK_CROSS':
                return this.spawnClockworkCross(scene, bulletManager, beatMs, params);
            case 'SUPERNOVA_KALEIDOSCOPE':
                return this.spawnSupernovaKaleidoscope(scene, bulletManager, laserManager, beatMs, params);
            case 'NEON_GRID_CURTAIN':
                return this.spawnNeonGridCurtain(scene, bulletManager, beatMs, params);
            case 'CHEVRON_HIGHWAY':
                return this.spawnChevronHighway(scene, bulletManager, beatMs, params);
            case 'DISCO_MIRRORBALL':
                return this.spawnDiscoMirrorball(scene, bulletManager, beatMs, params);
            case 'TIDAL_SIN_RIBBON':
                return this.spawnTidalSinRibbon(scene, bulletManager, beatMs, params);
            case 'TWIN_PENDULUM_ARC':
                return this.spawnTwinPendulumArc(scene, bulletManager, beatMs, params);
            case 'ORBITAL_RINGS':
                return this.spawnOrbitalRings(scene, bulletManager, beatMs, params);
            case 'DIAMOND_LATTICE':
                return this.spawnDiamondLattice(scene, bulletManager, beatMs, params);
            case 'PHOENIX_WING_SWEEP':
                return this.spawnPhoenixWingSweep(scene, bulletManager, beatMs, params);
            default:
                return 0;
        }
    }

    /**
     * 1. ROSE_BLOOM: Polar rose curve v(theta) = v0 * (1 + amp * cos(k * theta))
     * Blooms an instantly recognizable neon geometric flower on the beat.
     */
    private spawnRoseBloom(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height * 0.34;
        const petals = params.petals ?? 5;
        const layers = params.layers ?? 2;
        const baseSpeed = params.speed ?? 190;
        const primaryColor = params.color ?? 0xff55dd;
        const secondaryColor = params.secondaryColor ?? 0x00ffff;
        const bulletsPerLayer = Math.min(72, petals * 10);
        const startOffset = Phaser.Math.FloatBetween(0, 360);

        let total = 0;
        for (let layer = 0; layer < layers; layer++) {
            const delay = Math.round(layer * (beatMs * 0.5));
            const phaseShift = (layer * 180) / petals;
            const color = layer % 2 === 0 ? primaryColor : secondaryColor;
            const layerSpeed = baseSpeed * (1 - layer * 0.14);
            const curve = (params.curveRate ?? 0.12) * (layer % 2 === 0 ? 1 : -1);

            scene.time.delayedCall(delay, () => {
                if (!scene.scene.isActive()) return;
                for (let i = 0; i < bulletsPerLayer; i++) {
                    const deg = startOffset + phaseShift + (360 / bulletsPerLayer) * i;
                    const rad = Phaser.Math.DegToRad(deg - startOffset - phaseShift);
                    // Rose petal speed modulation
                    const speed = layerSpeed * (1 + 0.42 * Math.cos(petals * rad));
                    bulletManager.fireBullet(
                        cx, cy, deg, speed, 'bullet', color,
                        Math.abs(curve) > 0.01 ? 'CURVE' : 'NORMAL',
                        null,
                        {
                            curveRate: curve,
                            scale: layer === 0 ? 0.85 : 0.7,
                            hitbox: { type: 'circle', radius: 4 }
                        }
                    );
                }
            });
            total += bulletsPerLayer;
        }
        return total;
    }

    /**
     * 2. DOUBLE_VORTEX: Dual counter-rotating CURVE spirals weaving a kaleidoscope mesh.
     */
    private spawnDoubleVortex(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height * 0.36;
        const arms = params.arms ?? 6;
        const steps = params.repeatBeats ?? 8; // Fires on 8 half-beats (4 full beats)
        const baseSpeed = params.speed ?? 210;
        const curveRate = params.curveRate ?? 0.42;
        const colorA = params.color ?? 0x00ffff;
        const colorB = params.secondaryColor ?? 0xff00cc;
        const stepDelay = Math.max(120, Math.round(beatMs * 0.5));

        for (let s = 0; s < steps; s++) {
            scene.time.delayedCall(s * stepDelay, () => {
                if (!scene.scene.isActive()) return;
                const rotA = s * (180 / arms) * 0.45;
                const rotB = -s * (180 / arms) * 0.45 + (180 / arms);
                for (let a = 0; a < arms; a++) {
                    const angleA = rotA + (360 / arms) * a;
                    const angleB = rotB + (360 / arms) * a;
                    bulletManager.fireBullet(cx, cy, angleA, baseSpeed, 'bullet', colorA, 'CURVE', null, {
                        curveRate: curveRate,
                        scale: 0.75,
                        hitbox: { type: 'circle', radius: 4 }
                    });
                    bulletManager.fireBullet(cx, cy, angleB, baseSpeed * 0.92, 'bullet', colorB, 'CURVE', null, {
                        curveRate: -curveRate,
                        scale: 0.75,
                        hitbox: { type: 'circle', radius: 4 }
                    });
                }
            });
        }
        return steps * arms * 2;
    }

    /**
     * 3. STAR_POLYGON: Regular N-pointed geometric star expanding cleanly from center.
     * Speed is computed from exact polar distance to each star edge.
     */
    private spawnStarPolygon(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height * 0.35;
        const points = params.petals ?? 5; // 4=diamond, 5=pentagram, 6=hexagram, 8=octagram
        const perEdge = Math.max(3, Math.min(10, params.density ?? 6));
        const layers = params.layers ?? 2;
        const baseSpeed = params.speed ?? 220;
        const colorA = params.color ?? 0x38bdf8;
        const colorB = params.secondaryColor ?? 0xfacc15;
        const innerRatio = points <= 4 ? 0.58 : 0.46;

        let total = 0;
        for (let l = 0; l < layers; l++) {
            const delay = Math.round(l * beatMs);
            const rotOffset = Phaser.Math.DegToRad(l * (180 / points) - 90);
            const color = l % 2 === 0 ? colorA : colorB;
            const speedScale = baseSpeed * (1 - l * 0.12);

            scene.time.delayedCall(delay, () => {
                if (!scene.scene.isActive()) return;
                // Build vertices of star polygon (2 * points vertices alternating outer / inner)
                const verts: { x: number; y: number }[] = [];
                const totalVerts = points * 2;
                for (let v = 0; v < totalVerts; v++) {
                    const ang = rotOffset + (Math.PI * 2 * v) / totalVerts;
                    const r = v % 2 === 0 ? 1.0 : innerRatio;
                    verts.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r });
                }

                for (let v = 0; v < totalVerts; v++) {
                    const p0 = verts[v];
                    const p1 = verts[(v + 1) % totalVerts];
                    for (let k = 0; k < perEdge; k++) {
                        const t = k / perEdge;
                        const vx = p0.x + (p1.x - p0.x) * t;
                        const vy = p0.y + (p1.y - p0.y) * t;
                        const dist = Math.sqrt(vx * vx + vy * vy);
                        const deg = Phaser.Math.RadToDeg(Math.atan2(vy, vx));
                        bulletManager.fireBullet(cx, cy, deg, speedScale * dist, 'bullet', color, 'NORMAL', null, {
                            scale: k === 0 ? 0.95 : 0.7,
                            hitbox: { type: 'circle', radius: 4 }
                        });
                    }
                }
            });
            total += points * 2 * perEdge;
        }
        return total;
    }

    /**
     * 4. HEARTBEAT_RIPPLE: Concentric phase-alternating rings locked directly to consecutive beats.
     */
    private spawnHeartbeatRipple(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height * 0.35;
        const beats = params.repeatBeats ?? 4;
        const ringCount = params.arms ?? 20;
        const baseSpeed = params.speed ?? 215;
        const colorA = params.color ?? 0xff33aa;
        const colorB = params.secondaryColor ?? 0x22d3ee;
        const curve = params.curveRate ?? 0.08;

        for (let b = 0; b < beats; b++) {
            scene.time.delayedCall(Math.round(b * beatMs), () => {
                if (!scene.scene.isActive()) return;
                const phaseOffset = (b % 2) * (180 / ringCount);
                const color = b % 2 === 0 ? colorA : colorB;
                const spd = baseSpeed * (b % 2 === 0 ? 1.05 : 0.88);
                const dirCurve = b % 2 === 0 ? curve : -curve;

                for (let i = 0; i < ringCount; i++) {
                    const deg = phaseOffset + (360 / ringCount) * i;
                    bulletManager.fireBullet(
                        cx, cy, deg, spd, 'bullet', color,
                        Math.abs(dirCurve) > 0.01 ? 'CURVE' : 'NORMAL',
                        null,
                        {
                            curveRate: dirCurve,
                            scale: 0.75,
                            hitbox: { type: 'circle', radius: 4 }
                        }
                    );
                }
            });
        }
        return beats * ringCount;
    }

    /**
     * 5. CLOCKWORK_CROSS: Counter-rotating outer slow arms + inner fast arms.
     */
    private spawnClockworkCross(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height * 0.36;
        const arms = params.arms ?? 6;
        const ticks = params.repeatBeats ?? 8;
        const baseSpeed = params.speed ?? 230;
        const colorA = params.color ?? 0xf59e0b;
        const colorB = params.secondaryColor ?? 0xa855f7;
        const tickDelay = Math.max(110, Math.round(beatMs * 0.5));

        for (let t = 0; t < ticks; t++) {
            scene.time.delayedCall(t * tickDelay, () => {
                if (!scene.scene.isActive()) return;
                const outerAngleBase = t * 9;
                const innerAngleBase = -t * 15 + (180 / arms);

                for (let a = 0; a < arms; a++) {
                    const outerDeg = outerAngleBase + (360 / arms) * a;
                    const innerDeg = innerAngleBase + (360 / arms) * a;

                    bulletManager.fireBullet(cx, cy, outerDeg, baseSpeed * 0.82, 'bullet', colorA, 'CURVE', null, {
                        curveRate: 0.16,
                        scale: 0.85,
                        hitbox: { type: 'circle', radius: 5 }
                    });
                    bulletManager.fireBullet(cx, cy, innerDeg, baseSpeed * 1.18, 'bullet', colorB, 'NORMAL', null, {
                        scale: 0.65,
                        hitbox: { type: 'circle', radius: 4 }
                    });
                }
            });
        }
        return ticks * arms * 2;
    }

    /**
     * 6. SUPERNOVA_KALEIDOSCOPE: Endgame showcase!
     * Beat 0-1: Converging stardust implosion toward center.
     * Beat 2: Explosive multi-layer rainbow rose bloom + optional symmetric warning lasers!
     */
    private spawnSupernovaKaleidoscope(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        laserManager: LaserManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height * 0.36;
        const petals = params.petals ?? 8;
        const baseSpeed = params.speed ?? 245;
        const withLasers = params.withLasers ?? true;

        // Phase 1 (Beat 0): Converging outer ring
        const convergeCount = 24;
        const radius = Math.min(width, height) * 0.45;
        for (let i = 0; i < convergeCount; i++) {
            const deg = (360 / convergeCount) * i;
            const rad = Phaser.Math.DegToRad(deg);
            const sx = cx + Math.cos(rad) * radius;
            const sy = cy + Math.sin(rad) * radius;
            const inwardDeg = deg + 180;
            const color = Phaser.Display.Color.HSLToColor(i / convergeCount, 1, 0.6).color;
            bulletManager.fireBullet(sx, sy, inwardDeg, baseSpeed * 0.85, 'bullet', color, 'CURVE', null, {
                curveRate: 0.35,
                scale: 0.75,
                hitbox: { type: 'circle', radius: 4 }
            });
        }

        // Phase 2 (Beat 2): Rainbow Kaleidoscope Rose Burst + Symmetric Laser Frame
        const burstCount = 48;
        scene.time.delayedCall(Math.round(beatMs * 2), () => {
            if (!scene.scene.isActive()) return;
            for (let layer = 0; layer < 2; layer++) {
                const dir = layer === 0 ? 1 : -1;
                const spdBase = baseSpeed * (layer === 0 ? 1.05 : 0.78);
                for (let i = 0; i < burstCount; i++) {
                    const deg = (360 / burstCount) * i + layer * (180 / petals);
                    const rad = Phaser.Math.DegToRad(deg);
                    const spd = spdBase * (1 + 0.35 * Math.cos(petals * rad));
                    const hue = ((i / burstCount) + layer * 0.5) % 1;
                    const color = Phaser.Display.Color.HSLToColor(hue, 1, 0.58).color;
                    bulletManager.fireBullet(cx, cy, deg, spd, 'bullet', color, 'CURVE', null, {
                        curveRate: 0.28 * dir,
                        scale: layer === 0 ? 0.85 : 0.7,
                        hitbox: { type: 'circle', radius: 4 }
                    });
                }
            }

            if (withLasers && laserManager) {
                const laserWays = 6;
                const offset = Phaser.Math.FloatBetween(0, 60);
                for (let k = 0; k < laserWays; k++) {
                    const ang = Phaser.Math.DegToRad(offset + (360 / laserWays) * k);
                    laserManager.fireLockOnLaser(cx, cy, ang, 1600);
                }
            }
        });

        return convergeCount + burstCount * 2;
    }

    /**
     * 7. NEON_GRID_CURTAIN: Interlaced synthwave/cyber city grid sweeping vertically & horizontally on beats.
     * Leaves clean rhythmic corridors between lines for readable dodging and thrilling grazing.
     */
    private spawnNeonGridCurtain(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width, height } = scene.scale;
        const cols = Math.max(4, Math.min(16, params.arms ?? 8));
        const rows = Math.max(3, Math.min(12, Math.round(cols * 0.65)));
        const waves = Math.max(2, params.repeatBeats ?? 4);
        const baseSpeed = params.speed ?? 195;
        const colorA = params.color ?? 0x38bdf8;
        const colorB = params.secondaryColor ?? 0xc084fc;
        const stepDelay = Math.max(180, Math.round(beatMs * 0.75));

        let total = 0;
        for (let w = 0; w < waves; w++) {
            const isVertical = w % 2 === 0;
            const halfStepOffset = Math.floor(w / 2) % 2 === 1 ? 0.5 : 0;

            scene.time.delayedCall(w * stepDelay, () => {
                if (!scene.scene.isActive()) return;
                if (isVertical) {
                    const spacing = width / cols;
                    for (let c = 0; c < cols; c++) {
                        const x = (c + 0.5 + halfStepOffset) * spacing;
                        if (x < 24 || x > width - 24) continue;
                        bulletManager.fireBullet(x, -12, 90, baseSpeed, 'laser', colorA, 'NORMAL', null, {
                            scale: 0.85,
                            hitbox: { type: 'circle', radius: 4 }
                        });
                    }
                } else {
                    const spacing = height / rows;
                    const fromLeft = (Math.floor(w / 2) % 2) === 0;
                    const sx = fromLeft ? -12 : width + 12;
                    const deg = fromLeft ? 0 : 180;
                    for (let r = 0; r < rows; r++) {
                        const y = (r + 0.5 + halfStepOffset) * spacing;
                        if (y < 24 || y > height - 24) continue;
                        bulletManager.fireBullet(sx, y, deg, baseSpeed * 0.92, 'laser', colorB, 'NORMAL', null, {
                            scale: 0.85,
                            hitbox: { type: 'circle', radius: 4 }
                        });
                    }
                }
            });
            total += isVertical ? cols : rows;
        }
        return total;
    }

    /**
     * 8. CHEVRON_HIGHWAY: High-speed V-shaped neon chevrons & boost-pad lanes surging down on each beat.
     * Iconic for synthwave driving, overdrive, and racing boss stages.
     */
    private spawnChevronHighway(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width } = scene.scale;
        const chevrons = Math.max(2, params.repeatBeats ?? 5);
        const wingPairs = Math.max(3, Math.min(10, params.arms ?? 5)); // bullets per side of each V
        const lanes = Math.max(1, Math.min(3, params.layers ?? 1));
        const baseSpeed = params.speed ?? 220;
        const colorA = params.color ?? 0xf59e0b;
        const colorB = params.secondaryColor ?? 0x38bdf8;
        const stepDelay = Math.max(140, Math.round(beatMs * 0.5));

        let total = 0;
        for (let c = 0; c < chevrons; c++) {
            scene.time.delayedCall(c * stepDelay, () => {
                if (!scene.scene.isActive()) return;
                const color = c % 2 === 0 ? colorA : colorB;
                const laneOffsets = lanes === 1
                    ? [0.5]
                    : lanes === 2
                        ? (c % 2 === 0 ? [0.28, 0.72] : [0.5])
                        : [0.22, 0.5, 0.78];

                for (const frac of laneOffsets) {
                    const cx = width * frac;
                    const halfSpan = Math.min(width * 0.24, 90 + wingPairs * 22);
                    // Apex bullet
                    bulletManager.fireBullet(cx, 16, 90, baseSpeed * 1.12, 'spindle', color, 'NORMAL', null, {
                        scale: 0.9,
                        hitbox: { type: 'circle', radius: 4 }
                    });
                    for (let k = 1; k <= wingPairs; k++) {
                        const t = k / wingPairs;
                        const dx = halfSpan * t;
                        const dy = -t * 70; // Trailing V-wings
                        const spreadDeg = t * 14;
                        const spd = baseSpeed * (1.08 - t * 0.16);
                        bulletManager.fireBullet(cx - dx, 16 + dy, 90 + spreadDeg, spd, 'spindle', color, 'NORMAL', null, {
                            scale: 0.75,
                            hitbox: { type: 'circle', radius: 4 }
                        });
                        bulletManager.fireBullet(cx + dx, 16 + dy, 90 - spreadDeg, spd, 'spindle', color, 'NORMAL', null, {
                            scale: 0.75,
                            hitbox: { type: 'circle', radius: 4 }
                        });
                    }
                }
            });
            const laneCount = lanes === 1 ? 1 : lanes === 2 ? (c % 2 === 0 ? 2 : 1) : 3;
            total += laneCount * (1 + wingPairs * 2);
        }
        return total;
    }

    /**
     * 9. DISCO_MIRRORBALL: Rotating multi-facet disco strobe starburst firing rhythmic beam clusters.
     * Alternates faceted colors and tilt offsets every half-beat.
     */
    private spawnDiscoMirrorball(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height * 0.32;
        const facets = Math.max(4, Math.min(12, params.arms ?? 6));
        const pulses = Math.max(3, params.repeatBeats ?? 6);
        const clusterSize = Math.max(2, Math.min(4, params.layers ?? 3));
        const baseSpeed = params.speed ?? 205;
        const colorA = params.color ?? 0xe879f9;
        const colorB = params.secondaryColor ?? 0x22d3ee;
        const stepDelay = Math.max(130, Math.round(beatMs * 0.5));

        for (let p = 0; p < pulses; p++) {
            scene.time.delayedCall(p * stepDelay, () => {
                if (!scene.scene.isActive()) return;
                const rotBase = p * (360 / (facets * 2)) * (p % 2 === 0 ? 1 : 1.35);
                const color = p % 2 === 0 ? colorA : colorB;

                for (let f = 0; f < facets; f++) {
                    const centerDeg = rotBase + (360 / facets) * f;
                    for (let k = 0; k < clusterSize; k++) {
                        const offsetDeg = (k - (clusterSize - 1) / 2) * 5.5;
                        const spd = baseSpeed * (1.08 - Math.abs(offsetDeg) * 0.015 - k * 0.05);
                        const tex = k === 0 ? 'flare_core' : 'bullet';
                        bulletManager.fireBullet(cx, cy, centerDeg + offsetDeg, spd, tex, color, 'NORMAL', null, {
                            scale: k === 0 ? 0.85 : 0.68,
                            hitbox: { type: 'circle', radius: 4 }
                        });
                    }
                }
            });
        }
        return pulses * facets * clusterSize;
    }

    /**
     * 10. TIDAL_SIN_RIBBON: Flowing sinusoidal silk/ocean wave ribbons using Bullet's WAVE behavior.
     * Creates lush, rhythmic serpentine curtains tailored for breezy electro & deep-sea drift tracks.
     */
    private spawnTidalSinRibbon(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width } = scene.scale;
        const streams = Math.max(4, Math.min(14, params.arms ?? 6));
        const steps = Math.max(3, params.repeatBeats ?? 6);
        const baseSpeed = params.speed ?? 185;
        const colorA = params.color ?? 0x2dd4bf;
        const colorB = params.secondaryColor ?? 0x818cf8;
        const waveAmp = params.waveAmp ?? 28;
        const waveFreq = params.waveFreq ?? 3.4;
        const stepDelay = Math.max(120, Math.round(beatMs * 0.5));

        for (let s = 0; s < steps; s++) {
            scene.time.delayedCall(s * stepDelay, () => {
                if (!scene.scene.isActive()) return;
                const phaseShift = s * 0.65;
                for (let i = 0; i < streams; i++) {
                    const x = width * ((i + 0.5) / streams);
                    const isEven = i % 2 === 0;
                    const color = isEven ? colorA : colorB;
                    const phase = phaseShift + (isEven ? 0 : Math.PI);
                    bulletManager.fireBullet(x, -10, 90, baseSpeed * (isEven ? 1.0 : 0.9), 'flare_core', color, 'WAVE', null, {
                        waveAmp,
                        waveFreq,
                        wavePhase: phase,
                        scale: 0.78,
                        hitbox: { type: 'circle', radius: 4 }
                    });
                }
            });
        }
        return steps * streams;
    }

    /**
     * 11. TWIN_PENDULUM_ARC: Dual symmetrical left/right wing emitters sweeping interlocking metronome arcs.
     * Amazing for rhythm drills, touge drifting S-curves, and aggressive duel tracks.
     */
    private spawnTwinPendulumArc(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width, height } = scene.scale;
        const leftX = width * 0.2;
        const rightX = width * 0.8;
        const emitterY = height * 0.22;
        const swings = Math.max(4, params.repeatBeats ?? 8);
        const fanWays = Math.max(3, Math.min(9, params.arms ?? 5));
        const baseSpeed = params.speed ?? 215;
        const curveRate = params.curveRate ?? 0.14;
        const colorA = params.color ?? 0x22d3ee;
        const colorB = params.secondaryColor ?? 0xf97316;
        const stepDelay = Math.max(115, Math.round(beatMs * 0.5));

        for (let s = 0; s < swings; s++) {
            scene.time.delayedCall(s * stepDelay, () => {
                if (!scene.scene.isActive()) return;
                // Pendulum oscillation between -38 deg and +38 deg
                const swingAngle = Math.sin((s / Math.max(1, swings - 1)) * Math.PI * 2) * 38;
                const spreadTotal = 56;
                const halfSpread = spreadTotal / 2;

                for (let k = 0; k < fanWays; k++) {
                    const frac = fanWays === 1 ? 0.5 : k / (fanWays - 1);
                    const offset = -halfSpread + spreadTotal * frac;

                    // Left emitter sweeps inward-down
                    const leftDeg = 72 + swingAngle + offset;
                    bulletManager.fireBullet(leftX, emitterY, leftDeg, baseSpeed, 'spindle', colorA, 'CURVE', null, {
                        curveRate: curveRate,
                        scale: 0.76,
                        hitbox: { type: 'circle', radius: 4 }
                    });

                    // Right emitter mirrors symmetrically
                    const rightDeg = 108 - swingAngle - offset;
                    bulletManager.fireBullet(rightX, emitterY, rightDeg, baseSpeed, 'spindle', colorB, 'CURVE', null, {
                        curveRate: -curveRate,
                        scale: 0.76,
                        hitbox: { type: 'circle', radius: 4 }
                    });
                }
            });
        }
        return swings * fanWays * 2;
    }

    /**
     * 12. ORBITAL_RINGS: Spawns N planetary anchor points in a ring around center; each bursts into a crisp
     * geometric sub-ring on the beat, weaving a dazzling celestial constellation.
     */
    private spawnOrbitalRings(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height * 0.36;
        const satellites = Math.max(3, Math.min(10, params.petals ?? 5));
        const bulletsPerRing = Math.max(6, Math.min(16, params.arms ?? 8));
        const waves = Math.max(1, Math.min(3, params.layers ?? 2));
        const baseSpeed = params.speed ?? 190;
        const colorA = params.color ?? 0x7dd3fc;
        const colorB = params.secondaryColor ?? 0xfde047;
        const orbitRadius = Math.min(width, height) * 0.24;

        let total = 0;
        for (let w = 0; w < waves; w++) {
            const delay = Math.round(w * beatMs);
            const rotShift = w * (180 / satellites);
            const color = w % 2 === 0 ? colorA : colorB;
            const spd = baseSpeed * (1 + w * 0.08);
            const curve = (params.curveRate ?? 0.1) * (w % 2 === 0 ? 1 : -1);

            scene.time.delayedCall(delay, () => {
                if (!scene.scene.isActive()) return;
                for (let s = 0; s < satellites; s++) {
                    const orbitDeg = rotShift + (360 / satellites) * s - 90;
                    const orbitRad = Phaser.Math.DegToRad(orbitDeg);
                    const ox = cx + Math.cos(orbitRad) * orbitRadius;
                    const oy = cy + Math.sin(orbitRad) * orbitRadius;

                    for (let i = 0; i < bulletsPerRing; i++) {
                        const deg = orbitDeg + (360 / bulletsPerRing) * i;
                        bulletManager.fireBullet(
                            ox, oy, deg, spd, 'flare_core', color,
                            Math.abs(curve) > 0.01 ? 'CURVE' : 'NORMAL',
                            null,
                            {
                                curveRate: curve,
                                scale: 0.72,
                                hitbox: { type: 'circle', radius: 4 }
                            }
                        );
                    }
                }
            });
            total += satellites * bulletsPerRing;
        }
        return total;
    }

    /**
     * 13. DIAMOND_LATTICE: Crisp criss-crossing diagonal walls launched from corners to form
     * expanding diamond pockets across the arena.
     */
    private spawnDiamondLattice(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width, height } = scene.scale;
        const waves = Math.max(2, params.repeatBeats ?? 4);
        const raysPerCorner = Math.max(3, Math.min(10, params.arms ?? 5));
        const corners = Math.max(2, Math.min(4, (params.layers ?? 2) >= 2 ? 4 : 2));
        const baseSpeed = params.speed ?? 215;
        const colorA = params.color ?? 0xef4444;
        const colorB = params.secondaryColor ?? 0xfacc15;
        const stepDelay = Math.max(150, Math.round(beatMs * 0.75));

        const cornerConfigs = [
            { x: 16, y: 16, minDeg: 12, maxDeg: 78 },
            { x: width - 16, y: 16, minDeg: 102, maxDeg: 168 },
            { x: 16, y: height - 16, minDeg: -78, maxDeg: -12 },
            { x: width - 16, y: height - 16, minDeg: -168, maxDeg: -102 },
        ];

        for (let w = 0; w < waves; w++) {
            scene.time.delayedCall(w * stepDelay, () => {
                if (!scene.scene.isActive()) return;
                const color = w % 2 === 0 ? colorA : colorB;
                const jitter = (w % 2) * (33 / raysPerCorner);
                const activeCorners = corners === 2
                    ? [cornerConfigs[0], cornerConfigs[1]]
                    : (w % 2 === 0 ? [cornerConfigs[0], cornerConfigs[1]] : [cornerConfigs[2], cornerConfigs[3]]);

                for (const c of activeCorners) {
                    const span = c.maxDeg - c.minDeg;
                    for (let r = 0; r < raysPerCorner; r++) {
                        const deg = c.minDeg + (span * r) / Math.max(1, raysPerCorner - 1) + jitter * 0.5;
                        bulletManager.fireBullet(c.x, c.y, deg, baseSpeed, 'spindle', color, 'NORMAL', null, {
                            scale: 0.78,
                            hitbox: { type: 'circle', radius: 4 }
                        });
                    }
                }
            });
        }
        return waves * 2 * raysPerCorner;
    }

    /**
     * 14. PHOENIX_WING_SWEEP: Majestic symmetrical feathered wings unfurling from upper-center
     * across consecutive half-beats with graceful outward curvature.
     */
    private spawnPhoenixWingSweep(
        scene: Phaser.Scene,
        bulletManager: BulletManager,
        beatMs: number,
        params: ChoreographyParams
    ): number {
        const { width, height } = scene.scale;
        const cx = width / 2;
        const cy = height * 0.28;
        const feathersPerWing = Math.max(4, Math.min(12, params.arms ?? 7));
        const flaps = Math.max(2, params.repeatBeats ?? 4);
        const baseSpeed = params.speed ?? 220;
        const curveRate = params.curveRate ?? 0.24;
        const colorA = params.color ?? 0xf97316;
        const colorB = params.secondaryColor ?? 0xfef08a;
        const stepDelay = Math.max(140, Math.round(beatMs * 0.5));

        for (let f = 0; f < flaps; f++) {
            scene.time.delayedCall(f * stepDelay, () => {
                if (!scene.scene.isActive()) return;
                const color = f % 2 === 0 ? colorA : colorB;
                const flapBoost = 1 + f * 0.06;

                for (let k = 0; k < feathersPerWing; k++) {
                    const t = k / Math.max(1, feathersPerWing - 1); // 0 = inner feather, 1 = wingtip
                    // Wingtip is faster & sweeps wider horizontally; inner feather dives steeper
                    const speed = baseSpeed * flapBoost * (0.72 + t * 0.52);
                    const wingSpread = 16 + t * 68; // 16 deg..84 deg away from straight down (90 deg)
                    const tex = t > 0.7 ? 'spindle' : 'flare_core';

                    // Right wing (curves downward-inward gracefully)
                    bulletManager.fireBullet(cx + t * 18, cy - t * 10, 90 - wingSpread, speed, tex, color, 'CURVE', null, {
                        curveRate: curveRate * (0.6 + t * 0.6),
                        scale: 0.7 + t * 0.25,
                        hitbox: { type: 'circle', radius: 4 }
                    });

                    // Left wing (mirror image)
                    bulletManager.fireBullet(cx - t * 18, cy - t * 10, 90 + wingSpread, speed, tex, color, 'CURVE', null, {
                        curveRate: -curveRate * (0.6 + t * 0.6),
                        scale: 0.7 + t * 0.25,
                        hitbox: { type: 'circle', radius: 4 }
                    });
                }
            });
        }
        return flaps * feathersPerWing * 2;
    }
}
