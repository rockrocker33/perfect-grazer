import Phaser from 'phaser';

export type GlyphTier = 'S' | 'M' | 'L' | 'XL';

interface GlyphPool {
    S: string[];
    M: string[];
    L: string[];
    XL: string[];
    missile: string[];
    spindle: string[];
    laser: string[];
}

// 100% universally supported characters across Windows/macOS/Linux monospace & sans fonts
// Ordered from minimal 1-2 strokes (S) -> medium 3-4 strokes (M) -> dense garbled Mojibake/runes (L/XL)
const TIER_S_CHARS = ['¬', '×', '÷', '±', '†', '¡', '¿', '├', '┴', '┼'];
const TIER_M_CHARS = ['Ø', 'Þ', 'Ð', 'Æ', '¥', '§', '¶', 'Ψ', 'Ω', 'Ξ', 'Φ', 'Д'];
const TIER_L_CHARS = ['Ж', 'Щ', 'Ф', 'Я', 'Œ', '‡', '¤', 'Ψ', 'Ω', 'Æ', '§', 'Ð'];
const TIER_XL_CHARS = ['Ж', 'Щ', 'Ψ', '¤'];

const FONT_STACK = '900 {size}px Consolas, "Courier New", "Segoe UI", Arial, monospace';

/**
 * Generates crisp 2x-retina procedural corrupted-symbol / glitch-glyph bullet textures
 * directly into Phaser's TextureManager once at scene startup (zero per-frame cost).
 * All textures are pure white + bright neon glow so Bullet.setTint() colors them vibrantly.
 */
export class BulletGlyphFactory {
    private static registeredPools = new WeakMap<Phaser.Textures.TextureManager, GlyphPool>();

