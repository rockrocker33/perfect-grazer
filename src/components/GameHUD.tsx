import { Snowflake, Gauge, Bomb, ChevronsRight } from 'lucide-react';
import { useGameStore, getGearTargetMultiplier } from '../game/managers/HeatManager';
import { musicManager } from '../game/audio/MusicManager';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { useGameSaveStore } from '../game/managers/GameSaveStore';
import { StatsHelper } from '../game/data/StatsHelper';
import React, { useEffect, useState, useRef } from 'react';
import { SkillIcon } from './SkillIcon';
import clsx from 'clsx';
import { BossWidget } from './BossWidget';

interface GameHUDProps {
    gameRef: React.MutableRefObject<Phaser.Game | null>;
}

/**
 * Unobstructed Playfield Overlay (Left 72% CRT viewport):
 * Only renders Top-Center Boss Vinyl Widget and Bottom-Center Overload Buster Ready/Fire banner.
 */
export const GamePlayfieldOverlay: React.FC = () => {
    const heat = useGameStore(state => state.heat);
    const edgePenalty = useGameStore(state => state.edgePenalty);
    const controlScheme = useGameSaveStore(state => state.settings.controlScheme || 'kbm');
    const { currentLanguage } = useLanguageStore();
    const [dischargeFired, setDischargeFired] = useState(false);

    useEffect(() => {
        const handleDischargeFire = () => {
            setDischargeFired(true);
            setTimeout(() => setDischargeFired(false), 2000);
        };
        window.addEventListener('discharge:fire', handleDischargeFire);
        return () => window.removeEventListener('discharge:fire', handleDischargeFire);
    }, []);

    return (
        <div className="absolute inset-0 pointer-events-none z-30 font-mono">
            {/* Top Center: Boss Vinyl Widget */}
            <BossWidget />

            {/* Anti-Camp Edge Penalty Warning Pill */}
            {edgePenalty && (
                <div className="absolute top-3 left-3 z-40 flex items-center gap-2 px-3 py-1 rounded-md bg-red-950/85 border border-red-500/80 shadow-[0_0_16px_rgba(239,68,68,0.55)] animate-pulse">
                    <span className="text-red-400 text-xs font-black">⚠</span>
                    <span className="text-[11px] font-black tracking-wider text-red-200 uppercase">
                        {currentLanguage === 'zh'
                            ? '邊界警戒 · 生存分 50% / 狙擊鎖定中'
                            : currentLanguage === 'zh-CN'
                                ? '边界警戒 · 生存分 50% / 狙击锁定中'
                                : currentLanguage === 'ja'
                                    ? '壁際ペナルティ · 生存スコア50% / 狙撃ロック中'
                                    : 'EDGE PENALTY · 50% SURVIVAL / SNIPER LOCK'}
                    </span>
                </div>
            )}

            {/* Bottom Center: OVERLOAD BUSTER READY / FIRE Banner */}
            {((heat >= 1000 && StatsHelper.isOverloadUnlocked()) || dischargeFired) && (
                <div
                    className={clsx(
                        'absolute bottom-5 left-1/2 -translate-x-1/2 flex flex-col items-center justify-center z-50 pointer-events-none font-mono transition-all duration-300',
                        dischargeFired ? 'scale-100' : 'scale-[0.88]'
                    )}
                >
                    {!dischargeFired ? (
                        <>
                            <div className="flex items-center mb-0.5">
                                <div className="flex gap-0.5 skew-x-[-15deg] mr-1.5 opacity-90">
                                    <div className="w-2 h-6 bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
                                    <div className="w-0.5 h-6 bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
                                </div>

                                <div className="relative flex items-center justify-center bg-gradient-to-r from-red-950/80 via-black/90 to-red-950/80 border border-red-500/50 backdrop-blur-md px-6 py-1 skew-x-[-15deg] shadow-[0_0_12px_rgba(239,68,68,0.3)]">
                                    <div className="flex items-center skew-x-[15deg]">
                                        <span className="text-red-500 animate-pulse text-lg drop-shadow-[0_0_6px_rgba(255,0,0,0.8)] mr-2">⚠</span>
                                        <span className="block text-lg font-black italic tracking-[0.15em] text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-white to-red-500 drop-shadow-[0_0_6px_rgba(255,0,0,0.8)] animate-pulse">
                                            OVERLOAD BUSTER
                                        </span>
                                        <span className="text-red-500 animate-pulse text-lg drop-shadow-[0_0_6px_rgba(255,0,0,0.8)] ml-2">⚠</span>
                                    </div>
                                </div>

                                <div className="flex gap-0.5 skew-x-[-15deg] ml-1.5 opacity-90">
                                    <div className="w-0.5 h-6 bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
                                    <div className="w-2 h-6 bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
                                </div>
                            </div>

                            <div className="relative flex items-center gap-2 text-red-200 font-mono text-xs tracking-[0.25em] font-bold bg-black/80 border-y border-red-500/50 px-6 py-0.5 shadow-[0_0_8px_rgba(255,0,0,0.5)]">
                                <span className="w-1 h-1 bg-red-500 animate-ping rotate-45" />
                                <span>SYSTEM READY</span>
                                <kbd className="px-1.5 py-0.5 text-[10px] tracking-normal font-black text-red-100 bg-red-950/90 border border-red-400/80 border-b-2 rounded shadow-[0_0_8px_rgba(239,68,68,0.6)]">
                                    {controlScheme === 'kbm' ? 'L+R' : 'I'}
                                </kbd>
                                <span className="w-1 h-1 bg-red-500 animate-ping rotate-45" />
                            </div>
                        </>
                    ) : (
                        <div className="relative flex flex-col items-center">
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-40 h-40 rounded-full border-2 border-red-500/60 animate-ping" style={{ animationDuration: '600ms' }} />
                                <div className="absolute w-28 h-28 rounded-full border border-orange-400/40 animate-ping" style={{ animationDuration: '800ms', animationDelay: '100ms' }} />
                                <div className="absolute w-20 h-20 rounded-full bg-red-500/20 animate-ping" style={{ animationDuration: '500ms' }} />
                            </div>

                            <div className="relative flex items-center">
                                <div className="flex gap-0.5 skew-x-[-15deg] mr-2 opacity-90">
                                    <div className="w-2 h-6 bg-orange-500 shadow-[0_0_10px_rgba(255,165,0,0.8)]" />
                                    <div className="w-1 h-6 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
                                </div>

                                <div className="relative flex items-center justify-center bg-gradient-to-r from-red-950/90 via-black/95 to-red-950/90 border-2 border-red-500 backdrop-blur-md px-6 py-0.5 skew-x-[-15deg] shadow-[0_0_30px_rgba(239,68,68,0.6)]">
                                    <span
                                        className="block text-xl font-black italic tracking-[0.125em] skew-x-[15deg] text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-white to-red-400 drop-shadow-[0_0_15px_rgba(255,100,0,1)]"
                                        style={{ animation: 'pulse 300ms ease-in-out infinite' }}
                                    >
                                        F I R E
                                    </span>
                                </div>

                                <div className="flex gap-0.5 skew-x-[-15deg] ml-2 opacity-90">
                                    <div className="w-1 h-6 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
                                    <div className="w-2 h-6 bg-orange-500 shadow-[0_0_10px_rgba(255,165,0,0.8)]" />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

/**
 * Right-Side Combat Telemetry Console (Plan A):
 * Card 1: Survival Time + Total Multiplier + Breakdown Chips
 * Card 2: 10-Segment Animated Heat Core + Speed Gear [ ] + Skills J / K / L
 */
export const GameSidePanel: React.FC<GameHUDProps> = ({ gameRef }) => {
    const heat = useGameStore(state => state.heat);
    const totalMultiplier = useGameStore(state => state.totalMultiplier);
    const heatMultiplier = useGameStore(state => state.heatMultiplier);
    const overloadMultiplier = useGameStore(state => state.overloadMultiplier);
    const iceFireMultiplier = useGameStore(state => state.iceFireMultiplier);
    const gearMultiplier = useGameStore(state => state.gearMultiplier);
    const gameMode = useGameStore(state => state.gameMode);

    const { t, currentLanguage } = useLanguageStore();
    const controlScheme = useGameSaveStore(state => state.settings.controlScheme || 'kbm');
    const isKbm = controlScheme === 'kbm';
    const [prevHeat, setPrevHeat] = useState(0);
    useEffect(() => {
        const prevLevel = Math.floor(prevHeat / 100);
        const currentLevel = Math.floor(heat / 100);

        if (currentLevel > prevLevel && currentLevel > 0) {
            musicManager.playHeatLevelUp();
        }
        setPrevHeat(heat);
    }, [heat, 0]);

    const [timeStr, setTimeStr] = useState('00:00.00');
    const [currentTime, setCurrentTime] = useState(0);
    const [freezeState, setFreezeState] = useState({ lastUsed: 0, total: 3000, unlocked: false, heatCost: 70 });
    const [plasmaState, setPlasmaState] = useState({ lastUsed: 0, total: 3000, unlocked: false, heatCost: 50 });
    const [flashState, setFlashState] = useState({ unlocked: false, cost: 30, isActive: false, inComboWindow: false, maxHeat: 0, combo: 0, comboMultiplier: 1.0 });
    const [gear, setGear] = useState(() => useGameSaveStore.getState().lastSelectedGear ?? 2);
    const [gearState, setGearState] = useState({ unlocked: false, min: 2, max: 2 });
    const reqRef = useRef<number | null>(null);

    const [survivalFlash, setSurvivalFlash] = useState(false);

    useEffect(() => {
        const handleSurvivalProj = () => {
            setSurvivalFlash(true);
            setTimeout(() => setSurvivalFlash(false), 75);
        };
        window.addEventListener('survival:projectile', handleSurvivalProj);
        return () => window.removeEventListener('survival:projectile', handleSurvivalProj);
    }, []);

    // Animated Heat Display (sequential segment fill/drain)
    const targetHeatRef = useRef(0);
    const displayedHeatRef = useRef(0);
    const [displayedHeat, setDisplayedHeat] = useState(0);
    targetHeatRef.current = heat;

    useEffect(() => {
        if (heat === 0) {
            displayedHeatRef.current = 0;
            setDisplayedHeat(0);
        }
    }, [heat]);

    useEffect(() => {
        let rafId: number;
        let lastTime = performance.now();

        const animate = (now: number) => {
            const dt = Math.min((now - lastTime) / 1000, 0.1);
            lastTime = now;

            const target = targetHeatRef.current;
            const current = displayedHeatRef.current;
            const diff = target - current;

            if (Math.abs(diff) > 0.5) {
                const speed = 300;
                const maxStep = speed * dt;
                const step = Math.min(Math.abs(diff), maxStep) * Math.sign(diff);
                displayedHeatRef.current = current + step;
                setDisplayedHeat(displayedHeatRef.current);
            } else if (displayedHeatRef.current !== target) {
                displayedHeatRef.current = target;
                setDisplayedHeat(target);
            }

            rafId = requestAnimationFrame(animate);
        };

        rafId = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(rafId);
    }, []);

    // 20Hz throttled HUD polling
    useEffect(() => {
        let lastPollPerf = 0;
        let lastTimeStr = '00:00.00';
        let lastCurrentTimeSent = 0;
        let lastGear = 2;
        let lastFreeze = { lastUsed: 0, total: 3000, unlocked: false, heatCost: 70 };
        let lastPlasma = { lastUsed: 0, total: 3000, unlocked: false, heatCost: 50 };
        let lastFlash = { unlocked: false, cost: 30, isActive: false, inComboWindow: false, maxHeat: 0, combo: 0, comboMultiplier: 1.0 };
        let lastGearLim = { unlocked: false, min: 3, max: 3 };

        const updateTimer = (perfNow: number) => {
            if (perfNow - lastPollPerf >= 50) {
                lastPollPerf = perfNow;
                if (gameRef.current) {
                    const scene = gameRef.current.scene.getScene('MainScene') as any;
                    if (scene) {
                        const now = scene.time?.now || 0;

                        if (scene.getSurvivalTime) {
                            const ms = scene.getSurvivalTime();
                            if (ms >= 0) {
                                const minutes = Math.floor(ms / 60000);
                                const seconds = Math.floor((ms % 60000) / 1000);
                                const centis = Math.floor((ms % 1000) / 10);
                                const nextStr = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${centis.toString().padStart(2, '0')}`;
                                if (nextStr !== lastTimeStr) {
                                    lastTimeStr = nextStr;
                                    setTimeStr(nextStr);
                                }
                            }
                        }

                        const nextFreeze = {
                            lastUsed: scene.lastFreezeTime || 0,
                            total: StatsHelper.getFreezeCooldown(),
                            unlocked: StatsHelper.isFreezeUnlocked(),
                            heatCost: StatsHelper.getFreezeHeatCost(),
                        };
                        if (
                            nextFreeze.lastUsed !== lastFreeze.lastUsed ||
                            nextFreeze.total !== lastFreeze.total ||
                            nextFreeze.unlocked !== lastFreeze.unlocked ||
                            nextFreeze.heatCost !== lastFreeze.heatCost
                        ) {
                            lastFreeze = nextFreeze;
                            setFreezeState(nextFreeze);
                        }

                        const nextPlasma = {
                            lastUsed: scene.lastPlasmaTime || 0,
                            total: scene.PLASMA_COOLDOWN || StatsHelper.getPlasmaCooldown(),
                            unlocked: StatsHelper.isPlasmaUnlocked(),
                            heatCost: StatsHelper.getPlasmaHeatCost(),
                        };
                        if (
                            nextPlasma.lastUsed !== lastPlasma.lastUsed ||
                            nextPlasma.total !== lastPlasma.total ||
                            nextPlasma.unlocked !== lastPlasma.unlocked ||
                            nextPlasma.heatCost !== lastPlasma.heatCost
                        ) {
                            lastPlasma = nextPlasma;
                            setPlasmaState(nextPlasma);
                        }

                        const freezeCooling = nextFreeze.unlocked && now - nextFreeze.lastUsed < nextFreeze.total;
                        const plasmaCooling = nextPlasma.unlocked && now - nextPlasma.lastUsed < nextPlasma.total;
                        if (
                            freezeCooling ||
                            plasmaCooling ||
                            lastCurrentTimeSent < Math.max(nextFreeze.lastUsed + nextFreeze.total, nextPlasma.lastUsed + nextPlasma.total)
                        ) {
                            lastCurrentTimeSent = now;
                            setCurrentTime(now);
                        }

                        const flashHud = scene.getFlashHudState
                            ? scene.getFlashHudState()
                            : { isActive: false, cost: StatsHelper.getFlashCost(), inComboWindow: false, combo: 0, comboMultiplier: 1.0 };
                        const nextFlash = {
                            unlocked: StatsHelper.isFlashUnlocked(),
                            cost: flashHud.cost,
                            isActive: flashHud.isActive,
                            inComboWindow: flashHud.inComboWindow,
                            maxHeat: StatsHelper.getMaxHeat(),
                            combo: flashHud.combo || 0,
                            comboMultiplier: flashHud.comboMultiplier || 1.0,
                        };
                        if (
                            nextFlash.unlocked !== lastFlash.unlocked ||
                            nextFlash.cost !== lastFlash.cost ||
                            nextFlash.isActive !== lastFlash.isActive ||
                            nextFlash.inComboWindow !== lastFlash.inComboWindow ||
                            nextFlash.maxHeat !== lastFlash.maxHeat ||
                            nextFlash.combo !== lastFlash.combo ||
                            Math.abs(nextFlash.comboMultiplier - lastFlash.comboMultiplier) > 0.001
                        ) {
                            lastFlash = nextFlash;
                            setFlashState(nextFlash);
                        }

                        if (scene.currentGear !== undefined && scene.currentGear !== lastGear) {
                            lastGear = scene.currentGear;
                            setGear(scene.currentGear);
                        }

                        const nextGearLim = {
                            unlocked: StatsHelper.isGearSystemUnlocked(),
                            min: StatsHelper.getMinGear(),
                            max: StatsHelper.getMaxGear(),
                        };
                        if (
                            nextGearLim.unlocked !== lastGearLim.unlocked ||
                            nextGearLim.min !== lastGearLim.min ||
                            nextGearLim.max !== lastGearLim.max
                        ) {
                            lastGearLim = nextGearLim;
                            setGearState(nextGearLim);
                        }
                    }
                }
            }
            reqRef.current = requestAnimationFrame(updateTimer);
        };
        reqRef.current = requestAnimationFrame(updateTimer);
        return () => {
            if (reqRef.current) cancelAnimationFrame(reqRef.current);
        };
    }, [gameRef]);

    const maxHeat = StatsHelper.getMaxHeat();
    const hasAnySkillOrGear = gearState.unlocked || plasmaState.unlocked || flashState.unlocked || freezeState.unlocked;

    return (
        <div className="flex flex-col gap-2.5 font-mono">
            {/* Card 1: Survival Time + Score Multiplier */}
            <div className="rounded-xl bg-[#0b101b]/95 border border-cyan-500/40 p-3 shadow-[0_0_16px_rgba(34,211,238,0.12)]">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <div className="text-[11px] font-bold tracking-[0.2em] text-cyan-400/90 uppercase">
                            {t.hud.survivalTime}
                        </div>
                        <div
                            className={clsx(
                                'text-2xl xl:text-3xl font-black tracking-tight tabular-nums transition-all duration-75 mt-0.5',
                                survivalFlash
                                    ? 'text-cyan-300 scale-105 -translate-x-1 [text-shadow:0_0_18px_#0ff,0_0_32px_#0ff]'
                                    : 'text-white [text-shadow:0_0_6px_rgba(0,255,255,0.45)]'
                            )}
                        >
                            {timeStr}
                        </div>
                    </div>

                    {(maxHeat > 0 || gearState.unlocked || totalMultiplier > 1.005) && (
                        <div
                            className={clsx(
                                'px-2.5 py-1.5 rounded-lg text-lg xl:text-xl font-black tabular-nums transition-colors duration-300 shrink-0',
                                totalMultiplier > 1.005
                                    ? 'bg-yellow-400 text-black shadow-[0_0_14px_rgba(250,204,21,0.45)]'
                                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                            )}
                        >
                            x{totalMultiplier.toFixed(2)}
                        </div>
                    )}
                </div>

                {/* Multiplier Breakdown Chips */}
                {(maxHeat > 0 || gearState.unlocked || totalMultiplier > 1.005) && (
                    <div className="flex flex-wrap gap-1.5 mt-2 min-h-[20px]">
                        {heatMultiplier > 1.0 && (
                            <span className="bg-red-950/85 text-red-200 text-[10px] font-bold px-2 py-0.5 rounded border border-red-600/50">
                                HEAT x{heatMultiplier.toFixed(1)}
                            </span>
                        )}
                        {gearMultiplier > 1.005 && (() => {
                            const targetGearMult = getGearTargetMultiplier(gear);
                            const isSpooling = gearMultiplier < targetGearMult - 0.005;
                            return (
                                <span
                                    className={clsx(
                                        'text-[10px] font-bold px-2 py-0.5 rounded border tabular-nums transition-colors',
                                        isSpooling
                                            ? 'bg-emerald-950/75 text-emerald-300 border-emerald-500/50 animate-pulse'
                                            : gear >= 5
                                                ? 'bg-amber-950/90 text-amber-200 border-amber-400/75 shadow-[0_0_8px_rgba(251,191,36,0.4)]'
                                                : 'bg-emerald-950/90 text-emerald-200 border-emerald-400/70'
                                    )}
                                >
                                    GEAR x{gearMultiplier.toFixed(2)}
                                </span>
                            );
                        })()}
                        {overloadMultiplier > 1.0 && (
                            <span className="bg-purple-950/85 text-purple-200 text-[10px] font-bold px-2 py-0.5 rounded border border-purple-600/50">
                                OVERLOAD x{overloadMultiplier.toFixed(1)}
                            </span>
                        )}
                        {iceFireMultiplier > 1.0 && (
                            <span className="bg-cyan-950/85 text-cyan-200 text-[10px] font-bold px-2 py-0.5 rounded border border-cyan-500/50 animate-pulse">
                                ICE&amp;FIRE x{iceFireMultiplier.toFixed(1)}
                            </span>
                        )}
                        {flashState.combo > 0 && (
                            <span className="bg-amber-950/90 text-amber-200 text-[10px] font-bold px-2 py-0.5 rounded border border-amber-400/75 shadow-[0_0_8px_rgba(251,191,36,0.45)] tabular-nums">
                                FLASH x{flashState.combo} (x{flashState.comboMultiplier.toFixed(2)})
                            </span>
                        )}
                    </div>
                )}
            </div>

            {/* Card 2: Heat Core + Speed Gear + Skills J/K/L */}
            <div className="rounded-xl bg-[#0b101b]/95 border border-orange-500/40 p-3 shadow-[0_0_16px_rgba(249,115,22,0.1)] flex flex-col gap-2.5">
                {/* Heat Gauge */}
                {maxHeat > 0 ? (
                    <div>
                        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                            <span className="text-orange-400 tracking-widest">
                                {t.hud.heat}{' '}
                                <span className="text-white text-sm tabular-nums">{Math.floor(heat)}%</span>
                            </span>
                            <span>
                                {heat >= 900 && StatsHelper.isOverloadUnlocked() ? (
                                    <span className="text-[10px] font-black text-red-400 animate-pulse tracking-widest">
                                        {t.hud.overload}
                                    </span>
                                ) : heat >= 800 && maxHeat >= 800 ? (
                                    <span className="text-[10px] font-black text-pink-400 animate-pulse tracking-widest">
                                        {t.hud.overdrive}
                                    </span>
                                ) : (
                                    <span className="text-[10px] text-slate-500">MAX {maxHeat}%</span>
                                )}
                            </span>
                        </div>

                        <div className="flex gap-1 h-5">
                            {Array.from({ length: Math.max(1, maxHeat / 100) }).map((_, i) => {
                                const segmentMax = 100;
                                const segmentStart = i * segmentMax;
                                const rawFill = (displayedHeat - segmentStart) / segmentMax;
                                const fillRatio = Math.max(0, Math.min(1, rawFill));

                                return (
                                    <div
                                        key={i}
                                        className="flex-1 bg-slate-900 border border-slate-700/70 skew-x-[-10deg] relative overflow-hidden rounded-[2px]"
                                    >
                                        <div
                                            className={clsx(
                                                'absolute inset-0 origin-left',
                                                i === 0
                                                    ? 'bg-gradient-to-r from-yellow-300 to-yellow-400'
                                                    : i === 1
                                                        ? 'bg-gradient-to-r from-yellow-400 to-orange-300'
                                                        : i === 2
                                                            ? 'bg-gradient-to-r from-orange-300 to-orange-500'
                                                            : i === 3
                                                                ? 'bg-gradient-to-r from-orange-500 to-red-400'
                                                                : i === 4
                                                                    ? 'bg-gradient-to-r from-red-400 to-red-500'
                                                                    : i === 5
                                                                        ? 'bg-gradient-to-r from-red-500 to-red-600'
                                                                        : i === 6
                                                                            ? 'bg-gradient-to-r from-red-600 to-red-700'
                                                                            : i === 7
                                                                                ? 'bg-gradient-to-r from-red-700 to-red-900'
                                                                                : i === 8
                                                                                    ? 'bg-gradient-to-r from-red-900 to-purple-900'
                                                                                    : 'bg-gradient-to-r from-purple-600 to-purple-950 animate-pulse'
                                            )}
                                            style={{
                                                transform: `scaleX(${fillRatio})`,
                                                boxShadow: fillRatio > 0.9 ? '0 0 8px rgba(255,255,255,0.4)' : 'none',
                                            }}
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-b from-white/15 to-transparent pointer-events-none" />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <div className="text-center text-slate-500 text-xs tracking-widest py-1 border border-slate-800 rounded bg-black/30">
                        {t.hud.heatOffline}
                    </div>
                )}

                {/* Speed Gear & Skills (J / K / L) */}
                {hasAnySkillOrGear && (
                    <div className="flex items-end justify-between gap-2 pt-2 border-t border-white/10">
                        {/* Speed Gear */}
                        {gearState.unlocked && (
                            <div className="flex flex-col items-stretch gap-1 shrink-0">
                                <div className="flex items-center justify-between px-0.5">
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            const scene = gameRef.current?.scene.getScene('MainScene') as any;
                                            if (scene?.changeGear) scene.changeGear(-1);
                                        }}
                                        disabled={gear <= gearState.min}
                                        title={isKbm ? 'Scroll Down / [' : '['}
                                        className={clsx(
                                            'inline-flex items-center justify-center min-w-[20px] h-[17px] px-1.5 rounded text-[9px] font-mono font-bold leading-none border border-b-2 transition-all duration-150 select-none',
                                            gear > gearState.min
                                                ? 'border-cyan-400/50 text-cyan-200 bg-black/80 hover:border-cyan-300 hover:bg-cyan-950/70 cursor-pointer'
                                                : 'border-white/10 text-gray-600 bg-black/60 cursor-not-allowed'
                                        )}
                                    >
                                        {isKbm ? 'WH↓' : '['}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            const scene = gameRef.current?.scene.getScene('MainScene') as any;
                                            if (scene?.changeGear) scene.changeGear(1);
                                        }}
                                        disabled={gear >= gearState.max}
                                        title={isKbm ? 'Scroll Up / ]' : ']'}
                                        className={clsx(
                                            'inline-flex items-center justify-center min-w-[20px] h-[17px] px-1.5 rounded text-[9px] font-mono font-bold leading-none border border-b-2 transition-all duration-150 select-none',
                                            gear < gearState.max
                                                ? 'border-cyan-400/50 text-cyan-200 bg-black/80 hover:border-cyan-300 hover:bg-cyan-950/70 cursor-pointer'
                                                : 'border-white/10 text-gray-600 bg-black/60 cursor-not-allowed'
                                        )}
                                    >
                                        {isKbm ? 'WH↑' : ']'}
                                    </button>
                                </div>

                                <div className="flex flex-col gap-1 items-start bg-black/50 p-2 rounded-lg border border-cyan-500/20">
                                    <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase tracking-tighter">
                                        <Gauge size={10} /> {t.hud.speedGear}
                                    </div>
                                    <div className="flex gap-1 h-4 items-end">
                                        {[1, 2, 3, 4, 5].map(g => {
                                            const isLocked = g < gearState.min || g > gearState.max;
                                            return (
                                                <div
                                                    key={g}
                                                    onClick={(e) => {
                                                        if (isLocked) return;
                                                        e.stopPropagation();
                                                        const scene = gameRef.current?.scene.getScene('MainScene') as any;
                                                        if (scene?.setGear) scene.setGear(g);
                                                    }}
                                                    className={clsx(
                                                        'w-2.5 rounded-t-sm transition-all duration-200',
                                                        isLocked
                                                            ? 'bg-gray-900 border border-gray-800 opacity-50 cursor-not-allowed h-1.5'
                                                            : 'cursor-pointer hover:brightness-125',
                                                        !isLocked && g <= gear ? 'bg-cyan-400' : !isLocked && 'bg-gray-800',
                                                        !isLocked && g === gear ? 'h-4' : !isLocked && 'h-2'
                                                    )}
                                                />
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Skills J -> K -> L (or Tokkun 99 Pure-Skill Badge) */}
                        <div className="flex items-end gap-1.5 ml-auto">
                            {gameMode === 'TOKKUN99' && (
                                <div className="flex flex-col items-end justify-center px-2.5 py-1.5 rounded-lg bg-emerald-950/55 border border-emerald-500/35 text-right">
                                    <span className="text-[10px] font-black tracking-[0.18em] text-emerald-300 uppercase">
                                        {currentLanguage === 'zh'
                                            ? '特訓 999'
                                            : currentLanguage === 'zh-CN'
                                                ? '特训 999'
                                                : currentLanguage === 'ja'
                                                    ? '特訓 999'
                                                    : 'TOKKUN 999'}
                                    </span>
                                    <span className="text-[9px] font-bold tracking-wider text-amber-300/80 uppercase">
                                        {currentLanguage === 'zh'
                                            ? '無超能力 · 純操作'
                                            : currentLanguage === 'zh-CN'
                                                ? '无超能力 · 纯操作'
                                                : currentLanguage === 'ja'
                                                    ? '超能力なし · 純粋操作'
                                                    : 'NO POWERS · PURE SKILL'}
                                    </span>
                                </div>
                            )}
                            {plasmaState.unlocked && (
                                <SkillIcon
                                    label={t.hud.skillPlasma || 'PLASMA'}
                                    keyLabel={isKbm ? 'LMB' : 'J'}
                                    icon={<Bomb size={20} />}
                                    cooldownTotal={plasmaState.total}
                                    lastUsed={plasmaState.lastUsed}
                                    currentTime={currentTime}
                                    isUnlocked={plasmaState.unlocked}
                                    heatCost={plasmaState.heatCost}
                                    currentHeat={heat}
                                    accent="yellow"
                                />
                            )}

                            {flashState.unlocked && (
                                <SkillIcon
                                    label={t.hud.skillFlash || 'FLASH'}
                                    keyLabel={isKbm ? 'SPACE' : 'K'}
                                    icon={<ChevronsRight size={20} />}
                                    cooldownTotal={0}
                                    lastUsed={0}
                                    currentTime={currentTime}
                                    isUnlocked={flashState.unlocked}
                                    heatCost={flashState.cost}
                                    currentHeat={heat}
                                    heatDisabled={flashState.maxHeat <= 0}
                                    isActive={flashState.isActive}
                                    isComboWindow={flashState.inComboWindow}
                                    accent="cyan"
                                />
                            )}

                            {freezeState.unlocked && (
                                <SkillIcon
                                    label={t.hud.skillFreeze || 'FREEZE'}
                                    keyLabel={isKbm ? 'RMB' : 'L'}
                                    icon={<Snowflake size={20} />}
                                    cooldownTotal={freezeState.total}
                                    lastUsed={freezeState.lastUsed}
                                    currentTime={currentTime}
                                    isUnlocked={freezeState.unlocked}
                                    heatCost={heat >= 1000 && StatsHelper.isOverloadUnlocked() ? 0 : freezeState.heatCost}
                                    currentHeat={heat}
                                    accent="sky"
                                />
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

// Backwards-compatible default alias if imported anywhere else
export const GameHUD: React.FC<GameHUDProps> = ({ gameRef }) => (
    <>
        <GamePlayfieldOverlay />
        <GameSidePanel gameRef={gameRef} />
    </>
);
