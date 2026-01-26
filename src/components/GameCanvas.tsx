import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { gameConfig } from '../game/config';
import MainScene from '../game/scenes/MainScene';
import { GameHUD } from './GameHUD';
import { PauseMenu } from './PauseMenu';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { musicManager } from '../game/audio/MusicManager';
import { useGameStore } from '../game/managers/HeatManager';
import { useGameSaveStore } from '../game/managers/GameSaveStore';
import { useLevelConfigStore } from '../game/managers/LevelConfigStore';

import { SettlementScreen } from './SettlementScreen';

// ... imports remain ...

export const GameCanvas: React.FC<{
    onReturnToMenu: () => void;
    onUpgrade: () => void;
    initialMode?: 'PLAY' | 'SETTLEMENT';
}> = ({ onReturnToMenu, onUpgrade, initialMode = 'PLAY' }) => {
    const gameRef = useRef<Phaser.Game | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // UI States
    const [grazeTutorialActive, setGrazeTutorialActive] = React.useState(false);
    const [introTutorialActive, setIntroTutorialActive] = React.useState(false);
    const [waitingForStart, setWaitingForStart] = React.useState(false);

    // Settlement State
    const [settlementData, setSettlementData] = React.useState<{
        survivalTime: number;
        survivalScore: number;
        grazeScore: number;
        plasmaScore: number; // NEW
        isNewRecord: boolean; // Score Record
        isNewTimeRecord: boolean; // Time Record
    } | null>(null);
    const [restoredSettlement, setRestoredSettlement] = React.useState(false);


    const { t } = useLanguageStore();
    const { tutorials, markTutorialSeen, setLastSettlementResult, lastSettlementResult } = useGameSaveStore();

    // Helper to Reset UI Store (Heat/Score/etc)
    const resetGameStore = () => {
        useGameStore.getState().setHeat(0);
        useGameStore.getState().setScore(0);
        useGameStore.getState().setSplitScores(0, 0);
        // Reset Multipliers (Total, Heat, Flash, Overload)
        useGameStore.getState().setMultipliers(1.0, 1.0, 1.0, 1.0);
    };

    // Start Game Helper
    const handleStartGame = () => {
        // Block if Settlement
        if (settlementData) return;

        if (waitingForStart && !grazeTutorialActive && !introTutorialActive) {
            // RESET STORE AGAIN ON START (Double safety for Buffer Screen exit)
            resetGameStore();

            if (gameRef.current) {
                const mainScene = gameRef.current.scene.getScene('MainScene') as any;
                if (mainScene && mainScene.startGame) {
                    mainScene.startGame();
                    setWaitingForStart(false);
                }
            }
        }
    };

    useEffect(() => {
        // RESET STORE ON MOUNT (Ensure clean slate before game logic starts)
        resetGameStore();

        // Restore Settlement if requested (RUN ONCE)
        if (initialMode === 'SETTLEMENT' && lastSettlementResult) {
            console.log("Restoring Settlement Data...");
            setSettlementData(lastSettlementResult as any); // Cast to allow new fields if old storage misses them
            setRestoredSettlement(true);
            setWaitingForStart(true); // Ensure game is in waiting state underneath
        }
    }, []);

    useEffect(() => {
        // Game Over Listener
        const handleGameOver = (e: CustomEvent) => {
            console.log("Game Over Event Received:", e.detail);
            const { survivalTime, survivalScore, grazeScore, plasmaScore, isNewRecord, isNewTimeRecord } = e.detail;
            console.log("GameCanvas: Handling Game Over", { survivalScore, grazeScore, plasmaScore });

            const finalSurvivalScore = survivalScore || 0;
            const finalGrazeScore = grazeScore || 0;
            const finalPlasmaScore = plasmaScore || 0;
            const totalScore = finalSurvivalScore + finalGrazeScore + finalPlasmaScore;

            // Check Next Level
            const nextLevelCb = calculateNextLevel(totalScore);
            setNextLevelCallback(() => nextLevelCb); // Store function in state (wrap in fn to avoid immediate exec if React thinks it's a functional update)

            const result = {
                survivalTime: survivalTime || 0,
                survivalScore: finalSurvivalScore,
                grazeScore: finalGrazeScore,
                plasmaScore: finalPlasmaScore,
                isNewRecord: !!isNewRecord,
                isNewTimeRecord: !!isNewTimeRecord
            };

            setSettlementData(result);
            setLastSettlementResult(result); // Persist for Upgrade Return

            // RESET STORE ON ENTERING SETTLEMENT
            resetGameStore();
        };
        window.addEventListener('game:over', handleGameOver as EventListener);

        // ... existing listeners ...
        // Graze Tutorial Listener
        const handleTutorialStart = () => {
            setGrazeTutorialActive(true);
            window.dispatchEvent(new CustomEvent('game:tutorial-open'));
        };
        window.addEventListener('game:tutorial-graze', handleTutorialStart);

        // Intro Tutorial Check
        if (!tutorials.introSeen) {
            // Delay slightly to let game load
            setTimeout(() => {
                setIntroTutorialActive(true);
                window.dispatchEvent(new CustomEvent('game:tutorial-open'));
            }, 500);
        }

        // Waiting For Start Listener
        const handleWaitingStart = () => setWaitingForStart(true);
        window.addEventListener('game:waiting-start', handleWaitingStart);

        // Return To Menu Listener (from Scene 'E' key)
        const handleReturnMenu = () => {
            onReturnToMenu();
        };
        window.addEventListener('game:return-menu', handleReturnMenu);

        // Global Key Listener for Start & Tutorials
        const handleKeyDown = (e: KeyboardEvent) => {
            // 1. INTRO TUTORIAL
            if (introTutorialActive) {
                if (['KeyJ', 'Space', 'Enter', 'NumpadEnter'].includes(e.code) || e.key.toLowerCase() === 'j') {
                    setIntroTutorialActive(false);
                    markTutorialSeen('introSeen');
                    window.dispatchEvent(new CustomEvent('game:tutorial-close'));
                    musicManager.playUIClick();
                }
                return;
            }

            // 2. GRAZE TUTORIAL
            if (grazeTutorialActive) {
                if (['KeyJ', 'Space', 'Enter', 'NumpadEnter'].includes(e.code) || e.key.toLowerCase() === 'j') {
                    setGrazeTutorialActive(false);
                    window.dispatchEvent(new CustomEvent('game:tutorial-close'));
                    musicManager.playUIClick();
                }
                return;
            }

            // 3. START GAME
            handleStartGame();
        };
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('game:over', handleGameOver as EventListener);
            window.removeEventListener('game:tutorial-graze', handleTutorialStart);
            window.removeEventListener('game:waiting-start', handleWaitingStart);
            window.removeEventListener('game:return-menu', handleReturnMenu);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [waitingForStart, grazeTutorialActive, introTutorialActive, tutorials.introSeen, onReturnToMenu, settlementData]);

    // --- TRACK MANAGEMENT (NEXT LEVEL) ---
    const [allTracks, setAllTracks] = React.useState<any[]>([]);
    const [nextLevelCallback, setNextLevelCallback] = React.useState<(() => void) | undefined>(undefined);

    useEffect(() => {
        // Load Tracks for Next Level Logic
        const loadTracks = async () => {
            try {
                // 1. Defaults (Hardcoded to avoid import cycles, or use known list)
                // We'll mimic the structure from MusicSelectMenu
                const defaults = [
                    { id: 'neon_space', title: '01.Neon Space', file: '/music/01.Neon Space.mp3' },
                    { id: 'across_the_city', title: '02.Across the city', file: '/music/02.Across the city.mp3' },
                    { id: 'tokkun99', title: '03.Tokkun99', file: '/music/03.Tokkun99.mp3' },
                ];

                // 2. Manifest
                let manifest = [];
                try {
                    const res = await fetch('/music_manifest.json');
                    if (res.ok) manifest = await res.json();
                } catch (e) { console.warn("Manifest miss", e); }

                // 3. User Imports (IndexedDB) -- Optional, user usually imports custom songs which don't have numbers
                // But we should include them if they happen to match?
                // For now, focus on Built-in progression 01 -> 02 -> ...

                const merged = [...defaults, ...manifest];
                setAllTracks(merged);

                // RESTORE NEXT LEVEL BUTTON IF NEEDED
                // We do this here because we need 'merged' tracks to be available
                if (initialMode === 'SETTLEMENT') {
                    const last = useGameSaveStore.getState().lastSettlementResult;
                    if (last) {
                        const totalScore = (last.survivalScore || 0) + (last.grazeScore || 0);

                        // Re-implement calculation inline or define helper outside?
                        // calculateNextLevel depends on 'allTracks' which is not state yet here. uses 'merged'.
                        // We can't call calculateNextLevel because it uses 'allTracks' state, which isn't updated yet in this closure.
                        // So we copy logic:

                        const currentTrackId = musicManager.getCurrentTrackId();
                        const config = useLevelConfigStore.getState().getConfig(currentTrackId);
                        const clearScore = config.clearScore || 3000;

                        if (totalScore >= clearScore) {
                            const currentTrack = merged.find(t => t.id === currentTrackId);
                            if (currentTrack) {
                                const match = currentTrack.title.match(/^(\d+)\./);
                                if (match) {
                                    const currentNum = parseInt(match[1]);
                                    const nextPrefix = (currentNum + 1).toString().padStart(2, '0') + ".";
                                    const nextTrack = merged.find(t => t.title.startsWith(nextPrefix));
                                    if (nextTrack) {
                                        console.log(`[GameCanvas] Restored Next Level Button: ${nextTrack.title}`);
                                        setNextLevelCallback(() => () => {
                                            console.log(`[GameCanvas] Advancing to ${nextTrack.title}...`);
                                            musicManager.setPendingTrack(nextTrack.id, nextTrack.file);
                                            handleRetry();
                                        });
                                    }
                                }
                            }
                        }
                    }
                }

            } catch (e) { console.warn("Track Load Failed", e); }
        };
        loadTracks();
    }, []);

    const calculateNextLevel = (currentScore: number) => {
        const currentTrackId = musicManager.getCurrentTrackId();
        // Get Config for Clear Score
        const config = useLevelConfigStore.getState().getConfig(currentTrackId);
        const clearScore = config.clearScore || 3000;

        if (currentScore >= clearScore) {
            console.log(`[GameCanvas] Level Cleared! (${currentScore} >= ${clearScore})`);

            // Find Current Number
            // We need the Title. MusicManager doesn't expose title directly easily, 
            // but we can find it in our `allTracks` list by ID.
            const currentTrack = allTracks.find(t => t.id === currentTrackId);
            if (!currentTrack) {
                console.warn(`Current track ${currentTrackId} not found in list.`);
                return undefined;
            }

            const match = currentTrack.title.match(/^(\d+)\./);
            if (match) {
                const currentNum = parseInt(match[1]);
                const nextNum = currentNum + 1;
                const nextPrefix = nextNum.toString().padStart(2, '0') + ".";

                // Find Next Track (Title starts with "02." etc)
                const nextTrack = allTracks.find(t => t.title.startsWith(nextPrefix));

                if (nextTrack) {
                    console.log(`[GameCanvas] Next Track Found: ${nextTrack.title}`);
                    // 1. Unlock
                    useGameSaveStore.getState().unlockTrack(nextTrack.id);

                    // 2. Return Callback
                    return () => {
                        console.log(`[GameCanvas] Advancing to ${nextTrack.title}...`);
                        musicManager.setPendingTrack(nextTrack.id, nextTrack.file);
                        handleRetry(); // Restart Game with new PENDING track
                    };
                }
            }
        }
        return undefined;
    };


    // Handlers
    const handleRetry = () => {
        console.log("Handle Retry Triggered");
        setSettlementData(null);
        setRestoredSettlement(false);

        // If we are restored/waiting (screen masked), we start directly.
        // Otherwise we dispatch to running game.
        if (waitingForStart && gameRef.current) {
            const mainScene = gameRef.current.scene.getScene('MainScene') as any;
            if (mainScene && mainScene.startGame) {
                mainScene.startGame();
                setWaitingForStart(false);
            }
        } else {
            window.dispatchEvent(new CustomEvent('game:trigger-restart'));
        }
    };

    const handleMainMenu = () => {
        setSettlementData(null);
        onReturnToMenu();
    };

    const handleUpgrade = () => {
        setSettlementData(null);
        onUpgrade();
    };


    // Beat Sync Visuals
    const [beatPulse, setBeatPulse] = React.useState(false);

    // ... existing initialization ...

    useEffect(() => {
        if (!containerRef.current) return;

        // 1. Initialize Phaser Game
        if (!gameRef.current) {
            const config = {
                ...gameConfig,
                parent: containerRef.current,
                scene: [MainScene],
            };
            gameRef.current = new Phaser.Game(config);
        }

        // 2. Beat Sync Listener
        const handleAudioEvent = (type: string, _intensity: number) => {
            if (type === 'BEAT') {
                setBeatPulse(true);
                setTimeout(() => setBeatPulse(false), 100);
            }
        };

        musicManager.onAudioEvent(handleAudioEvent);

        return () => {
            musicManager.removeAudioListener(handleAudioEvent);
            // STOP MUSIC if leaving game view
            musicManager.stop();
            if (gameRef.current) {
                gameRef.current.destroy(true);
                gameRef.current = null;
            }
        };
    }, []);

    return (
        <div className="relative w-full h-full">
            <div
                ref={containerRef}
                className={`w-full h-full flex justify-center items-center bg-black focus:outline-none transition-all duration-75 ${beatPulse ? 'border-[1px] border-gray-500 shadow-[0_0_15px_rgba(100,100,100,0.3)]' : 'border-[1px] border-gray-800'
                    }`}
                tabIndex={0}
                onClick={() => {
                    if (containerRef.current) containerRef.current.focus();
                }}
                onMouseEnter={() => {
                    if (containerRef.current) containerRef.current.focus();
                }}
            />
            <GameHUD gameRef={gameRef} />

            {/* SETTLEMENT SCREEN */}
            {settlementData && (
                <SettlementScreen
                    survivalTimeMs={settlementData.survivalTime}
                    survivalScore={settlementData.survivalScore}
                    grazeScore={settlementData.grazeScore}
                    plasmaScore={settlementData.plasmaScore || 0}
                    isNewRecord={settlementData.isNewRecord}
                    isNewTimeRecord={settlementData.isNewTimeRecord}
                    onRetry={handleRetry}
                    onMainMenu={handleMainMenu}
                    onUpgrade={handleUpgrade}
                    onNextLevel={nextLevelCallback}
                    initialSkipped={restoredSettlement}
                />
            )}

            <PauseMenu />



            {/* Start Overlay */}
            {waitingForStart && !grazeTutorialActive && !introTutorialActive && (
                <div
                    onClick={handleStartGame}
                    className="absolute inset-0 z-[50] flex flex-col items-center justify-center cursor-pointer bg-black/40 backdrop-blur-[2px]"
                >
                    {/* Decorative Box */}
                    <div className="relative border-y-2 border-cyan-500/50 bg-black/60 p-12 w-full max-w-3xl flex flex-col items-center shadow-[0_0_50px_rgba(6,182,212,0.2)]">
                        {/* Scanline BG */}
                        <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(6,182,212,0.1)_50%)] bg-[length:100%_4px] pointer-events-none" />

                        <h1 className="cyber-title !text-8xl mb-4 animate-pulse">
                            SYSTEM READY
                        </h1>

                        <div className="flex items-center gap-4 mt-4">
                            <div className="h-[2px] w-12 bg-magenta-500 shadow-[0_0_10px_#ff00ff]" />
                            <p className="font-mono text-cyan-400 tracking-[0.5em] text-sm animate-bounce">
                                [ PRESS ANY KEY TO INITIALIZE ]
                            </p>
                            <div className="h-[2px] w-12 bg-magenta-500 shadow-[0_0_10px_#ff00ff]" />
                        </div>

                        {/* Corner Accents */}
                        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-white/50" />
                        <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-white/50" />
                        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-white/50" />
                        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-white/50" />
                    </div>
                </div>
            )}
            {introTutorialActive && (
                <div className="absolute inset-0 z-[70] flex items-center justify-center bg-black/95 backdrop-blur-md animate-fade-in">
                    <div className="bg-gray-900 border-2 border-cyan-500 rounded-lg p-8 max-w-2xl w-full shadow-[0_0_50px_rgba(6,182,212,0.4)] text-center">
                        <h2 className="text-4xl font-black text-cyan-400 mb-6 font-mono border-b border-gray-700 pb-4 tracking-tighter italic">
                            {t.tutorial.intro.title}
                        </h2>

                        <div className="grid grid-cols-2 gap-8 mb-8 text-left">
                            <div className="bg-black/50 p-6 rounded border border-gray-800">
                                <h3 className="text-xl font-bold text-yellow-400 mb-4 flex items-center gap-2">
                                    <span className="w-8 h-8 rounded bg-yellow-900/50 flex items-center justify-center text-sm border border-yellow-500">WASD</span>
                                    {t.tutorial.intro.movementTitle}
                                </h3>
                                <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
                                    {t.tutorial.intro.movementDesc}
                                </p>
                            </div>

                            <div className="bg-black/50 p-6 rounded border border-gray-800">
                                <h3 className="text-xl font-bold text-magenta-500 mb-4 flex items-center gap-2">
                                    <span className="w-8 h-8 rounded bg-magenta-900/50 flex items-center justify-center text-sm border border-magenta-500">PTS</span>
                                    {t.tutorial.intro.scoringTitle}
                                </h3>
                                <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
                                    {t.tutorial.intro.scoringDesc}
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={() => {
                                setIntroTutorialActive(false);
                                markTutorialSeen('introSeen');
                                window.dispatchEvent(new CustomEvent('game:tutorial-close'));
                            }}
                            className="px-8 py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded shadow-lg text-xl w-full transition-all hover:scale-105"
                        >
                            {t.tutorial.intro.engage}
                        </button>
                    </div>
                </div>
            )}

            {/* Graze Tutorial Overlay */}
            {grazeTutorialActive && (
                <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
                    <div className="bg-gray-900 border-2 border-yellow-500 p-8 rounded max-w-lg shadow-[0_0_50px_rgba(234,179,8,0.5)]">
                        <h2 className="text-3xl text-yellow-400 font-black font-mono mb-4 flex items-center gap-4">
                            {t.tutorial.alert} <span className="text-xs border border-yellow-500 px-2 py-1 rounded">{t.tutorial.tag}</span>
                        </h2>
                        <div className="text-white space-y-4 font-mono text-lg">
                            <p>
                                <strong className="text-cyan-400">{t.tutorial.graze}</strong>{t.tutorial.online}
                            </p>
                            <p>
                                {t.tutorial.desc1}
                            </p>
                            <p>
                                {t.tutorial.desc2_pre}<span className="text-orange-400">{t.tutorial.desc2_heat}</span>{t.tutorial.desc2_mid}<span className="text-magenta-500">{t.tutorial.desc2_score}</span>{t.tutorial.desc2_post}
                                <br />{t.tutorial.desc3}
                            </p>
                        </div>
                        <button
                            onClick={() => {
                                setGrazeTutorialActive(false);
                                window.dispatchEvent(new CustomEvent('game:tutorial-close'));
                            }}
                            className="mt-8 w-full py-4 bg-yellow-600 hover:bg-yellow-500 text-black font-bold text-xl rounded transition-colors"
                        >
                            {t.tutorial.acknowledge}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
