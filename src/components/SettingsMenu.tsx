import React, { useState, useEffect } from 'react';
import { X, Music, Trash2, Gamepad2, Trophy } from 'lucide-react';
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

export const SettingsMenu: React.FC<SettingsMenuProps> = ({ onClose }) => {
    const { currentLanguage, setLanguage, t } = useLanguageStore();
    const { settings, setSettings, resetProgress } = useGameSaveStore();

    // Volume States (0-100)
    const [masterVol, setMasterVol] = useState(settings.masterVolume);
    const [bgmVol, setBgmVol] = useState(settings.bgmVolume);
    const [sfxVol, setSfxVol] = useState(settings.sfxVolume);

    // Resolution, Bullet Visual Style, Control Scheme & Hitbox Overlay State
    const [resolution, setResolution] = useState(settings.resolution);
    const [bulletStyle, setBulletStyle] = useState<BulletVisualStyle>(settings.bulletStyle || 'glyph');
    const [controlScheme, setControlScheme] = useState<'kbm' | 'keyboard'>(settings.controlScheme || 'kbm');
    const [showHitbox, setShowHitbox] = useState<boolean>(settings.showHitbox !== false);

    // Fullscreen Logic
    const [isFullscreen, setIsFullscreen] = useState(!!document.fullscreenElement);
    const [showResetModal, setShowResetModal] = useState(false);
    const [showControls, setShowControls] = useState(false);
    const [showAchievements, setShowAchievements] = useState(false);

    // --- KEYBOARD NAVIGATION ---
    // Item Index Mapping (REORDERED):
    // 0-2: Languages (EN/ZH/JA)
    // 3: Achievements
    // 4: Controls
    // 5: Fullscreen
    // 6-9: Resolution Grid
    // 10-12: Volume (Master/BGM/SFX)
    // 13: Reset Save
    // 14: Cancel
    // 15: Confirm
    const ITEMS_LENGTH = 16;

    const handleConfirmAction = (index: number) => {
        musicManager.playUIClick();
        switch (index) {
            case 0: setLanguage('en'); break;
            case 1: setLanguage('zh'); break;
            case 2: setLanguage('ja'); break;
            case 3: setShowAchievements(true); break;
            case 4: setShowControls(true); break;
            case 5: toggleFullscreen(); break;
            case 6: setResolution("1280x720"); break;
            case 7: setResolution("1920x1080"); break;
            case 8: setResolution("2560x1440"); break;
            case 9: setResolution("3840x2160"); break;
            // 10-12 are sliders
            case 13: handleReset(); break;
            case 14: handleCancel(); break;
            case 15: handleConfirm(); break;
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
            // Language Grid (0,1,2)
            0: { right: 1, down: 3 },
            1: { left: 0, right: 2, down: 3 },
            2: { left: 1, down: 3 },

            // Achievements (3)
            3: { up: 1, down: 4 }, // Up to middle language

            // Controls (4)
            4: { up: 3, down: 5 },

            // Fullscreen (5)
            5: { up: 4, down: 6 },

            // Resolution Grid (6,7,8,9)
            6: { up: 5, right: 7, down: 8 },
            7: { up: 5, left: 6, down: 9 },
            8: { up: 6, right: 9, down: 10 },
            9: { up: 7, left: 8, down: 10 },

            // Sliders (10, 11, 12)
            10: { up: 8, down: 11, left: null, right: null },
            11: { up: 10, down: 12, left: null, right: null },
            12: { up: 11, down: 13, left: null, right: null },

            // Reset (13)
            13: { up: 12, down: 14 },

            // Footer (14, 15)
            14: { up: 13, right: 15 },
            15: { up: 13, left: 14 }
        },
        disabled: showResetModal || showControls || showAchievements
    });

    // Manual Slider Control (Left/Right)
    useEffect(() => {
        const handleSliderKey = (e: KeyboardEvent) => {
            if (showResetModal || showControls || showAchievements) return;
            if (selectedIndex < 10 || selectedIndex > 12) return; // Not a slider

            const key = e.key.toLowerCase();
            let delta = 0;
            if (['arrowleft', 'a'].includes(key)) delta = -5;
            if (['arrowright', 'd'].includes(key)) delta = 5;

            if (delta !== 0) {
                if (selectedIndex === 10) handleVolumeChange('MASTER', Math.max(0, Math.min(100, masterVol + delta)));
                if (selectedIndex === 11) handleVolumeChange('BGM', Math.max(0, Math.min(100, bgmVol + delta)));
                if (selectedIndex === 12) handleVolumeChange('SFX', Math.max(0, Math.min(100, sfxVol + delta)));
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
        const savedStyle = settings.bulletStyle || 'glyph';
        setBulletStyle(savedStyle);
        BulletManager.VisualStyle = savedStyle;
        setControlScheme(settings.controlScheme || 'kbm');
        setShowHitbox(settings.showHitbox !== false);
        setLanguage(settings.language as any);
        onClose();
    };

    const handleConfirm = () => {
        musicManager.playUIClick();
        BulletManager.VisualStyle = bulletStyle;
        setSettings({
            masterVolume: masterVol,
            bgmVolume: bgmVol,
            sfxVolume: sfxVol,
            resolution: resolution,
            language: currentLanguage as any,
            fullscreen: isFullscreen,
            bulletStyle: bulletStyle,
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

                    {/* Language Section (Index 0-2) - MOVED TO TOP */}
                    <div className="space-y-4">
                        <div className="text-xs font-mono text-gray-500 mb-2 leading-none">{t.settings.language}</div>
                        <div className="flex gap-2">
                            {languages.map((lang, idx) => (
                                <button
                                    key={lang.code}
                                    ref={el => { itemRefs.current[idx] = el; }} // 0, 1, 2
                                    onClick={() => { musicManager.playUIClick(); setLanguage(lang.code); }}
                                    onMouseEnter={() => setSelectedIndex(idx)}
                                    className={`flex-1 py-2 font-mono text-sm border rounded transition-all text-center ${currentLanguage === lang.code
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
                        {/* Achievements (Index 3) */}
                        <button
                            ref={el => { itemRefs.current[3] = el; }}
                            onClick={() => { musicManager.playUIClick(); setShowAchievements(true); }}
                            onMouseEnter={() => setSelectedIndex(3)}
                            className={`w-full py-3 flex items-center justify-center gap-2 border border-yellow-500/50 rounded bg-yellow-900/10 text-yellow-500 font-bold tracking-widest hover:bg-yellow-900/30 hover:text-yellow-200 transition-all ${getHighlightClass(3)}`}
                        >
                            <Trophy size={18} /> {t.settings.achievements.toUpperCase()}
                        </button>

                        {/* Controls (Index 4) */}
                        <button
                            ref={el => { itemRefs.current[4] = el; }}
                            onClick={() => { musicManager.playUIClick(); setShowControls(true); }}
                            onMouseEnter={() => setSelectedIndex(4)}
                            className={`w-full py-3 flex items-center justify-center gap-2 border border-cyan-600 rounded bg-cyan-900/20 text-cyan-400 font-bold tracking-widest hover:bg-cyan-800 hover:text-white transition-all ${getHighlightClass(4)}`}
                        >
                            <Gamepad2 size={18} /> {t.settings.controls.toUpperCase()}
                        </button>
                    </div>

                    {/* Display Section (Index 5-9) */}
                    <div className="space-y-4 pt-4 border-t border-gray-800">
                        <h3 className="text-xl font-bold flex items-center gap-2 text-cyan-300 border-b border-cyan-900 pb-2">
                            {t.settings.displayConfig}
                        </h3>

                        {/* Fullscreen Toggle (Index 5) */}
                        <div
                            ref={el => { itemRefs.current[5] = el; }}
                            className={`flex items-center justify-between bg-black/40 p-3 rounded border border-gray-800 transition-all ${getHighlightClass(5)}`}
                            onMouseEnter={() => setSelectedIndex(5)}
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

                        {/* Bullet Visual Style Toggle (Corrupted Glyphs vs Classic Shapes) */}
                        <div className="flex items-center justify-between bg-black/40 p-3 rounded border border-gray-800">
                            <span className="font-mono text-gray-300">{t.settings.bulletStyle}</span>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        musicManager.playUIClick();
                                        setBulletStyle('glyph');
                                        BulletManager.VisualStyle = 'glyph';
                                    }}
                                    className={`px-3 py-1 rounded font-bold font-mono text-xs border transition-all ${bulletStyle === 'glyph'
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
                                    className={`px-3 py-1 rounded font-bold font-mono text-xs border transition-all ${bulletStyle === 'classic'
                                        ? "bg-cyan-600 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                                        : "bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700"
                                        }`}
                                >
                                    {t.settings.bulletStyleClassic}
                                </button>
                            </div>
                        </div>

                        {/* Resolution Grid (Index 6-9) */}
                        <div className="text-xs font-mono text-gray-500 mb-2 mt-4 leading-none">{t.settings.resolution} (16:9)</div>
                        <div className="grid grid-cols-2 gap-3">
                            {resolutions.map((res, idx) => (
                                <button
                                    key={res.value}
                                    ref={el => { itemRefs.current[6 + idx] = el; }}
                                    onClick={() => { musicManager.playUIClick(); setResolution(res.value); }}
                                    onMouseEnter={() => setSelectedIndex(6 + idx)}
                                    className={`px-3 py-2 font-mono text-xs border rounded transition-all text-center ${resolution === res.value
                                        ? "bg-cyan-600 border-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                                        : "bg-gray-800 border-gray-700 text-gray-400 hover:bg-gray-700"
                                        } ${getHighlightClass(6 + idx)}`}
                                >
                                    {res.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Audio Section (Index 10-12) */}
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
                                ref={el => { itemRefs.current[10 + idx] = el; }}
                                className={`space-y-1 p-2 rounded transition-all ${getHighlightClass(10 + idx)}`}
                                onMouseEnter={() => setSelectedIndex(10 + idx)}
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

                    {/* Danger Zone (Index 13) */}
                    <div className="pt-4 border-t border-red-900/50">
                        <button
                            ref={el => { itemRefs.current[13] = el; }}
                            onClick={() => { musicManager.playUIClick(); handleReset(); }}
                            onMouseEnter={() => setSelectedIndex(13)}
                            className={`w-full py-3 flex items-center justify-center gap-2 border border-red-600 rounded bg-red-900/10 text-red-500 font-bold tracking-widest hover:bg-red-600 hover:text-white transition-all ${getHighlightClass(13)}`}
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

                {/* Footer Buttons (Index 14-15) */}
                <div className="p-6 border-t border-cyan-900/50 bg-gray-900 rounded-b-xl flex gap-4 z-10 shrink-0">
                    <button
                        onClick={handleCancel}
                        onMouseEnter={() => setSelectedIndex(14)}
                        className={`flex-1 py-3 border border-red-500/50 text-red-500 hover:bg-red-900/20 rounded font-bold tracking-wider transition-all ${getHighlightClass(14)}`}
                    >
                        {t.settings.back}
                    </button>
                    <button
                        onClick={handleConfirm}
                        onMouseEnter={() => setSelectedIndex(15)}
                        className={`flex-1 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded font-bold tracking-wider shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all ${getHighlightClass(15)}`}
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
                    resetProgress();
                    window.location.reload();
                }}
            />
        </div >
    );
};
