import React, { useEffect, useRef } from 'react';

export type SkillPreviewKind = 'PLASMA' | 'FLASH' | 'FREEZE' | 'METEOR' | 'BUSTER' | 'THUNDER';

export function resolveSkillPreviewKind(nodeId: string | null | undefined): SkillPreviewKind | null {
    if (!nodeId) return null;
    if (nodeId === 'burst_unlock' || nodeId === 'plasma_unlock_transfer' || nodeId === 'plasma_duplicate' || nodeId === 'plasma_duplicate_2') {
        return 'PLASMA';
    }
    if (nodeId === 'flash_unlock' || nodeId === 'unlock_beat_flash') {
        return 'FLASH';
    }
    if (nodeId === 'freeze_unlock' || nodeId === 'unlock_ice_fire') {
        return 'FREEZE';
    }
    if (nodeId === 'flash_meteor' || nodeId === 'meteor_shower_1') {
        return 'METEOR';
    }
    if (nodeId === 'overload_buster' || nodeId === 'overload_unlock') {
        return 'BUSTER';
    }
    if (nodeId === 'time_thunder' || nodeId === 'thunderstorm_unlock') {
        return 'THUNDER';
    }
    return null;
}

interface SkillPreviewCanvasProps {
    kind: SkillPreviewKind;
}

function safeRadial(ctx: CanvasRenderingContext2D, x0: number, y0: number, r0: number, x1: number, y1: number, r1: number) {
    const sr0 = Math.max(0, r0);
    const sr1 = Math.max(sr0 + 0.5, r1);
    return ctx.createRadialGradient(x0, y0, sr0, x1, y1, sr1);
}

/**
 * Ultra-lightweight 60fps Canvas 2D looping preview of key StarMap skills.
 * Zero video asset bloat, crisp HDR vector aesthetic matching Perfect Grazer combat.
 */
