import { useGameStore } from '../game/managers/HeatManager';
import React, { useState } from 'react';
import clsx from 'clsx';
import { Play, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Triangle, Square, Pentagon, Sparkles, Flame, Gauge } from 'lucide-react';
import { CyberDeckShell } from './CyberDeckShell';
import { musicManager } from '../game/audio/MusicManager';
import * as Tone from 'tone';
import { useMenuNavigation } from '../hooks/useMenuNavigation';
import { gamepadManager } from '../game/managers/GamepadManager';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { useGameSaveStore, isChallengeModeUnlocked } from '../game/managers/GameSaveStore';
import { StatsHelper } from '../game/data/StatsHelper';
import { getBuiltInLevelConfig, getStageDurationSec, getTokkun99LevelConfig } from '../game/data/BuiltInLevels';

// Define available tracks
interface Track {
    id: string;
    title: string;
    type: string;
    desc: string;
    color: string;
    file: string | null;
    bpm?: number; // Pre-analyzed BPM
    isEndless?: boolean;
}

// Fallback track if manifest fetch fails; full 20-track campaign loads from /music_manifest.json
export const DEFAULT_TRACKS: Track[] = [
    { id: '01_ Neon Space_mp3', title: '01. Neon Space', type: 'DEFAULT_TRACK', desc: 'Synth Ambience • Act I', color: 'from-purple-500 to-pink-500', file: './music/01. Neon Space.mp3', bpm: 118 },
];

interface MusicSelectMenuProps {
    onStart: () => void;
    onClose: () => void;
    onOpenStarMap?: () => void;
    initialTrackId?: string | null;
    menuMode?: 'NORMAL' | 'TOKKUN99';
}

