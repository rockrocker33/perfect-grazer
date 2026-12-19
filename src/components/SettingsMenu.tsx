import React, { useState, useEffect } from 'react';
import { X, Music, Trash2, Gamepad2, Trophy, ClipboardCopy, Check, RotateCcw } from 'lucide-react';
import { musicManager } from '../game/audio/MusicManager';
import { useMenuNavigation } from '../hooks/useMenuNavigation';
import { useLanguageStore, languages } from '../game/managers/LanguageManager';
import { ControlsMenu } from './ControlsMenu';
import { AchievementsMenu } from './AchievementsMenu';

interface SettingsMenuProps {
    onClose: () => void;
}

// Facade Hook: Wraps GameSaveStore logic
import { useGameSaveStore } from '../game/managers/GameSaveStore';
import { ConfirmationModal } from './common/ConfirmationModal';
import BulletManager, { type BulletVisualStyle } from '../game/managers/BulletManager';
import { SteamBridge } from '../game/managers/SteamBridge';
import { onboardingTelemetry } from '../game/managers/OnboardingTelemetry';

export const SettingsMenu: React.FC<SettingsMenuProps> = ({ onClose }) => {
    const { currentLanguage, setLanguage, t } = useLanguageStore();
    const { settings, setSettings, resetProgress } = useGameSaveStore();

    // Volume States (0-100)
    const [masterVol, setMasterVol] = useState(settings.masterVolume);
    const [bgmVol, setBgmVol] = useState(settings.bgmVolume);
    const [sfxVol, setSfxVol] = useState(settings.sfxVolume);

    // Resolution, Bullet Visual Style, Glow Intensity, Control Scheme & Hitbox Overlay State
    const [resolution, setResolution] = useState(settings.resolution);
    const [bulletStyle, setBulletStyle] = useState<BulletVisualStyle>(settings.bulletStyle || 'neon_energy');
    const [bulletGlow, setBulletGlow] = useState<number>(settings.bulletGlowIntensity ?? 70);
    const [controlScheme, setControlScheme] = useState<'kbm' | 'keyboard'>(settings.controlScheme || 'kbm');
    const [showHitbox, setShowHitbox] = useState<boolean>(settings.showHitbox !== false);
    const [telemetrySnap, setTelemetrySnap] = useState(() => onboardingTelemetry.getSnapshot());
    const [telemetryCopied, setTelemetryCopied] = useState(false);

    // Fullscreen Logic
    const [isFullscreen, setIsFullscreen] = useState(!!document.fullscreenElement);
    const [showResetModal, setShowResetModal] = useState(false);
    const [showControls, setShowControls] = useState(false);
    const [showAchievements, setShowAchievements] = useState(false);

    // --- KEYBOARD NAVIGATION ---
    // Item Index Mapping (REORDERED):
    // 0-3: Languages (EN / 繁體中文 / 简体中文 / 日本語)
    // 4: Achievements
    // 5: Controls
    // 6: Fullscreen
    // 7-10: Resolution Grid
    // 11-13: Volume (Master/BGM/SFX)
    // 14: Reset Save
    // 15: Cancel
    // 16: Confirm
    const ITEMS_LENGTH = 17;

    const handleConfirmAction = (index: number) => {
        musicManager.playUIClick();
        switch (index) {
            case 0: setLanguage('en'); break;
            case 1: setLanguage('zh'); break;
            case 2: setLanguage('zh-CN'); break;
            case 3: setLanguage('ja'); break;
            case 4: setShowAchievements(true); break;
            case 5: setShowControls(true); break;
            case 6: toggleFullscreen(); break;
            case 7: setResolution("1280x720"); break;
            case 8: setResolution("1920x1080"); break;
            case 9: setResolution("2560x1440"); break;
            case 10: setResolution("3840x2160"); break;
            // 11-13 are sliders
            case 14: handleReset(); break;
            case 15: handleCancel(); break;
            case 16: handleConfirm(); break;
        }
    };

    const { selectedIndex, setSelectedIndex } = useMenuNavigation({
        itemsLength: ITEMS_LENGTH,
        onConfirm: (index) => {
            if (showResetModal || showControls || showAchievements) return;
            handleConfirmAction(index);
        },
        onCancel: () => {
            if (showResetModal || showControls || showAchievements) return;
            handleCancel();
        },
        initialIndex: 0,
        axis: 'vertical',
        neighbors: {
            // Language Grid (0, 1, 2, 3)
            0: { right: 1, down: 4 },
            1: { left: 0, right: 2, down: 4 },
            2: { left: 1, right: 3, down: 4 },
            3: { left: 2, down: 4 },

            // Achievements (4)
            4: { up: 1, down: 5 },

            // Controls (5)
            5: { up: 4, down: 6 },

            // Fullscreen (6)
            6: { up: 5, down: 7 },

            // Resolution Grid (7, 8, 9, 10)
            7: { up: 6, right: 8, down: 9 },
            8: { up: 6, left: 7, down: 10 },
            9: { up: 7, right: 10, down: 11 },
            10: { up: 8, left: 9, down: 11 },

            // Sliders (11, 12, 13)
            11: { up: 9, down: 12, left: null, right: null },
            12: { up: 11, down: 13, left: null, right: null },
            13: { up: 12, down: 14, left: null, right: null },

            // Reset (14)
            14: { up: 13, down: 15 },

            // Footer (15, 16)
            15: { up: 14, right: 16 },
            16: { up: 14, left: 15 }
        },
        disabled: showResetModal || showControls || showAchievements
    });

    // Manual Slider Control (Left/Right)
    useEffect(() => {
        const handleSliderKey = (e: KeyboardEvent) => {
            if (showResetModal || showControls || showAchievements) return;
            if (selectedIndex < 11 || selectedIndex > 13) return; // Not a slider

            const key = e.key.toLowerCase();
            let delta = 0;
            if (['arrowleft', 'a'].includes(key)) delta = -5;
            if (['arrowright', 'd'].includes(key)) delta = 5;

            if (delta !== 0) {
                if (selectedIndex === 11) handleVolumeChange('MASTER', Math.max(0, Math.min(100, masterVol + delta)));
                if (selectedIndex === 12) handleVolumeChange('BGM', Math.max(0, Math.min(100, bgmVol + delta)));
                if (selectedIndex === 13) handleVolumeChange('SFX', Math.max(0, Math.min(100, sfxVol + delta)));
            }
        };
        window.addEventListener('keydown', handleSliderKey);
        return () => window.removeEventListener('keydown', handleSliderKey);
    }, [selectedIndex, masterVol, bgmVol, sfxVol, showResetModal, showControls, showAchievements]);


    React.useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().then(() => {
                setIsFullscreen(true);
            }).catch((err) => {
                console.error(`Error attempting to enable fullscreen: ${err.message}`);
                alert(`Fullscreen Blocked: ${err.message}`);
            });
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen().then(() => {
                    setIsFullscreen(false);
                }).catch(err => console.error(err));
            }
        }
    };

    const handleVolumeChange = (type: 'MASTER' | 'BGM' | 'SFX', val: number) => {
        const normalized = val / 100;
        if (type === 'MASTER') {
            setMasterVol(val);
            musicManager.setMasterVolume(normalized);
        } else if (type === 'BGM') {
            setBgmVol(val);
            musicManager.setBGMVolume(normalized);
        } else if (type === 'SFX') {
            setSfxVol(val);
            musicManager.setSFXVolume(normalized);
        }
    };

    const handleCancel = () => {
        musicManager.playUIClick();
        handleVolumeChange('MASTER', settings.masterVolume);
        handleVolumeChange('BGM', settings.bgmVolume);
        handleVolumeChange('SFX', settings.sfxVolume);
        setResolution(settings.resolution);
        const savedStyle = settings.bulletStyle || 'neon_energy';
        const savedGlow = settings.bulletGlowIntensity ?? 70;
        setBulletStyle(savedStyle);
        setBulletGlow(savedGlow);
        BulletManager.VisualStyle = savedStyle;
        BulletManager.GlowIntensity = savedGlow;
        setControlScheme(settings.controlScheme || 'kbm');
        setShowHitbox(settings.showHitbox !== false);
        setLanguage(settings.language as any);
        onClose();
    };

    const handleConfirm = () => {
        musicManager.playUIClick();
        BulletManager.VisualStyle = bulletStyle;
        BulletManager.GlowIntensity = bulletGlow;
        setSettings({
            masterVolume: masterVol,
            bgmVolume: bgmVol,
            sfxVolume: sfxVol,
            resolution: resolution,
            language: currentLanguage as any,
            fullscreen: isFullscreen,
            bulletStyle: bulletStyle,
            bulletGlowIntensity: bulletGlow,
            controlScheme: controlScheme,
            showHitbox: showHitbox
        });
        onClose();
    };

    const handleReset = () => {
        setShowResetModal(true);
    };

    const resolutions = [
        { label: "1280 x 720 (HD)", value: "1280x720" },
        { label: "1920 x 1080 (FHD)", value: "1920x1080" },
        { label: "2560 x 1440 (2K)", value: "2560x1440" },
        { label: "3840 x 2160 (4K)", value: "3840x2160" },
    ];

    const getHighlightClass = (index: number) => {
        return selectedIndex === index ? "ring-2 ring-white scale-105 bg-gray-700" : "";
    };

    const scrollContainerRef = React.useRef<HTMLDivElement>(null);
    const itemRefs = React.useRef<(HTMLDivElement | HTMLButtonElement | null)[]>([]);

    useEffect(() => {
        if (selectedIndex >= 0 && itemRefs.current[selectedIndex]) {
            const el = itemRefs.current[selectedIndex];
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }
    }, [selectedIndex]);

    return (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur">
            {/* Overlays */}
            {showControls && <ControlsMenu onClose={() => setShowControls(false)} />}
            {showAchievements && <AchievementsMenu onClose={() => setShowAchievements(false)} />}

            <div className="w-full max-w-lg bg-gray-900 border-2 border-cyan-500 rounded-xl shadow-[0_0_30px_rgba(6,182,212,0.3)] flex flex-col max-h-[70vh]">

                {/* Header */}
                <div className="p-6 border-b border-cyan-900/50 flex justify-between items-center bg-gray-900 rounded-t-xl z-10 shrink-0">
                    <h2 className="text-2xl font-black italic text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 tracking-tighter">
                        {t.settings.title}
                    </h2>
                    <button onClick={handleCancel} className="text-gray-400 hover:text-white transition-colors" aria-label={t.settings.back}>
                        <X size={24} />
                    </button>
                </div>

                {/* Scrollable Content */}
                <div
                    ref={scrollContainerRef}
                    className="p-6 overflow-y-auto custom-scrollbar space-y-8 flex-1 scroll-smooth"
                >
                    <style>{`
                        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
                        .custom-scrollbar::-webkit-scrollbar-track { background: #111827; }
                        .custom-scrollbar::-webkit-scrollbar-thumb { background: #06b6d4; border-radius: 4px; }
                        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #22d3ee; }
                    `}</style>

                    {/* Language Section (Index 0-3) - MOVED TO TOP */}
                    <div className="space-y-4">
                        <div className="text-xs font-mono text-gray-500 mb-2 leading-none">{t.settings.language}</div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {languages.map((lang, idx) => (
                                <button
                                    key={lang.code}
                                    ref={el => { itemRefs.current[idx] = el; }} // 0, 1, 2, 3
                                    onClick={() => { musicManager.playUIClick(); setLanguage(lang.code); }}
                                    onMouseEnter={() => setSelectedIndex(idx)}
                                    className={`py-2 px-1 font-mono text-xs sm:text-sm border rounded transition-all text-center ${currentLanguage === lang.code
                                        ? "bg-cyan-600 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                                        : "bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700"
                                        } ${getHighlightClass(idx)}`}
                                >
                                    {lang.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Button Links (Achievements & Controls) */}
                    <div className="space-y-4 pt-4 border-t border-gray-800">
                        {/* Achievements (Index 4) */}
                        <button
                            ref={el => { itemRefs.current[4] = el; }}
                            onClick={() => { musicManager.playUIClick(); setShowAchievements(true); }}
                            onMouseEnter={() => setSelectedIndex(4)}
                            className={`w-full py-3 flex items-center justify-center gap-2 border border-yellow-500/50 rounded bg-yellow-900/10 text-yellow-500 font-bold tracking-widest hover:bg-yellow-900/30 hover:text-yellow-200 transition-all ${getHighlightClass(4)}`}
                        >
                            <Trophy size={18} /> {t.settings.achievements.toUpperCase()}
                        </button>

                        {/* Controls (Index 5) */}
                        <button
                            ref={el => { itemRefs.current[5] = el; }}
                            onClick={() => { musicManager.playUIClick(); setShowControls(true); }}
                            onMouseEnter={() => setSelectedIndex(5)}
                            className={`w-full py-3 flex items-center justify-center gap-2 border border-cyan-600 rounded bg-cyan-900/20 text-cyan-400 font-bold tracking-widest hover:bg-cyan-800 hover:text-white transition-all ${getHighlightClass(5)}`}
                        >
                            <Gamepad2 size={18} /> {t.settings.controls.toUpperCase()}
                        </button>
                    </div>

                    {/* Display Section (Index 6-10) */}
                    <div className="space-y-4 pt-4 border-t border-gray-800">
                        <h3 className="text-xl font-bold flex items-center gap-2 text-cyan-300 border-b border-cyan-900 pb-2">
                            {t.settings.displayConfig}
                        </h3>

                        {/* Fullscreen Toggle (Index 6) */}
                        <div
                            ref={el => { itemRefs.current[6] = el; }}
                            className={`flex items-center justify-between bg-black/40 p-3 rounded border border-gray-800 transition-all ${getHighlightClass(6)}`}
                            onMouseEnter={() => setSelectedIndex(6)}
                            onClick={() => {
                                if (!SteamBridge.setFullscreen(!isFullscreen)) {
                                    toggleFullscreen();
                                } else {
                                    setIsFullscreen(!isFullscreen);
                                }
                            }}
                        >
                            <span className="font-mono text-gray-300">{t.settings.fullscreen}</span>
                            <button
                                className={`px-4 py-1 rounded font-bold font-mono text-sm transition-all ${isFullscreen
                                    ? "bg-cyan-600 text-white shadow-[0_0_10px_rgba(6,182,212,0.6)]"
                                    : "bg-gray-800 text-gray-500 hover:bg-gray-700"
                                    }`}
                            >
                                {isFullscreen ? t.settings.enabled : t.settings.disabled}
                            </button>
                        </div>

                        {/* Control Scheme HUD Hint Toggle (Keyboard+Mouse vs Classic Keyboard) */}
                        <div className="flex items-center justify-between bg-black/40 p-3 rounded border border-gray-800">
                            <span className="font-mono text-gray-300">{t.settings.controlScheme}</span>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        musicManager.playUIClick();
                                        setControlScheme('kbm');
                                    }}
                                    className={`px-3 py-1 rounded font-bold font-mono text-xs border transition-all ${controlScheme === 'kbm'
                                        ? "bg-cyan-600 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                                        : "bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700"
                                        }`}
                                >
                                    {t.settings.controlSchemeKbm}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        musicManager.playUIClick();
                                        setControlScheme('keyboard');
                                    }}
                                    className={`px-3 py-1 rounded font-bold font-mono text-xs border transition-all ${controlScheme === 'keyboard'
                                        ? "bg-cyan-600 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                                        : "bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700"
                                        }`}
                                >
                                    {t.settings.controlSchemeKeyboard}
                                </button>
                            </div>
                        </div>

                        {/* Cyber-Touhou Core Hitbox & Graze Ring Toggle */}
                        <div className="flex items-center justify-between bg-black/40 p-3 rounded border border-gray-800">
                            <span className="font-mono text-gray-300">{t.settings.showHitbox}</span>
                            <button
                                type="button"
                                onClick={() => {
                                    musicManager.playUIClick();
                                    setShowHitbox(prev => !prev);
                                }}
                                className={`px-4 py-1 rounded font-bold font-mono text-sm transition-all ${showHitbox
                                    ? "bg-cyan-600 text-white shadow-[0_0_10px_rgba(6,182,212,0.6)]"
                                    : "bg-gray-800 text-gray-500 hover:bg-gray-700"
                                    }`}
                            >
                                {showHitbox ? t.settings.enabled : t.settings.disabled}
                            </button>
                        </div>

                        {/* Bullet Visual Style Toggle (Neon Energy vs Corrupted Glyphs vs Classic Shapes) */}
                        <div className="flex flex-col gap-2 bg-black/40 p-3 rounded border border-gray-800">
                            <span className="font-mono text-gray-300 text-sm">{t.settings.bulletStyle}</span>
                            <div className="grid grid-cols-3 gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        musicManager.playUIClick();
                                        setBulletStyle('neon_energy');
                                        BulletManager.VisualStyle = 'neon_energy';
                                    }}
                                    className={`px-2 py-1.5 rounded font-bold font-mono text-xs border transition-all ${bulletStyle === 'neon_energy'
                                        ? "bg-cyan-600 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                                        : "bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700"
                                        }`}
                                >
                                    {t.settings.bulletStyleNeon}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        musicManager.playUIClick();
                                        setBulletStyle('glyph');
                                        BulletManager.VisualStyle = 'glyph';
                                    }}
                                    className={`px-2 py-1.5 rounded font-bold font-mono text-xs border transition-all ${bulletStyle === 'glyph'
                                        ? "bg-cyan-600 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                                        : "bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700"
                                        }`}
                                >
                                    {t.settings.bulletStyleGlyph}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        musicManager.playUIClick();
                                        setBulletStyle('classic');
                                        BulletManager.VisualStyle = 'classic';
                                    }}
                                    className={`px-2 py-1.5 rounded font-bold font-mono text-xs border transition-all ${bulletStyle === 'classic'
                                        ? "bg-cyan-600 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                                        : "bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700"
                                        }`}
                                >
                                    {t.settings.bulletStyleClassic}
                                </button>
                            </div>
                        </div>

                        {/* Bullet Halo / Glow Intensity Toggle (0% / 35% / 70% / 100%) */}
                        <div className="flex items-center justify-between bg-black/40 p-3 rounded border border-gray-800">
                            <span className="font-mono text-gray-300 text-sm">{t.settings.bulletGlow}</span>
                            <div className="flex gap-1.5">
                                {[
                                    { val: 0, label: t.settings.bulletGlowOff },
                                    { val: 35, label: t.settings.bulletGlowLow },
                                    { val: 70, label: t.settings.bulletGlowMed },
                                    { val: 100, label: t.settings.bulletGlowHigh },
                                ].map((opt) => (
                                    <button
                                        key={opt.val}
                                        type="button"
                                        onClick={() => {
                                            musicManager.playUIClick();
                                            setBulletGlow(opt.val);
                                            BulletManager.GlowIntensity = opt.val;
                                        }}
                                        className={`px-2.5 py-1 rounded font-bold font-mono text-xs border transition-all ${bulletGlow === opt.val
                                            ? "bg-cyan-600 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                                            : "bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700"
                                            }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Resolution Grid (Index 7-10) */}
                        <div className="text-xs font-mono text-gray-500 mb-2 mt-4 leading-none">{t.settings.resolution} (16:9)</div>
                        <div className="grid grid-cols-2 gap-3">
                            {resolutions.map((res, idx) => (
                                <button
                                    key={res.value}
                                    ref={el => { itemRefs.current[7 + idx] = el; }}
                                    onClick={() => { musicManager.playUIClick(); setResolution(res.value); }}
                                    onMouseEnter={() => setSelectedIndex(7 + idx)}
                                    className={`px-3 py-2 font-mono text-xs border rounded transition-all text-center ${resolution === res.value
                                        ? "bg-cyan-600 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                                        : "bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700"
                                        } ${getHighlightClass(7 + idx)}`}
                                >
                                    {res.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Audio Section (Index 11-13) */}
                    <div className="space-y-6 pt-4 border-t border-gray-800">
                        <h3 className="text-xl font-bold flex items-center gap-2 text-cyan-300 border-b border-cyan-900 pb-2">
                            <Music size={20} /> {t.settings.audioConfig}
                        </h3>

                        {/* Sliders */}
                        {[
                            { label: t.settings.masterVolume, val: masterVol, type: 'MASTER' as const },
                            { label: t.settings.bgmVolume, val: bgmVol, type: 'BGM' as const },
                            { label: t.settings.sfxVolume, val: sfxVol, type: 'SFX' as const },
                        ].map((item, idx) => (
                            <div
                                key={item.type}
                                ref={el => { itemRefs.current[11 + idx] = el; }}
                                className={`space-y-1 p-2 rounded transition-all ${getHighlightClass(11 + idx)}`}
                                onMouseEnter={() => setSelectedIndex(11 + idx)}
                            >
                                <div className="flex justify-between text-xs font-mono text-cyan-500">
                                    <span>{item.label}</span>
                                    <span>{item.val}%</span>
                                </div>
                                <input
                                    type="range"
                                    min="0" max="100"
                                    value={item.val}
                                    onChange={(e) => handleVolumeChange(item.type, parseInt(e.target.value))}
                                    className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                                    aria-label={item.label}
                                />
                            </div>
                        ))}
                    </div>

                    {/* Local Playtest Onboarding Telemetry Summary (First 10 Minutes) */}
                    <div className="space-y-3 pt-4 border-t border-gray-800">
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-mono font-bold text-emerald-300 tracking-wider">
                                {currentLanguage === 'zh'
                                    ? '前 10 分鐘試玩遙測摘要（僅存於本機）'
                                    : currentLanguage === 'zh-CN'
                                        ? '前 10 分钟试玩遥测摘要（仅存于本机）'
                                        : currentLanguage === 'ja'
                                            ? '最初の10分テスト指標（ローカル保存のみ）'
                                            : 'FIRST-10-MIN PLAYTEST TELEMETRY (LOCAL ONLY)'}
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        musicManager.playUIClick();
                                        const report = onboardingTelemetry.formatReport();
                                        navigator.clipboard?.writeText(report).catch(() => {});
                                        setTelemetryCopied(true);
                                        window.setTimeout(() => setTelemetryCopied(false), 2000);
                                    }}
                                    className="px-2.5 py-1 rounded text-xs font-mono font-bold border border-emerald-500/50 bg-emerald-950/50 text-emerald-300 hover:bg-emerald-800/50 flex items-center gap-1 transition-all"
                                >
                                    {telemetryCopied ? <Check size={13} /> : <ClipboardCopy size={13} />}
                                    {telemetryCopied
                                        ? (currentLanguage === 'en' ? 'COPIED' : '已複製')
                                        : (currentLanguage === 'en' ? 'COPY REPORT' : '複製報告')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        musicManager.playUIClick();
                                        setTelemetrySnap(onboardingTelemetry.reset());
                                    }}
                                    title="Reset telemetry"
                                    className="px-2 py-1 rounded text-xs font-mono border border-gray-700 bg-gray-800/80 text-gray-400 hover:text-white transition-all flex items-center gap-1"
                                >
                                    <RotateCcw size={12} />
                                </button>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono bg-black/45 p-3 rounded border border-gray-800 text-slate-300">
                            <div>首次擦彈：<span className="text-cyan-300 font-bold">{telemetrySnap.milestones.firstGraze ? `${telemetrySnap.milestones.firstGraze.combatSec}s` : '—'}</span> <span className="text-gray-500">(≤15s)</span></div>
                            <div>首次死亡：<span className="text-rose-300 font-bold">{telemetrySnap.milestones.firstDeath ? `${telemetrySnap.milestones.firstDeath.combatSec}s` : '—'}</span></div>
                            <div>擦彈後存活：<span className="text-emerald-300 font-bold">{telemetrySnap.survivalAfterFirstGrazeSec !== null ? `${telemetrySnap.survivalAfterFirstGrazeSec}s` : '—'}</span></div>
                            <div>首次資源：<span className="text-cyan-300 font-bold">{telemetrySnap.milestones.firstResource ? `${telemetrySnap.milestones.firstResource.sessionSec}s` : '—'}</span> <span className="text-gray-500">(≤60s)</span></div>
                            <div>首次升級：<span className="text-cyan-300 font-bold">{telemetrySnap.milestones.firstUpgrade ? `${telemetrySnap.milestones.firstUpgrade.sessionSec}s` : '—'}</span> <span className="text-gray-500">(≤90s)</span></div>
                            <div>解鎖熱能：<span className="text-cyan-300 font-bold">{telemetrySnap.milestones.firstHeatUnlock ? `${telemetrySnap.milestones.firstHeatUnlock.sessionSec}s` : '—'}</span> <span className="text-gray-500">(≤180s)</span></div>
                            <div>首通第1關：<span className="text-cyan-300 font-bold">{telemetrySnap.milestones.firstStage1Clear ? `${telemetrySnap.milestones.firstStage1Clear.sessionSec}s` : '—'}</span> <span className="text-gray-500">(≤300s)</span></div>
                            <div>主動技能：<span className="text-cyan-300 font-bold">{telemetrySnap.milestones.firstActiveSkill ? `${telemetrySnap.milestones.firstActiveSkill.sessionSec}s` : '—'}</span> <span className="text-gray-500">(≤420s)</span></div>
                            <div>場次 / 重試：<span className="text-amber-300 font-bold">{telemetrySnap.totalRuns} 場</span> / <span className="text-emerald-300">{telemetrySnap.retriedAfterRun1 ? '已重試' : '—'}</span></div>
                            <div>戰鬥 / 總時：<span className="text-white font-bold">{telemetrySnap.activeCombatSec.toFixed(1)}s</span> <span className="text-gray-400">/ {telemetrySnap.activeSessionSec.toFixed(1)}s</span></div>
                        </div>
                    </div>

                    {/* Danger Zone (Index 14) */}
                    <div className="pt-4 border-t border-red-900/50">
                        <button
                            ref={el => { itemRefs.current[14] = el; }}
                            onClick={() => { musicManager.playUIClick(); handleReset(); }}
                            onMouseEnter={() => setSelectedIndex(14)}
                            className={`w-full py-3 flex items-center justify-center gap-2 border border-red-600 rounded bg-red-900/10 text-red-500 font-bold tracking-widest hover:bg-red-600 hover:text-white transition-all ${getHighlightClass(14)}`}
                        >
                            <Trash2 size={18} /> {t.settings.resetData}
                        </button>
                    </div>

                    {/* Footer Instructions */}
                    <div className="border-t border-gray-800 pt-4 text-xs text-gray-600 font-mono text-center pb-2">
                        AUDIO_ENGINE: TONE.JS // SYSTEM_RES: {resolution}
                        <br />
                        LOCALE: {currentLanguage.toUpperCase()} // AUTO_FETCH: ENABLED
                        <br />
                        [UP/DOWN/WASD] NAVIGATE // [LEFT/RIGHT] ADJUST // [J] CONFIRM
                    </div>
                </div>

                {/* Footer Buttons (Index 15-16) */}
                <div className="p-6 border-t border-cyan-900/50 bg-gray-900 rounded-b-xl flex gap-4 z-10 shrink-0">
                    <button
                        onClick={handleCancel}
                        onMouseEnter={() => setSelectedIndex(15)}
                        className={`flex-1 py-3 border border-red-500/50 text-red-500 hover:bg-red-900/20 rounded font-bold tracking-wider transition-all ${getHighlightClass(15)}`}
                    >
                        {t.settings.back}
                    </button>
                    <button
                        onClick={handleConfirm}
                        onMouseEnter={() => setSelectedIndex(16)}
                        className={`flex-1 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded font-bold tracking-wider shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all ${getHighlightClass(16)}`}
                    >
                        {t.settings.confirm}
                    </button>
                </div>

            </div>


            <ConfirmationModal
                isOpen={showResetModal}
                title={t.settings.resetTitle}
                message={t.settings.resetMessage}
                confirmLabel={t.settings.resetConfirmBtn}
                cancelLabel={t.settings.cancel}
                isDanger={true}
                onCancel={() => setShowResetModal(false)}
                onConfirm={() => {
                    onboardingTelemetry.reset();
                    resetProgress();
                    window.location.reload();
                }}
            />
        </div >
    );
};
