import { Snowflake, Gauge, Bomb, ChevronsRight } from 'lucide-react';
import { useGameStore } from '../game/managers/HeatManager';
import { musicManager } from '../game/audio/MusicManager';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { StatsHelper } from '../game/data/StatsHelper';
import React, { useEffect, useState, useRef } from 'react';
import { SkillIcon } from './SkillIcon';
import clsx from 'clsx';
import { BossWidget } from './BossWidget';

interface GameHUDProps {
    gameRef: React.MutableRefObject<Phaser.Game | null>;
}

export const GameHUD: React.FC<GameHUDProps> = ({ gameRef }) => {
    const heat = useGameStore(state => state.heat);
    const totalMultiplier = useGameStore(state => state.totalMultiplier);
    const heatMultiplier = useGameStore(state => state.heatMultiplier);
    const overloadMultiplier = useGameStore(state => state.overloadMultiplier);
    const iceFireMultiplier = useGameStore(state => state.iceFireMultiplier);

    const { t } = useLanguageStore();
    const [prevHeat, setPrevHeat] = useState(0);
    useEffect(() => {
        const prevLevel = Math.floor(prevHeat / 100);
        const currentLevel = Math.floor(heat / 100);

        if (currentLevel > prevLevel && currentLevel > 0) {
            // Level Up!
            musicManager.playHeatLevelUp();
        }

        setPrevHeat(heat);
    }, [heat, 0]); // Keep length as 2 for HMR stability

    // Timer & Skill State Logic
    const [timeStr, setTimeStr] = useState("00:00.00");
    const [currentTime, setCurrentTime] = useState(0);
    const [freezeState, setFreezeState] = useState({ lastUsed: 0, total: 3000, unlocked: false, heatCost: 70 });
    const [plasmaState, setPlasmaState] = useState({ lastUsed: 0, total: 3000, unlocked: false, heatCost: 50 });
    const [flashState, setFlashState] = useState({ unlocked: false, cost: 30, isActive: false, inComboWindow: false, maxHeat: 0 });
    const [gear, setGear] = useState(2);
    const [gearState, setGearState] = useState({ unlocked: false, min: 3, max: 3 });
    const reqRef = useRef<number | null>(null);

    // Survival Score Projectile Flash
    const [survivalFlash, setSurvivalFlash] = useState(false);

    // Discharge Fire Animation State
    const [dischargeFired, setDischargeFired] = useState(false);

    useEffect(() => {
        const handleSurvivalProj = () => {
            setSurvivalFlash(true);
            setTimeout(() => setSurvivalFlash(false), 50);
        };
        const handleDischargeFire = () => {
            setDischargeFired(true);
            setTimeout(() => setDischargeFired(false), 2000); // Show FIRE for 2s
        };
        window.addEventListener('survival:projectile', handleSurvivalProj);
        window.addEventListener('discharge:fire', handleDischargeFire);
        return () => {
            window.removeEventListener('survival:projectile', handleSurvivalProj);
            window.removeEventListener('discharge:fire', handleDischargeFire);
        };
    }, []);

    // --- Animated Heat Display (fills/drains one bar at a time) ---
    const targetHeatRef = useRef(0);
    const displayedHeatRef = useRef(0);
    const [displayedHeat, setDisplayedHeat] = useState(0);

    // Keep target in sync
    targetHeatRef.current = heat;

    // Detect instant reset (Overload → 0)
    useEffect(() => {
        if (heat === 0) {
            displayedHeatRef.current = 0;
            setDisplayedHeat(0);
        }
    }, [heat]);

    // Animation loop: interpolate displayedHeat toward heat at ~150 units/sec
    useEffect(() => {
        let rafId: number;
        let lastTime = performance.now();

        const animate = (now: number) => {
            const dt = Math.min((now - lastTime) / 1000, 0.1); // cap at 100ms
            lastTime = now;

            const target = targetHeatRef.current;
            const current = displayedHeatRef.current;
            const diff = target - current;

            if (Math.abs(diff) > 0.5) {
                const speed = 300; // heat units per second (~0.33s per bar)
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

    useEffect(() => {
        let lastPollPerf = 0;
        let lastTimeStr = "00:00.00";
        let lastCurrentTimeSent = 0;
        let lastGear = 2;
        let lastFreeze = { lastUsed: 0, total: 3000, unlocked: false, heatCost: 70 };
        let lastPlasma = { lastUsed: 0, total: 3000, unlocked: false, heatCost: 50 };
        let lastFlash = { unlocked: false, cost: 30, isActive: false, inComboWindow: false, maxHeat: 0 };
        let lastGearLim = { unlocked: false, min: 3, max: 3 };

        const updateTimer = (perfNow: number) => {
            // Throttle HUD polling to ~20Hz (50ms) to avoid 60fps React re-render overhead
            if (perfNow - lastPollPerf >= 50) {
                lastPollPerf = perfNow;
                if (gameRef.current) {
                    const scene = gameRef.current.scene.getScene('MainScene') as any;
                    if (scene) {
                        const now = scene.time?.now || 0;

                        // Poll Survival Timer
                        if (scene.getSurvivalTime) {
                            const ms = scene.getSurvivalTime();
                            if (ms > 0) {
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

                        // Poll Freeze State (only setState on actual change)
                        const nextFreeze = {
                            lastUsed: scene.lastFreezeTime || 0,
                            total: StatsHelper.getFreezeCooldown(),
                            unlocked: StatsHelper.isFreezeUnlocked(),
                            heatCost: StatsHelper.getFreezeHeatCost()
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

                        // Poll Plasma State (only setState on actual change)
                        const nextPlasma = {
                            lastUsed: scene.lastPlasmaTime || 0,
                            total: scene.PLASMA_COOLDOWN || StatsHelper.getPlasmaCooldown(),
                            unlocked: StatsHelper.isPlasmaUnlocked(),
                            heatCost: StatsHelper.getPlasmaHeatCost()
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

                        // Only update currentTime while a skill cooldown is actively ticking
                        const freezeCooling = nextFreeze.unlocked && (now - nextFreeze.lastUsed < nextFreeze.total);
                        const plasmaCooling = nextPlasma.unlocked && (now - nextPlasma.lastUsed < nextPlasma.total);
                        if (freezeCooling || plasmaCooling || lastCurrentTimeSent < Math.max(nextFreeze.lastUsed + nextFreeze.total, nextPlasma.lastUsed + nextPlasma.total)) {
                            lastCurrentTimeSent = now;
                            setCurrentTime(now);
                        }

                        // Poll Flash State (only setState on actual change)
                        const flashHud = scene.getFlashHudState
                            ? scene.getFlashHudState()
                            : { isActive: false, cost: StatsHelper.getFlashCost(), inComboWindow: false, combo: 0 };
                        const nextFlash = {
                            unlocked: StatsHelper.isFlashUnlocked(),
                            cost: flashHud.cost,
                            isActive: flashHud.isActive,
                            inComboWindow: flashHud.inComboWindow,
                            maxHeat: StatsHelper.getMaxHeat()
                        };
                        if (
                            nextFlash.unlocked !== lastFlash.unlocked ||
                            nextFlash.cost !== lastFlash.cost ||
                            nextFlash.isActive !== lastFlash.isActive ||
                            nextFlash.inComboWindow !== lastFlash.inComboWindow ||
                            nextFlash.maxHeat !== lastFlash.maxHeat
                        ) {
                            lastFlash = nextFlash;
                            setFlashState(nextFlash);
                        }

                        // Poll Gear
                        if (scene.currentGear !== undefined && scene.currentGear !== lastGear) {
                            lastGear = scene.currentGear;
                            setGear(scene.currentGear);
                        }

                        // Poll Gear Limits
                        const nextGearLim = {
                            unlocked: StatsHelper.isGearSystemUnlocked(),
                            min: StatsHelper.getMinGear(),
                            max: StatsHelper.getMaxGear()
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

    return (
        <div className="absolute top-0 left-0 w-full pointer-events-none p-4 flex justify-between items-start font-mono">
            {/* Top Left: Survival Timer (Moved from Center) */}
            <div className="flex flex-col items-start gap-1 p-2 rounded">
                <div className="text-xl font-bold tracking-widest text-cyan-400 opacity-80">
                    {t.hud.survivalTime}
                </div>
                {/* Timer text itself receives the flash */}
                <div className={clsx(
                    "text-3xl font-mono transition-all duration-75",
                    // When flashing: Cyan text, massive cyan glow via text-shadow
                    survivalFlash
                        ? "text-cyan-300 scale-110 translate-x-1 [text-shadow:0_0_20px_#0ff,0_0_40px_#0ff]"
                        : "text-white scale-100 [text-shadow:0_0_5px_rgba(0,255,255,0.5)]"
                )}>
                    {timeStr}
                </div>

                {/* Multipliers (Keep under timer?) */}
                {StatsHelper.getMaxHeat() > 0 && (
                    <div className="flex flex-col gap-0.5 items-start mt-2">
                        {/* Final Total */}
                        <div className={clsx(
                            "text-2xl font-bold px-2 py-0.5 rounded transition-colors duration-300 mb-1",
                            totalMultiplier > 1 ? "bg-yellow-500 text-black" : "bg-gray-800 text-gray-400"
                        )}>
                            x{totalMultiplier.toFixed(2)}
                        </div>

                        {/* Breakdown */}
                        <div className="flex gap-2 text-xs font-bold uppercase tracking-tight opacity-90">
                            {heatMultiplier > 1.0 && (
                                <span className="bg-red-900/80 text-red-200 px-1.5 py-0.5 rounded border border-red-700/50">
                                    Heat x{heatMultiplier.toFixed(1)}
                                </span>
                            )}
                            {overloadMultiplier > 1.0 && (
                                <span className="bg-purple-900/80 text-purple-200 px-1.5 py-0.5 rounded border border-purple-700/50">
                                    Overload x{overloadMultiplier.toFixed(1)}
                                </span>
                            )}
                        </div>

                    </div>
                )}
            </div>

            {/* Top Center: Boss Widget */}
            <BossWidget />

            {/* CHARGE READY / FIRE Text (Overlay) */}
            {((heat >= 1000 && StatsHelper.isOverloadUnlocked()) || dischargeFired) && (
                <div className={clsx(
                    "fixed bottom-[6%] left-1/2 -translate-x-1/2 flex flex-col items-center justify-center z-50 pointer-events-none font-mono transition-all duration-300",
                    dischargeFired ? "scale-100" : "scale-[0.85]"
                )}>
                    {!dischargeFired ? (
                        /* === SYSTEM READY STATE === */
                        <>
                            <div className="flex items-center mb-0.5">
                                {/* Left Warning Stripes */}
                                <div className="flex gap-0.5 skew-x-[-15deg] mr-1.5 opacity-90">
                                    <div className="w-2 h-6 bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
                                    <div className="w-0.5 h-6 bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
                                </div>

                                {/* Main Container */}
                                <div className="relative flex items-center justify-center bg-gradient-to-r from-red-950/80 via-black/90 to-red-950/80 border border-red-500/50 backdrop-blur-md px-6 py-1 skew-x-[-15deg] shadow-[0_0_12px_rgba(239,68,68,0.3)]">
                                    <div className="flex items-center skew-x-[15deg]">
                                        <span className="text-red-500 animate-pulse text-lg drop-shadow-[0_0_6px_rgba(255,0,0,0.8)] mr-2">⚠</span>
                                        <span className="block text-lg font-black italic tracking-[0.15em] text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-white to-red-500 drop-shadow-[0_0_6px_rgba(255,0,0,0.8)] animate-pulse">
                                            OVERLOAD BUSTER
                                        </span>
                                        <span className="text-red-500 animate-pulse text-lg drop-shadow-[0_0_6px_rgba(255,0,0,0.8)] ml-2">⚠</span>
                                    </div>
                                </div>

                                {/* Right Warning Stripes */}
                                <div className="flex gap-0.5 skew-x-[-15deg] ml-1.5 opacity-90">
                                    <div className="w-0.5 h-6 bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
                                    <div className="w-2 h-6 bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
                                </div>
                            </div>

                            {/* Subtext */}
                            <div className="relative flex items-center gap-2 text-red-200 font-mono text-xs tracking-[0.25em] font-bold bg-black/80 border-y border-red-500/50 px-6 py-0.5 shadow-[0_0_8px_rgba(255,0,0,0.5)]">
                                <span className="w-1 h-1 bg-red-500 animate-ping rotate-45" />
                                <span>SYSTEM READY</span>
                                <kbd className="px-1.5 py-0.5 text-[10px] tracking-normal font-black text-red-100 bg-red-950/90 border border-red-400/80 border-b-2 rounded shadow-[0_0_8px_rgba(239,68,68,0.6)]">
                                    I
                                </kbd>
                                <span className="w-1 h-1 bg-red-500 animate-ping rotate-45" />
                            </div>
                        </>
                    ) : (
                        /* === FIRE STATE === */
                        <div className="relative flex flex-col items-center">
                            {/* Expanding particle ring */}
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-40 h-40 rounded-full border-2 border-red-500/60 animate-ping" style={{ animationDuration: '600ms' }} />
                                <div className="absolute w-28 h-28 rounded-full border border-orange-400/40 animate-ping" style={{ animationDuration: '800ms', animationDelay: '100ms' }} />
                                <div className="absolute w-20 h-20 rounded-full bg-red-500/20 animate-ping" style={{ animationDuration: '500ms' }} />
                            </div>

                            {/* FIRE text */}
                            <div className="relative flex items-center">
                                <div className="flex gap-0.5 skew-x-[-15deg] mr-2 opacity-90">
                                    <div className="w-2 h-6 bg-orange-500 shadow-[0_0_10px_rgba(255,165,0,0.8)]" />
                                    <div className="w-1 h-6 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
                                </div>

                                <div className="relative flex items-center justify-center bg-gradient-to-r from-red-950/90 via-black/95 to-red-950/90 border-2 border-red-500 backdrop-blur-md px-6 py-0.5 skew-x-[-15deg] shadow-[0_0_30px_rgba(239,68,68,0.6)]">
                                    <span className="block text-xl font-black italic tracking-[0.125em] skew-x-[15deg] text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-white to-red-400 drop-shadow-[0_0_15px_rgba(255,100,0,1)]" style={{ animation: 'pulse 300ms ease-in-out infinite' }}>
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

            {/* Right: Dynamic Heat Gauge (Unchanged) */}
            <div className="w-96 flex flex-col gap-1">
                {StatsHelper.getMaxHeat() > 0 ? (
                    <>
                        <div className="flex justify-between items-end px-1">
                            <span className="text-red-500 font-bold text-sm tracking-widest drop-shadow-[0_0_5px_rgba(239,68,68,0.8)]">
                                {t.hud.heat}
                                <span className="text-white font-mono text-lg font-bold drop-shadow-[0_0_5px_rgba(255,255,255,0.8)]">
                                    {Math.floor(heat)}%
                                </span>
                            </span>
                        </div>

                        {/* Bar Container - uses displayedHeat for sequential fill/drain */}
                        <div className="flex gap-1 h-6">
                            {Array.from({ length: Math.max(1, StatsHelper.getMaxHeat() / 100) }).map((_, i) => {
                                const segmentMax = 100;
                                const segmentStart = i * segmentMax;

                                // Use displayedHeat (animated) for fill ratio
                                const rawFill = (displayedHeat - segmentStart) / segmentMax;
                                const fillRatio = Math.max(0, Math.min(1, rawFill));

                                return (
                                    <div
                                        key={i}
                                        className="flex-1 bg-gray-900/80 border border-gray-700/50 skew-x-[-12deg] relative overflow-hidden backdrop-blur-sm"
                                    >
                                        <div
                                            className={clsx(
                                                "absolute inset-0 origin-left",
                                                // Distinct Gradient (Yellow -> Orange -> Red -> Deep Red -> Purple)
                                                i === 0 ? "bg-gradient-to-r from-yellow-300 to-yellow-400" :
                                                    i === 1 ? "bg-gradient-to-r from-yellow-400 to-orange-300" :
                                                        i === 2 ? "bg-gradient-to-r from-orange-300 to-orange-500" :
                                                            i === 3 ? "bg-gradient-to-r from-orange-500 to-red-400" :
                                                                i === 4 ? "bg-gradient-to-r from-red-400 to-red-500" :
                                                                    i === 5 ? "bg-gradient-to-r from-red-500 to-red-600" :
                                                                        i === 6 ? "bg-gradient-to-r from-red-600 to-red-700" :
                                                                            i === 7 ? "bg-gradient-to-r from-red-700 to-red-900" :
                                                                                i === 8 ? "bg-gradient-to-r from-red-900 to-purple-900" :
                                                                                    "bg-gradient-to-r from-purple-600 to-purple-950 animate-pulse"
                                            )}
                                            style={{
                                                transform: `scaleX(${fillRatio})`,
                                                boxShadow: fillRatio > 0.9 ? '0 0 10px rgba(255,255,255,0.4)' : 'none'
                                            }}
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
                                    </div>
                                );
                            })}
                        </div>
                    </>
                ) : (
                    <div className="text-right text-gray-500 font-mono text-sm tracking-widest mt-6">
                        {t.hud.heatOffline}
                    </div>
                )}


                {/* Overcharge / Status Text */}
                <div className="h-4 text-right flex justify-end gap-2 items-center">
                    {/* Ice & Fire Multiplier */}
                    {iceFireMultiplier > 1.0 && (
                        <span className="text-xs font-bold text-cyan-400 border border-cyan-500/50 px-1 rounded animate-pulse">
                            Ice & Fire x{iceFireMultiplier.toFixed(1)}
                        </span>
                    )}

                    {heat >= 900 && StatsHelper.isOverloadUnlocked() && (
                        <span className="text-xs font-bold text-red-600 animate-pulse tracking-widest">
                            {t.hud.overload}
                        </span>
                    )}
                    {heat >= 800 && heat < 900 && StatsHelper.getMaxHeat() >= 800 && (
                        <span className="text-xs font-bold text-pink-500 animate-pulse tracking-widest">
                            {t.hud.overdrive}
                        </span>
                    )}
                </div>
            </div>

            {/* Bottom Left Skills & Gear */}
            <div className="fixed bottom-4 left-4 flex items-end gap-3 pointer-events-none z-20">
                {/* Gear Display */}
                {gearState.unlocked && (
                    <div className="flex flex-col items-stretch gap-1">
                        {/* Gear Down (Left) / Gear Up (Right) Keycap Badges */}
                        <div className="flex items-center justify-between px-0.5 pointer-events-auto">
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    const scene = gameRef.current?.scene.getScene('MainScene') as any;
                                    if (scene?.changeGear) scene.changeGear(-1);
                                }}
                                disabled={gear <= gearState.min}
                                title="-"
                                className={clsx(
                                    "inline-flex items-center justify-center min-w-[20px] h-[17px] px-1.5 rounded text-[9px] font-mono font-bold leading-none border border-b-2 transition-all duration-150 select-none",
                                    gear > gearState.min
                                        ? "border-cyan-400/50 text-cyan-200 bg-black/80 hover:border-cyan-300 hover:bg-cyan-950/70 cursor-pointer"
                                        : "border-white/10 text-gray-600 bg-black/60 cursor-not-allowed"
                                )}
                            >
                                [
                            </button>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    const scene = gameRef.current?.scene.getScene('MainScene') as any;
                                    if (scene?.changeGear) scene.changeGear(1);
                                }}
                                disabled={gear >= gearState.max}
                                title="+"
                                className={clsx(
                                    "inline-flex items-center justify-center min-w-[20px] h-[17px] px-1.5 rounded text-[9px] font-mono font-bold leading-none border border-b-2 transition-all duration-150 select-none",
                                    gear < gearState.max
                                        ? "border-cyan-400/50 text-cyan-200 bg-black/80 hover:border-cyan-300 hover:bg-cyan-950/70 cursor-pointer"
                                        : "border-white/10 text-gray-600 bg-black/60 cursor-not-allowed"
                                )}
                            >
                                ]
                            </button>
                        </div>

                        <div className="flex flex-col gap-1 items-start bg-black/40 p-2 rounded border border-white/5 backdrop-blur-sm pointer-events-auto cursor-pointer hover:bg-black/60 transition-colors">
                            <div className="flex items-center gap-1 text-[10px] font-bold text-gray-500 uppercase tracking-tighter">
                                <Gauge size={10} /> {t.hud.speedGear}
                            </div>
                            <div className="flex gap-1.5 h-3 items-end">
                                {[1, 2, 3, 4, 5].map(g => {
                                    const isLocked = g < gearState.min || g > gearState.max;
                                    return (
                                        <div
                                            key={g}
                                            onClick={(e) => {
                                                if (isLocked) return;
                                                e.stopPropagation(); // Avoid click-through if necessary
                                                if (gameRef.current) {
                                                    const scene = gameRef.current.scene.getScene('MainScene') as any;
                                                    if (scene && scene.setGear) {
                                                        scene.setGear(g);
                                                    }
                                                }
                                            }}
                                            className={clsx(
                                                "w-3 rounded-t-sm transition-all duration-300",
                                                isLocked ? "bg-gray-900 border border-gray-800 opacity-50 cursor-not-allowed h-1.5" : "hover:brightness-125",
                                                !isLocked && g <= gear ? "bg-cyan-400" : !isLocked && "bg-gray-800",
                                                !isLocked && g === gear ? "h-4" : !isLocked && "h-2"
                                            )}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {/* Skill Icons Container (Keyboard order: J -> K -> L) */}
                <div className="flex items-end gap-2">
                    {plasmaState.unlocked && (
                        <SkillIcon
                            label={t.hud.skillPlasma || "PLASMA"}
                            keyLabel="J"
                            icon={<Bomb size={24} />}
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
                            label={t.hud.skillFlash || "FLASH"}
                            keyLabel="K"
                            icon={<ChevronsRight size={24} />}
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
                            label={t.hud.skillFreeze || "FREEZE"}
                            keyLabel="L"
                            icon={<Snowflake size={24} />}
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
        </div>
    );
};
