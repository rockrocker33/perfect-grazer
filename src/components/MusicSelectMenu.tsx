import { useGameStore } from '../game/managers/HeatManager';
import React, { useState, useRef } from 'react';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight, Play, Upload, X, Star } from 'lucide-react';
import { musicManager } from '../game/audio/MusicManager';
import { musicStorage } from '../game/managers/MusicStorageManager';
import * as Tone from 'tone';
import { useMenuNavigation } from '../hooks/useMenuNavigation';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { useGameSaveStore } from '../game/managers/GameSaveStore';
import { ConfirmationModal } from './common/ConfirmationModal';

// Define available tracks
interface Track {
    id: string;
    title: string;
    type: string;
    desc: string;
    color: string;
    file: string | null;
    bpm?: number; // Pre-analyzed BPM
}

// We start with the procedural option, then load others from manifest
export const DEFAULT_TRACKS: Track[] = [
    { id: '01_Neon Space_mp3', title: '01.Neon Space', type: 'DEFAULT_TRACK', desc: 'Synthesized Ambience', color: 'from-purple-500 to-pink-500', file: '/music/01.Neon Space.mp3' },
    { id: '02_Across the city_mp3', title: '02.Across the city', type: 'DEFAULT_TRACK', desc: 'Urban Night Drive', color: 'from-blue-500 to-cyan-500', file: '/music/02.Across the city.mp3' },
    { id: '03_Tokkun99_mp3', title: '03.Tokkun99', type: 'DEFAULT_TRACK', desc: 'High Intensity Training', color: 'from-orange-500 to-red-500', file: '/music/03.Tokkun99.mp3' },
];

interface MusicSelectMenuProps {
    onStart: () => void;
    onClose: () => void;
}

