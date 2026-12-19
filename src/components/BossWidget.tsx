import React, { useEffect, useState, useRef, useCallback } from 'react';
import clsx from 'clsx';
import { useGameStore } from '../game/managers/HeatManager';
import { useLevelConfigStore } from '../game/managers/LevelConfigStore';
import { formatTrackDurationSec, getBuiltInLevelConfig, getTokkun99LevelConfig } from '../game/data/BuiltInLevels';

const MAX_FLOATING_TEXTS = 14;

// Pre-rendered procedural high-DPI vinyl surface (grooves, track bands, dead-wax, metallic beveled rim).
// Drawn ONCE per mount onto a 256x256 offscreen-style canvas — 10x lighter than 40 DOM groove divs and looks genuinely tactile.
const VinylSurfaceCanvas = React.memo(() => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const size = 256;
        const cx = size / 2;
        const cy = size / 2;
        const outerR = 126;
        const labelR = 46;

        ctx.clearRect(0, 0, size, size);

        // 1. Pressed obsidian vinyl base with subtle tonal depth
        const baseGrad = ctx.createRadialGradient(cx, cy, labelR * 0.8, cx, cy, outerR);
        baseGrad.addColorStop(0, '#14161c');
        baseGrad.addColorStop(0.32, '#0b0c10');
        baseGrad.addColorStop(0.68, '#13151b');
        baseGrad.addColorStop(0.95, '#090a0e');
        baseGrad.addColorStop(1, '#1d222b');
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.fill();

        // 2. Smooth glossy run-out dead-wax band right outside the paper label
        const deadWaxGrad = ctx.createRadialGradient(cx, cy, labelR, cx, cy, labelR + 14);
        deadWaxGrad.addColorStop(0, 'rgba(255,255,255,0.09)');
        deadWaxGrad.addColorStop(0.55, 'rgba(18,20,28,0.85)');
        deadWaxGrad.addColorStop(1, 'rgba(255,255,255,0.06)');
        ctx.fillStyle = deadWaxGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, labelR + 14, 0, Math.PI * 2);
        ctx.fill();

        // 3. Fine concentric micro-grooves with realistic depth, tone modulation, and silent track-gap bands
        const grooveStart = labelR + 15;
        const grooveEnd = outerR - 5;
        let idx = 0;
        for (let r = grooveStart; r <= grooveEnd; r += 1.15) {
            idx++;
            // Realistic quiet track-separator bands (darker glossy gaps between "tracks")
            const isTrackGap =
                (r > 77 && r < 79.5) ||
                (r > 98 && r < 100.3);
            if (isTrackGap) {
                ctx.strokeStyle = 'rgba(0,0,0,0.68)';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.stroke();
                continue;
            }

            // Deterministic depth & highlight variation across micro-grooves
            const wave = Math.sin(idx * 1.7) * 0.5 + Math.cos(idx * 0.63) * 0.5;
            const isCatchlight = idx % 3 === 0;
            if (isCatchlight) {
                const alpha = 0.08 + Math.max(0, wave) * 0.13;
                ctx.strokeStyle = `rgba(188,202,224,${alpha.toFixed(3)})`;
                ctx.lineWidth = 0.55;
            } else if (idx % 3 === 1) {
                const alpha = 0.28 + Math.abs(wave) * 0.22;
                ctx.strokeStyle = `rgba(3,4,7,${alpha.toFixed(3)})`;
                ctx.lineWidth = 0.7;
            } else {
                const alpha = 0.06 + Math.abs(wave) * 0.08;
                ctx.strokeStyle = `rgba(110,122,145,${alpha.toFixed(3)})`;
                ctx.lineWidth = 0.5;
            }
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.stroke();
        }

        // 4. Subtle deterministic groove catch-flecks that rotate physically with the record
        for (let i = 0; i < 42; i++) {
            const angle = (i * 2.39996) % (Math.PI * 2); // Golden angle distribution
            const radius = grooveStart + 3 + ((i * 19.7) % (grooveEnd - grooveStart - 6));
            const arcLen = 0.04 + (i % 4) * 0.025;
            ctx.strokeStyle = i % 2 === 0 ? 'rgba(215,232,255,0.09)' : 'rgba(255,255,255,0.05)';
            ctx.lineWidth = 0.65;
            ctx.beginPath();
            ctx.arc(cx, cy, radius, angle, angle + arcLen);
            ctx.stroke();
        }

        // 5. Outer chamfered lead-in lip & metallic beveled rim highlight
        ctx.strokeStyle = 'rgba(226,232,240,0.34)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR - 1.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR - 3.6, 0, Math.PI * 2);
        ctx.stroke();
    }, []);

    return (
        <canvas
            ref={canvasRef}
            width={256}
            height={256}
            className="w-full h-full rounded-full block"
        />
    );
});

