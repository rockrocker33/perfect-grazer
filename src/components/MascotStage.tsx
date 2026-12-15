import React, { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { useGameStore } from '../game/managers/HeatManager';
import { musicManager } from '../game/audio/MusicManager';

export type MascotMode = 'MUSIC_SELECT' | 'STARMAP' | 'GAME';
type MascotAction = 'DANCE' | 'SNAP' | 'HYPE' | 'PLASMA' | 'FLASH' | 'FREEZE' | 'BUSTER' | 'EXHAUSTED' | 'DEAD';

const MASCOT_ASSETS = {
    dance: './mascot/dance.png',
    snap: './mascot/snap.png',
    hype: './mascot/hype.png',
    plasma: './mascot/plasma.png',
    flash: './mascot/flash.png',
    freeze: './mascot/freeze.png',
    buster: './mascot/buster.png',
    exhausted: './mascot/exhausted.png',
} as const;

const EQ_BASE_HEIGHTS = [24, 48, 72, 56, 94, 80, 44, 68, 100, 86, 58, 84, 92, 64, 46, 70];

interface MascotStageProps {
    mode: MascotMode;
    overrideBpm?: number;
}

export const MascotStage: React.FC<MascotStageProps> = ({ mode, overrideBpm }) => {
    const heat = useGameStore(state => state.heat);

    // Beat-driven frame index (0..3) and pulse toggle
    const [beatTick, setBeatTick] = useState(0);
    const [liveBpm, setLiveBpm] = useState(overrideBpm || 128);

    // Timed action triggers
    const [activeTimed, setActiveTimed] = useState<{
        grazeUntil: number;
        plasmaUntil: number;
        flashUntil: number;
        freezeUntil: number;
        busterUntil: number;
        celebrateUntil: number;
        isDead: boolean;
    }>({
        grazeUntil: 0,
        plasmaUntil: 0,
        flashUntil: 0,
        freezeUntil: 0,
        busterUntil: 0,
        celebrateUntil: 0,
        isDead: false,
    });

    const [nowMs, setNowMs] = useState(() => performance.now());
    const [grazeSnapSide, setGrazeSnapSide] = useState<0 | 1>(0);
    const lastGrazeToggleRef = useRef(0);
    const lastBeatRef = useRef(-1);
    const activeTimedRef = useRef(activeTimed);
    activeTimedRef.current = activeTimed;

    // Preload all 7 transparent PNGs once for zero-flicker instant state swaps
    useEffect(() => {
        Object.values(MASCOT_ASSETS).forEach(src => {
            const img = new Image();
            img.src = src;
        });
    }, []);

    // Reset combat-only states when leaving GAME mode
    useEffect(() => {
        if (mode !== 'GAME') {
            setActiveTimed(prev => ({
                ...prev,
                grazeUntil: 0,
                plasmaUntil: 0,
                flashUntil: 0,
                freezeUntil: 0,
                busterUntil: 0,
                isDead: false,
            }));
        }
    }, [mode]);

    // Subscribe to gameplay & UI mascot events
    useEffect(() => {
        const onGraze = () => {
            const t = performance.now();
            setNowMs(t);
            // Alternate right-snap (frame 1) <-> left-snap (frame 3) on consecutive grazes (95ms debounce)
            if (t - lastGrazeToggleRef.current >= 95) {
                lastGrazeToggleRef.current = t;
                setGrazeSnapSide(prev => (prev === 0 ? 1 : 0));
            }
            setActiveTimed(prev => ({ ...prev, grazeUntil: t + 550 }));
        };
        const onPlasma = () => {
            const t = performance.now();
            setNowMs(t);
            setActiveTimed(prev => ({ ...prev, plasmaUntil: t + 950 }));
        };
        const onFlash = () => {
            const t = performance.now();
            setNowMs(t);
            setActiveTimed(prev => ({ ...prev, flashUntil: t + 480 }));
        };
        const onFreeze = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            const dur = Math.max(800, Number(detail?.durationMs) || 3000);
            const t = performance.now();
            setNowMs(t);
            setActiveTimed(prev => ({ ...prev, freezeUntil: t + dur }));
        };
        const onFreezeEnd = () => {
            setActiveTimed(prev => ({ ...prev, freezeUntil: 0 }));
        };
        const onBuster = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            const dur = Math.max(1200, Number(detail?.durationMs) || 2300);
            const t = performance.now();
            setNowMs(t);
            setActiveTimed(prev => ({ ...prev, busterUntil: t + dur }));
        };
        const onCelebrate = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            const dur = Math.max(700, Number(detail?.durationMs) || 1400);
            const t = performance.now();
            setNowMs(t);
            setActiveTimed(prev => ({ ...prev, celebrateUntil: t + dur }));
        };
        const onDeath = () => {
            setActiveTimed({
                grazeUntil: 0,
                plasmaUntil: 0,
                flashUntil: 0,
                freezeUntil: 0,
                busterUntil: 0,
                celebrateUntil: 0,
                isDead: true,
            });
        };
        const onReset = () => {
            setActiveTimed({
                grazeUntil: 0,
                plasmaUntil: 0,
                flashUntil: 0,
                freezeUntil: 0,
                busterUntil: 0,
                celebrateUntil: 0,
                isDead: false,
            });
        };

        window.addEventListener('mascot:graze', onGraze);
        window.addEventListener('mascot:plasma', onPlasma);
        window.addEventListener('mascot:flash', onFlash);
        window.addEventListener('mascot:freeze', onFreeze);
        window.addEventListener('mascot:freeze-end', onFreezeEnd);
        window.addEventListener('mascot:buster', onBuster);
        window.addEventListener('mascot:celebrate', onCelebrate);
        window.addEventListener('mascot:death', onDeath);
        window.addEventListener('game:start', onReset);
        window.addEventListener('game:trigger-restart', onReset);

        return () => {
            window.removeEventListener('mascot:graze', onGraze);
            window.removeEventListener('mascot:plasma', onPlasma);
            window.removeEventListener('mascot:flash', onFlash);
            window.removeEventListener('mascot:freeze', onFreeze);
            window.removeEventListener('mascot:freeze-end', onFreezeEnd);
            window.removeEventListener('mascot:buster', onBuster);
            window.removeEventListener('mascot:celebrate', onCelebrate);
            window.removeEventListener('mascot:death', onDeath);
            window.removeEventListener('game:start', onReset);
            window.removeEventListener('game:trigger-restart', onReset);
        };
    }, []);

    // Resolve current mascot state
    const resolveAction = (tNow: number): MascotAction => {
        const s = activeTimedRef.current;
        if (mode === 'GAME') {
            if (s.isDead) return 'DEAD';
            if (tNow < s.busterUntil) return 'BUSTER';
            if (tNow < s.freezeUntil) return 'FREEZE';
            if (tNow < s.plasmaUntil) return 'PLASMA';
            if (tNow < s.flashUntil) return 'FLASH';
            if (tNow < s.grazeUntil) return 'SNAP';
            if (heat >= 800 || tNow < s.celebrateUntil) return 'HYPE';
            return 'DANCE';
        }
        if (mode === 'STARMAP') {
            if (tNow < s.celebrateUntil) return 'HYPE';
            return 'EXHAUSTED';
        }
        if (tNow < s.celebrateUntil) return 'HYPE';
        return 'SNAP';
    };

    const action = resolveAction(nowMs);

    // Lightweight RAF clock synced to current track BPM
    useEffect(() => {
        let rafId = 0;
        let lastExpCheck = 0;

        const loop = (perfNow: number) => {
            const bpm = overrideBpm || musicManager.getBPM() || 128;
            const currentAct = resolveAction(perfNow);
            // Hype dances at double-time (half-beats); normal dance/snap steps on every beat
            const rateMult = currentAct === 'HYPE' ? 2 : 1;
            const beatSec = 60 / Math.max(60, bpm);
            const songSec = musicManager.getSongTime ? musicManager.getSongTime() : 0;
            const playbackSec = songSec > 0 ? songSec : (musicManager.getCurrentTime ? musicManager.getCurrentTime() : 0);
            const clockSec = playbackSec > 0 ? playbackSec : perfNow / 1000;
            const beatIdx = Math.floor((clockSec / beatSec) * rateMult);

            if (beatIdx !== lastBeatRef.current && currentAct !== 'DEAD') {
                lastBeatRef.current = beatIdx;
                setBeatTick(beatIdx);
                setNowMs(perfNow);
                setLiveBpm(Math.round(bpm));
            } else if (perfNow - lastExpCheck >= 90) {
                lastExpCheck = perfNow;
                const s = activeTimedRef.current;
                const hasPendingExpiry =
                    s.grazeUntil > 0 ||
                    s.plasmaUntil > 0 ||
                    s.flashUntil > 0 ||
                    s.freezeUntil > 0 ||
                    s.busterUntil > 0 ||
                    s.celebrateUntil > 0;
                if (hasPendingExpiry) {
                    setNowMs(perfNow);
                }
            }

            rafId = requestAnimationFrame(loop);
        };

        rafId = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(rafId);
    }, [mode, overrideBpm, heat]);

    // 2x2 sprite frame index (0: TL, 1: TR right-snap, 2: BL, 3: BR left-snap)
    // In GAME mode, grazing jumps straight to the sparking snap frames (1 <-> 3) alternating left/right!
    const frameIdx =
        mode === 'GAME' && action === 'SNAP'
            ? (grazeSnapSide === 0 ? 1 : 3)
            : Math.abs(beatTick) % 4;
    const isSpriteSheet = action === 'DANCE' || action === 'SNAP' || action === 'HYPE' || action === 'DEAD';

    const bgPos = frameIdx === 0 ? '0% 0%' : frameIdx === 1 ? '100% 0%' : frameIdx === 2 ? '0% 100%' : '100% 100%';

    // Theme styling per mascot state
    const theme = (() => {
        switch (action) {
            case 'BUSTER':
                return {
                    border: 'border-red-400/90 shadow-[0_0_24px_rgba(239,68,68,0.45)]',
                    bg: 'from-red-950/70 via-[#1a090d] to-black',
                    pedestal: 'border-amber-400 bg-red-500/25 shadow-[0_0_25px_rgba(250,204,21,0.55)]',
                    eqFrom: 'from-amber-300',
                    eqTo: 'to-red-600/30',
                    badge: 'text-amber-300',
                    statusText: 'OVERLOAD BUSTER!!',
                };
            case 'FREEZE':
                return {
                    border: 'border-sky-300/80 shadow-[0_0_22px_rgba(125,211,252,0.4)]',
                    bg: 'from-sky-950/70 via-[#0a1826] to-black',
                    pedestal: 'border-sky-300 bg-sky-400/20 shadow-[0_0_20px_rgba(125,211,252,0.45)]',
                    eqFrom: 'from-sky-200',
                    eqTo: 'to-cyan-600/25',
                    badge: 'text-sky-200',
                    statusText: 'TIME FREEZE // Brrr...',
                };
            case 'PLASMA':
                return {
                    border: 'border-cyan-300/85 shadow-[0_0_22px_rgba(56,189,248,0.4)]',
                    bg: 'from-indigo-950/70 via-[#0c162b] to-black',
                    pedestal: 'border-cyan-300 bg-cyan-400/25 shadow-[0_0_22px_rgba(56,189,248,0.5)]',
                    eqFrom: 'from-cyan-300',
                    eqTo: 'to-purple-500/30',
                    badge: 'text-cyan-200',
                    statusText: 'PLASMA ORB DEPLOYED!',
                };
            case 'FLASH':
                return {
                    border: 'border-teal-300/85 shadow-[0_0_22px_rgba(45,212,191,0.4)]',
                    bg: 'from-teal-950/60 via-[#071a1c] to-black',
                    pedestal: 'border-teal-300 bg-teal-400/25 shadow-[0_0_20px_rgba(45,212,191,0.5)]',
                    eqFrom: 'from-teal-300',
                    eqTo: 'to-cyan-500/25',
                    badge: 'text-teal-200',
                    statusText: 'PHASE FLASH // WARP',
                };
            case 'HYPE':
                return {
                    border: 'border-fuchsia-400/85 shadow-[0_0_22px_rgba(232,121,249,0.4)]',
                    bg: 'from-fuchsia-950/55 via-[#180d22] to-black',
                    pedestal: 'border-emerald-300 bg-fuchsia-500/25 shadow-[0_0_24px_rgba(232,121,249,0.5)]',
                    eqFrom: 'from-emerald-300',
                    eqTo: 'to-fuchsia-600/30',
                    badge: 'text-fuchsia-300',
                    statusText: mode === 'GAME' ? 'OVERDRIVE // 2x GROOVE!' : 'NODE UPGRADED!!',
                };
            case 'SNAP':
                return {
                    border: 'border-emerald-400/75 shadow-[0_0_18px_rgba(52,211,153,0.28)]',
                    bg: 'from-emerald-950/50 via-[#09161b] to-black',
                    pedestal: 'border-emerald-400 bg-emerald-400/20 shadow-[0_0_20px_rgba(52,211,153,0.4)]',
                    eqFrom: 'from-emerald-300',
                    eqTo: 'to-cyan-500/25',
                    badge: 'text-emerald-300',
                    statusText: mode === 'GAME' ? 'GRAZE SNAP // SYNC' : `BEAT SYNC // ${liveBpm} BPM`,
                };
            case 'EXHAUSTED':
                return {
                    border: 'border-slate-700/70 shadow-[inset_0_0_32px_rgba(0,0,0,0.95)]',
                    bg: 'from-[#040509] via-[#020306] to-black',
                    pedestal: '',
                    eqFrom: '',
                    eqTo: '',
                    badge: 'text-slate-400/90',
                    statusText: 'STANDBY // CATCHING BREATH...',
                };
            case 'DEAD':
                return {
                    border: 'border-slate-700/80',
                    bg: 'from-slate-900/70 via-[#0b0e14] to-black',
                    pedestal: 'border-slate-600/50 bg-slate-800/30',
                    eqFrom: 'from-slate-600',
                    eqTo: 'to-slate-800/20',
                    badge: 'text-slate-400',
                    statusText: 'SIGNAL LOST...',
                };
            default:
                return {
                    border: 'border-emerald-400/60 shadow-[0_0_16px_rgba(16,185,129,0.22)]',
                    bg: 'from-[#0d1c24] via-[#09131c] to-[#060a10]',
                    pedestal: 'border-emerald-400/80 bg-emerald-500/15 shadow-[0_0_18px_rgba(52,211,153,0.32)]',
                    eqFrom: 'from-emerald-400/75',
                    eqTo: 'to-cyan-500/20',
                    badge: 'text-emerald-300/90',
                    statusText: `BEAT SYNC // ${liveBpm} BPM`,
                };
        }
    })();

    const spriteUrl =
        action === 'DANCE' || action === 'DEAD'
            ? MASCOT_ASSETS.dance
            : action === 'SNAP'
                ? MASCOT_ASSETS.snap
                : action === 'HYPE'
                    ? MASCOT_ASSETS.hype
                    : action === 'PLASMA'
                        ? MASCOT_ASSETS.plasma
                        : action === 'FLASH'
                            ? MASCOT_ASSETS.flash
                            : action === 'FREEZE'
                                ? MASCOT_ASSETS.freeze
                                : action === 'EXHAUSTED'
                                    ? MASCOT_ASSETS.exhausted
                                    : MASCOT_ASSETS.buster;

    // Continuous GPU-composited micro squash-and-stretch synced to track BPM
    const beatDurationSec = 60 / Math.max(60, liveBpm);
    const pulseAnimClass =
        action === 'DEAD'
            ? 'grayscale opacity-50'
            : action === 'EXHAUSTED'
                ? 'mascot-breathe'
                : action === 'FREEZE'
                    ? 'mascot-freeze-shiver'
                    : action === 'BUSTER'
                        ? 'mascot-hype-pulse'
                        : action === 'HYPE'
                            ? 'mascot-hype-pulse'
                            : 'mascot-beat-pulse';

    const pulseDuration =
        action === 'EXHAUSTED'
            ? '3.0s'
            : action === 'BUSTER'
                ? `${(beatDurationSec * 0.35).toFixed(3)}s`
                : action === 'HYPE'
                    ? `${(beatDurationSec * 0.5).toFixed(3)}s`
                    : `${beatDurationSec.toFixed(3)}s`;

    const wrapperTransformStyle: React.CSSProperties | undefined =
        action === 'FLASH'
            ? { transform: `translateX(${beatTick % 2 === 0 ? -4 : 4}px) skewX(${beatTick % 2 === 0 ? -4 : 4}deg)` }
            : action === 'PLASMA'
                ? { transform: 'scale(1.28) translateY(4px)', transformOrigin: 'center bottom' }
                : undefined;

    return (
        <div
            className={clsx(
                'relative w-full h-full min-h-[210px] rounded-xl border bg-gradient-to-b overflow-hidden flex flex-col justify-between p-2.5 transition-colors duration-200 select-none',
                theme.border,
                theme.bg
            )}
        >
            {/* Header Status Strip */}
            <div className="relative z-10 flex items-center justify-between text-[10px] font-mono font-bold tracking-wider">
                <span className={clsx('truncate', theme.badge)}>{theme.statusText}</span>
                {action !== 'EXHAUSTED' && (
                    <span className="flex items-center gap-1 text-[9px] text-slate-400 shrink-0">
                        <span
                            className={clsx(
                                'w-1.5 h-1.5 rounded-full transition-transform duration-100',
                                action === 'DEAD'
                                    ? 'bg-slate-600'
                                    : action === 'BUSTER'
                                        ? 'bg-red-400 scale-125'
                                        : 'bg-emerald-400',
                                beatTick % 2 === 0 && action !== 'DEAD' ? 'scale-125 opacity-100' : 'scale-90 opacity-60'
                            )}
                        />
                        {liveBpm} BPM
                    </span>
                )}
            </div>

            {/* Dramatic Overhead Spotlight in Darkness (EXHAUSTED / StarMap mode) vs. Neon EQ & Turntable */}
            {action === 'EXHAUSTED' ? (
                <>
                    {/* Top lamp source flare */}
                    <div
                        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-24 h-6 rounded-full blur-md opacity-70"
                        style={{
                            background: 'radial-gradient(ellipse at center, rgba(241,245,249,0.85) 0%, rgba(148,163,184,0.18) 65%, transparent 100%)',
                        }}
                    />
                    {/* Volumetric conical spotlight beam shining down onto mascot */}
                    <div
                        className="pointer-events-none absolute inset-x-0 top-0 bottom-3"
                        style={{
                            clipPath: 'polygon(37% 0%, 63% 0%, 95% 100%, 5% 100%)',
                            background:
                                'linear-gradient(180deg, rgba(226,232,240,0.34) 0%, rgba(203,213,225,0.17) 52%, rgba(148,163,184,0.06) 90%, rgba(0,0,0,0) 100%)',
                        }}
                    />
                    {/* Soft floor spotlight pool under her knees */}
                    <div
                        className="pointer-events-none absolute inset-x-7 bottom-2.5 h-10 rounded-[50%] blur-[3px]"
                        style={{
                            background:
                                'radial-gradient(ellipse at center, rgba(226,232,240,0.30) 0%, rgba(148,163,184,0.12) 55%, rgba(0,0,0,0) 80%)',
                        }}
                    />
                    {/* Dark noir corner vignette */}
                    <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                            background:
                                'radial-gradient(ellipse at 50% 62%, transparent 38%, rgba(0,0,0,0.78) 100%)',
                        }}
                    />
                </>
            ) : (
                <>
                    {/* Background Sound-Reactive EQ Bars */}
                    <div className="absolute inset-x-3 bottom-5 h-[52%] flex items-end gap-1 pointer-events-none opacity-65">
                        {EQ_BASE_HEIGHTS.map((baseH, idx) => {
                            const wave =
                                action === 'DEAD'
                                    ? 10
                                    : action === 'FREEZE'
                                        ? Math.max(14, baseH * 0.25)
                                        : Math.max(
                                            16,
                                            Math.min(
                                                100,
                                                baseH *
                                                    (0.55 +
                                                        0.45 *
                                                            Math.abs(
                                                                Math.sin((beatTick * 1.15 + idx * 0.72))
                                                            )) *
                                                    (action === 'BUSTER' || action === 'HYPE' ? 1.2 : 1)
                                            )
                                        );
                            return (
                                <div
                                    key={idx}
                                    className={clsx(
                                        'flex-1 rounded-t-sm bg-gradient-to-t transition-all duration-150',
                                        theme.eqTo,
                                        theme.eqFrom
                                    )}
                                    style={{ height: `${wave}%` }}
                                />
                            );
                        })}
                    </div>

                    {/* Neon Turntable Pedestal */}
                    <div className="absolute inset-x-6 bottom-3 h-7 pointer-events-none flex items-center justify-center">
                        <div className={clsx('w-full h-full rounded-[50%] border-2 transition-all duration-200', theme.pedestal)} />
                        <div className="absolute inset-x-6 inset-y-1.5 rounded-[50%] border border-cyan-300/35" />
                    </div>
                </>
            )}

            {/* Mascot Character Viewport */}
            <div className="relative z-10 flex-1 min-h-0 flex items-end justify-center pb-2 pointer-events-none">
                <div
                    className={clsx(
                        'h-full flex items-end justify-center',
                        action === 'PLASMA' ? 'max-h-[360px]' : 'max-h-[290px]'
                    )}
                    style={wrapperTransformStyle}
                >
                    {isSpriteSheet ? (
                        <div
                            className={clsx(
                                'h-full max-h-[285px] aspect-square drop-shadow-[0_6px_14px_rgba(0,0,0,0.75)]',
                                pulseAnimClass
                            )}
                            style={{
                                backgroundImage: `url(${spriteUrl})`,
                                backgroundSize: '200% 200%',
                                backgroundPosition: bgPos,
                                backgroundRepeat: 'no-repeat',
                                animationDuration: pulseDuration,
                            }}
                        />
                    ) : (
                        <img
                            src={spriteUrl}
                            alt={action}
                            draggable={false}
                            className={clsx(
                                'h-full w-auto object-contain drop-shadow-[0_6px_16px_rgba(0,0,0,0.8)]',
                                action === 'PLASMA' ? 'max-h-[360px]' : 'max-h-[295px]',
                                pulseAnimClass
                            )}
                            style={{ animationDuration: pulseDuration }}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};
