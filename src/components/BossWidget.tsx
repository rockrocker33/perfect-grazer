import React, { useEffect, useState, useRef, useCallback } from 'react';
import clsx from 'clsx';
import { useGameStore } from '../game/managers/HeatManager';
import { useLevelConfigStore } from '../game/managers/LevelConfigStore';
import { getBuiltInLevelConfig } from '../game/data/BuiltInLevels';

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

    // Get Clear Score & Endless Flag (stable primitive selectors)
    const trackId = useGameStore(state => state.trackId) || 'default';
    const customClearScore = useLevelConfigStore(state => state.configs[trackId]?.clearScore);
    const customIsEndless = useLevelConfigStore(state => state.configs[trackId]?.isEndless);
    const builtIn = getBuiltInLevelConfig(trackId);
    const clearScore = customClearScore ?? builtIn?.clearScore ?? 10000;
    const isEndless = customIsEndless ?? builtIn?.isEndless ?? false;

    // Calculate Progress
    const progress = Math.min(1.0, score / clearScore);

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
        if (progress < 0.5) return "from-yellow-400 to-orange-500";
        return "from-orange-500 to-red-600";
    };

    const getBorderColor = () => {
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

                // Hit State Effects
                isHit ? (isPlasmaHit ? "border-yellow-400 brightness-150 scale-105" : "border-white brightness-125") : "border-gray-800"
            )} style={{
                // Apply dynamic shake transform inline
                transform: isHit ? `translate(${shakeOffset.x}px, ${shakeOffset.y}px)` : undefined
            }}>
                {/* Detailed Vinyl Record Style (Memoized) */}
                <VinylDisc color={trackVisuals.color} />

                {/* Shine */}
                <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent to-white/20" />

                {/* Condensing Sphere Overlay (Renders above the record) */}
                {isCondensing && (
                    <div className="absolute inset-0 flex items-center justify-center z-50 mix-blend-screen drop-shadow-2xl">
                        {/* Rapid vibrating core */}
                        <div className="absolute w-12 h-12 bg-cyan-400 rounded-full animate-ping opacity-80" style={{ animationDuration: '70ms' }} />
                        <div className="absolute w-20 h-20 bg-blue-600 rounded-full animate-ping opacity-50" style={{ animationDuration: '50ms' }} />
                        <div className="absolute w-8 h-8 bg-white rounded-full flex items-center justify-center">
                            <div className="absolute w-full h-full animate-[spin_0.2s_linear_infinite] rounded-full border-t-4 border-b-4 border-cyan-300" />
                        </div>
                    </div>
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

            {/* Percentage Text (Optional, small below bar) */}
            <div className={clsx(
                "text-sm font-bold font-mono mt-1 transition-opacity",
                isEndless && progress >= 1.0 ? "text-amber-300 animate-pulse drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]" : "text-white/80",
                barExpanded ? "opacity-100" : "opacity-0"
            )}>
                {isEndless && progress >= 1.0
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