export const MusicSelectMenu: React.FC<MusicSelectMenuProps> = ({
    onStart,
    onClose,
    onOpenStarMap,
    initialTrackId = null,
    menuMode = 'NORMAL',
}) => {
    const [tracks, setTracks] = useState<Track[]>(DEFAULT_TRACKS);
    const [carouselIndex, setCarouselIndex] = useState(0); // Visual Track State
    const [showStage20ArrivalGlow, setShowStage20ArrivalGlow] = useState(Boolean(initialTrackId));
    const [isChallengeMode, setIsChallengeMode] = useState(false);

    const { t, currentLanguage } = useLanguageStore();
    const scores = useGameSaveStore(state => state.scores);
    const challengeScores = useGameSaveStore(state => state.challengeScores || {});
    const tokkun99Scores = useGameSaveStore(state => state.tokkun99Scores || {});
    const resources = useGameSaveStore(state => state.resources);

    const isTokkun99 = menuMode === 'TOKKUN99';
    const challengeUnlocked = !isTokkun99 && isChallengeModeUnlocked(scores);
    const activeChallenge = challengeUnlocked && isChallengeMode;

    const toggleChallengeMode = React.useCallback(() => {
        if (!challengeUnlocked) return;
        setIsChallengeMode(prev => {
            const next = !prev;
            if (next) musicManager.playPowerUp();
            else musicManager.playGearDown();
            return next;
        });
    }, [challengeUnlocked]);

    // --- NAVIGATION LOGIC ---
    const N = tracks.length;
    const PLAY_IDX = N;
    const STARMAP_IDX = N + 1;
    const BACK_IDX = N + 2;

    // Dynamic Neighbors Map
    const neighbors = React.useMemo(() => {
        const map: any = {};

        // 1. Tracks (0 to N-1): when Challenge Mode is unlocked, Up/Down toggles Challenge Mode instead of leaving track focus
        for (let i = 0; i < N; i++) {
            map[i] = {
                left: (i - 1 + N) % N,
                right: (i + 1) % N,
                up: challengeUnlocked ? null : (!isTokkun99 && onOpenStarMap ? STARMAP_IDX : BACK_IDX),
                down: challengeUnlocked ? null : PLAY_IDX
            };
        }

        // 2. Play Button (Bottom Center)
        map[PLAY_IDX] = {
            up: carouselIndex,
            right: !isTokkun99 && onOpenStarMap ? STARMAP_IDX : BACK_IDX,
            left: undefined
        };

        // 3. StarMap Button (Right Console)
        map[STARMAP_IDX] = {
            down: BACK_IDX,
            left: carouselIndex,
            up: undefined
        };

        // 4. Back Button (Right Console)
        map[BACK_IDX] = {
            up: !isTokkun99 && onOpenStarMap ? STARMAP_IDX : carouselIndex,
            left: carouselIndex,
            down: undefined
        };

        return map;
    }, [N, carouselIndex, onOpenStarMap, challengeUnlocked, isTokkun99]);

    // Actions helpers
    const triggerSelection = async (index: number) => {
        const track = tracks[index];
        if (!track) return;

        try {
            musicManager.stopTrackPreview(100);
            await Tone.start();
            if (Tone.context.state !== 'running') await Tone.context.resume();

            // Commit active GameMode ('NORMAL' | 'CHALLENGE' | 'TOKKUN99') right before launching
            const nextMode = isTokkun99 ? 'TOKKUN99' : activeChallenge ? 'CHALLENGE' : 'NORMAL';
            useGameStore.getState().setGameMode(nextMode);

            // Store Pending Logic for MainScene to pickup
            musicManager.setPendingTrack(track.id, track.file, track.bpm || null);

            // Set Visuals for HUD
            useGameStore.getState().setTrackVisuals({
                title: track.title,
                color: track.color
            });

            // Navigate to Game
            onStart();
        } catch (e) {
            console.error(e);
            alert(`FAILED: ${e}`);
        }
    };

    const handleConfirmAction = (index: number) => {
        if (index < N) {
            triggerSelection(index);
        } else if (index === PLAY_IDX) {
            triggerSelection(carouselIndex);
        } else if (index === STARMAP_IDX && onOpenStarMap) {
            musicManager.playUIClick();
            onOpenStarMap();
        } else if (index === BACK_IDX) {
            musicManager.playUIClick();
            onClose();
        }
    };

    const { selectedIndex: navIndex, setSelectedIndex: setNavIndex } = useMenuNavigation({
        itemsLength: N + 3,
        onConfirm: (index) => handleConfirmAction(index),
        onCancel: () => { musicManager.playUIClick(); onClose(); },
        initialIndex: 0,
        neighbors
    });

    // Sync Carousel to Nav ONLY when navigating tracks
    React.useEffect(() => {
        if (navIndex < N) {
            setCarouselIndex(navIndex);
        }
    }, [navIndex, N]);

    // Challenge Mode Up/Down Toggle Listener (Keyboard + Gamepad) while focused on a track vinyl
    React.useEffect(() => {
        if (!challengeUnlocked) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (navIndex >= N) return;
            const k = e.key.toLowerCase();
            if (k === 'arrowup' || k === 'w' || k === 'arrowdown' || k === 's') {
                e.preventDefault();
                toggleChallengeMode();
            }
        };

        window.addEventListener('keydown', onKeyDown);
        const unsubPad = gamepadManager.subscribeMenu((frame) => {
            if (navIndex >= N) return;
            if (frame.actions.includes('up') || frame.actions.includes('down')) {
                toggleChallengeMode();
            }
        });

        return () => {
            window.removeEventListener('keydown', onKeyDown);
            unsubPad();
        };
    }, [challengeUnlocked, navIndex, N, toggleChallengeMode]);

    // Auto-Fetch Campaign Music Manifest
    React.useEffect(() => {
        const loadMusic = async () => {
            try {
                let systemTracks: Track[] = [];
                try {
                    const manifestRes = await fetch('./music_manifest.json?t=' + Date.now());
                    if (manifestRes.ok) {
                        const manifestData = await manifestRes.json();
                        systemTracks = manifestData.map((t: any) => ({
                            ...t,
                            color: t.color || 'from-purple-500 to-pink-600',
                            type: t.type || 'FILE_PLAYBACK'
                        }));
                    }
                } catch (e) {
                    console.warn("Manifest load failed (dev mode?):", e);
                }

                const baseSystemTracks = systemTracks.length > 0 ? systemTracks : DEFAULT_TRACKS;
                const unlockedIds = useGameSaveStore.getState().unlockedTracks;
                const stage20Unlocked = StatsHelper.isStage20Unlocked();

                const filtered = isTokkun99
                    ? baseSystemTracks
                    : baseSystemTracks.filter(t => {
                        // 1. Always show Stage 01
                        if (t.title.startsWith('01')) return true;
                        // 2. Stage 20 Endless Finale requires the final StarMap capstone node (`unlock_stage_20`)
                        if (t.isEndless || t.title.startsWith('20.')) {
                            return stage20Unlocked;
                        }
                        // 3. Stages 02-19 show once unlocked by clearing the previous stage
                        return unlockedIds.includes(t.id);
                    });

                setTracks(filtered);

                // If arriving from the Secret File Stage 20 reveal sequence, focus directly on the newly revealed track!
                if (initialTrackId) {
                    const targetIdx = filtered.findIndex(
                        t => t.id === initialTrackId || t.isEndless || t.title.startsWith('20.')
                    );
                    if (targetIdx >= 0) {
                        setCarouselIndex(targetIdx);
                        setNavIndex(targetIdx);
                    }
                }
            } catch (err) {
                console.warn("Failed to load music:", err);
            }
        };
        loadMusic();
    }, [initialTrackId, isTokkun99]);

    // Fade out arrival celebration ring after a few seconds
    React.useEffect(() => {
        if (!showStage20ArrivalGlow) return;
        const timer = window.setTimeout(() => setShowStage20ArrivalGlow(false), 3600);
        return () => window.clearTimeout(timer);
    }, [showStage20ArrivalGlow]);

    const handleNext = () => {
        if (navIndex < N) musicManager.playUISwipe();
        setNavIndex((prev) => (prev + 1) % N);
    };
    const handlePrev = () => {
        if (navIndex < N) musicManager.playUISwipe();
        setNavIndex((prev) => (prev - 1 + N) % N);
    };

    const getHighlightClass = (idx: number) => {
        return navIndex === idx ? "ring-2 ring-white scale-110 shadow-lg bg-cyan-800" : "opacity-80 hover:opacity-100";
    };

    // Safe Access for Empty State
    const currentTrack = tracks[carouselIndex]; // Can be undefined
    const activeScoreBucket = isTokkun99 ? tokkun99Scores : activeChallenge ? challengeScores : scores;
    const trackStats = currentTrack ? (activeScoreBucket[currentTrack.id] || { highScore: 0, isCleared: false }) : { highScore: 0, isCleared: false };
    const trackAllowedResources = currentTrack
        ? (getBuiltInLevelConfig(currentTrack.id)?.allowedResources ?? ['blue', 'yellow', 'red'])
        : ['blue'];
    const trackDurationSec = currentTrack ? getStageDurationSec(currentTrack.id) : 60;
    const trackDurationLabel = `${Math.floor(Math.round(trackDurationSec) / 60)}:${(Math.round(trackDurationSec) % 60).toString().padStart(2, '0')}`;
    const tokkunClearScore = currentTrack ? (getTokkun99LevelConfig(currentTrack.id)?.clearScore ?? 50000) : 50000;

    const challengeLabel = currentLanguage === 'zh'
        ? '挑戰模式'
        : currentLanguage === 'zh-CN'
            ? '挑战模式'
            : currentLanguage === 'ja'
                ? 'チャレンジモード'
                : 'CHALLENGE MODE';
    const tokkunLabel = currentLanguage === 'zh'
        ? '特訓 999 模式'
        : currentLanguage === 'zh-CN'
            ? '特训 999 模式'
            : currentLanguage === 'ja'
                ? '特訓999モード'
                : 'TOKKUN 999 MODE';
    const surviveHint = currentLanguage === 'zh'
        ? `撐至樂曲結束 (${trackDurationLabel})`
        : currentLanguage === 'zh-CN'
            ? `撑至乐曲结束 (${trackDurationLabel})`
            : currentLanguage === 'ja'
                ? `曲終了まで生存 (${trackDurationLabel})`
                : `SURVIVE FULL TRACK (${trackDurationLabel})`;

    // Background preview of the highlighted vinyl record at 50% BGM volume (debounced on rapid swipes)
    const previewFile = currentTrack?.file ?? null;
    React.useEffect(() => {
        if (!previewFile) {
            musicManager.stopTrackPreview(140);
            return;
        }
        const timer = window.setTimeout(() => {
            musicManager.playTrackPreview(previewFile, 0.5);
        }, 140);

        return () => {
            window.clearTimeout(timer);
        };
    }, [previewFile]);

    // Stop preview cleanly when leaving Music Select (Start, StarMap, Back, or Unmount)
    React.useEffect(() => {
        return () => {
            musicManager.stopTrackPreview(160);
        };
    }, []);

    const musicSidePanel = (
        <div className="flex flex-col gap-2.5 font-mono">
            {/* Card 1: Track Telemetry */}
            <div className={clsx(
                "rounded-xl bg-[#0b101b]/95 border p-3 transition-all duration-300",
                activeChallenge
                    ? "border-rose-400/70 shadow-[0_0_22px_rgba(244,63,94,0.28)]"
                    : isTokkun99
                        ? "border-emerald-400/65 shadow-[0_0_20px_rgba(52,211,153,0.2)]"
                        : "border-cyan-500/40 shadow-[0_0_16px_rgba(34,211,238,0.12)]"
            )}>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className={clsx(
                        "text-[10px] font-bold tracking-[0.2em] uppercase",
                        activeChallenge ? "text-rose-300" : isTokkun99 ? "text-emerald-300" : "text-cyan-400"
                    )}>
                        {activeChallenge ? challengeLabel : isTokkun99 ? tokkunLabel : 'SELECTED TRACK'}
                    </span>
                    {currentTrack && (
                        <span className={clsx(
                            "px-2 py-0.5 rounded text-[10px] font-bold border",
                            activeChallenge
                                ? "bg-rose-500/20 border-rose-400/50 text-amber-200"
                                : "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                        )}>
                            {activeChallenge ? trackDurationLabel : `${currentTrack.bpm || 128} BPM`}
                        </span>
                    )}
                </div>

                {currentTrack ? (
                    <>
                        <div className="text-base xl:text-lg font-black text-white truncate" title={currentTrack.title}>
                            {currentTrack.title}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                            <div className="text-[11px] text-slate-400 truncate">
                                {activeChallenge
                                    ? surviveHint
                                    : isTokkun99
                                        ? `TARGET: ${tokkunClearScore.toLocaleString()} • GEAR 1-5`
                                        : currentTrack.desc}
                            </div>
                            {!isTokkun99 && (
                                <div className="flex items-center gap-1.5 shrink-0" title="Stage Resource Drops">
                                    {trackAllowedResources.includes('blue') && (
                                        <Triangle size={11} className="text-cyan-400 fill-cyan-400/40" />
                                    )}
                                    {trackAllowedResources.includes('yellow') && (
                                        <Square size={10} className="text-yellow-400 fill-yellow-400/40 rotate-45" />
                                    )}
                                    {trackAllowedResources.includes('red') && (
                                        <Pentagon size={11} className="text-red-400 fill-red-400/40" />
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-2 mt-2.5 pt-2 border-t border-white/10">
                            <div className={clsx(
                                "rounded-lg bg-black/45 border px-2.5 py-1.5",
                                activeChallenge ? "border-rose-500/40" : isTokkun99 ? "border-emerald-500/35" : "border-cyan-900/50"
                            )}>
                                <div className="text-[9px] text-slate-400 uppercase">
                                    {activeChallenge ? 'CHALLENGE BEST' : isTokkun99 ? 'TOKKUN BEST' : t.musicSelect.highScore}
                                </div>
                                <div className={clsx(
                                    "text-sm xl:text-base font-black tabular-nums truncate",
                                    activeChallenge ? "text-amber-300" : isTokkun99 ? "text-emerald-300" : "text-cyan-300"
                                )}>
                                    {trackStats.highScore.toLocaleString()}
                                </div>
                            </div>
                            <div className={clsx(
                                "rounded-lg bg-black/45 border px-2.5 py-1.5 flex flex-col justify-center items-center",
                                activeChallenge ? "border-rose-500/40" : isTokkun99 ? "border-emerald-500/35" : "border-cyan-900/50"
                            )}>
                                <div className="text-[9px] text-slate-400 uppercase">STATUS</div>
                                {trackStats.isCleared ? (
                                    <span className={clsx(
                                        "text-sm font-black",
                                        activeChallenge
                                            ? "text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.85)]"
                                            : isTokkun99
                                                ? "text-emerald-300 drop-shadow-[0_0_8px_rgba(52,211,153,0.85)]"
                                                : "text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]"
                                    )}>
                                        CLEAR!
                                    </span>
                                ) : (
                                    <span className="text-sm font-bold text-slate-500">READY</span>
                                )}
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="text-xs text-slate-500 py-3">{t.musicSelect.noAudio}</div>
                )}
            </div>

            {/* Card 2: Data Totals & Quick Actions */}
            <div className="rounded-xl bg-[#0b101b]/95 border border-slate-700/80 p-3 flex flex-col gap-2">
                {isTokkun99 ? (
                    <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/35 px-2.5 py-2 text-[11px] text-emerald-200/90 leading-snug">
                        <div className="flex items-center gap-1.5 font-black text-emerald-300 mb-0.5">
                            <Gauge size={13} />
                            <span>PURE SKILL RULES</span>
                        </div>
                        {currentLanguage === 'zh'
                            ? '無主動超能力・保留基礎擦彈、3 格熱量（x1.3）與 1-5 檔變速倍率。'
                            : currentLanguage === 'zh-CN'
                                ? '无主动超能力・保留基础擦弹、3 格热量（x1.3）与 1-5 档变速倍率。'
                                : currentLanguage === 'ja'
                                    ? '超能力なし・基本グレイズ、3ゲージ熱量（x1.3）、ギア1-5変速のみ。'
                                    : 'No superpowers. Base Graze, 3-bar Heat (x1.3) & Gear 1-5 only.'}
                    </div>
                ) : (
                    <>
                        <div className="flex items-center justify-between text-xs bg-black/40 border border-white/5 rounded-lg px-2.5 py-1.5">
                            <span className="text-[10px] font-bold text-slate-400 tracking-wider">DATA</span>
                            <div className="flex items-center gap-3 tabular-nums">
                                <span className="flex items-center gap-1 text-blue-300 font-bold">
                                    <Triangle size={11} className="text-blue-400 fill-blue-500" />
                                    {(resources?.blue || 0).toLocaleString()}
                                </span>
                                {(resources?.yellow || 0) > 0 && (
                                    <span className="flex items-center gap-1 text-yellow-300 font-bold">
                                        <Square size={10} className="text-yellow-400 fill-yellow-500" />
                                        {(resources?.yellow || 0).toLocaleString()}
                                    </span>
                                )}
                                {(resources?.red || 0) > 0 && (
                                    <span className="flex items-center gap-1 text-red-300 font-bold">
                                        <Pentagon size={11} className="text-red-400 fill-red-500" />
                                        {(resources?.red || 0).toLocaleString()}
                                    </span>
                                )}
                            </div>
                        </div>

                        {onOpenStarMap && (
                            <button
                                onClick={() => handleConfirmAction(STARMAP_IDX)}
                                onMouseEnter={() => {
                                    setNavIndex(STARMAP_IDX);
                                    musicManager.playUIHover();
                                }}
                                className={clsx(
                                    "w-full py-2.5 px-3 border border-yellow-400/50 text-yellow-200 bg-yellow-500/15 hover:bg-yellow-500/30 rounded-lg font-mono text-xs font-bold flex items-center justify-center gap-2 transition-all",
                                    navIndex === STARMAP_IDX && "ring-2 ring-white"
                                )}
                            >
                                <Sparkles size={14} />
                                {t.menu.starMap}
                            </button>
                        )}
                    </>
                )}

                <button
                    onClick={() => handleConfirmAction(BACK_IDX)}
                    onMouseEnter={() => setNavIndex(BACK_IDX)}
                    className={clsx(
                        "w-full py-2 border border-red-500/50 text-red-400 bg-red-950/30 hover:bg-red-900/40 rounded-lg font-mono text-xs font-bold transition-all",
                        navIndex === BACK_IDX && "ring-2 ring-white"
                    )}
                >
                    [ ESC / {t.musicSelect.back} ]
                </button>
            </div>
        </div>
    );

    return (
        <CyberDeckShell
            mode="MUSIC_SELECT"
            modeLabel={activeChallenge ? 'CHALLENGE SELECT' : isTokkun99 ? 'TOKKUN 999' : 'TRACK SELECT'}
            mascotBpm={currentTrack?.bpm || 128}
            statusHint={challengeUnlocked
                ? "[A / D / ◀ ▶] SELECT TRACK   |   [W / S / ▲ ▼] TOGGLE CHALLENGE   |   [ENTER] START   |   [ESC] BACK"
                : "[A / D / ARROWS] SELECT TRACK   |   [ENTER] START   |   [ESC] MAIN MENU"}
            sidePanel={musicSidePanel}
        >
            <div className={clsx(
                "relative w-full h-full flex flex-col items-center justify-between py-5 px-4 text-white overflow-hidden transition-colors duration-500",
                activeChallenge
                    ? "bg-gradient-to-b from-[#1a070d] via-[#0b0408] to-[#14070a]"
                    : isTokkun99
                        ? "bg-gradient-to-b from-[#061612] via-[#040a08] to-[#06120e]"
                        : "bg-gradient-to-b from-[#070b14] via-black to-[#070a12]"
            )}>
                {/* Header */}
                <div className="text-center z-20 shrink-0 flex flex-col items-center">
                    <h2 className={clsx(
                        "text-3xl xl:text-4xl font-black italic tracking-tighter",
                        activeChallenge
                            ? "text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-amber-300 to-yellow-200 drop-shadow-[0_0_16px_rgba(244,63,94,0.65)]"
                            : isTokkun99
                                ? "text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-300 drop-shadow-[0_0_14px_rgba(52,211,153,0.55)]"
                                : "text-cyan-400 drop-shadow-[0_0_12px_rgba(34,211,238,0.4)]"
                    )}>
                        {activeChallenge ? challengeLabel : isTokkun99 ? tokkunLabel : t.musicSelect.title}
                    </h2>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        {activeChallenge ? surviveHint : isTokkun99 ? 'PURE SKILL TRAINING // NO SUPERPOWERS' : t.musicSelect.systemText}
                    </div>

                    {/* Challenge Mode Up/Down Toggle Pill (Post-Stage-19 Unlock) */}
                    {challengeUnlocked && (
                        <button
                            type="button"
                            onClick={toggleChallengeMode}
                            className={clsx(
                                "mt-2 px-3.5 py-1 rounded-full font-mono text-[11px] font-black tracking-widest uppercase border flex items-center gap-2 transition-all cursor-pointer",
                                activeChallenge
                                    ? "bg-gradient-to-r from-rose-600/80 to-amber-500/80 border-amber-300 text-white shadow-[0_0_20px_rgba(244,63,94,0.65)]"
                                    : "bg-slate-900/80 border-slate-600/80 text-slate-300 hover:border-rose-400/70 hover:text-rose-200"
                            )}
                        >
                            <ChevronUp size={13} />
                            <Flame size={13} className={activeChallenge ? "text-amber-200 animate-pulse" : "text-rose-400/80"} />
                            <span>{activeChallenge ? `${challengeLabel} ON` : `${challengeLabel} [↑/↓]`}</span>
                            <ChevronDown size={13} />
                        </button>
                    )}
                </div>

                {tracks.length === 0 ? (
                    <div className="flex flex-col items-center gap-6 my-auto">
                        <div className="text-lg font-bold text-gray-300">{t.musicSelect.noAudio}</div>
                        <button
                            onClick={onClose}
                            className="text-gray-400 hover:text-white font-mono text-xs tracking-widest transition-colors"
                        >
                            {t.musicSelect.abortSeq}
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Vinyl Carousel */}
                        <div className="relative w-full flex-1 min-h-0 flex items-center justify-center">
                            <button onClick={handlePrev} className="absolute left-3 z-20 p-3 hover:bg-white/10 rounded-full transition-colors">
                                <ChevronLeft size={44} className="text-cyan-400" />
                            </button>

                            {tracks.map((track, idx) => {
                                if (idx < carouselIndex - 1 || idx > carouselIndex + 1) return null;
                                const isActive = idx === carouselIndex;
                                return (
                                    <div
                                        key={track.id}
                                        className={clsx(
                                            "transition-all duration-500 ease-out absolute transform",
                                            isActive ? "scale-100 opacity-100 z-10" : "scale-75 opacity-35 z-0",
                                            idx < carouselIndex ? "-translate-x-56 xl:-translate-x-64" : "",
                                            idx > carouselIndex ? "translate-x-56 xl:translate-x-64" : "",
                                            isActive ? "translate-x-0" : ""
                                        )}
                                    >
                                        <div className="relative group cursor-pointer" onClick={() => handleConfirmAction(idx)}>
                                            {/* Challenge Mode Fiery Corona + Orbiting Ember Ring VFX on Selected Vinyl */}
                                            {isActive && activeChallenge && (
                                                <>
                                                    <div
                                                        className="pointer-events-none absolute -inset-5 rounded-full blur-md opacity-90 animate-[spin_2.2s_linear_infinite] z-0"
                                                        style={{
                                                            background: 'conic-gradient(from 0deg, #f43f5e, #fb923c, #fde047, #ffffff, #f43f5e, rgba(244,63,94,0.15), #fb923c, #f43f5e)',
                                                        }}
                                                    />
                                                    <div className="pointer-events-none absolute -inset-8 rounded-full border-2 border-dashed border-amber-300/65 animate-[spin_7s_linear_infinite_reverse] z-0" />
                                                    <div className="pointer-events-none absolute -inset-3 rounded-full border border-rose-400/80 shadow-[0_0_55px_rgba(244,63,94,0.85),0_0_95px_rgba(251,191,36,0.45)] animate-pulse z-0" />
                                                </>
                                            )}

                                            {/* Tokkun 99 Tactical Emerald Precision Ring VFX */}
                                            {isActive && isTokkun99 && (
                                                <div className="pointer-events-none absolute -inset-4 rounded-full border-2 border-dashed border-emerald-400/60 shadow-[0_0_40px_rgba(52,211,153,0.45)] animate-[spin_10s_linear_infinite] z-0" />
                                            )}

                                            {isActive && !activeChallenge && showStage20ArrivalGlow && (track.isEndless || track.title.startsWith('20.')) && (
                                                <div className="pointer-events-none absolute -inset-6 rounded-full border-2 border-cyan-300/80 shadow-[0_0_55px_rgba(34,211,238,0.85),0_0_95px_rgba(239,68,68,0.55)] animate-pulse z-0" />
                                            )}
                                            <div className={clsx(
                                                "relative z-10 w-64 h-64 xl:w-72 xl:h-72 rounded-full bg-gray-900 border-8 flex items-center justify-center shadow-[0_0_50px_rgba(0,0,0,0.85)] transition-colors",
                                                isActive && activeChallenge
                                                    ? "border-amber-300 shadow-[0_0_55px_rgba(244,63,94,0.75)]"
                                                    : isActive && isTokkun99
                                                        ? "border-emerald-300 shadow-[0_0_45px_rgba(52,211,153,0.5)]"
                                                        : isActive && showStage20ArrivalGlow && (track.isEndless || track.title.startsWith('20.'))
                                                            ? "border-cyan-200 shadow-[0_0_50px_rgba(34,211,238,0.65)]"
                                                            : isActive && navIndex === idx ? "border-white" : "border-gray-800",
                                                isActive ? (activeChallenge ? "animate-[spin_2.2s_linear_infinite]" : "animate-[spin_4s_linear_infinite]") : ""
                                            )}>
                                                {Array.from({ length: 36 }).map((_, gi) => {
                                                    const insetPx = 4 + gi * 2.4;
                                                    const isLight = gi % 3 === 0;
                                                    const isMid = gi % 3 === 1;
                                                    const borderColor = isLight ? 'rgba(80,80,80,0.5)' : isMid ? 'rgba(50,50,50,0.4)' : 'rgba(65,65,65,0.35)';
                                                    return (
                                                        <div
                                                            key={gi}
                                                            className="absolute rounded-full"
                                                            style={{
                                                                inset: `${insetPx}px`,
                                                                border: `0.5px solid ${borderColor}`,
                                                            }}
                                                        />
                                                    );
                                                })}
                                                <div className={clsx("absolute w-28 h-28 rounded-full flex items-center justify-center bg-gradient-to-br", track.color)}>
                                                    <div className="w-4 h-4 rounded-full bg-black" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}

                            <button onClick={handleNext} className="absolute right-3 z-20 p-3 hover:bg-white/10 rounded-full transition-colors">
                                <ChevronRight size={44} className="text-cyan-400" />
                            </button>
                        </div>

                        {/* Track Title & Play Controls */}
                        <div className="text-center flex flex-col items-center gap-2 w-full z-20 shrink-0 pb-2">
                            <h1 className="text-3xl xl:text-5xl font-black italic tracking-tight text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.45)] max-w-full truncate px-4">
                                {currentTrack.title}
                            </h1>
                            <div className="flex items-center justify-center gap-3 text-cyan-400 font-mono text-xs xl:text-sm">
                                <span className="px-2 py-0.5 border border-cyan-500/50 rounded bg-cyan-900/20 text-[11px]">
                                    {currentTrack.type}
                                </span>
                                <span>{currentTrack.desc}</span>
                            </div>

                            <div className="flex justify-center items-center mt-2 gap-4">
                                <button
                                    onClick={() => handleConfirmAction(PLAY_IDX)}
                                    onMouseEnter={() => setNavIndex(PLAY_IDX)}
                                    className={clsx(
                                        "px-9 py-3 text-white font-bold rounded-full shadow-lg transition-all flex items-center gap-2 z-10",
                                        activeChallenge
                                            ? "bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 shadow-[0_0_25px_rgba(244,63,94,0.55)]"
                                            : isTokkun99
                                                ? "bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 shadow-[0_0_22px_rgba(52,211,153,0.45)]"
                                                : "bg-cyan-600 hover:bg-cyan-500",
                                        getHighlightClass(PLAY_IDX)
                                    )}
                                >
                                    <Play size={22} fill="currentColor" />
                                    {activeChallenge ? `${t.musicSelect.play} • CHALLENGE` : isTokkun99 ? `${t.musicSelect.play} • TOKKUN 999` : t.musicSelect.play}
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </CyberDeckShell>
    );
};
