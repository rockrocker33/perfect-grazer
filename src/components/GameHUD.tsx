import { Snowflake, Gauge } from 'lucide-react';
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
    const { heat, totalMultiplier, heatMultiplier, flashMultiplier, overloadMultiplier, iceFireMultiplier } = useGameStore();

    // DEBUG HUD
    useEffect(() => {
        if (heat > 0) console.log(`[GameHUD] Received Heat: ${heat}`);
    }, [heat]);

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
    const [freezeState, setFreezeState] = useState({ lastUsed: 0, total: 3000, unlocked: false });
    const [gear, setGear] = useState(3);
    const [gearState, setGearState] = useState({ unlocked: false, min: 3, max: 3 });
    const reqRef = useRef<number | null>(null);

    // Survival Score Projectile Flash
    const [survivalFlash, setSurvivalFlash] = useState(false);

    useEffect(() => {
        const handleSurvivalProj = () => {
            setSurvivalFlash(true);
            setTimeout(() => setSurvivalFlash(false), 50); // Shorter flash duration to prevent staying "on" due to 100ms tick rate
        };
        window.addEventListener('survival:projectile', handleSurvivalProj);
        return () => window.removeEventListener('survival:projectile', handleSurvivalProj);
    }, []);

    useEffect(() => {
        const updateTimer = () => {
            if (gameRef.current) {
                const scene = gameRef.current.scene.getScene('MainScene') as any;
                if (scene) {
                    const now = scene.time?.now || 0;
                    setCurrentTime(now);

                    // Poll Skills
                    if (scene.getSurvivalTime) {
                        const ms = scene.getSurvivalTime();
                        if (ms > 0) {
                            const minutes = Math.floor(ms / 60000);
                            const seconds = Math.floor((ms % 60000) / 1000);
                            const centis = Math.floor((ms % 1000) / 10);
                            setTimeStr(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${centis.toString().padStart(2, '0')}`);
                        }
                    }

                    // Poll Freeze State
                    setFreezeState({
                        lastUsed: scene.lastFreezeTime || 0,
                        total: scene.FREEZE_COOLDOWN || 3000,
                        unlocked: StatsHelper.isFreezeUnlocked()
                    });

                    // Poll Gear
                    if (scene.currentGear !== undefined) {
                        setGear(scene.currentGear);
                    }

                    // Poll Gear Limits
                    setGearState({
                        unlocked: StatsHelper.isGearSystemUnlocked(),
                        min: StatsHelper.getMinGear(),
                        max: StatsHelper.getMaxGear()
                    });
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
                            {flashMultiplier > 1.0 && (
                                <span className="bg-cyan-900/80 text-cyan-200 px-1.5 py-0.5 rounded border border-cyan-700/50">
                                    Flash x{flashMultiplier.toFixed(1)}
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

            {/* CHARGE READY Text (Overlay) */}
            {heat >= 1000 && StatsHelper.isOverloadUnlocked() && (
                <div className="fixed bottom-[12%] left-1/2 -translate-x-1/2 flex flex-col items-center justify-center z-50 pointer-events-none font-mono">
                    <div className="flex items-center mb-1">
                        {/* Left Warning Stripes */}
                        <div className="flex gap-1 skew-x-[-15deg] mr-2 opacity-90">
                            <div className="w-2.5 h-8 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                            <div className="w-1 h-8 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                        </div>

                        {/* Main Container */}
                        <div className="relative flex items-center justify-center bg-gradient-to-r from-red-950/80 via-black/90 to-red-950/80 border border-red-500/50 backdrop-blur-md px-8 py-1 skew-x-[-15deg] shadow-[0_0_15px_rgba(239,68,68,0.3)]">
                            <div className="flex items-center skew-x-[15deg]">
                                <span className="text-red-500 animate-pulse text-2xl drop-shadow-[0_0_8px_rgba(255,0,0,0.8)] mr-3">⚠</span>
                                <span className="block text-2xl font-black italic tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-white to-red-500 drop-shadow-[0_0_8px_rgba(255,0,0,0.8)] animate-pulse">
                                    OVERLOAD BUSTER
                                </span>
                                <span className="text-red-500 animate-pulse text-2xl drop-shadow-[0_0_8px_rgba(255,0,0,0.8)] ml-3">⚠</span>
                            </div>
                        </div>

                        {/* Right Warning Stripes */}
                        <div className="flex gap-1 skew-x-[-15deg] ml-2 opacity-90">
                            <div className="w-1 h-8 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                            <div className="w-2.5 h-8 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                        </div>
                    </div>

                    {/* Subtext */}
                    <div className="relative flex items-center gap-3 text-red-200 font-mono text-sm tracking-[0.4em] font-bold bg-black/80 border-y border-red-500/50 px-8 py-0.5 shadow-[0_0_10px_rgba(255,0,0,0.5)]">
                        <span className="w-1.5 h-1.5 bg-red-500 animate-ping rotate-45" />
                        <span>SYSTEM READY</span>
                        <span className="w-1.5 h-1.5 bg-red-500 animate-ping rotate-45" />
                    </div>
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

                        {/* Bar Container */}
                        <div className="flex gap-1 h-6">
                            {Array.from({ length: Math.max(1, StatsHelper.getMaxHeat() / 100) }).map((_, i) => {
                                // 1 Segment = 100 Heat
                                const segmentMax = 100;
                                const segmentStart = i * segmentMax;

                                // Calculate fill ratio for this segment (0.0 to 1.0)
                                const rawFill = (heat - segmentStart) / segmentMax;
                                const fillRatio = Math.max(0, Math.min(1, rawFill));

                                // Detect Reset
                                const isReset = heat === 0 && prevHeat > 10;
                                const transitionClass = isReset ? "transition-none" : "transition-transform duration-300 ease-out";

                                return (
                                    <div
                                        key={i}
                                        className="flex-1 bg-gray-900/80 border border-gray-700/50 skew-x-[-12deg] relative overflow-hidden backdrop-blur-sm"
                                    >
                                        <div
                                            className={clsx(
                                                "absolute inset-0 origin-left",
                                                transitionClass,
                                                // Distinct Gradient (Yellow -> Orange -> Red -> Deep Red -> Purple)
                                                i === 0 ? "bg-gradient-to-r from-yellow-300 to-yellow-400" :             // 1: Yellow
                                                    i === 1 ? "bg-gradient-to-r from-yellow-400 to-orange-300" :             // 2: Yellow -> Orange
                                                        i === 2 ? "bg-gradient-to-r from-orange-300 to-orange-500" :             // 3: Orange
                                                            i === 3 ? "bg-gradient-to-r from-orange-500 to-red-400" :                // 4: Orange -> Red
                                                                i === 4 ? "bg-gradient-to-r from-red-400 to-red-500" :                   // 5: Red
                                                                    i === 5 ? "bg-gradient-to-r from-red-500 to-red-600" :                   // 6: Red
                                                                        i === 6 ? "bg-gradient-to-r from-red-600 to-red-700" :                   // 7: Deep Red
                                                                            i === 7 ? "bg-gradient-to-r from-red-700 to-red-900" :                   // 8: Deep Red
                                                                                i === 8 ? "bg-gradient-to-r from-red-900 to-purple-900" :                // 9: Red -> Purple
                                                                                    "bg-gradient-to-r from-purple-600 to-purple-950 animate-pulse" // 10+: OVERLOAD (Deep Purple)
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
            <div className="absolute top-[calc(100vh-80px)] left-4 flex items-end gap-3 pointer-events-none">
                {/* Gear Display */}
                {gearState.unlocked && (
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
                )}

                {/* Skill Icons */}
                {freezeState.unlocked && (
                    <SkillIcon
                        label={t.hud.skillFreeze}
                        icon={<Snowflake size={24} />}
                        cooldownTotal={freezeState.total}
                        lastUsed={freezeState.lastUsed}
                        currentTime={currentTime}
                        isUnlocked={freezeState.unlocked}
                    />
                )}
            </div>
        </div>
    );
};
