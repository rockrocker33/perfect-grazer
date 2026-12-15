import React, { useState, useEffect } from 'react';
import clsx from 'clsx';
import { Play, PenTool, Settings, XCircle, Grid } from 'lucide-react';
import { musicManager } from '../game/audio/MusicManager';
import { useMenuNavigation } from '../hooks/useMenuNavigation';
import { useLanguageStore } from '../game/managers/LanguageManager';

interface MainMenuProps {
    onStart: () => void;
    onLevelEditor: () => void;
    onOpenStarMap: () => void;
    onSettings: () => void;
    onQuit: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ onStart, onLevelEditor, onOpenStarMap, onSettings, onQuit }) => {

    // Sync Audio to CSS Animation (4s loop)
    // CSS Keyframes: 20% (0.8s) off, 55% (2.2s) off
    const glitchTimersRef = React.useRef<number[]>([]);

    const clearGlitchTimers = () => {
        glitchTimersRef.current.forEach(id => window.clearTimeout(id));
        glitchTimersRef.current = [];
    };

    const handleGlitchCycle = () => {
        clearGlitchTimers();

        // First Flicker (0.8s)
        const t1 = window.setTimeout(() => {
            if (Math.random() > 0.25) musicManager.playElectricSpark();
        }, 800);

        // Second Flicker (2.2s)
        const t2 = window.setTimeout(() => {
            if (Math.random() > 0.25) musicManager.playElectricSpark();
        }, 2200);

        glitchTimersRef.current = [t1, t2];
    };

    React.useEffect(() => {
        return () => clearGlitchTimers();
    }, []);

    // Wrap actions to trigger audio init
    // Wrap actions to trigger audio init
    const handleAction = async (action: () => void) => {
        try {
            await musicManager.ensureReady(); // Ensure Audio is Ready
        } catch (e) {
            console.error(e);
        }
        musicManager.playUIClick(); // Then Play
        action();
    };

    // Pre-init & resume Audio immediately when browser permits autoplay, with gesture fallback
    React.useEffect(() => {
        const initAudio = async () => {
            try {
                await musicManager.ensureReady();
                if (musicManager.getContextState() === 'running') {
                    window.removeEventListener('keydown', initAudio);
                    window.removeEventListener('pointerdown', initAudio);
                    window.removeEventListener('click', initAudio);
                }
            } catch (e) {
                console.error(e);
            }
        };
        // Actively attempt immediate start on mount (succeeds automatically if browser MEI / desktop wrapper allows autoplay)
        initAudio();
        window.addEventListener('keydown', initAudio);
        window.addEventListener('pointerdown', initAudio);
        window.addEventListener('click', initAudio);
        return () => {
            window.removeEventListener('keydown', initAudio);
            window.removeEventListener('pointerdown', initAudio);
            window.removeEventListener('click', initAudio);
        };
    }, []);

    const { t } = useLanguageStore();

    // Toggle State for Index 1 (Level Design <-> Star Map)
    const [designMode, setDesignMode] = useState<'EDITOR' | 'STARMAP'>('EDITOR');

    const menuItems = [
        { label: t.menu.start, icon: Play, action: () => handleAction(onStart), color: 'text-cyan-400', border: 'border-cyan-400', hover: 'hover:bg-cyan-900/50' },
        // Dynamic Slot
        designMode === 'EDITOR'
            ? { label: t.menu.levelDesign, icon: PenTool, action: () => handleAction(onLevelEditor), color: 'text-fuchsia-400', border: 'border-fuchsia-400', hover: 'hover:bg-fuchsia-900/50' }
            : { label: t.menu.starMap, icon: Grid, action: () => handleAction(onOpenStarMap), color: 'text-purple-400', border: 'border-purple-400', hover: 'hover:bg-purple-900/50' },

        { label: t.menu.settings, icon: Settings, action: () => { musicManager.init().then(() => { musicManager.playUIClick(); onSettings(); }); }, color: 'text-gray-400', border: 'border-gray-400', hover: 'hover:bg-gray-800/50' },
        { label: t.menu.quit, icon: XCircle, action: () => handleAction(onQuit), color: 'text-red-500', border: 'border-red-500', hover: 'hover:bg-red-900/50' },
    ];

    const { selectedIndex, setSelectedIndex } = useMenuNavigation({
        itemsLength: menuItems.length,
        onConfirm: (index) => menuItems[index].action(),
        onCancel: () => handleAction(onQuit),
        initialIndex: -1,
        axis: 'vertical' // Lock vertical so we can use Left/Right for toggle
    });

    // Handle Toggle Logic
    useEffect(() => {
        const handleToggle = (e: KeyboardEvent) => {
            if (selectedIndex !== 1) return; // Only for Design slot

            const k = e.key.toLowerCase();
            const code = e.code;
            if (['arrowright', 'd', 'arrowleft', 'a'].includes(k) || ['ArrowRight', 'ArrowLeft', 'KeyA', 'KeyD'].includes(code)) {
                // Toggle
                setDesignMode(prev => prev === 'EDITOR' ? 'STARMAP' : 'EDITOR');
                musicManager.playUIHover(); // Feedback
            }
        };

        window.addEventListener('keydown', handleToggle);
        return () => window.removeEventListener('keydown', handleToggle);
    }, [selectedIndex]);

    return (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-sm">
            <div className="flex flex-col items-center justify-center h-full w-full max-w-md mx-auto space-y-8 animate-in fade-in duration-500">

                {/* Title */}
                <div className="text-center mb-8 relative">
                    <h1 className="!text-7xl font-black italic tracking-tighter leading-tight" style={{ WebkitTextStroke: '2px rgba(255,255,255,0.3)' }}>
                        <span className="block cyber-title !text-7xl">PERFECT</span>
                        <span className="block">
                            <span className="cyber-title !text-7xl !from-magenta-500 !via-fuchsia-300 !to-white">GRA</span><span
                                className="broken-neon inline-block text-white"
                                onAnimationStart={handleGlitchCycle}
                                onAnimationIteration={handleGlitchCycle}
                            >Z</span><span className="cyber-title !text-7xl !from-white !via-cyan-100 !to-cyan-300">ER</span>
                        </span>
                    </h1>
                    <div className="text-sm font-mono text-cyan-700 tracking-[0.8em] mt-4 animate-pulse">{t.menu.systemReady}</div>
                </div>

                {/* Menu Options */}
                <div className="flex flex-col w-full space-y-4">
                    {menuItems.map((item, idx) => {
                        const Icon = item.icon;
                        const isSelected = idx === selectedIndex;

                        // Special rendering for Toggleable Item (Index 1)
                        const isToggleable = idx === 1;

                        return (
                            <button
                                key={idx}
                                onClick={item.action}
                                onMouseEnter={() => setSelectedIndex(idx)} // Mouse Hover Sync
                                className={clsx(
                                    "group relative overflow-hidden flex items-center justify-between px-6 py-3 border transition-all duration-300 transform",
                                    isSelected ? ["scale-105 translate-x-2 bg-white/10", item.color, item.border] : ["text-gray-500 border-gray-800 hover:scale-105 hover:translate-x-2", item.hover],
                                    "bg-black/50 backdrop-blur w-3/4 mx-auto"
                                )}
                            >
                                {/* Scanline effect */}
                                <div className={clsx(
                                    "absolute inset-0 bg-gradient-to-b from-transparent via-white/5 to-transparent transition-transform duration-700 ease-in-out",
                                    isSelected ? "translate-y-full" : "-translate-y-full"
                                )} />

                                <div className="flex items-center space-x-2">
                                    {/* Left Arrow Indicator for Toggle */}
                                    {isToggleable && isSelected && (
                                        <span className="animate-pulse text-xs">◀</span>
                                    )}
                                    <span className={clsx("font-mono font-bold text-lg tracking-widest", isSelected ? "text-white" : "")}>
                                        {item.label}
                                    </span>
                                    {/* Right Arrow Indicator for Toggle */}
                                    {isToggleable && isSelected && (
                                        <span className="animate-pulse text-xs">▶</span>
                                    )}
                                </div>

                                <Icon size={20} className={clsx("transition-transform", isSelected ? "rotate-12" : "group-hover:rotate-12", item.color)} />
                            </button>
                        );
                    })}
                </div>

                <div className="absolute bottom-8 text-xs text-gray-700 font-mono">
                    VER 0.1.0 // ALPHA_BUILD // SYSTEM_ID: ROCKR
                    <br />
                    [ARROWS/WASD] MOVE // [J] CONFIRM // [K] BACK
                </div>
            </div>
        </div>
    );
};