    public static ensureGlyphTextures(scene: Phaser.Scene): GlyphPool {
        const tm = scene.textures;
        const existing = this.registeredPools.get(tm);
        if (existing) return existing;

        const pool: GlyphPool = {
            S: [],
            M: [],
            L: [],
            XL: [],
            missile: [],
            spindle: [],
            laser: [],
        };

        // 1. Tier S (Small bullets: 1-2 clean bold strokes, minimal & ultra-readable)
        TIER_S_CHARS.forEach((ch, idx) => {
            const key = `glyph_s_${idx}`;
            if (!tm.exists(key)) {
                this.createCanvasTexture(tm, key, 48, 48, (ctx) => {
                    this.drawGlowChar(ctx, ch, 24, 25, 34, 7, 1.4);
                });
            }
            pool.S.push(key);
        });

        // 2. Tier M (Medium bullets: 3-4 stroke garbled / Mojibake symbols + subtle glitch tick)
        TIER_M_CHARS.forEach((ch, idx) => {
            const key = `glyph_m_${idx}`;
            if (!tm.exists(key)) {
                this.createCanvasTexture(tm, key, 48, 48, (ctx) => {
                    this.drawGlowChar(ctx, ch, 24, 25, 29, 6);
                    // Subtle single glitch bar / slash accent
                    ctx.save();
                    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
                    ctx.lineWidth = 1.6;
                    ctx.shadowColor = '#ffffff';
                    ctx.shadowBlur = 4;
                    if (idx % 3 === 0) {
                        // Diagonal slash
                        ctx.beginPath();
                        ctx.moveTo(10, 36);
                        ctx.lineTo(38, 12);
                        ctx.stroke();
                    } else if (idx % 3 === 1) {
                        // Top/bottom broken bracket ticks
                        ctx.beginPath();
                        ctx.moveTo(11, 9);
                        ctx.lineTo(20, 9);
                        ctx.moveTo(28, 39);
                        ctx.lineTo(37, 39);
                        ctx.stroke();
                    } else {
                        // Horizontal glitch offset cut
                        ctx.beginPath();
                        ctx.moveTo(8, 24);
                        ctx.lineTo(40, 24);
                        ctx.stroke();
                    }
                    ctx.restore();
                });
            }
            pool.M.push(key);
        });

        // 3. Tier L (Large bullets: 5-7+ complex corrupted rune glyphs + geometric sigil framing)
        TIER_L_CHARS.forEach((ch, idx) => {
            const key = `glyph_l_${idx}`;
            if (!tm.exists(key)) {
                this.createCanvasTexture(tm, key, 56, 56, (ctx) => {
                    const cx = 28, cy = 28;
                    ctx.save();
                    ctx.strokeStyle = '#ffffff';
                    ctx.shadowColor = '#ffffff';
                    ctx.shadowBlur = 5;

                    // Outer complex frame variant (corrupted diamond / broken hex / corner brackets / double cross)
                    ctx.lineWidth = 1.8;
                    if (idx % 4 === 0) {
                        // Broken diamond frame + cardinal ticks
                        this.strokeBrokenPolygon(ctx, cx, cy, 22, 4, Math.PI / 4);
                        this.drawCardinalTicks(ctx, cx, cy, 17, 24);
                    } else if (idx % 4 === 1) {
                        // Broken hexagon rune ring + diagonal slashes
                        this.strokeBrokenPolygon(ctx, cx, cy, 22, 6, 0);
                        ctx.beginPath();
                        ctx.moveTo(10, 10); ctx.lineTo(18, 18);
                        ctx.moveTo(46, 46); ctx.lineTo(38, 38);
                        ctx.stroke();
                    } else if (idx % 4 === 2) {
                        // Corrupted double bracket cage + crossbars
                        ctx.beginPath();
                        ctx.moveTo(15, 7); ctx.lineTo(7, 7); ctx.lineTo(7, 49); ctx.lineTo(15, 49);
                        ctx.moveTo(41, 7); ctx.lineTo(49, 7); ctx.lineTo(49, 49); ctx.lineTo(41, 49);
                        ctx.moveTo(7, 21); ctx.lineTo(14, 21);
                        ctx.moveTo(42, 35); ctx.lineTo(49, 35);
                        ctx.stroke();
                    } else {
                        // Broken double circle + orbital glitch dots
                        ctx.beginPath();
                        ctx.arc(cx, cy, 22, 0.2, Math.PI * 0.85);
                        ctx.stroke();
                        ctx.beginPath();
                        ctx.arc(cx, cy, 22, Math.PI + 0.2, Math.PI * 1.85);
                        ctx.stroke();
                        this.drawCardinalTicks(ctx, cx, cy, 18, 25);
                    }

                    // Double-exposed glitch overlay character (subtle chromatic offset echo)
                    ctx.globalAlpha = 0.45;
                    this.drawGlowChar(ctx, TIER_S_CHARS[idx % TIER_S_CHARS.length], cx + 4, cy - 3, 22, 2);
                    ctx.globalAlpha = 1.0;
                    this.drawGlowChar(ctx, ch, cx, cy + 1, 28, 6);
                    ctx.restore();
                });
            }
            pool.L.push(key);
        });

        // 4. Tier XL (Huge bullets e.g. Prism Core: intricate arcane/corrupted multi-layer data seal)
        TIER_XL_CHARS.forEach((ch, idx) => {
            const key = `glyph_xl_${idx}`;
            if (!tm.exists(key)) {
                this.createCanvasTexture(tm, key, 96, 96, (ctx) => {
                    const cx = 48, cy = 48;
                    ctx.save();
                    ctx.strokeStyle = '#ffffff';
                    ctx.shadowColor = '#ffffff';
                    ctx.shadowBlur = 7;

                    // Outer octagonal segmented rune ring
                    ctx.lineWidth = 2.2;
                    this.strokeBrokenPolygon(ctx, cx, cy, 41, 8, Math.PI / 8);

                    // Inner rotated star-square
                    ctx.lineWidth = 1.6;
                    this.strokePolygon(ctx, cx, cy, 31, 4, 0);
                    this.strokePolygon(ctx, cx, cy, 31, 4, Math.PI / 4);

                    // Fine glitch scanlines & crosshairs
                    this.drawCardinalTicks(ctx, cx, cy, 34, 45);
                    ctx.lineWidth = 1.3;
                    ctx.beginPath();
                    ctx.moveTo(14, 34); ctx.lineTo(82, 34);
                    ctx.moveTo(14, 62); ctx.lineTo(82, 62);
                    ctx.stroke();

                    // Layered central mojibake sigil
                    ctx.globalAlpha = 0.5;
                    this.drawGlowChar(ctx, TIER_M_CHARS[(idx * 3) % TIER_M_CHARS.length], cx - 5, cy + 3, 34, 3);
                    ctx.globalAlpha = 1.0;
                    this.drawGlowChar(ctx, ch, cx, cy + 2, 42, 8);
                    ctx.restore();
                });
            }
            pool.XL.push(key);
        });

        // 5. Directional Homing Missile Glyphs (pointing RIGHT along +X)
        const missileGlyphs = ['»', '¤', 'Þ'];
        missileGlyphs.forEach((ch, idx) => {
            const key = `glyph_missile_${idx}`;
            if (!tm.exists(key)) {
                this.createCanvasTexture(tm, key, 56, 44, (ctx) => {
                    ctx.save();
                    ctx.strokeStyle = '#ffffff';
                    ctx.fillStyle = '#ffffff';
                    ctx.shadowColor = '#ffffff';
                    ctx.shadowBlur = 6;
                    ctx.lineWidth = 2.4;

                    // Sharp directional chevron rune frame pointing right
                    ctx.beginPath();
                    ctx.moveTo(50, 22);
                    ctx.lineTo(14, 7);
                    ctx.lineTo(22, 22);
                    ctx.lineTo(14, 37);
                    ctx.closePath();
                    ctx.stroke();

                    // Trailing glitch tail bars
                    ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.moveTo(4, 15); ctx.lineTo(13, 15);
                    ctx.moveTo(2, 22); ctx.lineTo(16, 22);
                    ctx.moveTo(4, 29); ctx.lineTo(13, 29);
                    ctx.stroke();

                    // Central symbol
                    this.drawGlowChar(ctx, ch, 28, 23, 18, 4);
                    ctx.restore();
                });
            }
            pool.missile.push(key);
        });

        // 6. Directional Sniper Spindle Glyphs (pointing RIGHT along +X)
        const spindleGlyphs = ['†', '‡', 'Ψ'];
        spindleGlyphs.forEach((ch, idx) => {
            const key = `glyph_spindle_${idx}`;
            if (!tm.exists(key)) {
                this.createCanvasTexture(tm, key, 64, 28, (ctx) => {
                    ctx.save();
                    ctx.strokeStyle = '#ffffff';
                    ctx.shadowColor = '#ffffff';
                    ctx.shadowBlur = 6;
                    ctx.lineWidth = 2.2;

                    // Lance needle outline
                    ctx.beginPath();
                    ctx.moveTo(60, 14);
                    ctx.lineTo(32, 4);
                    ctx.lineTo(6, 14);
                    ctx.lineTo(32, 24);
                    ctx.closePath();
                    ctx.stroke();

                    // Center rune
                    this.drawGlowChar(ctx, ch, 32, 15, 16, 4);
                    ctx.restore();
                });
            }
            pool.spindle.push(key);
        });

        // 7. Elongated Wave Laser Glyphs (horizontal corrupted code stream)
        const laserStrings = ['≡§≡', '÷╬÷', '¬Ж¬'];
        laserStrings.forEach((str, idx) => {
            const key = `glyph_laser_${idx}`;
            if (!tm.exists(key)) {
                this.createCanvasTexture(tm, key, 72, 20, (ctx) => {
                    ctx.save();
                    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
                    ctx.shadowColor = '#ffffff';
                    ctx.shadowBlur = 5;
                    ctx.lineWidth = 1.4;
                    ctx.beginPath();
                    ctx.moveTo(4, 10);
                    ctx.lineTo(68, 10);
                    ctx.stroke();
                    this.drawGlowChar(ctx, str, 36, 11, 15, 4);
                    ctx.restore();
                });
            }
            pool.laser.push(key);
        });

        this.registeredPools.set(tm, pool);
        return pool;
    }