export const SkillPreviewCanvas: React.FC<SkillPreviewCanvasProps> = ({ kind }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let rafId = 0;
        let w = 220;
        let h = 160;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);
        const startPerf = performance.now();

        const resize = () => {
            const parent = canvas.parentElement;
            if (!parent) return;
            const rect = parent.getBoundingClientRect();
            w = Math.max(150, Math.floor(rect.width));
            h = Math.max(120, Math.floor(rect.height));
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(w * dpr);
            canvas.height = Math.floor(h * dpr);
        };
        resize();

        let ro: ResizeObserver | null = null;
        if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
            ro = new ResizeObserver(resize);
            ro.observe(canvas.parentElement);
        }

        // Seeded deterministic bullet field for clean looping demos
        const bullets = Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2;
            const r = 0.14 + (i % 4) * 0.10;
            return { a, r, phase: i * 0.63 };
        });

        const drawShip = (x: number, y: number, color = '#38bdf8', scale = 1) => {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(scale, scale);
            ctx.fillStyle = 'rgba(14,165,233,0.28)';
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(0, -9);
            ctx.lineTo(7, 6);
            ctx.lineTo(0, 3);
            ctx.lineTo(-7, 6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(0, 1, 2.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        };

        const drawVinyl = (x: number, y: number, spin: number, hitGlow = 0) => {
            ctx.save();
            ctx.translate(x, y);
            if (hitGlow > 0.05) {
                const g = safeRadial(ctx, 0, 0, 0, 0, 0, 34);
                g.addColorStop(0, `rgba(254,240,138,${hitGlow * 0.7})`);
                g.addColorStop(0.55, `rgba(249,115,22,${hitGlow * 0.35})`);
                g.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(0, 0, 34, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.rotate(spin);
            ctx.fillStyle = '#111827';
            ctx.beginPath();
            ctx.arc(0, 0, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = hitGlow > 0.2 ? '#fde047' : 'rgba(56,189,248,0.55)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(0, 0, 16, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        };

        const drawFrame = (perfNow: number) => {
            const elapsed = (perfNow - startPerf) / 1000;
            const cycle = (elapsed % 3.2) / 3.2; // 3.2s seamless loop

            ctx.save();
            ctx.scale(dpr, dpr);

            // Dark cyber CRT arena backdrop
            const bg = ctx.createLinearGradient(0, 0, 0, h);
            bg.addColorStop(0, kind === 'FREEZE' && cycle > 0.2 && cycle < 0.85 ? '#08203a' : '#071022');
            bg.addColorStop(1, '#02050d');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);

            // Subtle grid
            ctx.strokeStyle = 'rgba(56,189,248,0.06)';
            ctx.lineWidth = 1;
            for (let gx = 20; gx < w; gx += 26) {
                ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
            }
            for (let gy = ((elapsed * 18) % 26); gy < h; gy += 26) {
                ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
            }

            const bx = w * 0.5;
            const by = h * 0.22;
            const px = w * 0.5;
            const py = h * 0.76;

            if (kind === 'PLASMA') {
                const waveActive = cycle > 0.28 && cycle < 0.82;
                const wp = waveActive ? (cycle - 0.28) / 0.54 : 0;
                const waveR = waveActive ? 8 + Math.pow(wp, 0.65) * Math.min(w, h) * 0.58 : 0;
                const inv = 1 - wp;

                drawVinyl(bx, by, elapsed * 1.8, waveActive ? inv * 0.6 : 0);

                // Enemy bullets cleared into gold orbs once wave passes them!
                for (const b of bullets) {
                    const dist = b.r * Math.min(w, h) * 1.15;
                    const x = px + Math.cos(b.a + elapsed * 0.5) * dist;
                    const y = py - h * 0.14 + Math.sin(b.a + elapsed * 0.5) * dist * 0.75;
                    const dToPlayer = Math.hypot(x - px, y - py);
                    if (waveActive && dToPlayer < waveR) {
                        // Converted homing golden orb flying toward ship!
                        const pull = Math.min(1, (waveR - dToPlayer) / 55);
                        const ox = x + (px - x) * pull;
                        const oy = y + (py - y) * pull;
                        ctx.fillStyle = `rgba(253,224,71,${(1 - pull * 0.7) * 0.9})`;
                        ctx.beginPath(); ctx.arc(ox, oy, 2.8, 0, Math.PI * 2); ctx.fill();
                    } else {
                        ctx.fillStyle = 'rgba(250,204,21,0.85)';
                        ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
                    }
                }

                if (waveActive) {
                    ctx.save();
                    ctx.globalCompositeOperation = 'lighter';
                    const g = safeRadial(ctx, px, py, 0, px, py, waveR);
                    g.addColorStop(0, `rgba(192,132,252,${inv * 0.18})`);
                    g.addColorStop(0.7, `rgba(168,85,247,${inv * 0.42})`);
                    g.addColorStop(0.95, `rgba(253,224,71,${inv * 0.78})`);
                    g.addColorStop(1, 'rgba(0,0,0,0)');
                    ctx.fillStyle = g;
                    ctx.beginPath(); ctx.arc(px, py, waveR, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = `rgba(233,213,255,${inv * 0.9})`;
                    ctx.lineWidth = 2.2 * inv + 0.6;
                    ctx.beginPath(); ctx.arc(px, py, waveR, 0, Math.PI * 2); ctx.stroke();
                    ctx.restore();
                }
                drawShip(px, py);
            } else if (kind === 'FLASH') {
                drawVinyl(bx, by, elapsed * 1.8, cycle > 0.45 && cycle < 0.7 ? 0.7 : 0);
                // Dense horizontal bullet wall across middle
                const wallY = h * 0.52;
                for (let i = 0; i < 13; i++) {
                    const wx = w * 0.12 + (i / 12) * w * 0.76;
                    const wy = wallY + Math.sin(i * 0.9 + elapsed * 3) * 5;
                    ctx.fillStyle = '#f43f5e';
                    ctx.beginPath(); ctx.arc(wx, wy, 3.0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#fff1f2';
                    ctx.beginPath(); ctx.arc(wx, wy, 1.4, 0, Math.PI * 2); ctx.fill();
                }

                // Warp 1 (up-right through wall) -> Golden Combo -> Warp 2 (left)
                const pA = { x: w * 0.30, y: h * 0.78 };
                const pB = { x: w * 0.68, y: h * 0.36 };
                const pC = { x: w * 0.34, y: h * 0.40 };
                let shipX = pA.x;
                let shipY = pA.y;
                if (cycle > 0.25 && cycle <= 0.62) {
                    shipX = pB.x; shipY = pB.y;
                    const fade = Math.max(0, 1 - (cycle - 0.25) / 0.28);
                    ctx.strokeStyle = `rgba(56,189,248,${fade * 0.9})`;
                    ctx.lineWidth = 5 * fade + 1;
                    ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
                    ctx.strokeStyle = `rgba(255,255,255,${fade})`;
                    ctx.lineWidth = 1.6 * fade;
                    ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
                    // Golden Flash Combo window ring!
                    ctx.strokeStyle = 'rgba(253,224,71,0.85)';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.arc(shipX, shipY, 15, 0, Math.PI * 2); ctx.stroke();
                } else if (cycle > 0.62) {
                    shipX = pC.x; shipY = pC.y;
                    const fade = Math.max(0, 1 - (cycle - 0.62) / 0.28);
                    ctx.strokeStyle = `rgba(251,191,36,${fade * 0.95})`;
                    ctx.lineWidth = 6 * fade + 1;
                    ctx.beginPath(); ctx.moveTo(pB.x, pB.y); ctx.lineTo(pC.x, pC.y); ctx.stroke();
                    ctx.strokeStyle = `rgba(255,255,255,${fade})`;
                    ctx.lineWidth = 1.8 * fade;
                    ctx.beginPath(); ctx.moveTo(pB.x, pB.y); ctx.lineTo(pC.x, pC.y); ctx.stroke();
                }
                drawShip(shipX, shipY, cycle > 0.25 ? '#fde047' : '#38bdf8');
            } else if (kind === 'FREEZE') {
                const frozen = cycle > 0.2 && cycle < 0.85;
                drawVinyl(bx, by, elapsed * (frozen ? 0.35 : 1.8), frozen ? 0.55 : 0);

                // Ice frost screen tint & crystalline frame
                if (frozen) {
                    ctx.strokeStyle = 'rgba(125,211,252,0.55)';
                    ctx.lineWidth = 4;
                    ctx.strokeRect(2, 2, w - 4, h - 4);
                }

                // Slowed enemy bullets + Ice & Fire grazing rays!
                const shipX = w * 0.5 + Math.sin(elapsed * 2.4) * (w * 0.22);
                const shipY = h * 0.68;
                for (let i = 0; i < 16; i++) {
                    const spd = frozen ? 0.14 : 0.85;
                    const prog = ((elapsed * spd + i * 0.19) % 1);
                    const ang = (i / 16) * Math.PI * 1.4 + Math.PI * 0.3;
                    const ex = bx + Math.cos(ang) * prog * h * 0.85;
                    const ey = by + Math.sin(ang) * prog * h * 0.85;
                    ctx.fillStyle = frozen ? '#7dd3fc' : '#facc15';
                    ctx.beginPath(); ctx.arc(ex, ey, 2.7, 0, Math.PI * 2); ctx.fill();

                    if (frozen && Math.hypot(ex - shipX, ey - shipY) < 34) {
                        ctx.strokeStyle = 'rgba(251,146,60,0.85)';
                        ctx.lineWidth = 1.8;
                        ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(bx, by); ctx.stroke();
                    }
                }
                ctx.strokeStyle = frozen ? 'rgba(125,211,252,0.75)' : 'rgba(56,189,248,0.35)';
                ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.arc(shipX, shipY, 20, 0, Math.PI * 2); ctx.stroke();
                drawShip(shipX, shipY, frozen ? '#7dd3fc' : '#38bdf8');
            } else if (kind === 'METEOR') {
                // Proposal A v2 Silk Starlight homing meteors curving into Boss Vinyl!
                drawVinyl(bx, by, elapsed * 1.8, 0.55);
                drawShip(px, py);
                for (let m = 0; m < 6; m++) {
                    const mt = ((elapsed * 1.35 + m * 0.16) % 1);
                    const side = (m % 2 === 0 ? 1 : -1) * (35 + (m % 3) * 24);
                    const p0 = { x: px + (m - 2.5) * 6, y: py - 6 };
                    const p1 = { x: px + side * 1.35, y: h * 0.56 };
                    const p2 = { x: bx, y: by };

                    // Draw silky golden-white curve tail
                    for (let s = 1; s <= 10; s++) {
                        const t0 = Math.max(0, mt - (10 - s + 1) * 0.025);
                        const t1 = Math.max(0, mt - (10 - s) * 0.025);
                        const frac = s / 10;
                        const pt = (t: number) => {
                            const u = 1 - t;
                            return {
                                x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
                                y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
                            };
                        };
                        const a0 = pt(t0), a1 = pt(t1);
                        ctx.strokeStyle = `rgba(251,191,36,${frac * 0.55})`;
                        ctx.lineWidth = Math.max(0.5, 3.2 * frac);
                        ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.stroke();
                        ctx.strokeStyle = `rgba(255,253,240,${frac * 0.9})`;
                        ctx.lineWidth = Math.max(0.4, 1.1 * frac);
                        ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.stroke();
                    }
                    const u = 1 - mt;
                    const hx = u * u * p0.x + 2 * u * mt * p1.x + mt * mt * p2.x;
                    const hy = u * u * p0.y + 2 * u * mt * p1.y + mt * mt * p2.y;
                    ctx.fillStyle = '#fffbeb';
                    ctx.beginPath(); ctx.arc(hx, hy, 2.4, 0, Math.PI * 2); ctx.fill();
                }
            } else if (kind === 'BUSTER') {
                // Proposal A v6 Orbital Buster charge -> blazing volumetric HDR beam -> Boss impact!
                const charging = cycle < 0.34;
                const firing = cycle >= 0.34 && cycle < 0.90;
                drawVinyl(bx, by, elapsed * (firing ? 3.5 : 1.6), firing ? 0.95 : 0.15);

                if (charging) {
                    const cp = cycle / 0.34;
                    // Bullets pulled into ship nose + razor targeting sight!
                    for (const b of bullets) {
                        const dist = (1 - cp) * Math.min(w, h) * 0.45;
                        const x = px + Math.cos(b.a + cp * 2) * dist;
                        const y = py - 10 + Math.sin(b.a + cp * 2) * dist;
                        ctx.fillStyle = 'rgba(253,224,71,0.85)';
                        ctx.beginPath(); ctx.arc(x, y, 2.0, 0, Math.PI * 2); ctx.fill();
                    }
                    if (cp > 0.45) {
                        ctx.strokeStyle = `rgba(254,240,138,${(cp - 0.45) * 1.6})`;
                        ctx.lineWidth = 1.2;
                        ctx.beginPath(); ctx.moveTo(px, py - 10); ctx.lineTo(bx, by); ctx.stroke();
                    }
                } else if (firing) {
                    const fp = (cycle - 0.34) / 0.56;
                    const wMult = fp < 0.1 ? fp / 0.1 : fp > 0.85 ? (1 - fp) / 0.15 : 1.0 + 0.08 * Math.sin(elapsed * 32);
                    ctx.save();
                    ctx.globalCompositeOperation = 'lighter';
                    const beamW = 28 * wMult;
                    const grad = ctx.createLinearGradient(px - beamW, 0, px + beamW, 0);
                    grad.addColorStop(0, 'rgba(239,35,0,0)');
                    grad.addColorStop(0.22, 'rgba(239,68,68,0.65)');
                    grad.addColorStop(0.42, 'rgba(251,191,36,0.92)');
                    grad.addColorStop(0.5, 'rgba(255,255,255,1)');
                    grad.addColorStop(0.58, 'rgba(251,191,36,0.92)');
                    grad.addColorStop(0.78, 'rgba(239,68,68,0.65)');
                    grad.addColorStop(1, 'rgba(239,35,0,0)');
                    ctx.fillStyle = grad;
                    ctx.fillRect(px - beamW, by, beamW * 2, py - 10 - by);

                    // Radiant impact star at Boss Vinyl
                    const ig = safeRadial(ctx, bx, by, 0, bx, by, 32 * wMult);
                    ig.addColorStop(0, 'rgba(255,255,255,0.95)');
                    ig.addColorStop(0.45, 'rgba(253,224,71,0.55)');
                    ig.addColorStop(1, 'rgba(239,68,68,0)');
                    ctx.fillStyle = ig;
                    ctx.beginPath(); ctx.arc(bx, by, 32 * wMult, 0, Math.PI * 2); ctx.fill();
                    ctx.restore();
                }
                drawShip(px, py, '#fde047');
            } else {
                // THUNDER: High-voltage cyan & crimson lightning bolts striking Boss Vinyl
                const strike = (elapsed % 0.75) < 0.24;
                drawVinyl(bx, by, elapsed * 1.8, strike ? 0.85 : 0.1);
                drawShip(px, py);
                if (strike) {
                    const seed = Math.floor(elapsed * 18);
                    for (let b = 0; b < 3; b++) {
                        const isRed = b > 0;
                        ctx.strokeStyle = isRed ? 'rgba(244,63,94,0.85)' : 'rgba(56,189,248,0.92)';
                        ctx.lineWidth = isRed ? 2.4 : 3.2;
                        ctx.beginPath();
                        const startX = px + (b - 1) * 14;
                        ctx.moveTo(startX, py - 8);
                        for (let s = 1; s < 6; s++) {
                            const f = s / 6;
                            const j = Math.sin(seed * 3.1 + b * 4.7 + s * 2.3) * 16;
                            ctx.lineTo(startX + (bx - startX) * f + j, py - 8 + (by - (py - 8)) * f);
                        }
                        ctx.lineTo(bx, by);
                        ctx.stroke();

                        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
                        ctx.lineWidth = 1.0;
                        ctx.stroke();
                    }
                }
            }

            ctx.restore();
            rafId = requestAnimationFrame(drawFrame);
        };

        rafId = requestAnimationFrame(drawFrame);
        return () => {
            cancelAnimationFrame(rafId);
            ro?.disconnect();
        };
    }, [kind]);

    return <canvas ref={canvasRef} className="block w-full h-full" />;
};
