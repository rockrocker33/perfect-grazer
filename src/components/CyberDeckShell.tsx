import React from 'react';
import clsx from 'clsx';
import { MascotStage, type MascotMode } from './MascotStage';

interface CyberDeckShellProps {
    mode: MascotMode;
    /** Top-bar mode badge text */
    modeLabel: string;
    /** Bottom hardware strip left hint */
    statusHint?: string;
    /** Optional BPM override for MascotStage (e.g. hovered track in MusicSelect) */
    mascotBpm?: number;
    /** Upper/middle content in the right 28% telemetry console */
    sidePanel: React.ReactNode;
    /** Left 72% CRT screen content */
    children: React.ReactNode;
    /** Disable scanline overlay if needed (e.g., StarMap clarity) */
    subtleScanlines?: boolean;
}

export const CyberDeckShell: React.FC<CyberDeckShellProps> = ({
    mode,
    modeLabel,
    statusHint,
    mascotBpm,
    sidePanel,
    children,
    subtleScanlines = false,
}) => {
    return (
        <div className="fixed inset-0 w-screen h-screen bg-[#07090f] p-2 sm:p-2.5 flex flex-col overflow-hidden select-none z-10">
            {/* Outer Cyber Monitor Chassis */}
            <div className="flex-1 min-h-0 flex flex-col rounded-[20px] bg-gradient-to-br from-[#232938] via-[#161a25] to-[#10131c] border-2 border-slate-500/45 shadow-[0_0_48px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.12)] overflow-hidden">
                {/* Top Monitor Bezel Strip */}
                <div className="h-8 px-4 flex items-center justify-between border-b border-white/10 bg-black/25 shrink-0 font-mono">
                    <div className="flex items-center gap-3 min-w-0">
                        <span className="text-[11px] sm:text-xs font-black tracking-[0.22em] text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.5)]">
                            PERFECT GRAZER // CRT-DECK 99
                        </span>
                        <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-bold tracking-widest bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 uppercase">
                            {modeLabel}
                        </span>
                    </div>

                    {/* Hardware LED Indicators */}
                    <div className="flex items-center gap-2 shrink-0">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                        <span className="w-2 h-2 rounded-full bg-amber-400/90 shadow-[0_0_6px_rgba(251,191,36,0.75)]" />
                        <span className="w-2 h-2 rounded-full bg-sky-400/90 shadow-[0_0_6px_rgba(56,189,248,0.75)]" />
                    </div>
                </div>

                {/* Split Body: Left 72% CRT Playfield/Screen + Right 28% Console & Mascot */}
                <div className="flex-1 min-h-0 flex gap-2.5 p-2.5 overflow-hidden">
                    {/* Left CRT Viewport */}
                    <div className="relative flex-1 min-w-0 h-full rounded-2xl overflow-hidden bg-black border-2 border-cyan-400/50 shadow-[0_0_24px_rgba(34,211,238,0.14),inset_0_0_28px_rgba(0,0,0,0.85)]">
                        {children}

                        {/* Subtle CRT Glass Scanline (disabled during active GAME to prevent bullet Moire flicker) */}
                        {mode !== 'GAME' && (
                            <div
                                className={clsx(
                                    'pointer-events-none absolute inset-0 z-40 rounded-2xl',
                                    subtleScanlines ? 'opacity-15' : 'opacity-30'
                                )}
                                style={{
                                    backgroundImage:
                                        'repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 3px)',
                                }}
                            />
                        )}
                        <div
                            className="pointer-events-none absolute inset-x-0 top-0 h-24 z-40 rounded-t-2xl"
                            style={{
                                background:
                                    'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0) 100%)',
                            }}
                        />
                    </div>

                    {/* Right Telemetry Console + Bottom-Right Mascot Stage */}
                    <aside className="w-[300px] lg:w-[340px] xl:w-[385px] 2xl:w-[410px] shrink-0 h-full flex flex-col gap-2.5 min-h-0">
                        {/* Upper/Middle Contextual Panel */}
                        <div className="shrink-0 flex flex-col gap-2.5">{sidePanel}</div>

                        {/* Bottom-Right Rhythm Mascot Stage */}
                        <div className="flex-1 min-h-[210px]">
                            <MascotStage mode={mode} overrideBpm={mascotBpm} />
                        </div>
                    </aside>
                </div>

                {/* Bottom Monitor Hardware Status Strip (elevated 11-12px contrast for 720p / Steam Deck legibility) */}
                <div className="h-7 px-4 flex items-center justify-between border-t border-white/10 bg-black/35 text-[11px] sm:text-xs font-mono text-slate-300/95 shrink-0">
                    <span className="truncate">{statusHint || 'CRT-SYNC ACTIVE  |  [ESC] BACK / PAUSE'}</span>
                    <span className="hidden sm:inline text-slate-400">DUAL-CRT // 72:28 DECK</span>
                </div>
            </div>
        </div>
    );
};