    /**
     * Resolve which procedural glyph texture + retina scale adjustment to use for a bullet call.
     */
    public static resolveGlyph(
        scene: Phaser.Scene,
        requestedTexture: string,
        requestedScale: number
    ): { textureKey: string; displayScale: number; retinaFactor: number } {
        const pool = this.ensureGlyphTextures(scene);
        const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

        if (requestedTexture === 'missile') {
            return { textureKey: pick(pool.missile), displayScale: requestedScale * 0.5, retinaFactor: 2.0 };
        }
        if (requestedTexture === 'spindle') {
            return { textureKey: pick(pool.spindle), displayScale: requestedScale * 0.55, retinaFactor: 1.8 };
        }
        if (requestedTexture === 'laser') {
            return { textureKey: pick(pool.laser), displayScale: requestedScale * 0.55, retinaFactor: 1.8 };
        }
        if (requestedTexture === 'flare_core' || requestedScale > 1.4) {
            // Huge core bullet -> XL intricate arcane seal (96x96 drawn at ~0.38x so 2.5 scale stays balanced)
            return { textureKey: pick(pool.XL), displayScale: requestedScale * 0.42, retinaFactor: 2.4 };
        }

        // Standard 'bullet' mapped cleanly by size tier:
        // Small (<= 0.65) -> S (minimal 1-2 strokes)
        // Medium (<= 0.88) -> M (3-4 strokes)
        // Large (> 0.88) -> L (5-7+ complex framed strokes)
        if (requestedScale <= 0.65) {
            return { textureKey: pick(pool.S), displayScale: requestedScale * 0.62, retinaFactor: 1.61 };
        }
        if (requestedScale <= 0.88) {
            return { textureKey: pick(pool.M), displayScale: requestedScale * 0.52, retinaFactor: 1.92 };
        }
        return { textureKey: pick(pool.L), displayScale: requestedScale * 0.48, retinaFactor: 2.08 };
    }

