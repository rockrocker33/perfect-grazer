import React from 'react';

interface SkillIconProps {
    label: string;
    icon: React.ReactNode;
    cooldownTotal: number;
    lastUsed: number;
    currentTime: number;
    isUnlocked: boolean;
}

export const SkillIcon: React.FC<SkillIconProps> = ({
    label,
    icon,
    cooldownTotal,
    lastUsed,
    currentTime,
    isUnlocked
}) => {
    if (!isUnlocked) return null;

    const elapsed = currentTime - lastUsed;
    const progress = Math.min(elapsed / cooldownTotal, 1);
    const isReady = progress === 1;

    return (
        <div className="relative w-14 h-14 flex items-center justify-center bg-black/60 border-2 border-white/10 rounded-lg overflow-hidden shadow-[0_0_15px_rgba(0,0,0,0.5)]">

            {/* Cooldown Overlay (Clockwise Fill) */}
            {!isReady && (
                <div
                    className="absolute inset-0 z-0"
                    style={{
                        background: `conic-gradient(rgba(255, 255, 255, 0.15) ${progress * 360}deg, rgba(0, 0, 0, 0.6) 0deg)`
                    }}
                />
            )}

            {/* Background for Ready state */}
            {isReady && (
                <div className="absolute inset-0 z-0 bg-cyan-900/20 animate-pulse" />
            )}

            {/* Icon Content */}
            <div className={`relative z-10 transition-all duration-300 flex flex-col items-center gap-0.5 ${isReady ? 'text-cyan-400' : 'text-gray-600 scale-90'}`}>
                {icon}
                <span className="text-[8px] font-black tracking-widest leading-none uppercase">{label}</span>
            </div>

            {/* Glowing Border when ready */}
            {isReady && (
                <div className="absolute inset-0 border-2 border-cyan-400/50 rounded-lg shadow-[inset_0_0_10px_rgba(34,211,238,0.3)] pointer-events-none" />
            )}

            {/* Cooldown Text */}
            {!isReady && (
                <div className="absolute inset-0 flex items-center justify-center z-20">
                    <span className="text-[10px] font-mono font-bold text-white drop-shadow-md">
                        {((cooldownTotal - elapsed) / 1000).toFixed(1)}s
                    </span>
                </div>
            )}
        </div>
    );
};