export const MusicSelectMenu: React.FC<MusicSelectMenuProps> = ({ onStart, onClose }) => {
    const [tracks, setTracks] = useState<Track[]>(DEFAULT_TRACKS);
    const [carouselIndex, setCarouselIndex] = useState(0); // Visual Track State
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);

    // --- NAVIGATION LOGIC ---
    const N = tracks.length;
    const IMPORT_IDX = N;
    const PLAY_IDX = N + 1;
    const DELETE_IDX = N + 2;
    const BACK_IDX = N + 3;

    // Helper: Check if delete is available for current track
    const canDelete = (idx: number) => tracks[idx]?.type === 'LOCAL_IMPORT';

    // Dynamic Neighbors Map
    const neighbors = React.useMemo(() => {
        const map: any = {};

        // 1. Tracks (0 to N-1)
        for (let i = 0; i < N; i++) {
            map[i] = {
                left: (i - 1 + N) % N,
                right: (i + 1) % N,
                up: IMPORT_IDX,   // Up -> Import
                down: PLAY_IDX    // Down -> Play
            };
        }

        // 2. Import Button (Top Right)
        map[IMPORT_IDX] = {
            down: carouselIndex, // Return to track
            left: BACK_IDX,      // Move Left -> Back
            right: undefined     // Clamp
        };

        // 3. Play Button (Bottom Center)
        map[PLAY_IDX] = {
            up: carouselIndex,   // Return to track
            right: canDelete(carouselIndex) ? DELETE_IDX : undefined, // Right -> Delete (if exists)
            left: undefined
        };

        // 4. Delete Button (Bottom Right)
        if (canDelete(carouselIndex)) {
            map[DELETE_IDX] = {
                left: PLAY_IDX, // Left -> Play
                up: carouselIndex
            };
        }

        // 5. Back Button (Top Left)
        map[BACK_IDX] = {
            right: IMPORT_IDX, // Right -> Import
            down: carouselIndex
        };

        return map;
    }, [N, carouselIndex, tracks]);

    // Actions Forward Declaration for Hook
    // We delegate to a handler function that we will define below (or hoist here)
    // To avoid circular dependency with 'handleConfirmAction' if we define it later, 
    // we can use a Ref or just define the stub here?
    // Actually, I can put 'handleConfirmAction' logic here if I lift 'onClose' usage etc.
    // Simpler: Just define the hook here, and call a function 'handleConfirm' that I define as a variable?
    // No, variables are block scoped.

    // Solution: useMenuNavigation calls a function 'onConfirm'.
    // I can define 'onConfirm' logic inside the Hook options using a closure over 'tracks / carouselIndex'.
    // But I need to call 'triggerSelection', 'handleImportClick', etc.
    // I should define those helpers FIRST.

    // Actions helpers
    const triggerSelection = async (index: number) => {

        const track = tracks[index];
        if (!track) return;

        try {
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

    const handleImportClick = () => {
        musicManager.playUIClick();
        fileInputRef.current?.click();
    };



    // Placeholder for confirm logic (to be filled by closure if we define hook after interactions?)
    // No, standard React pattern: Define Hook -> Returns { setSelectedIndex }.
    // Then define handlers that use setSelectedIndex.
    // Then pass handlers to Hook? 
    // Wait, Hook needs onConfirm.
    // onConfirm needs to call actions.
    // Actions need setSelectedIndex?
    // Circular?
    // 'handleDeleteClick' needs setSelectedIndex.
    // But 'handleConfirmAction' calls 'handleDeleteClick'.
    // And Hook calls 'handleConfirmAction'.
    // So Hook -> onConfirm -> handleDelete -> setSelectedIndex.
    // This is fine, setSelectedIndex comes from Hook return value which is available in closure... wait, const { setSelectedIndex } = ...
    // variable is not initialized when defining options object passed to function.

    // Fix: onConfirm calls a Mutable Ref? Or just a function defined *inside* the component scope?
    // 'handleConfirmAction' can be defined *before* the hook?
    // Yes, but it can't use 'setNavIndex' (from hook) inside it?
    // Does it need to? 
    // 'handleDelete' needs it.
    // 'triggerSelection' doesn't.
    // 'handleImport' doesn't.

    // So 'handleDelete' is the problem.
    // We can use a ref to hold 'setNavIndex' after hook init?
    // Or just ignore refocusing on delete for now? Explicitly handle it via Ref.

    const setNavIndexRef = useRef<any>(null);

    const handleConfirmAction = (index: number) => {
        if (index < N) {
            triggerSelection(index);
        } else if (index === IMPORT_IDX) {
            handleImportClick();
        } else if (index === PLAY_IDX) {
            triggerSelection(carouselIndex);
        } else if (index === DELETE_IDX) {
            // Open Custom Modal
            setShowDeleteModal(true);
        } else if (index === BACK_IDX) {
            musicManager.playUIClick();
            onClose();
        }
    };

    const { selectedIndex: navIndex, setSelectedIndex: setNavIndex } = useMenuNavigation({
        itemsLength: N + 4,
        onConfirm: (index) => handleConfirmAction(index),
        onCancel: () => { musicManager.playUIClick(); onClose(); },
        initialIndex: 0,
        neighbors
    });

    // Update Ref
    setNavIndexRef.current = setNavIndex;

    // Sync Carousel to Nav ONLY when navigating tracks
    React.useEffect(() => {
        if (navIndex < N) {
            setCarouselIndex(navIndex);
        }
    }, [navIndex, N]);

    // Auto-Fetch Music (Manifest + IndexedDB)
    React.useEffect(() => {
        const loadMusic = async () => {
            try {
                // 1. Load System Manifest
                let systemTracks: Track[] = [];
                try {
                    const manifestRes = await fetch('/music_manifest.json?t=' + Date.now());
                    if (manifestRes.ok) {
                        const manifestData = await manifestRes.json();
                        systemTracks = manifestData.map((t: any) => ({
                            ...t,
                            // Fallback color and type if missing
                            color: t.color || 'from-purple-500 to-pink-600',
                            type: t.type || 'FILE_PLAYBACK'
                        }));
                    }
                } catch (e) {
                    console.warn("Manifest load failed (dev mode?):", e);
                }

                // 2. Load User Imports from DB
                const storedTracks = await musicStorage.getAllTracks();
                const userTracks = storedTracks.map(t => ({
                    id: t.id,
                    title: t.title,
                    type: t.type,
                    desc: t.desc,
                    color: t.color,
                    file: URL.createObjectURL(t.blob) // Create Blob URL from stored Blob
                }));

                setTracks((_) => {
                    // Create a set of existing file paths from DEFAULT_TRACKS to prevent duplicates
                    const defaultFiles = new Set(DEFAULT_TRACKS.map(t => t.file));

                    // Filter system tracks that are already in defaults
                    const uniqueSystemTracks = systemTracks.filter(st => {
                        if (st.file && defaultFiles.has(st.file)) return false;
                        if (st.file && Array.from(defaultFiles).some(df => df && df.endsWith(st.file || ''))) return false;
                        return true;
                    });

                    let allTracks = [...DEFAULT_TRACKS, ...uniqueSystemTracks, ...userTracks];

                    // --- UNLOCK FILTER ---
                    const unlockedIds = useGameSaveStore.getState().unlockedTracks;
                    allTracks = allTracks.filter(t => {
                        // 1. Always show '01'
                        if (t.title.startsWith('01')) return true;
                        // 2. Always show Imports
                        if (t.type === 'LOCAL_IMPORT') return true;
                        // 3. Show if in unlocked list
                        if (unlockedIds.includes(t.id)) return true;

                        // Hide otherwise
                        return false;
                    });

                    return allTracks;
                });
            } catch (err) {
                console.warn("Failed to load music:", err);
            }
        };
        loadMusic();
    }, []);

    const handleNext = () => {
        if (navIndex < N) musicManager.playUISwipe();
        setNavIndex((prev) => (prev + 1) % N);
    };
    const handlePrev = () => {
        if (navIndex < N) musicManager.playUISwipe();
        setNavIndex((prev) => (prev - 1 + N) % N);
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const storedTrack = await musicStorage.saveTrack(file);
            const objectUrl = URL.createObjectURL(storedTrack.blob);
            const newTrack: Track = {
                id: storedTrack.id, title: storedTrack.title, type: storedTrack.type, desc: storedTrack.desc, color: storedTrack.color, file: objectUrl
            };
            setTracks(prev => [...prev, newTrack]);
            const newIdx = tracks.length; // Index of new track
            setCarouselIndex(newIdx);
            setNavIndex(newIdx);
        } catch (err) {
            console.error("Failed to save imported track:", err);
            alert("Failed to save track to storage.");
        }
    };

    const getHighlightClass = (idx: number) => {
        return navIndex === idx ? "ring-2 ring-white scale-110 shadow-lg bg-cyan-800" : "opacity-80 hover:opacity-100";
    };

    const { t } = useLanguageStore();
    const scores = useGameSaveStore(state => state.scores);

    // Safe Access for Empty State
    const currentTrack = tracks[carouselIndex]; // Can be undefined
    const trackStats = currentTrack ? (scores[currentTrack.id] || { highScore: 0, maxSurvivalTime: 0 }) : { highScore: 0, maxSurvivalTime: 0 };

    // Star Logic
    const getRatingColor = (ms: number) => {
        if (ms >= 90000) return "text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]"; // Gold
        if (ms >= 60000) return "text-gray-300 drop-shadow-[0_0_5px_rgba(209,213,219,0.8)]"; // Silver
        if (ms >= 30000) return "text-orange-400 drop-shadow-[0_0_5px_rgba(251,146,60,0.8)]"; // Bronze
        return "text-gray-800"; // Empty
    };

    const isStarFilled = (ms: number) => ms >= 30000;

    // Format Time Helper
    const formatTime = (ms: number) => {
        const mins = Math.floor(ms / 60000);
        const secs = Math.floor((ms % 60000) / 1000);
        const msecs = Math.floor((ms % 1000) / 10);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${msecs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/95 text-white overflow-hidden">

            <input type="file" ref={fileInputRef} className="hidden" accept="audio/*" onChange={handleFileChange} />

            {/* Header */}
            <div className="absolute top-8 left-0 right-0 text-center pointer-events-none">
                <h2 className="text-4xl font-black italic tracking-tighter text-cyan-500">{t.musicSelect.title}</h2>
                <div className="text-xs font-mono text-gray-500 mt-2 flex justify-center gap-4">
                    <span>{t.musicSelect.systemText}</span>
                </div>
            </div>

            {tracks.length === 0 ? (
                <div className="flex flex-col items-center gap-8 animate-in fade-in zoom-in duration-500 mt-32">
                    <div className="p-8 border-2 border-dashed border-gray-700 rounded-xl bg-gray-900/50 flex flex-col items-center text-center max-w-md">
                        <Upload size={48} className="text-cyan-600 mb-4 animate-bounce" />
                        <h3 className="text-xl font-bold text-gray-300 mb-2">{t.musicSelect.noAudio}</h3>
                        <p className="text-sm text-gray-500 mb-6 font-mono">
                            {t.musicSelect.reqAudio}
                        </p>
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className="px-6 py-3 bg-cyan-700 hover:bg-cyan-600 text-white font-bold rounded flex items-center gap-2 transition-all hover:scale-105 shadow-[0_0_20px_rgba(6,182,212,0.3)]"
                        >
                            <Upload size={20} />
                            {t.musicSelect.importFile}
                        </button>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-500 hover:text-white flex items-center gap-2 font-mono text-xs tracking-widest mt-8 transition-colors"
                    >
                        {t.musicSelect.abortSeq}
                    </button>
                </div>
            ) : (
                <>

                    {/* UPPER LEFT BUTTON (BACK) */}
                    <button
                        onClick={() => handleConfirmAction(BACK_IDX)}
                        onMouseEnter={() => setNavIndex(BACK_IDX)}
                        className={`absolute top-8 left-8 p-2 border border-red-500/50 text-red-500 rounded z-50 font-mono text-sm transition-all ${getHighlightClass(BACK_IDX)}`}
                    >
                        [ ESC / {t.musicSelect.back} ]
                    </button>

                    {/* UPPER RIGHT BUTTON (IMPORT) */}
                    <button
                        onClick={() => handleConfirmAction(IMPORT_IDX)}
                        onMouseEnter={() => setNavIndex(IMPORT_IDX)}
                        className={`absolute top-8 right-8 px-4 py-2 border border-green-500/50 text-green-500 rounded z-50 font-mono text-sm flex items-center gap-2 transition-all ${getHighlightClass(IMPORT_IDX)}`}
                    >
                        <Upload size={16} />
                        {t.musicSelect.import}
                    </button>

                    {/* Carousel - Tweaked Scale/Pos */}
                    {/* Added -translate-y-12 to move UP. Reduced width/height via scale-90 on wrapper below */}
                    <div className="relative w-full max-w-4xl h-[400px] flex items-center justify-center mb-32 -translate-y-12">
                        <button onClick={handlePrev} className="absolute left-4 z-20 p-4 hover:bg-white/10 rounded-full transition-colors">
                            <ChevronLeft size={48} className="text-cyan-400" />
                        </button>

                        {tracks.map((track, idx) => {
                            if (idx < carouselIndex - 1 || idx > carouselIndex + 1) return null;
                            const isActive = idx === carouselIndex;
                            return (
                                <div
                                    key={track.id}
                                    className={clsx(
                                        "transition-all duration-500 ease-out absolute transform",
                                        isActive ? "scale-105 opacity-100 z-10" : "scale-75 opacity-40 z-0", // Magnified Active Track (105%)
                                        idx < carouselIndex ? "-translate-x-64" : "",
                                        idx > carouselIndex ? "translate-x-64" : "",
                                        isActive ? "translate-x-0" : ""
                                    )}
                                >
                                    <div className="relative group cursor-pointer" onClick={() => handleConfirmAction(idx)}>
                                        <div className={clsx(
                                            "w-80 h-80 rounded-full bg-gray-900 border-8 flex items-center justify-center shadow-[0_0_50px_rgba(0,0,0,0.8)] transition-colors",
                                            isActive && navIndex === idx ? "border-white" : "border-gray-800",
                                            isActive ? "animate-[spin_4s_linear_infinite]" : ""
                                        )}>
                                            <div className="absolute inset-2 border-2 border-gray-800 rounded-full opacity-50" />
                                            <div className="absolute inset-4 border-2 border-gray-800 rounded-full opacity-50" />
                                            <div className="absolute inset-8 border-2 border-gray-800 rounded-full opacity-50" />
                                            <div className="absolute inset-12 border-2 border-gray-800 rounded-full opacity-50" />
                                            <div className="absolute inset-16 border-2 border-gray-800 rounded-full opacity-50" />
                                            <div className={clsx("absolute w-32 h-32 rounded-full flex items-center justify-center bg-gradient-to-br", track.color)}>
                                                <div className="w-4 h-4 rounded-full bg-black" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        <button onClick={handleNext} className="absolute right-4 z-20 p-4 hover:bg-white/10 rounded-full transition-colors">
                            <ChevronRight size={48} className="text-cyan-400" />
                        </button>
                    </div>

                    {/* Info Panel & Bottom Buttons */}
                    <div className="absolute bottom-12 text-center animate-fade-in-up flex flex-col items-center gap-2 w-full pointer-events-none">

                        {/* STATS DISPLAY */}
                        <div className="flex gap-8 text-cyan-500 font-mono text-sm tracking-widest bg-black/50 px-6 py-2 rounded-full border border-cyan-900/50 backdrop-blur-sm mb-2">
                            <div className="flex flex-col items-center">
                                <span className="text-[10px] text-gray-500">{t.musicSelect.highScore}</span>
                                <span className="text-xl font-bold">{trackStats.highScore.toLocaleString()}</span>
                            </div>
                            <div className="w-px bg-cyan-900/50" />
                            <div className="flex flex-col items-center">
                                <span className="text-[10px] text-gray-500 flex items-center gap-1">
                                    {t.musicSelect.maxSurvival}
                                </span>
                                <div className="flex items-center gap-2">
                                    <Star
                                        size={16}
                                        className={getRatingColor(trackStats.maxSurvivalTime)}
                                        fill={isStarFilled(trackStats.maxSurvivalTime) ? "currentColor" : "none"}
                                    />
                                    <span className="text-xl font-bold">{formatTime(trackStats.maxSurvivalTime)}</span>
                                </div>
                            </div>
                        </div>

                        <h1 className="text-5xl font-black italic mb-1 tracking-tight text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]">
                            {currentTrack.title}
                        </h1>
                        <div className="flex items-center justify-center gap-4 text-cyan-400 font-mono">
                            <span className="px-2 py-1 border border-cyan-500/50 rounded bg-cyan-900/20 text-xs">
                                {currentTrack.type}
                            </span>
                            <span>{currentTrack.desc}</span>
                        </div>

                        {/* BOTTOM BUTTONS CONTAINER */}
                        <div className="relative w-full flex justify-center items-center mt-4 h-16 gap-4 pointer-events-auto">
                            {/* PLAY BUTTON (N+1) */}
                            <button
                                onClick={() => handleConfirmAction(PLAY_IDX)}
                                onMouseEnter={() => setNavIndex(PLAY_IDX)}
                                className={`px-8 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-full shadow-lg transition-all flex items-center gap-2 z-10 ${getHighlightClass(PLAY_IDX)}`}
                            >
                                <Play size={24} fill="currentColor" />
                                {t.musicSelect.play}
                            </button>

                            {/* DELETE BUTTON (N+2) - Conditional */}
                            {canDelete(carouselIndex) && (
                                <button
                                    onClick={() => handleConfirmAction(DELETE_IDX)}
                                    onMouseEnter={() => setNavIndex(DELETE_IDX)}
                                    className={`p-3 rounded-full bg-red-500/20 border-2 border-red-500 text-red-500 transition-all z-20 ${getHighlightClass(DELETE_IDX)}`}
                                    title={t.musicSelect.delete}
                                >
                                    <X size={20} />
                                </button>
                            )}
                        </div>
                    </div>

                    {tracks.length === 1 && (
                        <div className="absolute bottom-4 text-gray-500 text-xs font-mono animate-pulse">
                            {t.musicSelect.tip}
                        </div>
                    )}

                    <ConfirmationModal
                        isOpen={showDeleteModal}
                        title={t.musicSelect.confirmDelete}
                        message={t.musicSelect.confirmDeleteMessage}
                        confirmLabel={t.musicSelect.delete}
                        isDanger={true}
                        onCancel={() => setShowDeleteModal(false)}
                        onConfirm={() => {
                            const track = tracks[carouselIndex];
                            if (track) {
                                musicStorage.deleteTrack(track.id).then(() => {
                                    const newTracks = tracks.filter(t => t.id !== track.id);
                                    setTracks(newTracks);
                                    const newIdx = Math.min(carouselIndex, newTracks.length - 1);
                                    setCarouselIndex(newIdx);
                                    // Also update navigation index
                                    if (setNavIndexRef.current) setNavIndexRef.current(newIdx);
                                });
                            }
                            setShowDeleteModal(false);
                        }}
                    />
                </>
            )}
        </div >
    );
};