// Deterministic matte paper grain flecks for the center vinyl label
const LABEL_PAPER_SPECKS = Array.from({ length: 28 }, (_, i) => {
    const a = i * 2.39996;
    const r = 10 + ((i * 13.7) % 34);
    return {
        key: i,
        cx: 50 + Math.cos(a) * r,
        cy: 50 + Math.sin(a) * r,
        r: 0.6 + (i % 3) * 0.45,
        light: i % 2 === 0,
    };
});

// Memoized Vinyl Disc (spinning grooves + tactile paper label; stationary anisotropic sheen sits outside spin)
const VinylDisc = React.memo(({ color }: { color: string }) => (
    <div className="w-full h-full rounded-full relative flex items-center justify-center animate-[spin_4s_linear_infinite] shadow-[inset_0_0_8px_rgba(0,0,0,0.9)]">
        {/* Baked High-DPI Grooves & Metallic Bevel */}
        <VinylSurfaceCanvas />

        {/* Center Matte Paper Label (Color Gradient + Paper Fiber Grain + Pressing Ring + Spindle) */}
        <div
            className={clsx(
                "absolute w-[38%] h-[38%] rounded-full flex items-center justify-center bg-gradient-to-br overflow-hidden shadow-[0_0_0_1px_rgba(0,0,0,0.85),inset_0_1px_2px_rgba(255,255,255,0.32),inset_0_-1px_3px_rgba(0,0,0,0.55)]",
                color
            )}
        >
            {/* Subtle matte paper tint + deterministic paper grain & pressing ring SVG */}
            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
                {/* Warm matte paper sheen softening harsh digital saturation */}
                <circle cx="50" cy="50" r="50" fill="rgba(255,248,236,0.11)" />
                {/* Classic 12-inch vinyl pressed ring indentation */}
                <circle cx="50" cy="50" r="35" fill="none" stroke="rgba(0,0,0,0.34)" strokeWidth="1.6" />
                <circle cx="50" cy="50" r="33.8" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.9" />
                {/* Minimalist catalog print arc ticks */}
                <path d="M 22 50 A 28 28 0 0 1 78 50" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" strokeDasharray="4 4 12 4" />
                <path d="M 74 58 A 26 26 0 0 1 26 58" fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth="1.1" strokeDasharray="8 5" />
                {/* Fine paper fiber speckles */}
                {LABEL_PAPER_SPECKS.map((s) => (
                    <circle
                        key={s.key}
                        cx={s.cx}
                        cy={s.cy}
                        r={s.r}
                        fill={s.light ? 'rgba(255,255,255,0.18)' : 'rgba(15,15,20,0.18)'}
                    />
                ))}
            </svg>

            {/* Recessed Metallic-Rimmed Spindle Hole */}
            <div className="relative z-10 w-2 h-2 rounded-full bg-zinc-950 ring-1 ring-white/45 shadow-[inset_0_1px_2px_rgba(0,0,0,0.95),0_0_2px_rgba(0,0,0,0.9)]" />
        </div>
    </div>
));