    private static createCanvasTexture(
        tm: Phaser.Textures.TextureManager,
        key: string,
        width: number,
        height: number,
        draw: (ctx: CanvasRenderingContext2D) => void
    ) {
        const canvasTex = tm.createCanvas(key, width, height);
        if (!canvasTex) return;
        const ctx = canvasTex.getContext();
        ctx.clearRect(0, 0, width, height);
        draw(ctx);
        canvasTex.refresh();
    }

    private static drawGlowChar(
        ctx: CanvasRenderingContext2D,
        text: string,
        x: number,
        y: number,
        fontSize: number,
        glowBlur: number,
        extraStrokeWidth: number = 0
    ) {
        ctx.save();
        ctx.font = FONT_STACK.replace('{size}', String(fontSize));
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = glowBlur;
        if (extraStrokeWidth > 0) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = extraStrokeWidth;
            ctx.strokeText(text, x, y);
        }
        ctx.fillText(text, x, y);
        // Double pass for razor-crisp luminous core
        ctx.shadowBlur = 0;
        ctx.fillText(text, x, y);
        ctx.restore();
    }

    private static strokePolygon(
        ctx: CanvasRenderingContext2D,
        cx: number,
        cy: number,
        r: number,
        sides: number,
        rot: number
    ) {
        ctx.beginPath();
        for (let i = 0; i <= sides; i++) {
            const ang = rot + (Math.PI * 2 * i) / sides;
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.stroke();
    }

    private static strokeBrokenPolygon(
        ctx: CanvasRenderingContext2D,
        cx: number,
        cy: number,
        r: number,
        sides: number,
        rot: number
    ) {
        for (let i = 0; i < sides; i++) {
            const a0 = rot + (Math.PI * 2 * i) / sides;
            const a1 = rot + (Math.PI * 2 * (i + 1)) / sides;
            const x0 = cx + Math.cos(a0) * r;
            const y0 = cy + Math.sin(a0) * r;
            const x1 = cx + Math.cos(a1) * r;
            const y1 = cy + Math.sin(a1) * r;
            // Draw 70% of each edge leaving crisp cyber-glitch gaps
            ctx.beginPath();
            ctx.moveTo(x0 + (x1 - x0) * 0.12, y0 + (y1 - y0) * 0.12);
            ctx.lineTo(x0 + (x1 - x0) * 0.88, y0 + (y1 - y0) * 0.88);
            ctx.stroke();
        }
    }

    private static drawCardinalTicks(
        ctx: CanvasRenderingContext2D,
        cx: number,
        cy: number,
        rIn: number,
        rOut: number
    ) {
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
            const ang = (Math.PI / 2) * i;
            ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
            ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
        }
        ctx.stroke();
    }
}
