import Phaser from 'phaser';

export type EnergyBulletKind =
    | 'normal'
    | 'fast'
    | 'homing'
    | 'large'
    | 'split'
    | 'bonus'
    | 'danger';

export const DEFAULT_ENERGY_COLORS: Record<EnergyBulletKind, number> = {
    normal: 0xffe033, // Yellow glowing orb particle
    fast: 0x22d3ee,   // Cyan-blue diamond with short energy trail
    homing: 0xff7a1a, // Orange directional triangle
    large: 0xc084fc,  // Purple sonic wave ring
    split: 0xff4da6,  // Pink hexagonal digital crystal
    bonus: 0xffd700,  // Golden star music note
    danger: 0xff2a4b, // Red hazard-framed geometry
};

interface ResolvedEnergyBullet {
    textureKey: string;
    displayScale: number;
    retinaFactor: number;
    /** Always 0xffffff because colors are pre-baked cleanly around the pure white core */
    tintOverride: number;
}

function hexFromNumber(color: number): string {
    return '#' + (color & 0xffffff).toString(16).padStart(6, '0');
}

function rgbaFromNumber(color: number, alpha: number): string {
    const r = (color >> 16) & 255;
    const g = (color >> 8) & 255;
    const b = color & 255;
    return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

/**
 * Generates crisp 2x-retina 3-layer energy bullet textures:
 * 1. Core (pure high-brightness #FFFFFF solid matching exact collision hitbox)
 * 2. Outer Frame (distinct geometric silhouette for instant bullet-type recognition)
 * 3. Energy Halo (soft radial bloom scaled by user-configurable glowIntensity 0..100, never counted in hitbox)
 *
 * Pre-baking colors preserves a pure #FFFFFF hot core (never darkened by Phaser setTint multiplication)
 * while supporting custom choreography theme colors via lightweight on-demand texture caching.
 */
export class NeonEnergyBulletFactory {
    private static glowIntensity = 70; // 0 | 35 | 70 | 100
    private static activeManagers = new Set<Phaser.Textures.TextureManager>();

    public static getGlowIntensity(): number {
        return this.glowIntensity;
    }

    public static setGlowIntensity(intensity: number): void {
        const clamped = Math.max(0, Math.min(100, Math.round(intensity)));
        if (this.glowIntensity === clamped) return;
        this.glowIntensity = clamped;
        // Pre-warm canonical 7 textures for the new glow level on any active scene
        this.activeManagers.forEach((tm) => {
            try {
                this.warmCanonicalTextures(tm);
            } catch {
                // Ignore destroyed texture managers
            }
        });
    }

    public static ensureTextures(scene: Phaser.Scene): void {
        const tm = scene.textures;
        this.activeManagers.add(tm);
        this.warmCanonicalTextures(tm);
    }

    private static warmCanonicalTextures(tm: Phaser.Textures.TextureManager): void {
        (Object.keys(DEFAULT_ENERGY_COLORS) as EnergyBulletKind[]).forEach((kind) => {
            this.getOrCreateTexture(tm, kind, DEFAULT_ENERGY_COLORS[kind]);
        });
    }

    /**
     * Auto-classify bullet archetype from behavior, texture, speed, scale, and flags,
     * then resolve its cached 2x-retina 3-layer texture.
     */
    public static resolve(
        scene: Phaser.Scene,
        params: {
            texture: string;
            tint: number;
            behavior: 'NORMAL' | 'HOMING' | 'WAVE' | 'CURVE' | 'BOUNCE' | 'SPLIT';
            speed: number;
            scale: number;
            explicitKind?: EnergyBulletKind;
            isBonus?: boolean;
            isDanger?: boolean;
            preserveTint?: boolean;
        }
    ): ResolvedEnergyBullet {
        const tm = scene.textures;
        this.activeManagers.add(tm);

        let kind: EnergyBulletKind;
        if (params.explicitKind) {
            kind = params.explicitKind;
        } else if (params.isBonus) {
            kind = 'bonus';
        } else if (params.behavior === 'SPLIT') {
            kind = 'split';
        } else if (params.behavior === 'HOMING' || params.texture === 'missile') {
            kind = 'homing';
        } else if (params.isDanger || params.behavior === 'BOUNCE') {
            kind = 'danger';
        } else if (params.scale >= 1.35 || params.texture === 'bullet_large') {
            kind = 'large';
        } else if (params.speed >= 285 || params.texture === 'spindle' || params.texture === 'laser') {
            kind = 'fast';
        } else {
            kind = 'normal';
        }

        // Use canonical spec color by default; allow choreography / custom theme colors when explicitly distinct
        let bakedColor = DEFAULT_ENERGY_COLORS[kind];
        if (params.preserveTint && params.tint !== 0xffffff && kind !== 'bonus' && kind !== 'split') {
            bakedColor = params.tint;
        }

        const textureKey = this.getOrCreateTexture(tm, kind, bakedColor);
        const retinaFactor = 2.0;

        // Large sonic rings are baked on a 96x96 canvas (base radius bigger) so normalize scale nicely
        const displayScale = kind === 'large'
            ? (params.scale / retinaFactor) * 0.92
            : (params.scale / retinaFactor);

        return {
            textureKey,
            displayScale,
            retinaFactor,
            tintOverride: 0xffffff,
        };
    }

    private static getOrCreateTexture(
        tm: Phaser.Textures.TextureManager,
        kind: EnergyBulletKind,
        color: number
    ): string {
        const glowBucket = Math.round(this.glowIntensity);
        const colorHex = (color & 0xffffff).toString(16).padStart(6, '0');
        const key = `neon_e_${kind}_${colorHex}_g${glowBucket}`;
        if (tm.exists(key)) return key;

        const size = kind === 'large' ? 96 : (kind === 'fast' ? 84 : 72);
        const canvasTex = tm.createCanvas(key, size, size);
        if (!canvasTex) return 'bullet';

        const ctx = canvasTex.getContext();
        ctx.clearRect(0, 0, size, size);

        const glowFactor = this.glowIntensity / 100; // 0.0 .. 1.0
        this.drawBullet(ctx, kind, size, color, glowFactor);

        canvasTex.refresh();
        return key;
    }

    private static drawBullet(
        ctx: CanvasRenderingContext2D,
        kind: EnergyBulletKind,
        size: number,
        color: number,
        glow: number
    ): void {
        const cx = size / 2;
        const cy = size / 2;
        const colHex = hexFromNumber(color);

        // Shared helper for Layer 3: Outer Radial Energy Halo (never part of hitbox)
        const drawHalo = (radius: number, centerX = cx, centerY = cy) => {
            if (glow <= 0.01) return;
            ctx.save();
            const grad = ctx.createRadialGradient(centerX, centerY, radius * 0.18, centerX, centerY, radius);
            grad.addColorStop(0, rgbaFromNumber(color, 0.52 * glow));
            grad.addColorStop(0.48, rgbaFromNumber(color, 0.24 * glow));
            grad.addColorStop(1, rgbaFromNumber(color, 0));
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        };

        switch (kind) {
            case 'normal': {
                // Yellow glowing circular energy particle
                // Layer 3: Halo
                drawHalo(30);

                // Layer 2: Colored outer energy ring
                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 10 * glow;
                ctx.fillStyle = rgbaFromNumber(color, 0.34);
                ctx.beginPath();
                ctx.arc(cx, cy, 15.5, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = colHex;
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.arc(cx, cy, 14.5, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();

                // Layer 1: High-brightness pure white solid core (exact 1:1 hitbox r=6 world -> 12px @2x)
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(cx, cy, 10.5, 0, Math.PI * 2);
                ctx.fill();
                break;
            }

            case 'fast': {
                // Cyan-blue sleek diamond pointing +X with short glowing energy trail (-X)
                drawHalo(30, cx + 2, cy);

                // Short directional tapered trail behind diamond (-X)
                ctx.save();
                const trailGrad = ctx.createLinearGradient(cx - 34, cy, cx - 2, cy);
                trailGrad.addColorStop(0, rgbaFromNumber(color, 0));
                trailGrad.addColorStop(0.55, rgbaFromNumber(color, 0.42 + 0.25 * glow));
                trailGrad.addColorStop(1, rgbaFromNumber(color, 0.92));
                ctx.fillStyle = trailGrad;
                ctx.beginPath();
                ctx.moveTo(cx - 2, cy - 8.5);
                ctx.lineTo(cx - 35, cy);
                ctx.lineTo(cx - 2, cy + 8.5);
                ctx.closePath();
                ctx.fill();
                ctx.restore();

                // Layer 2: Crisp cyan diamond outer frame
                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 10 * glow;
                ctx.fillStyle = rgbaFromNumber(color, 0.35);
                ctx.strokeStyle = colHex;
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.moveTo(cx + 22, cy);
                ctx.lineTo(cx + 1, cy - 12);
                ctx.lineTo(cx - 15, cy);
                ctx.lineTo(cx + 1, cy + 12);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();

                // Layer 1: Pure white solid diamond core
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.moveTo(cx + 14.5, cy);
                ctx.lineTo(cx + 1, cy - 7.2);
                ctx.lineTo(cx - 9, cy);
                ctx.lineTo(cx + 1, cy + 7.2);
                ctx.closePath();
                ctx.fill();
                break;
            }

            case 'homing': {
                // Orange directional notched arrowhead triangle pointing +X
                drawHalo(30);

                // Layer 2: Sharp orange directional hull + twin wing glow
                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 11 * glow;
                ctx.fillStyle = rgbaFromNumber(color, 0.38);
                ctx.strokeStyle = colHex;
                ctx.lineWidth = 3.4;
                ctx.lineJoin = 'round';
                ctx.beginPath();
                ctx.moveTo(cx + 22, cy);
                ctx.lineTo(cx - 15, cy - 16);
                ctx.lineTo(cx - 8, cy);
                ctx.lineTo(cx - 15, cy + 16);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();

                // Layer 1: Pure white solid triangular core
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.moveTo(cx + 14, cy);
                ctx.lineTo(cx - 8, cy - 9);
                ctx.lineTo(cx - 4, cy);
                ctx.lineTo(cx - 8, cy + 9);
                ctx.closePath();
                ctx.fill();
                break;
            }

            case 'large': {
                // Purple concentric sonic wave rings
                drawHalo(44);

                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 12 * glow;

                // Outer sonic wave ring (segmented pulsing waveform arcs)
                ctx.strokeStyle = rgbaFromNumber(color, 0.85);
                ctx.lineWidth = 3.2;
                for (let i = 0; i < 4; i++) {
                    const a0 = i * (Math.PI / 2) + 0.18;
                    const a1 = (i + 1) * (Math.PI / 2) - 0.18;
                    ctx.beginPath();
                    ctx.arc(cx, cy, 31, a0, a1);
                    ctx.stroke();
                }

                // Mid solid sonic ring
                ctx.fillStyle = rgbaFromNumber(color, 0.25);
                ctx.beginPath();
                ctx.arc(cx, cy, 23, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = colHex;
                ctx.lineWidth = 3.5;
                ctx.beginPath();
                ctx.arc(cx, cy, 22, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();

                // Layer 1: High-brightness solid white core
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(cx, cy, 13.5, 0, Math.PI * 2);
                ctx.fill();
                break;
            }

            case 'split': {
                // Pink hexagonal digital crystal with internal circuit facets
                drawHalo(32);

                const hexPts = (r: number) => {
                    const pts: [number, number][] = [];
                    for (let i = 0; i < 6; i++) {
                        const a = (Math.PI / 3) * i - Math.PI / 6;
                        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
                    }
                    return pts;
                };

                const outer = hexPts(19.5);
                const inner = hexPts(11.2);

                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 12 * glow;
                ctx.fillStyle = rgbaFromNumber(color, 0.34);
                ctx.strokeStyle = colHex;
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                outer.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Digital crystal facet spokes connecting corners to core
                ctx.strokeStyle = rgbaFromNumber(color, 0.8);
                ctx.lineWidth = 1.6;
                for (let i = 0; i < 6; i++) {
                    ctx.beginPath();
                    ctx.moveTo(outer[i][0], outer[i][1]);
                    ctx.lineTo(inner[i][0], inner[i][1]);
                    ctx.stroke();
                }
                ctx.restore();

                // Layer 1: Pure white solid hexagonal core
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                inner.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
                ctx.closePath();
                ctx.fill();
                break;
            }

            case 'bonus': {
                // Golden Star Music Note (special high-reward graze target!)
                drawHalo(34);

                // Layer 2: Radiant golden 4-point star emblem + outer sparkle ring
                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 14 * glow;

                // Subtle dashed golden aura ring
                ctx.strokeStyle = rgbaFromNumber(color, 0.72);
                ctx.lineWidth = 2.0;
                ctx.setLineDash([6, 5]);
                ctx.beginPath();
                ctx.arc(cx, cy, 21, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);

                // 4-point golden star frame
                ctx.fillStyle = rgbaFromNumber(color, 0.48);
                ctx.strokeStyle = colHex;
                ctx.lineWidth = 3.0;
                ctx.beginPath();
                for (let i = 0; i < 8; i++) {
                    const a = i * (Math.PI / 4) - Math.PI / 2;
                    const r = i % 2 === 0 ? 20 : 8.5;
                    const px = cx + Math.cos(a) * r;
                    const py = cy + Math.sin(a) * r;
                    if (i === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();

                // Layer 1: Crisp bright white music note core (♪ silhouette + bright center)
                ctx.save();
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 3.4;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                // Note head
                ctx.beginPath();
                ctx.ellipse(cx - 3.2, cy + 5.5, 5.8, 4.4, -0.32, 0, Math.PI * 2);
                ctx.fill();
                // Stem + flag
                ctx.beginPath();
                ctx.moveTo(cx + 1.8, cy + 4.5);
                ctx.lineTo(cx + 1.8, cy - 9.5);
                ctx.quadraticCurveTo(cx + 10.5, cy - 7.5, cx + 8.5, cy - 1.5);
                ctx.stroke();
                ctx.restore();
                break;
            }

            case 'danger': {
                // Red sharp diamond with crimson hazard corner brackets [ ◇ ]
                drawHalo(33);

                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 12 * glow;

                // Outer hazard warning brackets (4 corner L-ticks)
                const b = 20;
                const leg = 7.5;
                ctx.strokeStyle = colHex;
                ctx.lineWidth = 2.8;
                const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
                for (const [sx, sy] of corners) {
                    const kx = cx + sx * b;
                    const ky = cy + sy * b;
                    ctx.beginPath();
                    ctx.moveTo(kx - sx * leg, ky);
                    ctx.lineTo(kx, ky);
                    ctx.lineTo(kx, ky - sy * leg);
                    ctx.stroke();
                }

                // Inner sharp crimson diamond body
                ctx.fillStyle = rgbaFromNumber(color, 0.42);
                ctx.strokeStyle = colHex;
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.moveTo(cx, cy - 16);
                ctx.lineTo(cx + 16, cy);
                ctx.lineTo(cx, cy + 16);
                ctx.lineTo(cx - 16, cy);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();

                // Layer 1: Blazing pure white core
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.moveTo(cx, cy - 9.5);
                ctx.lineTo(cx + 9.5, cy);
                ctx.lineTo(cx, cy + 9.5);
                ctx.lineTo(cx - 9.5, cy);
                ctx.closePath();
                ctx.fill();
                break;
            }
        }
    }
}