// Progressive surface hairline cracks as the Boss Vinyl nears shatter (quantized to 4 stages to avoid re-renders)
const VinylProgressiveCracks = React.memo(({ stage }: { stage: 0 | 1 | 2 | 3 }) => {
    if (stage === 0) return null;
    const isCritical = stage === 3;
    return (
        <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full z-30 pointer-events-none"
            style={{
                filter: isCritical
                    ? 'drop-shadow(0 0 3px rgba(103,232,249,0.75))'
                    : stage === 2
                        ? 'drop-shadow(0 0 2px rgba(251,191,36,0.45))'
                        : 'none',
            }}
        >
            {/* Stage 1 (35%+): 2 subtle outer-groove hairline fractures */}
            <g fill="none" stroke="rgba(224,242,254,0.52)" strokeWidth="0.85" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="86,25 76,33 70,35" />
                <polyline points="17,74 26,67 31,66" />
            </g>

            {/* Stage 2 (60%+): Deeper branching fractures creeping inward */}
            {stage >= 2 && (
                <g fill="none" stroke="rgba(186,230,253,0.72)" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="76,33 65,41 59,44" />
                    <polyline points="26,67 36,61 42,57" />
                    <polyline points="48,6 51,18 47,29 50,36" />
                    <polyline points="92,66 80,61 73,63" />
                </g>
            )}

            {/* Stage 3 (82%+): Critical glowing hairline web right before shatter */}
            {stage >= 3 && (
                <>
                    <g fill="none" stroke="rgba(125,211,252,0.9)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="50,36 49,44" />
                        <polyline points="80,61 69,56 62,54" />
                        <polyline points="11,34 23,41 33,43 40,47" />
                        <polyline points="56,94 53,81 56,70 52,62" />
                        <polyline points="23,41 28,32" />
                        <polyline points="69,56 72,48" />
                    </g>
                    <circle
                        cx="50"
                        cy="50"
                        r="19.5"
                        fill="none"
                        stroke="rgba(253,224,71,0.55)"
                        strokeWidth="0.9"
                        strokeDasharray="6 9 3 8"
                    />
                </>
            )}
        </svg>
    );
});

// Memoized DamageText with stable (id, onRemove) so cleanup timer NEVER resets on sibling updates
interface DamageTextProps {
    id: number;
    text: string;
    xOffset: number;
    yOffset: number;
    isPlasma: boolean;
    onRemove: (id: number) => void;
}

const DamageText = React.memo<DamageTextProps>(({ id, text, xOffset, yOffset, isPlasma, onRemove }) => {
    const [active, setActive] = useState(false);

    useEffect(() => {
        // Trigger animation after next paint
        const frame = requestAnimationFrame(() => setActive(true));
        // Auto cleanup (runs strictly once per floating text — snappy short float!)
        const t = setTimeout(() => onRemove(id), 950);
        return () => {
            cancelAnimationFrame(frame);
            clearTimeout(t);
        };
    }, [id, onRemove]);

    // Random Angle Float (tighter upward arc for crisp readability)
    const [angle] = useState(() => (Math.random() * 0.55 + 1.22) * Math.PI);
    const [dist] = useState(() => 34 + Math.random() * 30);

    return (
        <div
            className="absolute pointer-events-none font-mono font-bold whitespace-nowrap z-50 origin-bottom will-change-transform"
            style={{
                left: `calc(50% + ${xOffset}px)`,
                top: `calc(20% + ${yOffset}px)`,
                color: isPlasma ? '#FFEA00' : '#88FFFF',
                fontSize: isPlasma ? '24px' : '18px',
                fontWeight: 900,
                textShadow: isPlasma
                    ? '0 0 8px rgba(255,165,0,0.95), 0 0 14px rgba(255,69,0,0.7), 1px 1px 2px rgba(0,0,0,1)'
                    : '0 0 6px rgba(0,255,255,0.9), 0 0 12px rgba(0,100,255,0.65), 1px 1px 2px rgba(0,0,0,1)',
                transform: active ? `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) scale(1.06)` : 'translate(0px, 0px) scale(0.82)',
                transition: 'transform 460ms ease-out, opacity 420ms ease-out 380ms',
                opacity: active ? 0 : 1,
            }}
        >
            {text}
        </div>
    );
});

