import React, { useEffect, useState, useRef, useCallback } from 'react';
import clsx from 'clsx';
import { useGameStore } from '../game/managers/HeatManager';
import { useLevelConfigStore } from '../game/managers/LevelConfigStore';
import { formatTrackDurationSec, getBuiltInLevelConfig, getTokkun99LevelConfig } from '../game/data/BuiltInLevels';

const MAX_FLOATING_TEXTS = 16;

// Precomputed groove insets (constant, never recalculated)
const VINYL_GROOVES = Array.from({ length: 40 }, (_, i) => {
    const insetPx = 2 + i * 0.55;
    const isLight = i % 3 === 0;
    const isMid = i % 3 === 1;
    const borderColor = isLight ? 'rgba(80,80,80,0.5)' : isMid ? 'rgba(50,50,50,0.4)' : 'rgba(65,65,65,0.35)';
    return { key: i, insetPx, borderColor };
});

// Memoized Vinyl Disc so 40 groove DOM nodes NEVER re-render on every score/hit update
const VinylDisc = React.memo(({ color }: { color: string }) => (
    <div className="w-full h-full rounded-full bg-gray-900 flex items-center justify-center animate-[spin_4s_linear_infinite] shadow-lg">
        {VINYL_GROOVES.map((g) => (
            <div
                key={g.key}
                className="absolute rounded-full"
                style={{
                    inset: `${g.insetPx}px`,
                    border: `0.5px solid ${g.borderColor}`,
                }}
            />
        ))}

        {/* Label (Color Gradient) */}
        <div className={clsx("absolute w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-br shadow-inner", color)}>
            <div className="w-1.5 h-1.5 rounded-full bg-black shadow-[inset_0_0_2px_rgba(255,255,255,0.5)]" />
        </div>
    </div>
));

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
        // Auto cleanup (runs strictly once per floating text!)
        const t = setTimeout(() => onRemove(id), 1400);
        return () => {
            cancelAnimationFrame(frame);
            clearTimeout(t);
        };
    }, [id, onRemove]);

    // Random Angle Float
    // Angle: 1.2pi to 1.8pi (mostly UP in a cone)
    const [angle] = useState(() => (Math.random() * 0.6 + 1.2) * Math.PI);
    const [dist] = useState(() => 60 + Math.random() * 60);

    return (
        <div
            className="absolute pointer-events-none font-mono font-bold whitespace-nowrap z-50 origin-bottom will-change-transform"
            style={{
                left: `calc(50% + ${xOffset}px)`,
                top: `calc(20% + ${yOffset}px)`,
                color: isPlasma ? '#FFEA00' : '#88FFFF',
                fontSize: isPlasma ? '28px' : '20px',
                fontWeight: 900,
                textShadow: isPlasma
                    ? '0 0 8px rgba(255,165,0,1), 0 0 16px rgba(255,69,0,0.8), 1px 1px 3px rgba(0,0,0,1)'
                    : '0 0 8px rgba(0,255,255,1), 0 0 16px rgba(0,100,255,0.8), 1px 1px 3px rgba(0,0,0,1)',
                transform: active ? `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) scale(1.1)` : 'translate(0px, 0px) scale(0.8)',
                transition: 'transform 700ms ease-out, opacity 700ms ease-out 600ms',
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

            // Random shake direction (larger range)
            setShakeOffset({
                x: (Math.random() - 0.5) * 10,
                y: (Math.random() - 0.5) * 10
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

    return (
        <div className={`absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-40 transition-all ease-out
            ${isShattered ? 'opacity-0 scale-75 brightness-200 blur-xl pointer-events-none duration-150' : 'duration-700'}
        `}>
            {/* BOSS CORE (Album Art) 
                Added Hit State Classes: translate-x random jitter (shake) and brightness
            */}
            <div className={clsx(
                "w-24 h-24 rounded-full border-4 bg-gray-900 shadow-2xl flex items-center justify-center relative transition-all ease-out",
                // Base Animation
                animateIn ? "scale-100 opacity-100" : "scale-[3.5] opacity-100 translate-y-[calc(50vh-11rem)]",
                animateIn && !isHit ? "duration-700" : "duration-75", // Fast feedback on hit

                // Hit / Fracture State Effects
                isCondensing
                    ? "border-cyan-200 brightness-150 scale-95 shadow-[0_0_32px_rgba(34,211,238,0.95)]"
                    : isHit
                        ? (isPlasmaHit ? "border-yellow-400 brightness-150 scale-105" : "border-white brightness-125")
                        : "border-gray-800"
            )} style={{
                // Apply dynamic shake transform inline (rapid fracture vibration during condense)
                transform: isHit ? `translate(${shakeOffset.x}px, ${shakeOffset.y}px)` : undefined,
                animation: isCondensing ? 'vinylFractureShake 48ms linear infinite' : undefined
            }}>
                {/* Detailed Vinyl Record Style (Memoized) */}
                <VinylDisc color={trackVisuals.color} />

                {/* Shine */}
                <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent to-white/20" />

                {/* Layer 1 Vinyl Shatter Pre-Fracture Web & Energy Overload Core */}
                {isCondensing && (
                    <>
                        <style>{`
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
