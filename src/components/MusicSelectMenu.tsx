import { useGameStore } from '../game/managers/HeatManager';
import React, { useState } from 'react';
import clsx from 'clsx';
import { Play, ChevronLeft, ChevronRight, Triangle, Square, Pentagon, Sparkles } from 'lucide-react';
import { CyberDeckShell } from './CyberDeckShell';
import { musicManager } from '../game/audio/MusicManager';
import * as Tone from 'tone';
import { useMenuNavigation } from '../hooks/useMenuNavigation';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { useGameSaveStore } from '../game/managers/GameSaveStore';
import { StatsHelper } from '../game/data/StatsHelper';
import { getBuiltInLevelConfig } from '../game/data/BuiltInLevels';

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
}

export const MusicSelectMenu: React.FC<MusicSelectMenuProps> = ({ onStart, onClose, onOpenStarMap, initialTrackId = null }) => {
    const [tracks, setTracks] = useState<Track[]>(DEFAULT_TRACKS);
    const [carouselIndex, setCarouselIndex] = useState(0); // Visual Track State
    const [showStage20ArrivalGlow, setShowStage20ArrivalGlow] = useState(Boolean(initialTrackId));

    // --- NAVIGATION LOGIC ---
    const N = tracks.length;
    const PLAY_IDX = N;
    const STARMAP_IDX = N + 1;
    const BACK_IDX = N + 2;

    // Dynamic Neighbors Map
    const neighbors = React.useMemo(() => {
        const map: any = {};

        // 1. Tracks (0 to N-1)
        for (let i = 0; i < N; i++) {
            map[i] = {
                left: (i - 1 + N) % N,
                right: (i + 1) % N,
                up: onOpenStarMap ? STARMAP_IDX : BACK_IDX,
                down: PLAY_IDX
            };
        }

        // 2. Play Button (Bottom Center)
        map[PLAY_IDX] = {
            up: carouselIndex,
            right: onOpenStarMap ? STARMAP_IDX : BACK_IDX,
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
            up: onOpenStarMap ? STARMAP_IDX : carouselIndex,
            left: carouselIndex,
            down: undefined
        };

        return map;
    }, [N, carouselIndex, onOpenStarMap]);

    // Actions helpers
    const triggerSelection = async (index: number) => {
        const track = tracks[index];
        if (!track) return;

        try {
            musicManager.stopTrackPreview(100);
            await Tone.start();
            if (Tone.context.state !== 'running') await Tone.context.resume();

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

                const filtered = baseSystemTracks.filter(t => {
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
    }, [initialTrackId]);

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

    const { t } = useLanguageStore();
    const scores = useGameSaveStore(state => state.scores);
    const resources = useGameSaveStore(state => state.resources);

    // Safe Access for Empty State
    const currentTrack = tracks[carouselIndex]; // Can be undefined
    const trackStats = currentTrack ? (scores[currentTrack.id] || { highScore: 0, isCleared: false }) : { highScore: 0, isCleared: false };
    const trackAllowedResources = currentTrack
        ? (getBuiltInLevelConfig(currentTrack.id)?.allowedResources ?? ['blue', 'yellow', 'red'])
        : ['blue'];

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
            <div className="rounded-xl bg-[#0b101b]/95 border border-cyan-500/40 p-3 shadow-[0_0_16px_rgba(34,211,238,0.12)]">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-bold tracking-[0.2em] text-cyan-400 uppercase">SELECTED TRACK</span>
                    {currentTrack && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
                            {currentTrack.bpm || 128} BPM
                        </span>
                    )}
                </div>

                {currentTrack ? (
                    <>
                        <div className="text-base xl:text-lg font-black text-white truncate" title={currentTrack.title}>
                            {currentTrack.title}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                            <div className="text-[11px] text-slate-400 truncate">{currentTrack.desc}</div>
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
                        </div>

                        <div className="grid grid-cols-2 gap-2 mt-2.5 pt-2 border-t border-white/10">
                            <div className="rounded-lg bg-black/45 border border-cyan-900/50 px-2.5 py-1.5">
                                <div className="text-[9px] text-slate-400 uppercase">{t.musicSelect.highScore}</div>
                                <div className="text-sm xl:text-base font-black text-cyan-300 tabular-nums truncate">
                                    {trackStats.highScore.toLocaleString()}
                                </div>
                            </div>
                            <div className="rounded-lg bg-black/45 border border-cyan-900/50 px-2.5 py-1.5 flex flex-col justify-center items-center">
                                <div className="text-[9px] text-slate-400 uppercase">STATUS</div>
                                {trackStats.isCleared ? (
                                    <span className="text-sm font-black text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]">CLEAR!</span>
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
            modeLabel="TRACK SELECT"
            mascotBpm={currentTrack?.bpm || 128}
            statusHint="[A / D / ARROWS] SELECT TRACK   |   [ENTER] START   |   [ESC] MAIN MENU"
            sidePanel={musicSidePanel}
        >
            <div className="relative w-full h-full flex flex-col items-center justify-between py-6 px-4 bg-gradient-to-b from-[#070b14] via-black to-[#070a12] text-white overflow-hidden">
                {/* Header */}
                <div className="text-center pointer-events-none z-20 shrink-0">
                    <h2 className="text-3xl xl:text-4xl font-black italic tracking-tighter text-cyan-400 drop-shadow-[0_0_12px_rgba(34,211,238,0.4)]">
                        {t.musicSelect.title}
                    </h2>
                    <div className="text-[11px] font-mono text-slate-500 mt-1">
                        {t.musicSelect.systemText}
                    </div>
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
                                            {isActive && showStage20ArrivalGlow && (track.isEndless || track.title.startsWith('20.')) && (
                                                <div className="pointer-events-none absolute -inset-6 rounded-full border-2 border-cyan-300/80 shadow-[0_0_55px_rgba(34,211,238,0.85),0_0_95px_rgba(239,68,68,0.55)] animate-pulse z-0" />
                                            )}
                                            <div className={clsx(
                                                "relative z-10 w-64 h-64 xl:w-72 xl:h-72 rounded-full bg-gray-900 border-8 flex items-center justify-center shadow-[0_0_50px_rgba(0,0,0,0.85)] transition-colors",
                                                isActive && showStage20ArrivalGlow && (track.isEndless || track.title.startsWith('20.'))
                                                    ? "border-cyan-200 shadow-[0_0_50px_rgba(34,211,238,0.65)]"
                                                    : isActive && navIndex === idx ? "border-white" : "border-gray-800",
                                                isActive ? "animate-[spin_4s_linear_infinite]" : ""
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
                                    className={`px-9 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-full shadow-lg transition-all flex items-center gap-2 z-10 ${getHighlightClass(PLAY_IDX)}`}
                                >
                                    <Play size={22} fill="currentColor" />
                                    {t.musicSelect.play}
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </CyberDeckShell>
    );
};
