import React, { useState } from 'react';
import clsx from 'clsx';
import { Play, Settings, XCircle, ChevronLeft, ChevronRight, Gauge } from 'lucide-react';
import { musicManager } from '../game/audio/MusicManager';
import { gamepadManager } from '../game/managers/GamepadManager';
import { useMenuNavigation } from '../hooks/useMenuNavigation';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { useGameSaveStore, isTokkun99Unlocked } from '../game/managers/GameSaveStore';
import { MainMenuPeek } from './MainMenuPeek';

interface MainMenuProps {
    onStart: (mode?: 'NORMAL' | 'TOKKUN99') => void;
    onSettings: () => void;
    onQuit: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ onStart, onSettings, onQuit }) => {
    const scores = useGameSaveStore(state => state.scores);
    const tokkunUnlocked = isTokkun99Unlocked(scores);
    const [startMode, setStartMode] = useState<'NORMAL' | 'TOKKUN99'>('NORMAL');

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

    const { t, currentLanguage } = useLanguageStore();

    const tokkunTitle = currentLanguage === 'zh'
        ? '特訓 999'
        : currentLanguage === 'zh-CN'
            ? '特训 999'
            : currentLanguage === 'ja'
                ? '特訓 999'
                : 'TOKKUN 999';

    const tokkunSub = currentLanguage === 'zh'
        ? '無超能力・純檔位與基礎擦彈特訓'
        : currentLanguage === 'zh-CN'
            ? '无超能力・纯档位与基础擦弹特训'
            : currentLanguage === 'ja'
                ? '超能力なし・純粋ギア＆基本グレイズ特訓'
                : 'NO POWERS • PURE GEAR & BASE GRAZE';

    const isTokkunSelected = tokkunUnlocked && startMode === 'TOKKUN99';

    const toggleStartMode = React.useCallback((dir?: 'LEFT' | 'RIGHT') => {
        if (!tokkunUnlocked) return;
        const next: 'NORMAL' | 'TOKKUN99' = dir === 'RIGHT'
            ? (startMode === 'NORMAL' ? 'TOKKUN99' : 'NORMAL')
            : dir === 'LEFT'
                ? (startMode === 'TOKKUN99' ? 'NORMAL' : 'TOKKUN99')
                : (startMode === 'NORMAL' ? 'TOKKUN99' : 'NORMAL');
        setStartMode(next);
        if (next === 'TOKKUN99') musicManager.playGearUp();
        else musicManager.playGearDown();
    }, [tokkunUnlocked, startMode]);

    const menuItems = [
        {
            label: isTokkunSelected ? tokkunTitle : t.menu.start,
            subtitle: isTokkunSelected ? tokkunSub : undefined,
            icon: isTokkunSelected ? Gauge : Play,
            action: () => handleAction(() => onStart(isTokkunSelected ? 'TOKKUN99' : 'NORMAL')),
            color: isTokkunSelected ? 'text-emerald-300' : 'text-cyan-400',
            border: isTokkunSelected ? 'border-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.35)]' : 'border-cyan-400',
            hover: isTokkunSelected ? 'hover:bg-emerald-900/45' : 'hover:bg-cyan-900/50',
            isStartItem: true,
        },
        { label: t.menu.settings, icon: Settings, action: () => { musicManager.init().then(() => { musicManager.playUIClick(); onSettings(); }); }, color: 'text-gray-400', border: 'border-gray-400', hover: 'hover:bg-gray-800/50', isStartItem: false },
        { label: t.menu.quit, icon: XCircle, action: () => handleAction(onQuit), color: 'text-red-500', border: 'border-red-500', hover: 'hover:bg-red-900/50', isStartItem: false },
    ];

    const { selectedIndex, setSelectedIndex } = useMenuNavigation({
        itemsLength: menuItems.length,
        onConfirm: (index) => menuItems[index].action(),
        onCancel: () => handleAction(onQuit),
        initialIndex: -1,
        axis: 'vertical'
    });

    // Post-Stage-20 Unlock: Press Right/Left (or D/A / Gamepad L/R) on Start Game to switch to Tokkun 99!
    React.useEffect(() => {
        if (!tokkunUnlocked) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (selectedIndex !== 0 && selectedIndex !== -1) return;
            const k = e.key.toLowerCase();
            if (k === 'arrowright' || k === 'd') {
                e.preventDefault();
                setSelectedIndex(0);
                toggleStartMode('RIGHT');
            } else if (k === 'arrowleft' || k === 'a') {
                e.preventDefault();
                setSelectedIndex(0);
                toggleStartMode('LEFT');
            }
        };

        window.addEventListener('keydown', onKeyDown);
        const unsubPad = gamepadManager.subscribeMenu((frame) => {
            if (selectedIndex !== 0 && selectedIndex !== -1) return;
            if (frame.actions.includes('right')) {
                setSelectedIndex(0);
                toggleStartMode('RIGHT');
            } else if (frame.actions.includes('left')) {
                setSelectedIndex(0);
                toggleStartMode('LEFT');
            }
        });

        return () => {
            window.removeEventListener('keydown', onKeyDown);
            unsubPad();
        };
    }, [tokkunUnlocked, selectedIndex, setSelectedIndex, toggleStartMode]);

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

                        return (
                            <div key={idx} className="relative flex items-center justify-center w-full">
                                {/* Left Mode Switch Arrow (Tokkun 99 Unlocked) */}
                                {item.isStartItem && tokkunUnlocked && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedIndex(0);
                                            toggleStartMode('LEFT');
                                        }}
                                        title="Switch Mode [◀]"
                                        className="absolute left-3 p-1.5 rounded-full text-emerald-400/80 hover:text-emerald-200 hover:bg-emerald-500/20 transition-all cursor-pointer z-10"
                                    >
                                        <ChevronLeft size={20} />
                                    </button>
                                )}

                                <button
                                    onClick={item.action}
                                    onMouseEnter={() => setSelectedIndex(idx)} // Mouse Hover Sync
                                    className={clsx(
                                        "group relative overflow-hidden flex items-center justify-between px-6 py-3 border transition-all duration-300 transform",
                                        isSelected ? ["scale-105 translate-x-2 bg-white/10", item.color, item.border] : ["text-gray-500 border-gray-800 hover:scale-105 hover:translate-x-2", item.hover],
                                        item.isStartItem && isTokkunSelected && !isSelected && "border-emerald-500/60 text-emerald-300/90 bg-emerald-950/35",
                                        "bg-black/50 backdrop-blur w-3/4 mx-auto"
                                    )}
                                >
                                    {/* Scanline effect */}
                                    <div className={clsx(
                                        "absolute inset-0 bg-gradient-to-b from-transparent via-white/5 to-transparent transition-transform duration-700 ease-in-out",
                                        isSelected ? "translate-y-full" : "-translate-y-full"
                                    )} />

                                    <div className="flex flex-col items-start text-left">
                                        <span className={clsx("font-mono font-bold text-lg tracking-widest", isSelected ? "text-white" : "")}>
                                            {item.label}
                                        </span>
                                        {item.subtitle && (
                                            <span className="font-mono text-[10px] tracking-wider text-emerald-300/85 mt-0.5">
                                                {item.subtitle}
                                            </span>
                                        )}
                                    </div>

                                    <Icon size={20} className={clsx("transition-transform shrink-0", isSelected ? "rotate-12" : "group-hover:rotate-12", item.color)} />
                                </button>

                                {/* Right Mode Switch Arrow (Tokkun 99 Unlocked) */}
                                {item.isStartItem && tokkunUnlocked && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedIndex(0);
                                            toggleStartMode('RIGHT');
                                        }}
                                        title="Switch Mode [▶]"
                                        className="absolute right-3 p-1.5 rounded-full text-emerald-400/80 hover:text-emerald-200 hover:bg-emerald-500/20 transition-all cursor-pointer z-10 animate-pulse"
                                    >
                                        <ChevronRight size={20} />
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>

                {tokkunUnlocked && (
                    <div className="text-[11px] font-mono text-emerald-400/80 tracking-widest -mt-3">
                        [ ◀ / ▶ ] {t.menu.start} ↔ {tokkunTitle}
                    </div>
                )}

                <div className="absolute bottom-8 text-xs text-gray-700 font-mono text-center">
                    VER 0.1.0 // ALPHA_BUILD // SYSTEM_ID: ROCKR
                    <br />
                    [ARROWS/WASD] MOVE // [J] CONFIRM // [K] BACK
                </div>
            </div>

            {/* Playful Mascot Edge-Peeking Easter Egg (starts after 5s on Main Menu) */}
            <MainMenuPeek />
        </div>
    );
};

