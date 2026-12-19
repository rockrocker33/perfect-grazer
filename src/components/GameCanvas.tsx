import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { gameConfig } from '../game/config';
import MainScene from '../game/scenes/MainScene';
import { GamePlayfieldOverlay, GameSidePanel } from './GameHUD';
import { CyberDeckShell } from './CyberDeckShell';
import { AudioBorder } from './AudioBorder';
import { PauseMenu } from './PauseMenu';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { musicManager } from '../game/audio/MusicManager';
import { gamepadManager } from '../game/managers/GamepadManager';
import { useGameStore } from '../game/managers/HeatManager';
import { useGameSaveStore } from '../game/managers/GameSaveStore';
import { useLevelConfigStore } from '../game/managers/LevelConfigStore';
import { formatTrackDurationSec, getBuiltInLevelConfig, getStageDurationSec, getTokkun99LevelConfig } from '../game/data/BuiltInLevels';
import { StatsHelper } from '../game/data/StatsHelper';

import { SettlementScreen } from './SettlementScreen';

// ... imports remain ...

export const GameCanvas: React.FC<{
    onReturnToMenu: () => void;
    onSelectTrack: () => void;
    onUpgrade: () => void;
    initialMode?: 'PLAY' | 'SETTLEMENT';
    isVisible?: boolean; // New Prop
    onEngineReady?: () => void; // New Prop
}> = ({ onReturnToMenu, onSelectTrack, onUpgrade, initialMode = 'PLAY', isVisible = true, onEngineReady }) => {
    const gameRef = useRef<Phaser.Game | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [restartKey, setRestartKey] = React.useState(0); // To Force Remount of HUD/BossWidget

    // UI States
    const [grazeTutorialActive, setGrazeTutorialActive] = React.useState(false);
    const [introTutorialActive, setIntroTutorialActive] = React.useState(false);
    const [waitingForStart, setWaitingForStart] = React.useState(false);
    const [musicLoading, setMusicLoading] = React.useState(false); // Track music load state

    // Start Overlay Delay (Allow Boss Animation to finish)
    const [showStartOverlay, setShowStartOverlay] = React.useState(false);
    const recentUpgrades = useGameSaveStore(state => state.recentUpgrades || []);
    const [activeUpgradeBanner, setActiveUpgradeBanner] = React.useState<Array<{
        nodeId: string;
        title: string;
        statLine: string;
        deltaBadge?: string;
    }>>([]);
    const [upgradeBannerFading, setUpgradeBannerFading] = React.useState(false);
    const upgradeFadeTimerRef = React.useRef<number | null>(null);
    const upgradeHideTimerRef = React.useRef<number | null>(null);
    const clearActiveUpgradeBanner = React.useCallback(() => {
        if (upgradeFadeTimerRef.current !== null) {
            window.clearTimeout(upgradeFadeTimerRef.current);
            upgradeFadeTimerRef.current = null;
        }
        if (upgradeHideTimerRef.current !== null) {
            window.clearTimeout(upgradeHideTimerRef.current);
            upgradeHideTimerRef.current = null;
        }
        setUpgradeBannerFading(false);
        setActiveUpgradeBanner([]);
    }, []);
    React.useEffect(() => () => clearActiveUpgradeBanner(), [clearActiveUpgradeBanner]);
    const [firstClearBanner, setFirstClearBanner] = React.useState<{
        clearedTitle: string;
        nextTitle: string;
        bonusBlue: number;
    } | null>(null);

    React.useEffect(() => {
        const onFirstClear = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            setFirstClearBanner(detail || null);
        };
        window.addEventListener('game:first-clear-banner', onFirstClear);
        return () => window.removeEventListener('game:first-clear-banner', onFirstClear);
    }, []);

    const firstLoad = useRef(true);
    const pendingEarlyStartRef = useRef(false);
    const [isDashing, setIsDashing] = React.useState(false);
    const [showEndlessClearBanner, setShowEndlessClearBanner] = React.useState(false);

    useEffect(() => {
        const handleDashStart = () => setIsDashing(true);
        const handleDashEnd = () => setIsDashing(false);
        const handleEndlessClear = () => {
            setShowEndlessClearBanner(true);
            setTimeout(() => setShowEndlessClearBanner(false), 5500);
        };
        const handleResetBanner = () => setShowEndlessClearBanner(false);

        // Consume & display recently purchased upgrades STRICTLY when true combat begins (`game:combat-start`),
        // NEVER during scene initialization (`game:start`) or while returning from StarMap to Settlement!
        const handleCombatStartUpgradeBanner = () => {
            if (!isVisible) return;
            const mode = useGameStore.getState().gameMode;
            if (mode === 'TOKKUN99') return;
            const pending = useGameSaveStore.getState().recentUpgrades || [];
            if (pending.length === 0) return;

            clearActiveUpgradeBanner();
            setActiveUpgradeBanner(pending);
            useGameSaveStore.getState().clearRecentUpgrades();

            upgradeFadeTimerRef.current = window.setTimeout(() => {
                setUpgradeBannerFading(true);
            }, 2100);
            upgradeHideTimerRef.current = window.setTimeout(() => {
                setActiveUpgradeBanner([]);
                setUpgradeBannerFading(false);
                upgradeFadeTimerRef.current = null;
                upgradeHideTimerRef.current = null;
            }, 2500);
        };

        window.addEventListener('game:dash-start', handleDashStart as EventListener);
        window.addEventListener('game:dash-end', handleDashEnd as EventListener);
        window.addEventListener('game:endless-clear', handleEndlessClear as EventListener);
        window.addEventListener('game:trigger-restart', handleDashEnd as EventListener);
        window.addEventListener('game:trigger-restart', handleResetBanner as EventListener);
        window.addEventListener('game:start', handleDashEnd as EventListener);
        window.addEventListener('game:start', handleResetBanner as EventListener);
        window.addEventListener('game:combat-start', handleCombatStartUpgradeBanner as EventListener);
        window.addEventListener('game:over', clearActiveUpgradeBanner as EventListener);
        window.addEventListener('game:trigger-restart', clearActiveUpgradeBanner as EventListener);
        window.addEventListener('game:waiting-start', clearActiveUpgradeBanner as EventListener);

        return () => {
            window.removeEventListener('game:dash-start', handleDashStart as EventListener);
            window.removeEventListener('game:dash-end', handleDashEnd as EventListener);
            window.removeEventListener('game:endless-clear', handleEndlessClear as EventListener);
            window.removeEventListener('game:trigger-restart', handleDashEnd as EventListener);
            window.removeEventListener('game:trigger-restart', handleResetBanner as EventListener);
            window.removeEventListener('game:start', handleDashEnd as EventListener);
            window.removeEventListener('game:start', handleResetBanner as EventListener);
            window.removeEventListener('game:combat-start', handleCombatStartUpgradeBanner as EventListener);
            window.removeEventListener('game:over', clearActiveUpgradeBanner as EventListener);
            window.removeEventListener('game:trigger-restart', clearActiveUpgradeBanner as EventListener);
            window.removeEventListener('game:waiting-start', clearActiveUpgradeBanner as EventListener);
        };
    }, [isVisible, clearActiveUpgradeBanner]);

    useEffect(() => {
        console.log(`[GameCanvas] waitingForStart changed: ${waitingForStart}, musicLoading: ${musicLoading}`);
        if (waitingForStart && !musicLoading) {
            // Snappy opening cadence (950ms on first entry so Boss Vinyl finishes landing, 160ms on retries)
            const delay = firstLoad.current ? 950 : 160;

            const t = setTimeout(() => {
                setShowStartOverlay(true);
                firstLoad.current = false; // Next time it will be fast
            }, delay);
            return () => clearTimeout(t);
        } else {
            pendingEarlyStartRef.current = false;
            setShowStartOverlay(false);
        }
    }, [waitingForStart, musicLoading]);

    // Settlement State
    const [settlementData, setSettlementData] = React.useState<{
        survivalTime: number;
        survivalScore: number;
        timeThunderScore: number;
        thunderstormScore: number;
        grazeScore: number;
        freezeGrazeScore: number;
        flashGrazeScore: number;
        plasmaScore: number;
        overloadBusterScore: number;
        isNewRecord: boolean; // Score Record
        isNewTimeRecord: boolean; // Time Record
        isCleared: boolean;
        isManualExit?: boolean; // Skip animation
        resourcesClaimed?: boolean;
    } | null>(null);
    const [restoredSettlement, setRestoredSettlement] = React.useState(false);

    const { t } = useLanguageStore();
    const { tutorials, markTutorialSeen, setLastSettlementResult, lastSettlementResult, settings } = useGameSaveStore();
    const isKbm = (settings.controlScheme || 'kbm') === 'kbm';

    // Helper to Reset UI Store (Heat/Score/etc)
    const resetGameStore = () => {
        useGameStore.getState().setHeat(0);
        useGameStore.getState().setScore(0);
        useGameStore.getState().setSplitScores(0,0);
        useGameStore.getState().setMultipliers(1.0, 1.0, 1.0, 1.0);
        useGameStore.getState().setEdgePenalty(false);
    };

    // Start Game Helper
    const handleStartGame = () => {
        // Block if Settlement or while track MP3 is still downloading/decoding
        if (settlementData || musicLoading || musicManager.isLoadingAudio()) return;

        // If player presses a key during the brief opening animation, buffer it so input is never ignored!
        if (!showStartOverlay) {
            if (waitingForStart && !grazeTutorialActive && !introTutorialActive) {
                pendingEarlyStartRef.current = true;
            }
            return;
        }

        if (waitingForStart && !grazeTutorialActive && !introTutorialActive) {
            pendingEarlyStartRef.current = false;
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

    // Consume buffered early start press the instant the opening animation settles
    useEffect(() => {
        if (showStartOverlay && pendingEarlyStartRef.current && waitingForStart && !settlementData && !musicLoading && !grazeTutorialActive && !introTutorialActive) {
            pendingEarlyStartRef.current = false;
            handleStartGame();
        }
    }, [showStartOverlay, waitingForStart, settlementData, musicLoading, grazeTutorialActive, introTutorialActive]);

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
            const { survivalTime, scoreDetails, isNewRecord, isNewTimeRecord, isManualExit, isCleared } = e.detail;
            
            // Fallback for types if old event or empty. We rely on scoreDetails now.
            const stats = scoreDetails || {
                survival: e.detail.survivalScore || 0,
                timeThunder: 0,
                thunderstorm: 0,
                graze: e.detail.grazeScore || 0,
                freezeGraze: 0,
                flashGraze: 0,
                plasma: e.detail.plasmaScore || 0,
                overloadBuster: 0
            };

            // Check Next Level (using isCleared boolean directly now)
            const nextLevelCb = calculateNextLevel(isCleared);
            setNextLevelCallback(() => nextLevelCb);

            const result = {
                survivalTime: survivalTime || 0,
                survivalScore: stats.survival,
                timeThunderScore: stats.timeThunder,
                thunderstormScore: stats.thunderstorm,
                grazeScore: stats.graze,
                freezeGrazeScore: stats.freezeGraze,
                flashGrazeScore: stats.flashGraze,
                plasmaScore: stats.plasma,
                overloadBusterScore: stats.overloadBuster,
                isNewRecord: !!isNewRecord,
                isNewTimeRecord: !!isNewTimeRecord,
                isCleared: !!isCleared,
                isManualExit: !!isManualExit,
                resourcesClaimed: false
            };

            setSettlementData(result);
            setLastSettlementResult(result as any); // Persist for Upgrade Return (ensure types match store)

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
        const handleWaitingStart = () => {
            if (isVisible) setWaitingForStart(true);
        };
        window.addEventListener('game:waiting-start', handleWaitingStart);

        // Return To Menu Listener (from Scene 'E' key)
        const handleReturnMenu = () => {
            onReturnToMenu();
        };
        window.addEventListener('game:return-menu', handleReturnMenu);

        // Global Key Listener for Start & Tutorials
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isVisible) return; // Prevent input capture when hidden (Menu Mode)
            if (musicLoading) return; // Block input while loading music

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

        // Music Loading Events
        const handleMusicLoading = () => setMusicLoading(true);
        const handleMusicLoaded = () => setMusicLoading(false);
        window.addEventListener('game:music-loading', handleMusicLoading as EventListener);
        window.addEventListener('game:music-loaded', handleMusicLoaded as EventListener);

        return () => {
            window.removeEventListener('game:over', handleGameOver as EventListener);
            window.removeEventListener('game:tutorial-graze', handleTutorialStart);
            window.removeEventListener('game:waiting-start', handleWaitingStart);
            window.removeEventListener('game:return-menu', handleReturnMenu);
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('game:music-loading', handleMusicLoading as EventListener);
            window.removeEventListener('game:music-loaded', handleMusicLoaded as EventListener);
        };
    }, [waitingForStart, grazeTutorialActive, introTutorialActive, tutorials.introSeen, onReturnToMenu, settlementData, isVisible, showStartOverlay, musicLoading]);

    // --- TRACK MANAGEMENT (NEXT LEVEL) ---
    const [allTracks, setAllTracks] = React.useState<any[]>([]);
    const [nextLevelCallback, setNextLevelCallback] = React.useState<(() => void) | undefined>(undefined);

    useEffect(() => {
        // Load Tracks for Next Level Logic
        const loadTracks = async () => {
            try {
                // 1. Defaults (Fallback if manifest unavailable)
                const defaults = [
                    { id: '01_ Neon Space_mp3', title: '01. Neon Space', file: './music/01. Neon Space.mp3', bpm: 118 },
                ];

                // 2. Manifest (Authoritative 20-track campaign)
                let manifest: any[] = [];
                try {
                    const res = await fetch('./music_manifest.json');
                    if (res.ok) manifest = await res.json();
                } catch (e) { console.warn("Manifest miss", e); }

                const merged = manifest.length > 0 ? manifest : defaults;
                setAllTracks(merged);

                // RESTORE NEXT LEVEL BUTTON IF NEEDED
                if (initialMode === 'SETTLEMENT') {
                    const last = useGameSaveStore.getState().lastSettlementResult;
                    if (last && last.isCleared) {
                        const currentTrackId = musicManager.getCurrentTrackId();
                        const currentTrack = merged.find((t: any) => t.id === currentTrackId);
                        if (currentTrack) {
                            const match = currentTrack.title.match(/^(\d+)\./);
                            if (match) {
                                const currentNum = parseInt(match[1], 10);
                                const nextNum = currentNum + 1;
                                const nextPrefix = nextNum.toString().padStart(2, '0') + ".";
                                const nextTrack = merged.find((t: any) => t.title.startsWith(nextPrefix));
                                // Stage 20 requires StarMap capstone node `unlock_stage_20`
                                const canAdvance = nextTrack && (nextNum < 20 || StatsHelper.isStage20Unlocked());
                                if (canAdvance) {
                                    console.log(`[GameCanvas] Restored Next Level Button: ${nextTrack.title}`);
                                    setNextLevelCallback(() => () => {
                                        console.log(`[GameCanvas] Advancing to ${nextTrack.title}...`);
                                        musicManager.setPendingTrack(nextTrack.id, nextTrack.file, nextTrack.bpm || null);
                                        useGameStore.getState().setTrackVisuals({ title: nextTrack.title, color: nextTrack.color || 'from-purple-500 to-pink-500' });
                                        handleRetry();
                                    });
                                }
                            }
                        }
                    }
                }

            } catch (e) { console.warn("Track Load Failed", e); }
        };
        loadTracks();
    }, []);

    const calculateNextLevel = (isCleared: boolean) => {
        const currentTrackId = musicManager.getCurrentTrackId();

        if (isCleared) {
            console.log(`[GameCanvas] Level Cleared!`);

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
                    // Stage 20 is exclusively unlocked via the final StarMap node (`unlock_stage_20`)
                    if (nextNum === 20 && !StatsHelper.isStage20Unlocked()) {
                        console.log(`[GameCanvas] Stage 19 cleared! Stage 20 requires StarMap node 'unlock_stage_20'.`);
                        return undefined;
                    }

                    console.log(`[GameCanvas] Next Track Found: ${nextTrack.title}`);
                    // 1. Unlock Stages 02-19 automatically upon clearing previous stage
                    if (nextNum < 20) {
                        useGameSaveStore.getState().unlockTrack(nextTrack.id);
                    }

                    // 2. Return Callback
                    return () => {
                        console.log(`[GameCanvas] Advancing to ${nextTrack.title}...`);
                        musicManager.setPendingTrack(nextTrack.id, nextTrack.file, nextTrack.bpm || null);
                        useGameStore.getState().setTrackVisuals({ title: nextTrack.title, color: nextTrack.color || 'from-purple-500 to-pink-500' });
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

        // If a new track is pending (e.g. Next Track), ALWAYS restart MainScene so it loads the new track & level config!
        if (musicManager.hasPendingTrack()) {
            setWaitingForStart(true);
            setShowStartOverlay(false);
            window.dispatchEvent(new CustomEvent('game:trigger-restart'));
            return;
        }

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
        resetGameStore();
        window.dispatchEvent(new CustomEvent('game:trigger-restart')); // Force scene clear
        onReturnToMenu();
    };

    const handleSelectTrack = () => {
        setSettlementData(null);
        setRestoredSettlement(false);
        resetGameStore();
        window.dispatchEvent(new CustomEvent('game:trigger-restart')); // Force scene clear
        onSelectTrack();
    };

    const handleUpgrade = () => {
        setSettlementData(null);
        resetGameStore();
        window.dispatchEvent(new CustomEvent('game:trigger-restart')); // Force scene clear
        onUpgrade();
    };


    // Gamepad Support for Start Overlay & In-Game Tutorials (× or Options to start/acknowledge)
    useEffect(() => {
        if (!isVisible) return;
        const needsOverlayPad = (waitingForStart && showStartOverlay && !settlementData && !musicLoading)
            || introTutorialActive
            || grazeTutorialActive;
        if (!needsOverlayPad) return;

        return gamepadManager.subscribeMenu((frame) => {
            if (!frame.actions.includes('confirm') && !frame.actions.includes('pause')) return;

            if (introTutorialActive) {
                musicManager.playUIClick();
                setIntroTutorialActive(false);
                markTutorialSeen('introSeen');
                window.dispatchEvent(new CustomEvent('game:tutorial-close'));
                return;
            }
            if (grazeTutorialActive) {
                musicManager.playUIClick();
                setGrazeTutorialActive(false);
                window.dispatchEvent(new CustomEvent('game:tutorial-close'));
                return;
            }
            if (waitingForStart && showStartOverlay && !settlementData) {
                handleStartGame();
            }
        });
    }, [isVisible, waitingForStart, showStartOverlay, settlementData, musicLoading, introTutorialActive, grazeTutorialActive]);

    // Beat Sync Visuals
    const [beatPulse, setBeatPulse] = React.useState(false);

    // ... existing initialization ...

    // VISIBILITY & PRE-INIT LOGIC
    useEffect(() => {
        if (!containerRef.current) return;

        if (!gameRef.current) {
            const config = {
                ...gameConfig,
                parent: containerRef.current,
                scene: [MainScene],
                callbacks: {
                    postBoot: (_game: Phaser.Game) => {
                        console.log("[GameCanvas] Phaser Booted. Engine Ready.");
                        if (onEngineReady) onEngineReady();
                        // Initially Sleep if not visible (handled by next effect, but safe to default?)
                        // We leave it awake until props update.
                    }
                }
            };
            gameRef.current = new Phaser.Game(config);
        }

        // 2. Sync Phaser scale cleanly to the Left CRT container size
        let resizeObs: ResizeObserver | null = null;
        if (containerRef.current && typeof ResizeObserver !== 'undefined') {
            resizeObs = new ResizeObserver((entries) => {
                const entry = entries[0];
                if (!entry || !gameRef.current) return;
                const w = Math.max(320, Math.floor(entry.contentRect.width));
                const h = Math.max(240, Math.floor(entry.contentRect.height));
                if (gameRef.current.scale.width !== w || gameRef.current.scale.height !== h) {
                    gameRef.current.scale.resize(w, h);
                }
            });
            resizeObs.observe(containerRef.current);
        }

        // 3. Beat Sync Listener
        const handleAudioEvent = (type: string, _intensity: number) => {
            if (type === 'BEAT') {
                setBeatPulse(true);
                setTimeout(() => setBeatPulse(false), 100);
            }
        };

        musicManager.onAudioEvent(handleAudioEvent);

        return () => {
            if (resizeObs) resizeObs.disconnect();
            musicManager.removeAudioListener(handleAudioEvent);
            // STOP MUSIC if leaving game view
            musicManager.stop();
            if (gameRef.current) {
                gameRef.current.destroy(true);
                gameRef.current = null;
            }
        };
    }, []);

    // HANDLE VISIBILITY CHANGES (Pause/Resume Loop & Pending Track Load)
    useEffect(() => {
        console.log(`[GameCanvas] isVisible changed: ${isVisible}, initialMode: ${initialMode}`);
        if (!gameRef.current) return;

        if (isVisible) {
            console.log("[GameCanvas] Waking Engine...");
            gameRef.current.loop.wake();
            if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                if (rect.width > 100 && rect.height > 100) {
                    gameRef.current.scale.resize(Math.floor(rect.width), Math.floor(rect.height));
                }
            }
            setRestartKey(prev => prev + 1); // Remount HUD for Animations

            if (initialMode === 'SETTLEMENT') {
                const last = useGameSaveStore.getState().lastSettlementResult;
                if (last) {
                    setSettlementData(last as any);
                    setRestoredSettlement(true);
                }
                setWaitingForStart(true);
                setShowStartOverlay(false);
            } else {
                // Entering gameplay (e.g. selected a track in MusicSelectMenu)
                setSettlementData(null);
                setRestoredSettlement(false);
                setWaitingForStart(true);
                setShowStartOverlay(false);

                // Force MainScene restart so it consumes musicManager's pending track,
                // loads the selected MP3, updates trackId, and applies the stage's LevelConfig!
                const mainScene = gameRef.current.scene.getScene('MainScene') as any;
                if (mainScene) {
                    mainScene.time.paused = false;
                    if (mainScene.physics && mainScene.physics.world) {
                        mainScene.physics.world.resume();
                    }
                    mainScene.scene.resume();
                    mainScene.scene.restart();
                }
            }
        } else {
            console.log("[GameCanvas] Sleeping Engine...");
            musicManager.stop();
            gameRef.current.loop.sleep();
            setWaitingForStart(false); // Stop Waiting logic
        }
    }, [isVisible, initialMode]);

    // Boss Progress Border Logic
    const { score } = useGameStore();
    const currentTrackId = useGameStore(state => state.trackId) || 'default';
    const trackVisuals = useGameStore(state => state.trackVisuals);
    const gameMode = useGameStore(state => state.gameMode);
    const starmapNodes = useGameSaveStore(state => state.starmap.nodes);
    const challengeElapsedMs = useGameStore(state => state.challengeElapsedMs);
    const challengeDurationMs = useGameStore(state => state.challengeDurationMs);
    // Select primitive to avoid infinite loop, falling back to Built-In 20-Stage preset (or Tokkun 99 tuned preset)
    const customClearScore = useLevelConfigStore(state => state.configs[currentTrackId]?.clearScore);
    const builtInLevel = getBuiltInLevelConfig(currentTrackId);
    const tokkunLevel = gameMode === 'TOKKUN99' ? getTokkun99LevelConfig(currentTrackId) : null;
    const clearScore = tokkunLevel?.clearScore ?? customClearScore ?? builtInLevel?.clearScore ?? 10000;
    const isEndlessStage = gameMode === 'NORMAL' ? (builtInLevel?.isEndless ?? false) : false;
    const stageBpm = builtInLevel?.bpm ?? musicManager.getBPM();
    const challengeTrackDurationSec = getStageDurationSec(currentTrackId);
    const formatDurationLabel = (sec: number) => formatTrackDurationSec(Math.max(1, sec));
    const progress = gameMode === 'CHALLENGE'
        ? Math.min(1.0, challengeDurationMs > 0 ? challengeElapsedMs / challengeDurationMs : 0)
        : Math.min(1.0, score / clearScore);

    // Derive clean Stage Number + Track Name (works from trackVisuals or fallback trackId)
    const { stageNumber, cleanTrackTitle } = React.useMemo(() => {
        const rawSource = (trackVisuals?.title && trackVisuals.title.trim())
            ? trackVisuals.title.trim()
            : currentTrackId
                .replace(/_mp3$/i, '')
                .replace(/\.mp3$/i, '')
                .replace(/_/g, ' ')
                .trim();

        const match = rawSource.match(/^(\d{1,2})\s*[._\-\s]\s*(.+)$/);
        if (match) {
            return {
                stageNumber: match[1].padStart(2, '0'),
                cleanTrackTitle: match[2].trim(),
            };
        }
        return {
            stageNumber: null,
            cleanTrackTitle: rawSource && rawSource !== 'default' && rawSource !== 'procedural' ? rawSource : 'Neon Space',
        };
    }, [trackVisuals?.title, currentTrackId]);

    const getBorderOverlayClass = () => {
        let base = "pointer-events-none absolute inset-0 z-20 rounded-2xl transition-all duration-100 ";

        // Color Stage (pure visual overlay — never shifts layout or flashes canvas brightness)
        if (progress >= 1.0) base += "border-2 border-red-500/80 shadow-[inset_0_0_24px_rgba(220,38,38,0.45)] ";
        else if (progress >= 0.8) base += "border-2 border-orange-500/70 shadow-[inset_0_0_18px_rgba(234,88,12,0.35)] ";
        else if (progress >= 0.5) base += "border-2 border-yellow-400/60 shadow-[inset_0_0_14px_rgba(234,179,8,0.25)] ";
        else if (progress > 0) base += "border border-yellow-900/40 ";
        else base += "border border-transparent ";

        if (beatPulse) {
            base += "shadow-[inset_0_0_26px_rgba(34,211,238,0.28)]";
        }
        return base;
    };

    // Dynamically show ONLY unlocked skill hotkeys in the bottom status bar so new players aren't overwhelmed
    const combatStatusHint = React.useMemo(() => {
        if (gameMode === 'TOKKUN99') {
            return isKbm
                ? "[WASD / ARROWS] MOVE   |   [WHEEL / [ / ] ] GEAR 1-5   |   PURE GRAZE & HEAT (MAX 300%)   |   [ESC] PAUSE"
                : "[WASD / ARROWS] MOVE   |   [ [ / ] ] GEAR 1-5   |   PURE GRAZE & HEAT (MAX 300%)   |   [ESC] PAUSE";
        }
        const unlockedIds = new Set(starmapNodes.filter(n => n.unlocked).map(n => n.id));
        const skills: string[] = [];
        if (unlockedIds.has('burst_unlock')) skills.push(isKbm ? '[LMB] PLASMA' : '[J] PLASMA');
        if (unlockedIds.has('flash_unlock')) skills.push(isKbm ? '[SPACE] FLASH' : '[K] FLASH');
        if (unlockedIds.has('freeze_unlock')) skills.push(isKbm ? '[RMB] FREEZE' : '[L] FREEZE');
        if (unlockedIds.has('overload_buster')) skills.push(isKbm ? '[L+R] BUSTER' : '[I] BUSTER');
        if (unlockedIds.has('unlock_gear')) skills.push(isKbm ? '[WHEEL] GEAR' : '[ [ / ] ] GEAR');

        const parts = ['[WASD / ARROWS] MOVE'];
        if (skills.length > 0) parts.push(skills.join('   '));
        parts.push('[ESC] PAUSE');
        return parts.join('   |   ');
    }, [gameMode, isKbm, starmapNodes]);

    return (
        <>
            <CyberDeckShell
                mode="GAME"
                modeLabel={
                    gameMode === 'CHALLENGE'
                        ? (stageNumber ? `CHALLENGE // STAGE ${stageNumber} // ${cleanTrackTitle}` : 'CHALLENGE MODE')
                        : gameMode === 'TOKKUN99'
                            ? (stageNumber ? `TOKKUN 999 // STAGE ${stageNumber} // ${cleanTrackTitle}` : 'TOKKUN 999')
                            : (stageNumber ? `STAGE ${stageNumber} // ${cleanTrackTitle}` : 'LIVE COMBAT')
                }
                statusHint={combatStatusHint}
                sidePanel={<GameSidePanel key={restartKey} gameRef={gameRef} />}
            >
                <div className="relative w-full h-full">
                    <div
                        ref={containerRef}
                        className={`w-full h-full flex justify-center items-center bg-black focus:outline-none ${isDashing ? 'relative z-[35] mix-blend-screen' : ''}`}
                        tabIndex={0}
                        onContextMenu={(e) => e.preventDefault()}
                        onClick={() => {
                            if (containerRef.current) containerRef.current.focus();
                        }}
                        onMouseEnter={() => {
                            if (containerRef.current) containerRef.current.focus();
                        }}
                    />
                    <div className={getBorderOverlayClass()} />
                    {isVisible && <AudioBorder />}
                    <div key={restartKey}>
                        <GamePlayfieldOverlay />
                    </div>

                    {/* STAGE 20 ENDLESS CLEAR NON-BLOCKING BANNER */}
                    {showEndlessClearBanner && (
                        <div className="pointer-events-none absolute inset-x-0 top-32 z-[60] flex flex-col items-center animate-in fade-in zoom-in duration-500">
                            <div className="px-10 py-4 bg-black/80 border-y-2 border-amber-400 shadow-[0_0_40px_rgba(251,191,36,0.6)] text-center backdrop-blur-sm">
                                <div className="text-4xl font-black italic tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-white to-cyan-300 drop-shadow-[0_0_15px_rgba(251,191,36,0.9)]">
                                    WORLD CLEARED!
                                </div>
                                <div className="text-xs font-mono tracking-[0.35em] text-cyan-300 mt-1 uppercase animate-pulse">
                                    ENDLESS OVERDRIVE ENGAGED — PUSH FOR HIGH SCORE
                                </div>
                            </div>
                        </div>
                    )}

                    {/* In-Combat Brief Upgrade Notification (bottom-center so Boss Vinyl is NEVER obscured; 2.1s solid + 0.4s fade) */}
                    {!waitingForStart && !settlementData && activeUpgradeBanner.length > 0 && (
                        <div
                            className={`pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 z-[45] rounded-lg border border-amber-400/60 bg-slate-950/90 px-4 py-2.5 shadow-[0_0_24px_rgba(251,191,36,0.3)] backdrop-blur-sm transition-opacity duration-[400ms] ${
                                upgradeBannerFading ? 'opacity-0' : 'opacity-100'
                            }`}
                        >
                            <div className="text-xs font-mono font-black tracking-[0.2em] text-amber-300 text-center uppercase mb-1">
                                {settings.language === 'zh' ? '⚡ 新強化已生效' : settings.language === 'zh-CN' ? '⚡ 新强化已生效' : settings.language === 'ja' ? '⚡ 新規強化が有効' : '⚡ NEW UPGRADE'}
                            </div>
                            <div className="flex flex-col gap-1">
                                {activeUpgradeBanner.map((u) => (
                                    <div key={u.nodeId} className="flex items-center justify-center gap-2 text-[13px] font-mono whitespace-nowrap">
                                        <span className="text-white font-bold">{u.title}</span>
                                        <span className="text-cyan-200">{u.statLine}</span>
                                        {u.deltaBadge && (
                                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 font-bold text-[11px]">
                                                {u.deltaBadge}
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* First Stage 1 Clear Ceremonial Overlay (TRACK CLEARED -> NEW TRACK UNLOCKED!) */}
                    {firstClearBanner && (
                        <div className="pointer-events-none absolute inset-0 z-[55] flex flex-col items-center justify-center bg-black/35 backdrop-blur-[2px] animate-in fade-in duration-300">
                            <div className="rounded-2xl border-2 border-cyan-400/70 bg-slate-950/90 px-10 py-6 text-center shadow-[0_0_55px_rgba(34,211,238,0.45)] max-w-lg w-[90%]">
                                <div className="text-xs font-mono font-black tracking-[0.35em] text-cyan-300 uppercase mb-1">
                                    TRACK CLEARED
                                </div>
                                <div className="text-3xl font-black font-mono text-white tracking-wider mb-4 drop-shadow-[0_0_12px_rgba(255,255,255,0.5)]">
                                    {firstClearBanner.clearedTitle}
                                </div>
                                <div className="h-px w-full bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent mb-4" />
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-300 text-xs font-mono font-black tracking-[0.2em] uppercase mb-2">
                                    {settings.language === 'zh' ? '🔓 解鎖新曲目' : settings.language === 'zh-CN' ? '🔓 解锁新曲目' : settings.language === 'ja' ? '🔓 新曲解放' : '🔓 NEW TRACK UNLOCKED'}
                                </div>
                                <div className="text-2xl font-black font-mono text-cyan-200 tracking-wide mb-3">
                                    {firstClearBanner.nextTitle}
                                </div>
                                <div className="text-xs font-mono font-bold text-emerald-300">
                                    {settings.language === 'zh'
                                        ? `🏆 首次通關獎勵：+${firstClearBanner.bonusBlue} 藍色數據`
                                        : settings.language === 'zh-CN'
                                            ? `🏆 首次通关奖励：+${firstClearBanner.bonusBlue} 蓝色数据`
                                            : settings.language === 'ja'
                                                ? `🏆 初回クリア報酬：+${firstClearBanner.bonusBlue} 青データ`
                                                : `🏆 FIRST CLEAR BONUS: +${firstClearBanner.bonusBlue} BLUE DATA`}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Start Overlay (never rendered behind SettlementScreen so purple SYSTEM READY cannot bleed through) */}
                    {!settlementData && waitingForStart && showStartOverlay && !grazeTutorialActive && !introTutorialActive && (
                        <div
                            onClick={handleStartGame}
                            className="absolute inset-0 z-[50] flex flex-col items-center justify-center cursor-pointer bg-black/40 backdrop-blur-[2px]"
                        >
                            {/* Decorative Box */}
                            <div className="relative border-y-2 border-cyan-500/50 bg-black/60 p-10 w-full max-w-2xl flex flex-col items-center shadow-[0_0_50px_rgba(6,182,212,0.2)]">
                                {/* Scanline BG */}
                                <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(6,182,212,0.1)_50%)] bg-[length:100%_4px] pointer-events-none" />

                                <h1 className="cyber-title !text-6xl xl:!text-7xl mb-3 animate-pulse">
                                    SYSTEM READY
                                </h1>

                                {/* Stage Badge & Track Title */}
                                <div className={`mb-4 flex flex-wrap items-center justify-center gap-2.5 px-4 py-1.5 rounded-lg border ${
                                    gameMode === 'CHALLENGE'
                                        ? "bg-rose-950/60 border-rose-400/55 shadow-[0_0_22px_rgba(244,63,94,0.3)]"
                                        : gameMode === 'TOKKUN99'
                                            ? "bg-emerald-950/60 border-emerald-400/55 shadow-[0_0_22px_rgba(52,211,153,0.28)]"
                                            : "bg-cyan-950/55 border-cyan-400/35 shadow-[0_0_18px_rgba(34,211,238,0.18)]"
                                }`}>
                                    {gameMode === 'CHALLENGE' && (
                                        <span className="px-2.5 py-0.5 rounded bg-gradient-to-r from-rose-600/80 to-amber-500/80 border border-amber-300/70 text-white font-mono font-black text-xs tracking-[0.2em] uppercase">
                                            CHALLENGE
                                        </span>
                                    )}
                                    {gameMode === 'TOKKUN99' && (
                                        <span className="px-2.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-300/70 text-emerald-200 font-mono font-black text-xs tracking-[0.2em] uppercase">
                                            TOKKUN 999
                                        </span>
                                    )}
                                    {stageNumber && (
                                        <span className="px-2.5 py-0.5 rounded bg-cyan-400/20 border border-cyan-300/60 text-cyan-200 font-mono font-black text-xs tracking-[0.2em] uppercase">
                                            STAGE {stageNumber}{isEndlessStage ? ' • ENDLESS' : ''}
                                        </span>
                                    )}
                                    <span className="text-white font-mono font-black text-lg sm:text-xl tracking-wider drop-shadow-[0_0_10px_rgba(255,255,255,0.45)]">
                                        {cleanTrackTitle}
                                    </span>
                                    {stageBpm > 0 && (
                                        <span className="text-cyan-300/75 font-mono text-xs tracking-widest uppercase border-l border-cyan-400/30 pl-2.5">
                                            {Math.round(stageBpm)} BPM
                                        </span>
                                    )}
                                </div>

                                {/* NEW UPGRADE CALLOUT (Links StarMap investment directly to this run!) */}
                                {gameMode !== 'TOKKUN99' && recentUpgrades.length > 0 && (
                                    <div className="mb-4 w-full max-w-md rounded-lg border border-amber-400/55 bg-amber-950/40 px-4 py-2.5 text-left shadow-[0_0_20px_rgba(251,191,36,0.22)]">
                                        <div className="text-xs font-mono font-black tracking-[0.2em] text-amber-300 uppercase mb-1">
                                            {settings.language === 'zh' ? '⚡ 本局新強化已上線' : settings.language === 'zh-CN' ? '⚡ 本局新强化已上线' : settings.language === 'ja' ? '⚡ 新規強化オンライン' : '⚡ NEW UPGRADE ONLINE'}
                                        </div>
                                        <div className="space-y-1">
                                            {recentUpgrades.map((u) => (
                                                <div key={u.nodeId} className="flex items-center justify-between gap-2 text-[13px] font-mono">
                                                    <span className="text-white truncate">{u.title} · <span className="text-cyan-200">{u.statLine}</span></span>
                                                    {u.deltaBadge && (
                                                        <span className="shrink-0 px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 font-bold text-[11px]">
                                                            {u.deltaBadge}
                                                        </span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="mb-6 flex items-center justify-center gap-3">
                                    {gameMode === 'CHALLENGE' ? (
                                        <>
                                            <span className="text-rose-300 font-mono tracking-widest text-sm uppercase opacity-90">
                                                {settings.language === 'zh' ? '存活目標時間：' : settings.language === 'zh-CN' ? '存活目标时间：' : settings.language === 'ja' ? '目標生存時間：' : 'SURVIVE FULL TRACK:'}
                                            </span>
                                            <span className="text-amber-300 font-bold font-mono text-2xl tracking-widest drop-shadow-[0_0_12px_rgba(244,63,94,0.75)] animate-pulse">
                                                {formatDurationLabel(challengeTrackDurationSec)}
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="text-cyan-300 font-mono tracking-widest text-sm uppercase opacity-80">
                                                {settings.language === 'zh' ? '擊破目標分數：' : settings.language === 'zh-CN' ? '击破目标分数：' : settings.language === 'ja' ? '目標スコア：' : 'TARGET SCORE:'}
                                            </span>
                                            <span className="text-yellow-400 font-bold font-mono text-2xl tracking-widest drop-shadow-[0_0_12px_rgba(250,204,21,0.6)] animate-pulse">
                                                {clearScore.toLocaleString()}
                                            </span>
                                        </>
                                    )}
                                </div>

                                <div className="flex items-center gap-4 mt-2">
                                    <div className="h-[2px] w-12 bg-magenta-500 shadow-[0_0_10px_#ff00ff]" />
                                    <p className="font-mono text-cyan-400 tracking-[0.22em] text-sm animate-bounce">
                                        {settings.language === 'zh'
                                            ? '[ 按任意鍵開始戰鬥 ]'
                                            : settings.language === 'zh-CN'
                                                ? '[ 按任意键开始战斗 ]'
                                                : settings.language === 'ja'
                                                    ? '[ 任意のキーで開始 ]'
                                                    : '[ PRESS ANY KEY TO INITIALIZE ]'}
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
                        <div className="absolute inset-0 z-[70] flex items-center justify-center bg-black/95 backdrop-blur-md animate-fade-in p-4">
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
                        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in p-4">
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

                    {/* MUSIC LOADING OVERLAY */}
                    {musicLoading && (
                        <div className="absolute inset-0 z-[80] bg-black/95 flex flex-col items-center justify-center font-mono">
                            <div className="relative">
                                <div className="w-20 h-20 border-4 border-t-cyan-500 border-r-cyan-500/30 border-b-cyan-500/10 border-l-cyan-500/50 rounded-full animate-spin"></div>
                                <div className="absolute inset-0 flex items-center justify-center text-cyan-400 font-bold text-xs animate-pulse">
                                    LOAD
                                </div>
                            </div>
                            <h2 className="text-2xl mt-6 text-white tracking-widest font-bold">ANALYZING AUDIO</h2>
                            <p className="text-cyan-500/70 text-sm mt-2 animate-pulse uppercase">Please wait implicitly</p>
                        </div>
                    )}
                </div>
            </CyberDeckShell>

            {/* FULL-SCREEN MODALS (Settlement & Pause) */}
            {settlementData && (
                <div className="fixed inset-0 z-[90]">
                    <SettlementScreen
                        scoreDetails={settlementData}
                        onRetry={handleRetry}
                        onSelectTrack={handleSelectTrack}
                        onMainMenu={handleMainMenu}
                        onUpgrade={gameMode === 'TOKKUN99' ? undefined : handleUpgrade}
                        onNextLevel={nextLevelCallback}
                        initialSkipped={restoredSettlement || settlementData.isManualExit}
                        resourcesAlreadyClaimed={restoredSettlement || Boolean(settlementData.resourcesClaimed)}
                    />
                </div>
            )}

            <PauseMenu />
        </>
    );
};
