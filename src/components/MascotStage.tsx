import React, { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { useGameStore } from '../game/managers/HeatManager';
import { musicManager } from '../game/audio/MusicManager';
import { gamepadManager } from '../game/managers/GamepadManager';
import { SkillPreviewCanvas, type SkillPreviewKind } from './SkillPreviewCanvas';

export type MascotMode = 'MUSIC_SELECT' | 'STARMAP' | 'GAME';
type MascotAction = 'DANCE' | 'SNAP' | 'HYPE' | 'PLASMA' | 'FLASH' | 'FREEZE' | 'BUSTER' | 'EXHAUSTED' | 'EUREKA' | 'PANIC' | 'SLEEPY' | 'WAKE' | 'DEAD';

const MASCOT_ASSETS = {
    dance: './mascot/dance.png',
    snap: './mascot/snap.png',
    hype: './mascot/hype.png',
    plasma: './mascot/plasma.png',
    flash: './mascot/flash.png',
    freeze: './mascot/freeze.png',
    buster: './mascot/buster.png',
    exhausted: './mascot/exhausted.png',
    eureka: './mascot/eureka.png',
    panic: './mascot/panic.png',
    sleepy: './mascot/sleepy.png',
} as const;

const MUSIC_SELECT_IDLE_TO_SLEEP_MS = 8000;  // 8s without input -> starts dozing off
const SLEEP_FRAME0_DURATION_MS = 1400;       // Frame 0 (sigh) -> then Frame 1 <-> 2 loop
const SLEEP_LOOP_STEP_MS = 1100;             // Alternate Frame 1 <-> Frame 2 every 1.1s
const SLEEP_WAKE_DURATION_MS = 680;          // Frame 3 startled awake duration before resuming normal dance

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
    const liveBpmRef = useRef(overrideBpm || 128);

    // Immediately sync displayed BPM whenever the selected track's overrideBpm changes (fixes stuck 118 BPM in Music Select)
    useEffect(() => {
        if (overrideBpm && overrideBpm > 0) {
            const rounded = Math.round(overrideBpm);
            liveBpmRef.current = rounded;
            setLiveBpm(rounded);
            lastBeatRef.current = -1;
        }
    }, [overrideBpm, mode]);

    // Timed action triggers
    const [activeTimed, setActiveTimed] = useState<{
        grazeUntil: number;
        plasmaUntil: number;
        flashUntil: number;
        freezeUntil: number;
        busterUntil: number;
        celebrateUntil: number;
        eurekaStartedAt: number;
        eurekaUntil: number;
        panicStartedAt: number;
        panicUntil: number;
        isDead: boolean;
    }>({
        grazeUntil: 0,
        plasmaUntil: 0,
        flashUntil: 0,
        freezeUntil: 0,
        busterUntil: 0,
        celebrateUntil: 0,
        eurekaStartedAt: 0,
        eurekaUntil: 0,
        panicStartedAt: 0,
        panicUntil: 0,
        isDead: false,
    });

    const [nowMs, setNowMs] = useState(() => performance.now());
    const [speechBubble, setSpeechBubble] = useState<{ text: string; until: number } | null>(null);
    const [skillPreview, setSkillPreview] = useState<{
        kind: SkillPreviewKind;
        title: string;
        subtitle: string;
        unlocked: boolean;
    } | null>(null);
    const [grazeSnapSide, setGrazeSnapSide] = useState<0 | 1>(0);
    const lastGrazeToggleRef = useRef(0);
    const lastBeatRef = useRef(-1);
    const eurekaDingTimerRef = useRef<number | null>(null);
    const activeTimedRef = useRef(activeTimed);
    activeTimedRef.current = activeTimed;

    // Music Select Idle Sleep State Machine: AWAKE -> SLEEPING (0 -> 1 <-> 2) -> WAKING (3) -> AWAKE
    const [sleepState, setSleepState] = useState<{
        phase: 'AWAKE' | 'SLEEPING' | 'WAKING';
        startedAt: number;
        wakeUntil: number;
    }>({ phase: 'AWAKE', startedAt: 0, wakeUntil: 0 });
    const sleepStateRef = useRef(sleepState);
    sleepStateRef.current = sleepState;
    const musicIdleSinceRef = useRef<number>(performance.now());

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
        if (mode !== 'STARMAP') {
            setSkillPreview(null);
        }
        if (mode !== 'MUSIC_SELECT') {
            if (sleepStateRef.current.phase !== 'AWAKE') {
                setSleepState({ phase: 'AWAKE', startedAt: 0, wakeUntil: 0 });
            }
        } else {
            musicIdleSinceRef.current = performance.now();
            setSleepState({ phase: 'AWAKE', startedAt: 0, wakeUntil: 0 });
        }
    }, [mode]);

    // Music Select Idle & Wake Listener (Keyboard, Mouse click/wheel, Gamepad)
    useEffect(() => {
        if (mode !== 'MUSIC_SELECT') return;

        const onUserActivity = () => {
            const t = performance.now();
            musicIdleSinceRef.current = t;
            if (sleepStateRef.current.phase === 'SLEEPING') {
                setNowMs(t);
                setSleepState({
                    phase: 'WAKING',
                    startedAt: t,
                    wakeUntil: t + SLEEP_WAKE_DURATION_MS,
                });
            }
        };

        window.addEventListener('keydown', onUserActivity, true);
        window.addEventListener('pointerdown', onUserActivity, true);
        window.addEventListener('wheel', onUserActivity, true);
        const unsubPad = gamepadManager.subscribeMenu((frame) => {
            if (frame.actions.length > 0) onUserActivity();
        });

        return () => {
            window.removeEventListener('keydown', onUserActivity, true);
            window.removeEventListener('pointerdown', onUserActivity, true);
            window.removeEventListener('wheel', onUserActivity, true);
            unsubPad();
        };
    }, [mode]);

    // Duck Music Select background preview by another 50% (0.5 -> 0.25) while mascot is dozing off
    useEffect(() => {
        if (mode !== 'MUSIC_SELECT') return;
        if (sleepState.phase === 'SLEEPING') {
            musicManager.setTrackPreviewVolumeScale(0.25, 650);
        } else {
            musicManager.setTrackPreviewVolumeScale(0.5, 220);
        }
    }, [mode, sleepState.phase]);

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
        const onEureka = () => {
            const t = performance.now();
            setNowMs(t);
            setActiveTimed(prev => ({
                ...prev,
                eurekaStartedAt: t,
                eurekaUntil: t + 1050,
            }));
            // Play lightbulb "DING!" right when Frame 1 (lit bulb) illuminates at +140ms
            if (eurekaDingTimerRef.current !== null) {
                window.clearTimeout(eurekaDingTimerRef.current);
            }
            eurekaDingTimerRef.current = window.setTimeout(() => {
                eurekaDingTimerRef.current = null;
                musicManager.playEurekaDing();
            }, 140);
        };
        const onSpeech = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            const text = typeof detail?.text === 'string' ? detail.text : '';
            if (!text) return;
            const dur = Math.max(1200, Number(detail?.durationMs) || 3200);
            const t = performance.now();
            setNowMs(t);
            setSpeechBubble({ text, until: t + dur });
            if (detail?.action === 'HYPE') {
                setActiveTimed(prev => ({ ...prev, celebrateUntil: Math.max(prev.celebrateUntil, t + Math.min(dur, 2800)) }));
            } else if (detail?.action === 'SNAP') {
                setActiveTimed(prev => ({ ...prev, grazeUntil: Math.max(prev.grazeUntil, t + 900) }));
            }
        };
        const onSkillPreview = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (!detail || !detail.kind) {
                setSkillPreview(null);
            } else {
                setSkillPreview({
                    kind: detail.kind as SkillPreviewKind,
                    title: String(detail.title || ''),
                    subtitle: String(detail.subtitle || ''),
                    unlocked: Boolean(detail.unlocked),
                });
            }
        };
        const onSecretReveal = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            const dur = Math.max(2400, Number(detail?.durationMs) || 3900);
            const t = performance.now();
            setNowMs(t);
            setSkillPreview(null);
            setSpeechBubble(null);
            setActiveTimed(prev => ({
                ...prev,
                eurekaUntil: 0,
                panicStartedAt: t,
                panicUntil: t + dur,
            }));
        };
        const onDeath = () => {
            setSpeechBubble(null);
            setActiveTimed({
                grazeUntil: 0,
                plasmaUntil: 0,
                flashUntil: 0,
                freezeUntil: 0,
                busterUntil: 0,
                celebrateUntil: 0,
                eurekaStartedAt: 0,
                eurekaUntil: 0,
                panicStartedAt: 0,
                panicUntil: 0,
                isDead: true,
            });
        };
        const onReset = () => {
            setSpeechBubble(null);
            setActiveTimed({
                grazeUntil: 0,
                plasmaUntil: 0,
                flashUntil: 0,
                freezeUntil: 0,
                busterUntil: 0,
                celebrateUntil: 0,
                eurekaStartedAt: 0,
                eurekaUntil: 0,
                panicStartedAt: 0,
                panicUntil: 0,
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
        window.addEventListener('mascot:eureka', onEureka);
        window.addEventListener('mascot:secret-reveal', onSecretReveal);
        window.addEventListener('mascot:speech', onSpeech);
        window.addEventListener('starmap:skill-preview', onSkillPreview);
        window.addEventListener('mascot:death', onDeath);
        window.addEventListener('game:start', onReset);
        window.addEventListener('game:trigger-restart', onReset);

        return () => {
            if (eurekaDingTimerRef.current !== null) {
                window.clearTimeout(eurekaDingTimerRef.current);
                eurekaDingTimerRef.current = null;
            }
            window.removeEventListener('mascot:graze', onGraze);
            window.removeEventListener('mascot:plasma', onPlasma);
            window.removeEventListener('mascot:flash', onFlash);
            window.removeEventListener('mascot:freeze', onFreeze);
            window.removeEventListener('mascot:freeze-end', onFreezeEnd);
            window.removeEventListener('mascot:buster', onBuster);
            window.removeEventListener('mascot:celebrate', onCelebrate);
            window.removeEventListener('mascot:eureka', onEureka);
            window.removeEventListener('mascot:secret-reveal', onSecretReveal);
            window.removeEventListener('mascot:speech', onSpeech);
            window.removeEventListener('starmap:skill-preview', onSkillPreview);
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
            if (tNow < s.panicUntil) return 'PANIC';
            if (tNow < s.eurekaUntil) return 'EUREKA';
            if (tNow < s.celebrateUntil) return 'HYPE';
            return 'EXHAUSTED';
        }
        if (tNow < s.panicUntil) return 'PANIC';
        if (tNow < s.celebrateUntil) return 'HYPE';
        const sl = sleepStateRef.current;
        if (sl.phase === 'WAKING' && tNow < sl.wakeUntil) return 'WAKE';
        if (sl.phase === 'SLEEPING') return 'SLEEPY';
        return 'SNAP';
    };

    const action = resolveAction(nowMs);

    // Lightweight RAF clock synced to current track BPM
    useEffect(() => {
        let rafId = 0;
        let lastExpCheck = 0;

        const loop = (perfNow: number) => {
            const bpm = overrideBpm || musicManager.getBPM() || 128;
            const roundedBpm = Math.round(bpm);
            if (roundedBpm !== liveBpmRef.current) {
                liveBpmRef.current = roundedBpm;
                setLiveBpm(roundedBpm);
            }

            // Advance Music Select Idle -> Sleep / Wake -> Awake state transitions
            if (mode === 'MUSIC_SELECT') {
                const sl = sleepStateRef.current;
                if (sl.phase === 'AWAKE' && perfNow - musicIdleSinceRef.current >= MUSIC_SELECT_IDLE_TO_SLEEP_MS) {
                    const nextSl = { phase: 'SLEEPING' as const, startedAt: perfNow, wakeUntil: 0 };
                    sleepStateRef.current = nextSl;
                    setSleepState(nextSl);
                    setNowMs(perfNow);
                } else if (sl.phase === 'WAKING' && perfNow >= sl.wakeUntil) {
                    musicIdleSinceRef.current = perfNow;
                    const nextSl = { phase: 'AWAKE' as const, startedAt: 0, wakeUntil: 0 };
                    sleepStateRef.current = nextSl;
                    setSleepState(nextSl);
                    setNowMs(perfNow);
                }
            }

            const currentAct = resolveAction(perfNow);
            // Hype dances at double-time (half-beats); normal dance/snap steps on every beat
            const rateMult = currentAct === 'HYPE' ? 2 : 1;
            const beatSec = 60 / Math.max(60, bpm);
            // In MUSIC_SELECT / STARMAP, always drive beat pulse from monotonic wall clock so a paused combat song timer never freezes BPM/beat updates!
            let clockSec = perfNow / 1000;
            if (mode === 'GAME') {
                const songSec = musicManager.getSongTime ? musicManager.getSongTime() : 0;
                const playbackSec = songSec > 0 ? songSec : (musicManager.getCurrentTime ? musicManager.getCurrentTime() : 0);
                if (playbackSec > 0) clockSec = playbackSec;
            }
            const beatIdx = Math.floor((clockSec / beatSec) * rateMult);

            if (beatIdx !== lastBeatRef.current && currentAct !== 'DEAD') {
                lastBeatRef.current = beatIdx;
                setBeatTick(beatIdx);
                setNowMs(perfNow);
            } else if (perfNow - lastExpCheck >= 45) {
                lastExpCheck = perfNow;
                const s = activeTimedRef.current;
                const hasPendingExpiry =
                    s.grazeUntil > 0 ||
                    s.plasmaUntil > 0 ||
                    s.flashUntil > 0 ||
                    s.freezeUntil > 0 ||
                    s.busterUntil > 0 ||
                    s.celebrateUntil > 0 ||
                    s.eurekaUntil > 0 ||
                    s.panicUntil > 0 ||
                    sleepStateRef.current.phase !== 'AWAKE';
                if (hasPendingExpiry) {
                    setNowMs(perfNow);
                }
            }

            rafId = requestAnimationFrame(loop);
        };

        rafId = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(rafId);
    }, [mode, overrideBpm, heat]);

    // 2x2 sprite frame index (0: TL, 1: TR, 2: BL, 3: BR)
    // - EUREKA plays sequential 4-frame story: 0 (think) -> 1 (bulb lights up + DING!) -> 2 (golden burst!) -> 3 (proud smirk)
    // - GAME SNAP jumps straight to sparking snap frames (1 <-> 3) alternating left/right
    const eurekaElapsed = Math.max(0, nowMs - activeTimed.eurekaStartedAt);
    const eurekaFrameIdx =
        eurekaElapsed < 140 ? 0 :
        eurekaElapsed < 290 ? 1 :
        eurekaElapsed < 680 ? 2 : 3;

    // - PANIC plays 4-frame Secret File decryption story synced to StarMap fracture phases:
    //   0 (worried tremor on initial cracks) -> 1 (shocked jump & scream on light breach/shatter) -> 2 (holding head in dread) -> 3 (total panic flail)
    const panicElapsed = Math.max(0, nowMs - activeTimed.panicStartedAt);
    const panicFrameIdx =
        panicElapsed < 520 ? 0 :
        panicElapsed < 1750 ? 1 :
        panicElapsed < 2550 ? 2 : 3;

    // - SLEEPY plays 0 (sigh) -> 1 (doze) <-> 2 (nodding off loop)
    // - WAKE plays 3 (startled awake!) before resuming normal beat dance
    const sleepElapsed = Math.max(0, nowMs - sleepState.startedAt);
    const sleepyFrameIdx =
        sleepElapsed < SLEEP_FRAME0_DURATION_MS
            ? 0
            : (1 + (Math.floor((sleepElapsed - SLEEP_FRAME0_DURATION_MS) / SLEEP_LOOP_STEP_MS) % 2));

    const frameIdx =
        action === 'PANIC'
            ? panicFrameIdx
            : action === 'EUREKA'
            ? eurekaFrameIdx
            : action === 'SLEEPY'
                ? sleepyFrameIdx
                : action === 'WAKE'
                    ? 3
                    : mode === 'GAME' && action === 'SNAP'
                        ? (grazeSnapSide === 0 ? 1 : 3)
                        : Math.abs(beatTick) % 4;
    const isSpriteSheet =
        action === 'DANCE' ||
        action === 'SNAP' ||
        action === 'HYPE' ||
        action === 'EUREKA' ||
        action === 'PANIC' ||
        action === 'SLEEPY' ||
        action === 'WAKE' ||
        action === 'DEAD';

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
            case 'PANIC':
                return {
                    border: panicFrameIdx === 1
                        ? 'border-red-400 shadow-[0_0_32px_rgba(244,63,94,0.65)]'
                        : 'border-rose-400/85 shadow-[0_0_24px_rgba(244,63,94,0.45)]',
                    bg: 'from-red-950/75 via-[#1a0710] to-black',
                    pedestal: 'border-red-400 bg-rose-500/25 shadow-[0_0_24px_rgba(244,63,94,0.55)]',
                    eqFrom: 'from-lime-300',
                    eqTo: 'to-red-600/35',
                    badge: panicFrameIdx === 1 ? 'text-lime-300' : 'text-red-300',
                    statusText:
                        panicFrameIdx === 0 ? 'WARNING // ANOMALY!!' :
                        panicFrameIdx === 1 ? 'CRITICAL BREACH!!' :
                        panicFrameIdx === 2 ? 'NO WAY... STAGE 20?!' : 'THE END OF THE WORLD!!',
                };
            case 'EUREKA':
                return {
                    border: eurekaFrameIdx >= 2
                        ? 'border-amber-300/90 shadow-[0_0_28px_rgba(251,191,36,0.45)]'
                        : 'border-amber-400/60 shadow-[0_0_18px_rgba(251,191,36,0.22)]',
                    bg: eurekaFrameIdx >= 2
                        ? 'from-amber-950/55 via-[#171208] to-black'
                        : 'from-[#10131d] via-[#080a12] to-black',
                    pedestal: '',
                    eqFrom: '',
                    eqTo: '',
                    badge: eurekaFrameIdx >= 1 ? 'text-amber-300' : 'text-cyan-300',
                    statusText:
                        eurekaFrameIdx === 0 ? 'RESEARCHING...' :
                        eurekaFrameIdx === 1 ? 'IDEA SPARK!!' :
                        eurekaFrameIdx === 2 ? 'EUREKA!! NODE UNLOCKED!' : 'BREAKTHROUGH COMPLETE!',
                };
            case 'SLEEPY':
                return {
                    border: 'border-indigo-400/50 shadow-[0_0_18px_rgba(99,102,241,0.22)]',
                    bg: 'from-indigo-950/60 via-[#0b0e1e] to-black',
                    pedestal: 'border-indigo-400/45 bg-indigo-500/10 shadow-[0_0_14px_rgba(99,102,241,0.25)]',
                    eqFrom: 'from-indigo-300/60',
                    eqTo: 'to-slate-700/20',
                    badge: 'text-indigo-300/90',
                    statusText: sleepyFrameIdx === 0 ? 'YAWN... IDLE DETECTED' : 'Zzz... DOZING OFF...',
                };
            case 'WAKE':
                return {
                    border: 'border-cyan-300/90 shadow-[0_0_24px_rgba(34,211,238,0.45)]',
                    bg: 'from-cyan-950/60 via-[#0b1824] to-black',
                    pedestal: 'border-yellow-300 bg-cyan-400/25 shadow-[0_0_22px_rgba(34,211,238,0.5)]',
                    eqFrom: 'from-yellow-300',
                    eqTo: 'to-cyan-500/30',
                    badge: 'text-yellow-300',
                    statusText: 'HUH?! BACK ON DECK!!',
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
                                : action === 'SLEEPY' || action === 'WAKE'
                                    ? MASCOT_ASSETS.sleepy
                                    : action === 'PANIC'
                                        ? MASCOT_ASSETS.panic
                                        : action === 'EUREKA'
                                            ? MASCOT_ASSETS.eureka
                                            : action === 'EXHAUSTED'
                                                ? MASCOT_ASSETS.exhausted
                                                : MASCOT_ASSETS.buster;

    // Continuous GPU-composited micro squash-and-stretch synced to track BPM
    const beatDurationSec = 60 / Math.max(60, liveBpm);
    const pulseAnimClass =
        action === 'DEAD'
            ? 'grayscale opacity-50'
            : action === 'EXHAUSTED' || action === 'SLEEPY'
                ? 'mascot-breathe'
                : action === 'EUREKA' || action === 'WAKE'
                    ? ''
                    : action === 'PANIC'
                        ? 'mascot-freeze-shiver'
                        : action === 'FREEZE'
                    ? 'mascot-freeze-shiver'
                    : action === 'BUSTER'
                        ? ''
                        : action === 'HYPE'
                            ? 'mascot-hype-pulse'
                            : 'mascot-beat-pulse';

    const pulseDuration =
        action === 'EXHAUSTED' || action === 'SLEEPY'
            ? '3.0s'
            : action === 'BUSTER'
                ? `${(beatDurationSec * 0.35).toFixed(3)}s`
                : action === 'HYPE'
                    ? `${(beatDurationSec * 0.5).toFixed(3)}s`
                    : `${beatDurationSec.toFixed(3)}s`;

    const wrapperTransformStyle: React.CSSProperties | undefined =
        action === 'BUSTER'
            ? {
                animation: 'mascotBusterBerserk 76ms linear infinite',
                transformOrigin: 'center bottom',
            }
            : action === 'FLASH'
            ? { transform: `translateX(${beatTick % 2 === 0 ? -4 : 4}px) skewX(${beatTick % 2 === 0 ? -4 : 4}deg)` }
            : action === 'PANIC'
                ? (panicFrameIdx === 1
                    ? { transform: 'translateY(-8px) scale(1.06)', transformOrigin: 'center bottom', transition: 'transform 110ms ease-out' }
                    : { transform: 'scale(1.02)', transformOrigin: 'center bottom', transition: 'transform 140ms ease-out' })
                : action === 'WAKE'
                    ? { transform: 'translateY(-7px) scale(1.05)', transformOrigin: 'center bottom', transition: 'transform 120ms ease-out' }
                : action === 'PLASMA'
                    ? { transform: 'scale(1.28) translateY(4px)', transformOrigin: 'center bottom' }
                    : undefined;

    // StarMap Live Future-Skill Preview Mode (replaces spotlight mascot while hovering key skill nodes!)
    if (mode === 'STARMAP' && skillPreview && action !== 'EUREKA' && action !== 'PANIC') {
        return (
            <div className="relative w-full h-full min-h-[210px] rounded-xl border border-cyan-400/55 bg-slate-950/95 overflow-hidden flex flex-col justify-between p-2.5 select-none shadow-[0_0_24px_rgba(34,211,238,0.22)]">
                <div className="relative z-10 flex items-center justify-between gap-2 text-[10px] font-mono font-bold tracking-wider mb-1.5">
                    <span className="text-cyan-300 truncate">
                        ⚡ {skillPreview.unlocked ? 'SKILL DEMO' : 'FUTURE PREVIEW'}
                    </span>
                    <span className={clsx(
                        'px-1.5 py-0.5 rounded text-[9px] font-black shrink-0',
                        skillPreview.unlocked
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                    )}>
                        {skillPreview.unlocked ? 'ONLINE' : 'LOCKED'}
                    </span>
                </div>
                <div className="relative flex-1 min-h-[120px] rounded-lg overflow-hidden border border-cyan-500/30 bg-[#03060f]">
                    <SkillPreviewCanvas kind={skillPreview.kind} />
                </div>
                <div className="relative z-10 mt-1.5 text-center">
                    <div className="text-xs font-mono font-black text-white truncate">{skillPreview.title}</div>
                    {skillPreview.subtitle && (
                        <div className="text-[10px] font-mono text-slate-300/85 line-clamp-2 leading-tight mt-0.5">
                            {skillPreview.subtitle}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    const activeSpeech = speechBubble && nowMs < speechBubble.until ? speechBubble.text : null;

    return (
        <div
            className={clsx(
                'relative w-full h-full min-h-[210px] rounded-xl border bg-gradient-to-b overflow-hidden flex flex-col justify-between p-2.5 transition-colors duration-200 select-none',
                theme.border,
                theme.bg
            )}
        >
            {/* Berserk Overload Buster Shake & Seamless Upward Laser Rush Keyframes */}
            {action === 'BUSTER' && (
                <>
                    <style>{`
                        @keyframes mascotBusterBerserk {
                            0%   { transform: translate(-3.5px, 1.5px) rotate(-1.3deg) scale(1.03); }
                            16%  { transform: translate(3.5px, -2px) rotate(1.4deg) scale(1.05); }
                            33%  { transform: translate(-2.5px, -2.5px) rotate(-1.1deg) scale(1.02); }
                            50%  { transform: translate(4px, 2px) rotate(1.5deg) scale(1.06); }
                            66%  { transform: translate(-4px, -1px) rotate(-1.4deg) scale(1.03); }
                            83%  { transform: translate(2.5px, 2.5px) rotate(1.1deg) scale(1.05); }
                            100% { transform: translate(-3.5px, 1.5px) rotate(-1.3deg) scale(1.03); }
                        }
                        @keyframes mascotBeamRush {
                            0%   { background-position: 0% 0%; }
                            100% { background-position: 0% -120px; }
                        }
                        @keyframes mascotBeamSurge {
                            0%   { opacity: 0.78; transform: scaleX(0.96); }
                            50%  { opacity: 1;    transform: scaleX(1.07); }
                            100% { opacity: 0.78; transform: scaleX(0.96); }
                        }
                    `}</style>
                    {/* Top-edge heat bloom where the Overload Buster laser blasts out of the console ceiling */}
                    <div
                        className="pointer-events-none absolute -top-3 left-[47%] -translate-x-1/2 w-[78%] h-12 rounded-full blur-xl mix-blend-screen z-20"
                        style={{
                            background: 'radial-gradient(ellipse at center, rgba(255,252,214,0.92) 0%, rgba(251,191,36,0.58) 42%, rgba(239,68,68,0.28) 72%, transparent 100%)',
                            animation: 'mascotBeamSurge 110ms ease-in-out infinite',
                        }}
                    />
                </>
            )}
            {/* Excited Mascot Speech Bubble (First Graze / Intro Hints / First Clear!) */}
            {activeSpeech && (
                <div className="absolute top-7 inset-x-2.5 z-30 pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                    <div className="relative rounded-lg border border-amber-300/80 bg-slate-950/92 px-2.5 py-1.5 text-center text-[11px] font-bold text-amber-100 shadow-[0_0_18px_rgba(251,191,36,0.45)] leading-snug">
                        {activeSpeech}
                        <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-slate-950 border-r border-b border-amber-300/80" />
                    </div>
                </div>
            )}
            {/* Header Status Strip */}
            <div className="relative z-10 flex items-center justify-between text-[10px] font-mono font-bold tracking-wider">
                <span className={clsx('truncate', theme.badge)}>{theme.statusText}</span>
                {action !== 'EXHAUSTED' && action !== 'EUREKA' && (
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

            {/* Dramatic Overhead Spotlight (EXHAUSTED / EUREKA in StarMap) vs. Neon EQ & Turntable */}
            {action === 'EXHAUSTED' || action === 'EUREKA' ? (
                <>
                    {/* Top lamp source flare (turns warm golden when lightbulb illuminates!) */}
                    <div
                        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-28 h-7 rounded-full blur-md transition-opacity duration-200"
                        style={{
                            opacity: action === 'EUREKA' && eurekaFrameIdx >= 1 ? 0.95 : 0.7,
                            background: action === 'EUREKA' && eurekaFrameIdx >= 1
                                ? 'radial-gradient(ellipse at center, rgba(254,240,138,0.95) 0%, rgba(251,191,36,0.3) 65%, transparent 100%)'
                                : 'radial-gradient(ellipse at center, rgba(241,245,249,0.85) 0%, rgba(148,163,184,0.18) 65%, transparent 100%)',
                        }}
                    />
                    {/* Volumetric conical spotlight beam shining down onto mascot */}
                    <div
                        className="pointer-events-none absolute inset-x-0 top-0 bottom-3 transition-all duration-200"
                        style={{
                            clipPath: 'polygon(37% 0%, 63% 0%, 95% 100%, 5% 100%)',
                            background: action === 'EUREKA' && eurekaFrameIdx >= 2
                                ? 'linear-gradient(180deg, rgba(253,224,71,0.42) 0%, rgba(251,191,36,0.22) 52%, rgba(245,158,11,0.08) 90%, rgba(0,0,0,0) 100%)'
                                : action === 'EUREKA' && eurekaFrameIdx === 1
                                    ? 'linear-gradient(180deg, rgba(254,240,138,0.34) 0%, rgba(251,191,36,0.16) 52%, rgba(245,158,11,0.05) 90%, rgba(0,0,0,0) 100%)'
                                    : 'linear-gradient(180deg, rgba(226,232,240,0.34) 0%, rgba(203,213,225,0.17) 52%, rgba(148,163,184,0.06) 90%, rgba(0,0,0,0) 100%)',
                        }}
                    />
                    {/* Soft floor spotlight pool */}
                    <div
                        className="pointer-events-none absolute inset-x-7 bottom-2.5 h-10 rounded-[50%] blur-[3px]"
                        style={{
                            background: action === 'EUREKA' && eurekaFrameIdx >= 1
                                ? 'radial-gradient(ellipse at center, rgba(253,224,71,0.36) 0%, rgba(251,191,36,0.14) 55%, rgba(0,0,0,0) 80%)'
                                : 'radial-gradient(ellipse at center, rgba(226,232,240,0.30) 0%, rgba(148,163,184,0.12) 55%, rgba(0,0,0,0) 80%)',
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
                    {/* HEAT-Reactive Ambient Backdrop Wash (subtly tints stage atmosphere while preserving mascot face clarity) */}
                    {(() => {
                        const isOverheat = action === 'BUSTER' || action === 'PANIC' || heat >= 300;
                        const isWarm = !isOverheat && (action === 'HYPE' || heat >= 100);
                        const isFrozen = action === 'FREEZE';
                        const isDown = action === 'DEAD' || action === 'SLEEPY';
                        const ambientColor = isDown
                            ? 'rgba(100,116,139,0.10)'
                            : isFrozen
                                ? 'rgba(56,189,248,0.24)'
                                : isOverheat
                                    ? 'rgba(249,115,22,0.28)'
                                    : isWarm
                                        ? 'rgba(250,204,21,0.22)'
                                        : 'rgba(34,211,238,0.20)';
                        const uplightColor = isDown
                            ? 'rgba(100,116,139,0.08)'
                            : isFrozen
                                ? 'rgba(125,211,252,0.34)'
                                : isOverheat
                                    ? 'rgba(244,63,94,0.34)'
                                    : isWarm
                                        ? 'rgba(251,191,36,0.30)'
                                        : 'rgba(34,211,238,0.28)';
                        return (
                            <>
                                <div
                                    className="pointer-events-none absolute inset-0 transition-all duration-500"
                                    style={{
                                        background: `radial-gradient(ellipse 85% 65% at 50% 82%, ${ambientColor} 0%, transparent 74%)`,
                                    }}
                                />
                                {/* EQ-Reactive Bottom Uplight Bounce illuminating the mascot's lower silhouette */}
                                <div
                                    className="pointer-events-none absolute inset-x-4 bottom-4 h-[44%] rounded-full blur-xl mix-blend-screen transition-all duration-200"
                                    style={{
                                        opacity: isDown ? 0.25 : beatTick % 2 === 0 ? 0.85 : 0.62,
                                        background: `radial-gradient(ellipse at 50% 90%, ${uplightColor} 0%, transparent 72%)`,
                                    }}
                                />
                            </>
                        );
                    })()}

                    {/* Background Sound-Reactive EQ Bars */}
                    <div className="absolute inset-x-3 bottom-5 h-[52%] flex items-end gap-1 pointer-events-none opacity-65">
                        {EQ_BASE_HEIGHTS.map((baseH, idx) => {
                            const wave =
                                action === 'DEAD'
                                    ? 10
                                    : action === 'FREEZE' || action === 'SLEEPY'
                                        ? Math.max(12, baseH * 0.25)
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

                    {/* Soft Grounded Contact Shadow right beneath the mascot's feet */}
                    <div
                        className="pointer-events-none absolute bottom-3.5 left-1/2 -translate-x-1/2 w-[54%] h-4 rounded-[50%] z-[8] blur-[2px]"
                        style={{
                            background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.34) 55%, rgba(0,0,0,0) 82%)',
                        }}
                    />
                </>
            )}

            {/* Mascot Character Viewport */}
            {(() => {
                // Subtle stage rim-glow matching HEAT/EQ state — illuminates outer contour ONLY while preserving 100% face/eye clarity
                const rimFilter =
                    action === 'EXHAUSTED' || action === 'EUREKA'
                        ? 'drop-shadow(0 6px 14px rgba(0,0,0,0.82))'
                        : action === 'DEAD' || action === 'SLEEPY'
                            ? 'drop-shadow(0 6px 14px rgba(0,0,0,0.8))'
                            : action === 'FREEZE'
                                ? 'drop-shadow(0 0 8px rgba(125,211,252,0.42)) drop-shadow(0 6px 14px rgba(0,0,0,0.8))'
                                : action === 'BUSTER' || action === 'PANIC' || heat >= 300
                                    ? 'drop-shadow(0 0 10px rgba(251,146,60,0.48)) drop-shadow(0 6px 14px rgba(0,0,0,0.8))'
                                    : action === 'HYPE' || heat >= 100
                                        ? 'drop-shadow(0 0 8px rgba(253,224,71,0.38)) drop-shadow(0 6px 14px rgba(0,0,0,0.8))'
                                        : 'drop-shadow(0 0 7px rgba(34,211,238,0.30)) drop-shadow(0 6px 14px rgba(0,0,0,0.8))';

                return (
            <div className="relative z-10 flex-1 min-h-0 flex items-end justify-center pb-2 pointer-events-none">
                <div
                    className={clsx(
                        'relative inline-flex items-end justify-center h-full',
                        action === 'PLASMA' ? 'max-h-[360px]' : 'max-h-[295px]'
                    )}
                    style={wrapperTransformStyle}
                >
                    {/* Seamless Upward Laser Beam Overlay for BUSTER (layered ABOVE sprite starting from forehead column base at bottom:72%, zero cut seam!) */}
                    {action === 'BUSTER' && (
                        <div
                            className="pointer-events-none absolute z-20"
                            style={{
                                left: '24.2%',
                                width: '46.2%',
                                bottom: '71%',
                                height: '600px',
                                WebkitMaskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.9) 5.5%, #000 11%, #000 100%)',
                                maskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.9) 5.5%, #000 11%, #000 100%)',
                            }}
                        >
                            {/* Outer crimson-gold aura glow */}
                            <div
                                className="absolute -inset-x-4 inset-y-0 blur-md mix-blend-screen"
                                style={{
                                    background:
                                        'linear-gradient(90deg, transparent 0%, rgba(239,68,68,0.68) 14%, rgba(251,191,36,0.88) 36%, rgba(255,252,214,0.96) 50%, rgba(251,191,36,0.88) 64%, rgba(239,68,68,0.68) 86%, transparent 100%)',
                                    animation: 'mascotBeamSurge 95ms ease-in-out infinite',
                                }}
                            />
                            {/* Continuous tapered anime beam column emerging smoothly from the forehead starburst */}
                            <div
                                className="absolute inset-0"
                                style={{
                                    clipPath: 'polygon(0% 0%, 100% 0%, 91% 100%, 12% 100%)',
                                    background:
                                        'linear-gradient(90deg, rgba(255,235,225,0.45) 0%, #c4511a 6%, #eaab3b 15%, #fff8ba 29%, #fffcd6 50%, #fff7b8 71%, #eeb33f 85%, #d95826 94%, rgba(255,235,225,0.45) 100%)',
                                }}
                            />
                            {/* Rapid upward streaming white-hot energy rush lines */}
                            <div
                                className="absolute inset-y-0 left-[16%] right-[14%] opacity-80 mix-blend-screen"
                                style={{
                                    clipPath: 'polygon(0% 0%, 100% 0%, 90% 100%, 10% 100%)',
                                    backgroundImage:
                                        'repeating-linear-gradient(0deg, rgba(255,255,255,0.9) 0px, rgba(255,255,255,0.9) 28px, transparent 28px, transparent 60px)',
                                    backgroundSize: '100% 120px',
                                    animation: 'mascotBeamRush 165ms linear infinite',
                                }}
                            />
                            {/* Crackling fiery-white anime lightning arcs climbing the beam edges */}
                            <svg
                                viewBox="0 0 100 360"
                                preserveAspectRatio="none"
                                className="absolute -inset-x-3 inset-y-0 w-[calc(100%+24px)] h-full overflow-visible"
                                style={{
                                    filter: 'drop-shadow(0 0 4px rgba(239,68,68,0.95))',
                                    animation: 'mascotBeamSurge 120ms steps(2) infinite',
                                }}
                            >
                                <polyline
                                    points="18,360 8,325 20,292 6,255 18,218 6,180 17,142 5,104 15,64 4,24 12,0"
                                    fill="none"
                                    stroke="#fffbeb"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                                <polyline
                                    points="84,360 94,328 82,294 96,258 84,220 96,182 84,144 96,104 85,64 96,24 88,0"
                                    fill="none"
                                    stroke="#fffbeb"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                            {/* Luminous fusion bloom right where the beam erupts from the forehead starburst */}
                            <div
                                className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[92%] h-14 rounded-full blur-md mix-blend-screen"
                                style={{
                                    background: 'radial-gradient(ellipse at center, rgba(255,255,230,0.95) 0%, rgba(253,224,71,0.65) 45%, transparent 80%)',
                                }}
                            />
                        </div>
                    )}

                    {isSpriteSheet ? (
                        <div
                            className={clsx(
                                'relative z-10 h-full max-h-[285px] aspect-square',
                                pulseAnimClass
                            )}
                            style={{
                                backgroundImage: `url(${spriteUrl})`,
                                backgroundSize: '200% 200%',
                                backgroundPosition: bgPos,
                                backgroundRepeat: 'no-repeat',
                                animationDuration: pulseDuration,
                                filter: rimFilter,
                            }}
                        />
                    ) : (
                        <img
                            src={spriteUrl}
                            alt={action}
                            draggable={false}
                            className={clsx(
                                'relative z-10 h-full w-auto block object-contain',
                                action === 'PLASMA' ? 'max-h-[360px]' : 'max-h-[295px]',
                                pulseAnimClass
                            )}
                            style={{ animationDuration: pulseDuration, filter: rimFilter }}
                        />
                    )}
                </div>
            </div>
                );
            })()}
        </div>
    );
};
