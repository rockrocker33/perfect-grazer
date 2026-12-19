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

function blendColor(colorA: number, colorB: number, t: number): number {
    const k = Math.max(0, Math.min(1, t));
    const rA = (colorA >> 16) & 255;
    const gA = (colorA >> 8) & 255;
    const bA = colorA & 255;
    const rB = (colorB >> 16) & 255;
    const gB = (colorB >> 8) & 255;
    const bB = colorB & 255;
    const r = Math.round(rA + (rB - rA) * k);
    const g = Math.round(gA + (gB - gA) * k);
    const b = Math.round(bA + (bB - bA) * k);
    return (r << 16) | (g << 8) | b;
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
        const deepRimColor = blendColor(color, 0x090612, 0.42);
        const brightBodyColor = blendColor(color, 0xffffff, 0.22);
        const coreTintColor = blendColor(color, 0xffffff, 0.84);

        // Shared helper for Layer 3: Restrained Low-Opacity Outer Soft Glow (keeps dense curtains sharp!)
        const drawHalo = (radius: number, centerX = cx, centerY = cy) => {
            if (glow <= 0.01) return;
            ctx.save();
            const grad = ctx.createRadialGradient(centerX, centerY, radius * 0.24, centerX, centerY, radius);
            grad.addColorStop(0, rgbaFromNumber(color, 0.29 * glow));
            grad.addColorStop(0.52, rgbaFromNumber(color, 0.11 * glow));
            grad.addColorStop(1, rgbaFromNumber(color, 0));
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        };

        switch (kind) {
            case 'normal': {
                // Dimensional 3-layer energy orb (Yellow default):
                // Layer 3: Restrained low-opacity soft outer glow
                drawHalo(27);

                // Layer 2: Saturated 3D shaded orb body (rich primary hue -> deeper rim -> crisp edge)
                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 5.5 * glow;
                const bodyGrad = ctx.createRadialGradient(cx - 2.6, cy - 2.6, 2.5, cx, cy, 16);
                bodyGrad.addColorStop(0, hexFromNumber(brightBodyColor));
                bodyGrad.addColorStop(0.58, colHex);
                bodyGrad.addColorStop(0.9, hexFromNumber(deepRimColor));
                bodyGrad.addColorStop(1, rgbaFromNumber(color, 0.92));
                ctx.fillStyle = bodyGrad;
                ctx.beginPath();
                ctx.arc(cx, cy, 15.6, 0, Math.PI * 2);
                ctx.fill();

                // Crisp rim highlight for sharp silhouette separation against overlapping bullets
                ctx.strokeStyle = rgbaFromNumber(brightBodyColor, 0.9);
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(cx, cy, 15.0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();

                // Layer 1: High-brightness white-yellow solid core (1:1 hitbox alignment) + subtle 3D specular glint
                const coreGrad = ctx.createRadialGradient(cx - 1.5, cy - 1.5, 1, cx, cy, 10.6);
                coreGrad.addColorStop(0, '#ffffff');
                coreGrad.addColorStop(0.68, hexFromNumber(coreTintColor));
                coreGrad.addColorStop(1, rgbaFromNumber(brightBodyColor, 0.92));
                ctx.fillStyle = coreGrad;
                ctx.beginPath();
                ctx.arc(cx, cy, 10.2, 0, Math.PI * 2);
                ctx.fill();

                // Tiny crisp upper-left specular dot reinforcing orb dimensionality
                ctx.fillStyle = 'rgba(255,255,255,0.92)';
                ctx.beginPath();
                ctx.arc(cx - 3.6, cy - 3.6, 2.2, 0, Math.PI * 2);
                ctx.fill();
                break;
            }

            case 'fast': {
                // Sleek cyan-blue spearhead diamond pointing +X with stabilizer notches & tight energy wake
                drawHalo(27, cx + 2, cy);

                // Tapered directional wake behind spearhead (-X)
                ctx.save();
                const trailGrad = ctx.createLinearGradient(cx - 34, cy, cx - 2, cy);
                trailGrad.addColorStop(0, rgbaFromNumber(color, 0));
                trailGrad.addColorStop(0.55, rgbaFromNumber(color, 0.36 + 0.16 * glow));
                trailGrad.addColorStop(1, rgbaFromNumber(brightBodyColor, 0.85));
                ctx.fillStyle = trailGrad;
                ctx.beginPath();
                ctx.moveTo(cx - 3, cy - 7.5);
                ctx.lineTo(cx - 34, cy);
                ctx.lineTo(cx - 3, cy + 7.5);
                ctx.closePath();
                ctx.fill();
                ctx.restore();

                // Layer 2: Dimensional faceted spearhead body (distinct elongated silhouette)
                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 6 * glow;
                const fastGrad = ctx.createLinearGradient(cx - 16, cy - 12, cx + 24, cy + 12);
                fastGrad.addColorStop(0, hexFromNumber(deepRimColor));
                fastGrad.addColorStop(0.5, colHex);
                fastGrad.addColorStop(1, hexFromNumber(brightBodyColor));
                ctx.fillStyle = fastGrad;
                ctx.strokeStyle = hexFromNumber(brightBodyColor);
                ctx.lineWidth = 2.4;
                ctx.lineJoin = 'miter';
                ctx.beginPath();
                ctx.moveTo(cx + 24, cy);
                ctx.lineTo(cx + 2, cy - 11.5);
                ctx.lineTo(cx - 6, cy - 6.5);
                ctx.lineTo(cx - 16, cy);
                ctx.lineTo(cx - 6, cy + 6.5);
                ctx.lineTo(cx + 2, cy + 11.5);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Lower-half subtle shading facet for beveled 3D crystal spear look
                ctx.fillStyle = rgbaFromNumber(deepRimColor, 0.42);
                ctx.beginPath();
                ctx.moveTo(cx + 24, cy);
                ctx.lineTo(cx + 2, cy + 11.5);
                ctx.lineTo(cx - 16, cy);
                ctx.closePath();
                ctx.fill();
                ctx.restore();

                // Layer 1: Razor-bright white-tinted spearhead core
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.moveTo(cx + 16, cy);
                ctx.lineTo(cx + 1.5, cy - 6.4);
                ctx.lineTo(cx - 9, cy);
                ctx.lineTo(cx + 1.5, cy + 6.4);
                ctx.closePath();
                ctx.fill();
                break;
            }

            case 'homing': {
                // Swept orange delta chevron / twin-tail tracking arrow pointing +X
                drawHalo(27);

                // Layer 2: Distinct swept chevron body with dark inner bevel & crisp edge
                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 6.5 * glow;
                const homGrad = ctx.createLinearGradient(cx - 16, cy, cx + 23, cy);
                homGrad.addColorStop(0, hexFromNumber(deepRimColor));
                homGrad.addColorStop(0.45, colHex);
                homGrad.addColorStop(1, hexFromNumber(brightBodyColor));
                ctx.fillStyle = homGrad;
                ctx.strokeStyle = hexFromNumber(brightBodyColor);
                ctx.lineWidth = 2.6;
                ctx.lineJoin = 'round';
                ctx.beginPath();
                ctx.moveTo(cx + 23, cy);
                ctx.lineTo(cx - 14, cy - 16.5);
                ctx.lineTo(cx - 7, cy - 3.5);
                ctx.lineTo(cx - 13, cy);
                ctx.lineTo(cx - 7, cy + 3.5);
                ctx.lineTo(cx - 14, cy + 16.5);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Lower wing darker facet for sharp directional volume
                ctx.fillStyle = rgbaFromNumber(deepRimColor, 0.44);
                ctx.beginPath();
                ctx.moveTo(cx + 23, cy);
                ctx.lineTo(cx - 13, cy);
                ctx.lineTo(cx - 7, cy + 3.5);
                ctx.lineTo(cx - 14, cy + 16.5);
                ctx.closePath();
                ctx.fill();
                ctx.restore();

                // Layer 1: High-brightness white-gold tracking arrowhead core
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.moveTo(cx + 14.5, cy);
                ctx.lineTo(cx - 7.5, cy - 8.8);
                ctx.lineTo(cx - 3.5, cy);
                ctx.lineTo(cx - 7.5, cy + 8.8);
                ctx.closePath();
                ctx.fill();
                break;
            }

            case 'large': {
                // Purple notched sonic resonator orb with 4 outer frequency arcs & 3D body
                drawHalo(39);

                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 7 * glow;

                // Outer segmented sonic wave ring with 4 cardinal micro-fins
                ctx.strokeStyle = rgbaFromNumber(brightBodyColor, 0.88);
                ctx.lineWidth = 3.0;
                for (let i = 0; i < 4; i++) {
                    const a0 = i * (Math.PI / 2) + 0.20;
                    const a1 = (i + 1) * (Math.PI / 2) - 0.20;
                    ctx.beginPath();
                    ctx.arc(cx, cy, 31, a0, a1);
                    ctx.stroke();

                    // Small radial frequency fin at midpoint of each arc
                    const midA = (a0 + a1) * 0.5;
                    ctx.beginPath();
                    ctx.moveTo(cx + Math.cos(midA) * 26.5, cy + Math.sin(midA) * 26.5);
                    ctx.lineTo(cx + Math.cos(midA) * 34.5, cy + Math.sin(midA) * 34.5);
                    ctx.stroke();
                }

                // Layer 2: Dimensional 3D shaded purple orb body
                const largeGrad = ctx.createRadialGradient(cx - 4, cy - 4, 4, cx, cy, 23);
                largeGrad.addColorStop(0, hexFromNumber(brightBodyColor));
                largeGrad.addColorStop(0.62, colHex);
                largeGrad.addColorStop(1, hexFromNumber(deepRimColor));
                ctx.fillStyle = largeGrad;
                ctx.beginPath();
                ctx.arc(cx, cy, 22.5, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = hexFromNumber(brightBodyColor);
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.arc(cx, cy, 22, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();

                // Layer 1: High-brightness lilac-white core + specular glint
                const largeCore = ctx.createRadialGradient(cx - 2, cy - 2, 1.5, cx, cy, 13.5);
                largeCore.addColorStop(0, '#ffffff');
                largeCore.addColorStop(0.72, hexFromNumber(coreTintColor));
                largeCore.addColorStop(1, rgbaFromNumber(brightBodyColor, 0.92));
                ctx.fillStyle = largeCore;
                ctx.beginPath();
                ctx.arc(cx, cy, 13.2, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = 'rgba(255,255,255,0.92)';
                ctx.beginPath();
                ctx.arc(cx - 4.5, cy - 4.5, 2.8, 0, Math.PI * 2);
                ctx.fill();
                break;
            }

            case 'split': {
                // Pink 6-faceted hexagonal digital crystal with alternating 3D bevel faces
                drawHalo(28);

                const hexPts = (r: number) => {
                    const pts: [number, number][] = [];
                    for (let i = 0; i < 6; i++) {
                        const a = (Math.PI / 3) * i - Math.PI / 6;
                        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
                    }
                    return pts;
                };

                const outer = hexPts(19.5);
                const inner = hexPts(11.0);

                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 6.5 * glow;

                // Draw alternating light/dark beveled crystal facets for unmistakable cut-gem depth
                for (let i = 0; i < 6; i++) {
                    const next = (i + 1) % 6;
                    ctx.fillStyle = i % 2 === 0
                        ? hexFromNumber(colHex === '#ff4da6' ? 0xff62b3 : brightBodyColor)
                        : hexFromNumber(deepRimColor);
                    ctx.beginPath();
                    ctx.moveTo(inner[i][0], inner[i][1]);
                    ctx.lineTo(outer[i][0], outer[i][1]);
                    ctx.lineTo(outer[next][0], outer[next][1]);
                    ctx.lineTo(inner[next][0], inner[next][1]);
                    ctx.closePath();
                    ctx.fill();
                }

                // Crisp hexagonal outer frame & facet ridges
                ctx.strokeStyle = hexFromNumber(brightBodyColor);
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                outer.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
                ctx.closePath();
                ctx.stroke();

                ctx.strokeStyle = rgbaFromNumber(brightBodyColor, 0.82);
                ctx.lineWidth = 1.4;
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
                // Golden Star Music Note (3x Graze Score & Heat — unmistakably luminous emblem)
                drawHalo(32);

                // Layer 2: Dimensional golden 4-point star emblem + subtle dashed rhythm ring
                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 9 * glow;

                ctx.strokeStyle = rgbaFromNumber(brightBodyColor, 0.78);
                ctx.lineWidth = 2.0;
                ctx.setLineDash([6, 4.5]);
                ctx.beginPath();
                ctx.arc(cx, cy, 21.5, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);

                const starGrad = ctx.createRadialGradient(cx - 2, cy - 2, 2, cx, cy, 20.5);
                starGrad.addColorStop(0, '#fff7cc');
                starGrad.addColorStop(0.45, colHex);
                starGrad.addColorStop(1, '#b45309');
                ctx.fillStyle = starGrad;
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                for (let i = 0; i < 8; i++) {
                    const a = i * (Math.PI / 4) - Math.PI / 2;
                    const r = i % 2 === 0 ? 20.5 : 9.2;
                    const px = cx + Math.cos(a) * r;
                    const py = cy + Math.sin(a) * r;
                    if (i === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();

                // Subtle dark contrast backing behind ♪ so the white note silhouette pops immediately
                ctx.save();
                ctx.fillStyle = 'rgba(42,20,4,0.55)';
                ctx.beginPath();
                ctx.arc(cx + 0.5, cy + 0.5, 11.2, 0, Math.PI * 2);
                ctx.fill();

                // Layer 1: Crisp bright white music note core (♪)
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 3.5;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.beginPath();
                ctx.ellipse(cx - 3.2, cy + 5.5, 5.8, 4.4, -0.32, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(cx + 1.8, cy + 4.5);
                ctx.lineTo(cx + 1.8, cy - 9.5);
                ctx.quadraticCurveTo(cx + 10.5, cy - 7.5, cx + 8.5, cy - 1.5);
                ctx.stroke();
                ctx.restore();
                break;
            }

            case 'danger': {
                // High-contrast crimson hazard diamond with sharp corner reticle brackets [ ◇ ]
                drawHalo(29);

                ctx.save();
                ctx.shadowColor = colHex;
                ctx.shadowBlur = 7 * glow;

                // Outer hazard warning brackets (4 crisp corner L-ticks for silhouette recognition)
                const b = 20.5;
                const leg = 7.8;
                ctx.strokeStyle = hexFromNumber(brightBodyColor);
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

                // Layer 2: Dimensional beveled crimson diamond body
                const dangerGrad = ctx.createRadialGradient(cx - 2, cy - 2, 2, cx, cy, 17);
                dangerGrad.addColorStop(0, hexFromNumber(brightBodyColor));
                dangerGrad.addColorStop(0.55, colHex);
                dangerGrad.addColorStop(1, hexFromNumber(deepRimColor));
                ctx.fillStyle = dangerGrad;
                ctx.strokeStyle = hexFromNumber(brightBodyColor);
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.moveTo(cx, cy - 16.5);
                ctx.lineTo(cx + 16.5, cy);
                ctx.lineTo(cx, cy + 16.5);
                ctx.lineTo(cx - 16.5, cy);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();

                // Layer 1: Blazing pure white core diamond
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.moveTo(cx, cy - 9.4);
                ctx.lineTo(cx + 9.4, cy);
                ctx.lineTo(cx, cy + 9.4);
                ctx.lineTo(cx - 9.4, cy);
                ctx.closePath();
                ctx.fill();
                break;
            }
        }
    }
}
