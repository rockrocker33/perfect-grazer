import React from 'react';
import clsx from 'clsx';

type SkillAccent = 'cyan' | 'yellow' | 'sky';

interface SkillIconProps {
    label: string;
    keyLabel?: string;
    icon: React.ReactNode;
    cooldownTotal: number;
    lastUsed: number;
    currentTime: number;
    isUnlocked: boolean;
    heatCost?: number;
    currentHeat?: number;
    heatDisabled?: boolean;
    isActive?: boolean;
    isComboWindow?: boolean;
    accent?: SkillAccent;
}

const ACCENT_STYLES: Record<SkillAccent, {
    readyBg: string;
    readyText: string;
    readyBorder: string;
    chargeFill: string;
    keyReady: string;
}> = {
    cyan: {
        readyBg: 'bg-cyan-500/20',
        readyText: 'text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.85)]',
        readyBorder: 'border-cyan-400/80 shadow-[0_0_12px_rgba(34,211,238,0.45),inset_0_0_10px_rgba(34,211,238,0.35)]',
        chargeFill: 'bg-cyan-400/20',
        keyReady: 'border-cyan-400/70 text-cyan-200 bg-cyan-950/80 shadow-[0_0_6px_rgba(34,211,238,0.4)]',
    },
    yellow: {
        readyBg: 'bg-yellow-500/20',
        readyText: 'text-yellow-300 drop-shadow-[0_0_8px_rgba(250,204,21,0.85)]',
        readyBorder: 'border-yellow-400/80 shadow-[0_0_12px_rgba(250,204,21,0.45),inset_0_0_10px_rgba(250,204,21,0.35)]',
        chargeFill: 'bg-yellow-400/20',
        keyReady: 'border-yellow-400/70 text-yellow-200 bg-yellow-950/80 shadow-[0_0_6px_rgba(250,204,21,0.4)]',
    },
    sky: {
        readyBg: 'bg-sky-500/20',
        readyText: 'text-sky-300 drop-shadow-[0_0_8px_rgba(56,189,248,0.85)]',
        readyBorder: 'border-sky-400/80 shadow-[0_0_12px_rgba(56,189,248,0.45),inset_0_0_10px_rgba(56,189,248,0.35)]',
        chargeFill: 'bg-sky-400/20',
        keyReady: 'border-sky-400/70 text-sky-200 bg-sky-950/80 shadow-[0_0_6px_rgba(56,189,248,0.4)]',
    },
};

export const SkillIcon: React.FC<SkillIconProps> = ({
    label,
    keyLabel,
    icon,
    cooldownTotal,
    lastUsed,
    currentTime,
    isUnlocked,
    heatCost,
    currentHeat = 0,
    heatDisabled = false,
    isActive = false,
    isComboWindow = false,
    accent = 'cyan'
}) => {
    if (!isUnlocked) return null;

    const hasCooldown = cooldownTotal > 0;
    const elapsed = Math.max(0, currentTime - lastUsed);
    const cooldownProgress = hasCooldown ? Math.min(elapsed / cooldownTotal, 1) : 1;
    const isCooldownReady = cooldownProgress >= 1;

    const requiresHeat = heatCost !== undefined && heatCost > 0;
    const hasEnoughHeat = !heatDisabled && (!requiresHeat || currentHeat >= heatCost);
    const heatProgress = requiresHeat && !heatDisabled
        ? Math.max(0, Math.min(currentHeat / heatCost, 1))
        : (heatDisabled ? 0 : 1);

    const isReady = isCooldownReady && hasEnoughHeat && !isActive;
    const isLit = isReady || isActive;
    const palette = ACCENT_STYLES[accent];
    const isGoldCombo = isComboWindow && isReady;

    return (
        <div className="flex flex-col items-center gap-1">
            {/* Keybind Badge Above Icon */}
            {keyLabel && (
                <kbd
                    className={clsx(
                        "inline-flex items-center justify-center min-w-[20px] h-[17px] px-1.5 rounded text-[9px] font-mono font-bold leading-none tracking-wider border border-b-2 transition-all duration-200 select-none",
                        isGoldCombo
                            ? "border-amber-300 text-amber-200 bg-amber-950/90 shadow-[0_0_8px_rgba(251,191,36,0.65)]"
                            : isLit
                                ? palette.keyReady
                                : "border-white/15 text-gray-500 bg-black/75"
                    )}
                >
                    {keyLabel}
                </kbd>
            )}

            {/* Skill Square */}
            <div className="relative w-14 h-14 flex items-center justify-center bg-black/65 border-2 border-white/10 rounded-lg overflow-hidden shadow-[0_0_15px_rgba(0,0,0,0.5)]">

                {/* Cooldown Overlay (Clockwise Fill) */}
                {!isCooldownReady && (
                    <div
                        className="absolute inset-0 z-0"
                        style={{
                            background: `conic-gradient(rgba(255, 255, 255, 0.15) ${cooldownProgress * 360}deg, rgba(0, 0, 0, 0.65) 0deg)`
                        }}
                    />
                )}

                {/* Heat Charge Fill (when cooldown is ready but Heat is still building) */}
                {isCooldownReady && !hasEnoughHeat && !isActive && (
                    <div
                        className={clsx("absolute inset-x-0 bottom-0 z-0 transition-[height] duration-100", palette.chargeFill)}
                        style={{ height: `${heatProgress * 100}%` }}
                    />
                )}

                {/* Background for Ready / Active state */}
                {isLit && (
                    <div
                        className={clsx(
                            "absolute inset-0 z-0 animate-pulse",
                            isGoldCombo ? "bg-amber-400/25" : palette.readyBg
                        )}
                    />
                )}

                {/* Icon Content */}
                <div
                    className={clsx(
                        "relative z-10 transition-all duration-200 flex flex-col items-center gap-0.5",
                        isGoldCombo
                            ? "text-amber-300 scale-105 drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]"
                            : isLit
                                ? palette.readyText
                                : "text-gray-600 scale-90"
                    )}
                >
                    {icon}
                    <span className="text-[8px] font-black tracking-wider leading-none uppercase">{label}</span>
                </div>

                {/* Glowing Border when ready or active */}
                {isLit && (
                    <div
                        className={clsx(
                            "absolute inset-0 border-2 rounded-lg pointer-events-none",
                            isGoldCombo
                                ? "border-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.75),inset_0_0_12px_rgba(251,191,36,0.45)]"
                                : palette.readyBorder
                        )}
                    />
                )}

                {/* Cooldown Text */}
                {!isCooldownReady && (
                    <div className="absolute inset-0 flex items-center justify-center z-20">
                        <span className="text-[10px] font-mono font-bold text-white drop-shadow-md">
                            {((cooldownTotal - elapsed) / 1000).toFixed(1)}s
                        </span>
                    </div>
                )}

                {/* Required Heat Indicator (when not on cooldown and Heat is insufficient) */}
                {isCooldownReady && !hasEnoughHeat && !isActive && requiresHeat && (
                    <div className="absolute top-0.5 right-1 z-20 pointer-events-none">
                        <span className="text-[8px] font-mono font-bold text-gray-400/90 leading-none">
                            {Math.ceil(heatCost)}%
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
};