export const BossWidget: React.FC = React.memo(() => {
    const score = useGameStore(state => state.score);
    const trackVisuals = useGameStore(state => state.trackVisuals);

    // Opening Animation State
    const [animateIn, setAnimateIn] = useState(false);
    const [barExpanded, setBarExpanded] = useState(false);

    // Hit Feedback State
    const [isHit, setIsHit] = useState(false);
    const [isPlasmaHit, setIsPlasmaHit] = useState(false);
    const [hitFlashAngle, setHitFlashAngle] = useState(180);
    const [isShattered, setIsShattered] = useState(false);
    const [isCondensing, setIsCondensing] = useState(false);
    const isShatteredRef = useRef(false);
    const hitTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const nextFloatIdRef = useRef(1);
    const [shakeOffset, setShakeOffset] = useState({ x: 0, y: 0 });

    // Floating Damage Texts State (capped to prevent DOM bloat under rapid multi-hit)
    const [floatingTexts, setFloatingTexts] = useState<Array<{ id: number, text: string, xOffset: number, yOffset: number, isPlasma: boolean }>>([]);

    const removeFloatingText = useCallback((id: number) => {
        setFloatingTexts(prev => prev.filter(item => item.id !== id));
    }, []);

    // Get Clear Score & Mode State (stable primitive selectors)
    const trackId = useGameStore(state => state.trackId) || 'default';
    const gameMode = useGameStore(state => state.gameMode);
    const challengeElapsedMs = useGameStore(state => state.challengeElapsedMs);
    const challengeDurationMs = useGameStore(state => state.challengeDurationMs);
    const customClearScore = useLevelConfigStore(state => state.configs[trackId]?.clearScore);
    const customIsEndless = useLevelConfigStore(state => state.configs[trackId]?.isEndless);
    const builtIn = getBuiltInLevelConfig(trackId);
    const tokkunCfg = gameMode === 'TOKKUN99' ? getTokkun99LevelConfig(trackId) : null;
    const clearScore = tokkunCfg?.clearScore ?? customClearScore ?? builtIn?.clearScore ?? 10000;
    const isEndless = gameMode === 'NORMAL' ? (customIsEndless ?? builtIn?.isEndless ?? false) : false;

    // Calculate Progress (Time survival in Challenge Mode, Score in Normal / Tokkun 99)
    const progress = gameMode === 'CHALLENGE'
        ? Math.min(1.0, challengeDurationMs > 0 ? challengeElapsedMs / challengeDurationMs : 0)
        : Math.min(1.0, score / clearScore);

    const formatElapsedClock = (elapsedMs: number, totalDurationMs: number) => {
        const maxSec = Math.max(0, Math.round(totalDurationMs / 1000));
        const elapsedSec = Math.min(maxSec, Math.max(0, Math.floor(elapsedMs / 1000)));
        const m = Math.floor(elapsedSec / 60);
        const s = elapsedSec % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    // Animation Effect on Mount & Hit Listener
    useEffect(() => {
        // Trigger "Boss Appearance"
        const t1 = setTimeout(() => setAnimateIn(true), 100);
        // Trigger "Health Bar Expansion"
        const t2 = setTimeout(() => setBarExpanded(true), 900);

        // Hit Event Listener
        const handleBossHit = (e: any) => {
            setIsHit(true);
            setIsPlasmaHit(e.detail?.isPlasma || false);
            // Localized specular flash weighted toward the lower half where player counter-shots strike
            setHitFlashAngle(115 + Math.random() * 130);

            // Random shake direction (crisp tactile recoil)
            setShakeOffset({
                x: (Math.random() - 0.5) * 9,
                y: (Math.random() - 0.5) * 9
            });

            // Add damage text if score exists (capped to prevent DOM piling)
            if (e.detail?.scoreAmount > 0) {
                const amount = Math.floor(e.detail.scoreAmount);
                const xOffset = (Math.random() - 0.5) * 200; // -100 to 100
                const yOffset = (Math.random() - 0.5) * 40; // -20 to 20
                const id = nextFloatIdRef.current++;

                setFloatingTexts(prev => {
                    const next = {
                        id,
                        text: `+${amount}`,
                        xOffset,
                        yOffset,
                        isPlasma: !!e.detail.isPlasma
                    };
                    return prev.length >= MAX_FLOATING_TEXTS
                        ? [...prev.slice(-(MAX_FLOATING_TEXTS - 1)), next]
                        : [...prev, next];
                });
            }

            // Debounced reset hit state (avoid stacking timeouts)
            if (hitTimeoutRef.current) clearTimeout(hitTimeoutRef.current);
            hitTimeoutRef.current = setTimeout(() => {
                setIsHit(false);
                setIsPlasmaHit(false);
                hitTimeoutRef.current = null;
            }, 100);
        };
        window.addEventListener('boss:hit', handleBossHit);

        const handleBossShatter = () => {
            setIsShattered(true);
            setIsCondensing(false);
            isShatteredRef.current = true;
        };
        const handleBossCondense = () => {
            setIsCondensing(true);
        };
        const resetBossState = () => {
            if (isShatteredRef.current) {
                setIsShattered(false);
                setIsCondensing(false);
                isShatteredRef.current = false;
                setAnimateIn(false);
                setTimeout(() => setAnimateIn(true), 100);
            }
        };

        window.addEventListener('boss:shattered', handleBossShatter);
        window.addEventListener('boss:condense', handleBossCondense);
        window.addEventListener('game:trigger-restart', resetBossState);
        window.addEventListener('game:start', resetBossState);

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            if (hitTimeoutRef.current) clearTimeout(hitTimeoutRef.current);
            window.removeEventListener('boss:hit', handleBossHit);
            window.removeEventListener('boss:shattered', handleBossShatter);
            window.removeEventListener('boss:condense', handleBossCondense);
            window.removeEventListener('game:trigger-restart', resetBossState);
            window.removeEventListener('game:start', resetBossState);
        };
    }, []);

    if (!trackVisuals) return null;

    // Boss Color (Gradient) based on progress
    // Yellow (0%) -> Orange (50%) -> Red (100%)
    const getBarColor = () => {
        if (gameMode === 'CHALLENGE') return "from-rose-500 via-amber-400 to-yellow-300";
        if (gameMode === 'TOKKUN99') return "from-emerald-400 via-teal-300 to-amber-300";
        if (progress < 0.5) return "from-yellow-400 to-orange-500";
        return "from-orange-500 to-red-600";
    };

    const getBorderColor = () => {
        if (gameMode === 'CHALLENGE') return "border-rose-400 shadow-[0_0_18px_rgba(244,63,94,0.85)]";
        if (gameMode === 'TOKKUN99') return "border-emerald-400 shadow-[0_0_14px_rgba(52,211,153,0.75)]";
        if (progress >= 1.0) return "border-red-500 shadow-[0_0_20px_rgba(239,68,68,1)]";
        if (progress >= 0.5) return "border-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.8)]";
        return "border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)]";
    };

    // Quantized progressive hairline crack stage (0 -> 1 -> 2 -> 3) as score nears clear
    const crackStage: 0 | 1 | 2 | 3 =
        gameMode === 'CHALLENGE' || isCondensing || isShattered
            ? 0
            : progress >= 0.82
                ? 3
                : progress >= 0.60
                    ? 2
                    : progress >= 0.35
                        ? 1
                        : 0;

    return (
        <div className={`absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-40 transition-all ease-out
            ${isShattered ? 'opacity-0 scale-75 brightness-200 blur-xl pointer-events-none duration-150' : 'duration-700'}
        `}>
            {/* Static GPU-only anisotropic vinyl sheen & fracture keyframes */}
            <style>{`
                @keyframes vinylAnisotropicShimmer {
                    0%   { transform: rotate(-6deg); opacity: 0.82; }
                    50%  { transform: rotate(6deg);  opacity: 0.96; }
                    100% { transform: rotate(-6deg); opacity: 0.82; }
                }
                @keyframes vinylFractureShake {
                    0%   { transform: translate(-2px, 1px) scale(0.95); }
                    25%  { transform: translate(2px, -2px) scale(0.97); }
                    50%  { transform: translate(-2px, -1px) scale(0.94); }
                    75%  { transform: translate(2px, 2px) scale(0.98); }
                    100% { transform: translate(-1px, 1px) scale(0.95); }
                }
                @keyframes vinylCrackGlow {
                    0%   { opacity: 0.35; transform: scale(0.86); }
                    45%  { opacity: 1; transform: scale(1.02); }
                    100% { opacity: 1; transform: scale(1.06); }
                }
            `}</style>

            {/* BOSS CORE (Physical 12" Vinyl Record) */}
            <div className={clsx(
                "w-24 h-24 rounded-full border-[3px] bg-zinc-950 shadow-[0_8px_26px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.16)] flex items-center justify-center relative transition-all ease-out",
                // Base Animation
                animateIn ? "scale-100 opacity-100" : "scale-[3.5] opacity-100 translate-y-[calc(50vh-11rem)]",
                animateIn && !isHit ? "duration-700" : "duration-75", // Fast feedback on hit

                // Hit / Fracture State Effects
                isCondensing
                    ? "border-cyan-200 brightness-150 scale-95 shadow-[0_0_32px_rgba(34,211,238,0.95)]"
                    : isHit
                        ? (isPlasmaHit ? "border-amber-300 brightness-125 scale-105" : "border-cyan-100 brightness-115")
                        : "border-zinc-700/90"
            )} style={{
                // Apply dynamic shake transform inline (rapid fracture vibration during condense)
                transform: isHit ? `translate(${shakeOffset.x}px, ${shakeOffset.y}px)` : undefined,
                animation: isCondensing ? 'vinylFractureShake 48ms linear infinite' : undefined
            }}>
                {/* Detailed Pressed Vinyl Record (Baked High-DPI Grooves + Paper Label) */}
                <VinylDisc color={trackVisuals.color} />

                {/* Anisotropic Double-Fan Vinyl Specular Reflection (shimmers subtly across spinning grooves) */}
                <div
                    className="absolute inset-0 rounded-full pointer-events-none mix-blend-screen"
                    style={{
                        background:
                            'conic-gradient(from 18deg, transparent 0deg, rgba(255,255,255,0.03) 14deg, rgba(165,243,252,0.12) 26deg, rgba(255,255,255,0.34) 38deg, rgba(253,230,138,0.11) 50deg, transparent 66deg, transparent 180deg, rgba(255,255,255,0.03) 194deg, rgba(244,114,182,0.09) 206deg, rgba(255,255,255,0.28) 218deg, rgba(165,243,252,0.10) 230deg, transparent 246deg, transparent 360deg)',
                        animation: 'vinylAnisotropicShimmer 3.2s ease-in-out infinite',
                    }}
                />

                {/* Outer Metallic Rim Specular Bevel (top-left studio catchlight + lower shadow depth) */}
                <div
                    className="absolute inset-0 rounded-full pointer-events-none"
                    style={{
                        boxShadow: 'inset 1.5px 1.5px 2px rgba(255,255,255,0.32), inset -2px -2px 4px rgba(0,0,0,0.72)',
                    }}
                />

                {/* Localized Hit Specular Glint (directional impact sheen on the struck side of the vinyl) */}
                <div
                    className="absolute inset-0 rounded-full pointer-events-none mix-blend-screen transition-opacity duration-100"
                    style={{
                        opacity: isHit ? 1 : 0,
                        transform: `rotate(${hitFlashAngle}deg)`,
                        background: isPlasmaHit
                            ? 'conic-gradient(from -28deg, transparent 0deg, rgba(253,224,71,0.28) 12deg, rgba(255,255,255,0.88) 28deg, rgba(251,146,60,0.32) 44deg, transparent 60deg)'
                            : 'conic-gradient(from -24deg, transparent 0deg, rgba(34,211,238,0.26) 10deg, rgba(255,255,255,0.82) 24deg, rgba(103,232,249,0.26) 38deg, transparent 52deg)',
                    }}
                />

                {/* Progressive Hairline Cracks (builds up at 35% -> 60% -> 82% before shatter) */}
                <VinylProgressiveCracks stage={crackStage} />

                {/* Layer 1 Vinyl Shatter Pre-Fracture Web & Energy Overload Core */}
                {isCondensing && (
                    <>
                        {/* Glowing Radial Fracture Crack Web across the Vinyl Disc */}
                        <svg
                            viewBox="0 0 100 100"
                            className="absolute inset-0 w-full h-full z-40 pointer-events-none overflow-visible"
                            style={{
                                filter: 'drop-shadow(0 0 4px rgba(103,232,249,1)) drop-shadow(0 0 9px rgba(255,255,255,0.9))',
                                animation: 'vinylCrackGlow 360ms ease-out forwards'
                            }}
                        >
                            {/* Primary glowing jagged radial fractures from center spindle to rim */}
                            <g fill="none" stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="50,50 47,36 53,22 46,6" />
                                <polyline points="50,50 64,44 77,31 92,23" />
                                <polyline points="50,50 67,56 80,64 95,74" />
                                <polyline points="50,50 54,67 48,80 57,95" />
                                <polyline points="50,50 36,63 23,74 11,83" />
                                <polyline points="50,50 32,47 18,42 5,36" />
                                <polyline points="50,50 39,35 28,24 19,12" />
                                <polyline points="50,50 61,34 69,19 76,7" />
                            </g>
                            {/* Secondary branching stress fissures */}
                            <g fill="none" stroke="#38bdf8" strokeWidth="1.2" strokeLinecap="round" opacity="0.95">
                                <polyline points="47,36 37,31 32,24" />
                                <polyline points="64,44 74,48 86,46" />
                                <polyline points="67,56 64,71 72,84" />
                                <polyline points="36,63 26,57 14,61" />
                                <polyline points="53,22 62,17" />
                                <polyline points="48,80 35,86" />
                            </g>
                            {/* Inner ring stress split around label */}
                            <circle cx="50" cy="50" r="21" fill="none" stroke="#fde68a" strokeWidth="1.3" strokeDasharray="10 6 4 7" opacity="0.9" />
                        </svg>

                        {/* Condensing Overload Core Overlay */}
                        <div className="absolute inset-0 flex items-center justify-center z-50 mix-blend-screen drop-shadow-2xl">
                            <div className="absolute w-14 h-14 bg-cyan-300 rounded-full animate-ping opacity-85" style={{ animationDuration: '70ms' }} />
                            <div className="absolute w-22 h-22 bg-amber-300/60 rounded-full animate-ping opacity-55" style={{ animationDuration: '55ms' }} />
                            <div className="absolute w-9 h-9 bg-white rounded-full flex items-center justify-center shadow-[0_0_18px_rgba(255,255,255,1)]">
                                <div className="absolute w-full h-full animate-[spin_0.18s_linear_infinite] rounded-full border-t-4 border-b-4 border-cyan-300" />
                            </div>
                        </div>
                    </>
                )}
            </div>



            {/* PROGRESS BAR (Health Bar Style) */}
            <div className={clsx(
                "-mt-4 h-3 bg-gray-900/80 border-2 rounded-full overflow-hidden transition-all duration-1000 ease-out relative z-10",
                getBorderColor(),
                barExpanded ? "w-96 opacity-100" : "w-0 opacity-0"
            )}>
                {/* Background Grid */}
                <div className="absolute inset-0 opacity-20 bg-[linear-gradient(90deg,transparent_0%,transparent_98%,rgba(255,255,255,0.5)_100%)] bg-[length:20px_100%]" />

                {/* Fill */}
                <div
                    className={clsx(
                        "h-full bg-gradient-to-r transition-all duration-300 ease-linear",
                        getBarColor()
                    )}
                    style={{ width: `${progress * 100}%` }}
                >
                    {/* Shine on bar */}
                    <div className="absolute top-0 bottom-0 right-0 w-2 bg-white/50 blur-[2px]" />
                </div>
            </div>

            {/* Percentage / Challenge Timer Text */}
            <div className={clsx(
                "text-sm font-bold font-mono mt-1 transition-opacity",
                gameMode === 'CHALLENGE'
                    ? "text-rose-200 drop-shadow-[0_0_8px_rgba(244,63,94,0.85)]"
                    : gameMode === 'TOKKUN99'
                        ? "text-emerald-200 drop-shadow-[0_0_6px_rgba(52,211,153,0.75)]"
                        : isEndless && progress >= 1.0
                            ? "text-amber-300 animate-pulse drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]"
                            : "text-white/80",
                barExpanded ? "opacity-100" : "opacity-0"
            )}>
                {gameMode === 'CHALLENGE'
                    ? `CHALLENGE • ${formatElapsedClock(challengeElapsedMs, challengeDurationMs)} / ${formatTrackDurationSec(challengeDurationMs / 1000)}  (${score.toLocaleString()})`
                    : isEndless && progress >= 1.0
                        ? `CLEARED • ENDLESS OVERDRIVE (${score.toLocaleString()})`
                        : `${(progress * 100).toFixed(1)}%`}
            </div>

            {/* FLOATING TEXTS */}
            {floatingTexts.map(t => (
                <DamageText
                    key={t.id}
                    id={t.id}
                    text={t.text}
                    xOffset={t.xOffset}
                    yOffset={t.yOffset}
                    isPlasma={t.isPlasma}
                    onRemove={removeFloatingText}
                />
            ))}
        </div>
    );
});
