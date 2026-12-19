import React, { useState, useEffect, useRef } from 'react';
import { clsx } from 'clsx';
import { Play, RotateCcw, Home, ArrowUpCircle, Triangle, Square, Pentagon, Keyboard, Disc3, Flame, Gauge } from 'lucide-react';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { musicManager } from '../game/audio/MusicManager';
import { gamepadManager } from '../game/managers/GamepadManager';
import { useGameSaveStore } from '../game/managers/GameSaveStore';
import { useGameStore } from '../game/managers/HeatManager';
import { useLevelConfigStore } from '../game/managers/LevelConfigStore';

import { StatsHelper } from '../game/data/StatsHelper';
import { countAffordableStarNodes, findNextStarMapGoal, isStage19Cleared } from '../game/data/StarMapData';
import { getStageNumberFromTrackId } from '../game/data/BuiltInLevels';
import { onboardingTelemetry } from '../game/managers/OnboardingTelemetry';
import { calculateResources } from '../game/utils/calculateResources';
import { formatCompactNumber } from '../game/utils/formatNumber';

// --- CONFIG ---
const TICK_INTERVAL = 50; // Audio tick rate

interface ScoreDetails {
    survivalTime: number;
    survivalScore: number;
    timeThunderScore: number;
    thunderstormScore: number;
    grazeScore: number;
    freezeGrazeScore: number;
    flashGrazeScore: number;
    plasmaScore: number;
    overloadBusterScore: number;
    isNewRecord: boolean;
    isNewTimeRecord: boolean;
    isCleared: boolean;
    isManualExit?: boolean;
}

interface SettlementScreenProps {
    scoreDetails: ScoreDetails;
    onRetry: () => void;
    onSelectTrack?: () => void;
    onMainMenu: () => void;
    onUpgrade?: () => void; // Optional (omitted in Tokkun 999 Mode)
    onNextLevel?: () => void; // Optional if exists
    initialSkipped?: boolean;
    resourcesAlreadyClaimed?: boolean;
}

// Unified Time Formatting Helpers (both strictly truncate to centiseconds so 00:09.80 === 9.80s)
const formatTime = (ms: number) => {
    const totalCentis = Math.max(0, Math.floor(ms / 10));
    const mins = Math.floor(totalCentis / 6000);
    const secs = Math.floor((totalCentis % 6000) / 100);
    const centis = totalCentis % 100;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${centis.toString().padStart(2, '0')}`;
};

const formatSecondsTrunc = (ms: number) => {
    const totalCentis = Math.max(0, Math.floor(ms / 10));
    const secs = Math.floor(totalCentis / 100);
    const centis = totalCentis % 100;
    return `${secs}.${centis.toString().padStart(2, '0')}s`;
};

// Subtle 6-8% data-rain columns for seamless battle -> settlement visual continuity
const SETTLEMENT_RAIN_COLS = [6, 14, 23, 33, 44, 56, 67, 77, 86, 94];

export const SettlementScreen: React.FC<SettlementScreenProps> = ({
    scoreDetails,
    onRetry,
    onSelectTrack,
    onMainMenu,
    onUpgrade,
    onNextLevel,
    initialSkipped = false,
    resourcesAlreadyClaimed = false
}) => {
    const {
        survivalTime,
        survivalScore, timeThunderScore, thunderstormScore,
        grazeScore, freezeGrazeScore, flashGrazeScore,
        plasmaScore, overloadBusterScore,
        isNewRecord, isNewTimeRecord, isCleared, isManualExit
    } = scoreDetails;

    // Fallbacks
    const survivalTimeMs = survivalTime || 0;
    const { t, currentLanguage } = useLanguageStore();
    const [isSkipped, setIsSkipped] = useState(initialSkipped);

    // Animation States (0 to 1 progress)
    const [timeProgress, setTimeProgress] = useState(0);
    const [scoreProgress, setScoreProgress] = useState(0);
    const [resourceProgress, setResourceProgress] = useState(0);

    // Phase control sequence
    const [phase, setPhase] = useState<'TIME' | 'SCORE' | 'RESOURCE' | 'DONE'>('TIME');

    // Refs for Audio Throttling
    const lastTickTime = useRef(0);

    // Calculated Finals
    const totalScore = survivalScore + timeThunderScore + thunderstormScore +
        grazeScore + freezeGrazeScore + flashGrazeScore +
        plasmaScore + overloadBusterScore;

    // Check if Data Collection is Unlocked (Data Extractor Node)
    // If not unlocked, resources gained is 0
    // Check if Data Collection is Unlocked (Data Extractor Node)
    // If not unlocked, resources gained is 0
    // Check if Data Collection is Unlocked (Data Extractor Node)
    const isDataUnlocked = React.useMemo(() => StatsHelper.isDataCollectionUnlocked(), []);
    const isSynchro = React.useMemo(() => StatsHelper.isSynchroConverterUnlocked(), []);
    const isYellowUnlocked = React.useMemo(() => StatsHelper.isYellowDataUnlocked(), []);
    const isRedUnlocked = React.useMemo(() => StatsHelper.isRedDataUnlocked(), []);

    // Get Allowed Resources for current track
    const currentTrackId = React.useMemo(() => musicManager.getCurrentTrackId() || 'default', []);
    const allowed = React.useMemo(() => {
        const config = useLevelConfigStore.getState().getConfig(currentTrackId);
        return config?.allowedResources || ['blue', 'yellow', 'red'];
    }, [currentTrackId]);

    // Dynamic Conversion Rates
    const conversionRate = React.useMemo(() => StatsHelper.getDataConversionRate(), []);
    const yellowRate = React.useMemo(() => StatsHelper.getYellowConversionRate(), []);
    const redRate = React.useMemo(() => StatsHelper.getRedConversionRate(), []);

    // Resource Calculation
    const redAllowed = allowed.includes('red');
    const yellowAllowed = allowed.includes('yellow');
    const stageNotDroppedText = (minStage: number) => {
        if (currentLanguage === 'zh') return `第 ${minStage} 關起產出`;
        if (currentLanguage === 'zh-CN') return `第 ${minStage} 关起产出`;
        if (currentLanguage === 'ja') return `ステージ${minStage}以降`;
        return `STAGE ${minStage}+ ONLY`;
    };

    // Reuse frozen settlement snapshot when returning from StarMap via ESC so displayed rewards,
    // first-clear bonuses (+50), and previous-run comparison never mutate or compare against self!
    const frozenSnapshot = React.useMemo(() => {
        if (!resourcesAlreadyClaimed) return null;
        return useGameSaveStore.getState().lastSettlementResult?.settlementSnapshot || null;
    }, [resourcesAlreadyClaimed]);

    // Snapshot previous run for this track BEFORE recording the current run
    const prevRunSnapshot = React.useMemo(() => {
        if (frozenSnapshot) return frozenSnapshot.prevRunSnapshot;
        if (resourcesAlreadyClaimed) return null;
        return useGameSaveStore.getState().lastRunByTrack?.[currentTrackId] || null;
    }, [frozenSnapshot, resourcesAlreadyClaimed, currentTrackId]);

    // Hidden New-Player First-Run Guarantee: first normal combat settlement always grants >= 10 Blue Data
    const firstRunPityEligible = React.useMemo(() => {
        if (frozenSnapshot) return frozenSnapshot.starterBoostApplied;
        const save = useGameSaveStore.getState();
        const mode = useGameStore.getState().gameMode;
        return !isManualExit && isDataUnlocked && !save.firstRunPityUsed && !resourcesAlreadyClaimed && mode !== 'TOKKUN99';
    }, [frozenSnapshot, isManualExit, isDataUnlocked, resourcesAlreadyClaimed]);

    // First Stage 1 Clear Bonus (+50 Blue Data once per save to celebrate first vinyl shatter!)
    const firstClearBonusEligible = React.useMemo(() => {
        if (frozenSnapshot) return frozenSnapshot.firstClearBonusApplied;
        const save = useGameSaveStore.getState();
        const mode = useGameStore.getState().gameMode;
        return isCleared && !isManualExit && !resourcesAlreadyClaimed && mode === 'NORMAL'
            && getStageNumberFromTrackId(currentTrackId) === 1
            && !save.firstStage1ClearBonusClaimed;
    }, [frozenSnapshot, isCleared, isManualExit, resourcesAlreadyClaimed, currentTrackId]);

    const { redGained, yellowGained, blueGained, starterBoostApplied, firstClearBonusApplied } = React.useMemo(() => {
        if (frozenSnapshot) {
            return {
                redGained: frozenSnapshot.redGained,
                yellowGained: frozenSnapshot.yellowGained,
                blueGained: frozenSnapshot.blueGained,
                starterBoostApplied: frozenSnapshot.starterBoostApplied,
                firstClearBonusApplied: frozenSnapshot.firstClearBonusApplied,
            };
        }
        const res = calculateResources({
            totalScore,
            isDataUnlocked,
            isSynchro,
            isYellowUnlocked,
            isRedUnlocked,
            conversionRate,
            yellowRate,
            redRate,
            allowed,
        });
        let blue = res.blueGained;
        let starterBoost = false;
        let clearBonus = false;
        if (firstRunPityEligible && blue < 10) {
            blue = 10;
            starterBoost = true;
        }
        if (firstClearBonusEligible) {
            blue += 50;
            clearBonus = true;
        }
        return { ...res, blueGained: blue, starterBoostApplied: starterBoost, firstClearBonusApplied: clearBonus };
    }, [frozenSnapshot, isDataUnlocked, isSynchro, isYellowUnlocked, isRedUnlocked, conversionRate, yellowRate, redRate, totalScore, allowed, firstRunPityEligible, firstClearBonusEligible]);

    // Derived Display Values
    const displayTime = isSkipped ? survivalTimeMs : Math.floor(survivalTimeMs * timeProgress);
    const displayScores = {
        survival: isSkipped ? survivalScore : Math.floor(survivalScore * scoreProgress),
        timeThunder: isSkipped ? timeThunderScore : Math.floor(timeThunderScore * scoreProgress),
        thunderstorm: isSkipped ? thunderstormScore : Math.floor(thunderstormScore * scoreProgress),
        graze: isSkipped ? grazeScore : Math.floor(grazeScore * scoreProgress),
        freezeGraze: isSkipped ? freezeGrazeScore : Math.floor(freezeGrazeScore * scoreProgress),
        flashGraze: isSkipped ? flashGrazeScore : Math.floor(flashGrazeScore * scoreProgress),
        plasma: isSkipped ? plasmaScore : Math.floor(plasmaScore * scoreProgress),
        overload: isSkipped ? overloadBusterScore : Math.floor(overloadBusterScore * scoreProgress),
    };
    const displayTotalScore = isSkipped ? totalScore : Math.floor(totalScore * scoreProgress);

    const displayResourcesBlue = isSkipped ? blueGained : Math.floor(blueGained * resourceProgress);
    const displayResourcesYellow = isSkipped ? yellowGained : Math.floor(yellowGained * resourceProgress);
    const displayResourcesRed = isSkipped ? redGained : Math.floor(redGained * resourceProgress);


    // --- ANIMATION SEQUENCE ENGINE ---
    useEffect(() => {
        if (isSkipped) {
            setPhase('DONE');
            setTimeProgress(1);
            setScoreProgress(1);
            setResourceProgress(1);
            return;
        }

        const startTime = Date.now();
        let frameId: number;

        // Sound Flags
        let timeChimePlayed = false;
        let scoreChimePlayed = false;
        let resourceChimePlayed = false;

        const loop = () => {
            const now = Date.now();
            const elapsed = now - startTime;

            // CONFIG TIMINGS (Full 4.5s ceremonial pacing on first clear; snappy 2.2s on normal runs)
            const TIME_DUR = firstClearBonusApplied ? 2000 : 700;
            const SCORE_DUR = firstClearBonusApplied ? 1500 : 900;
            const RES_DUR = firstClearBonusApplied ? 1000 : 600;

            const TIME_END = TIME_DUR;
            const SCORE_END = TIME_END + SCORE_DUR;
            const RES_END = SCORE_END + RES_DUR;

            // PHASE 1: TIME (0 -> 2000ms)
            if (elapsed < TIME_END) {
                setPhase('TIME');
                const p = elapsed / TIME_DUR;
                setTimeProgress(p);
                // Audio Tick
                if (now - lastTickTime.current > TICK_INTERVAL) {
                    musicManager.playUiTick();
                    lastTickTime.current = now;
                }
            }
            // TRANSITION TO SCORE
            else if (elapsed < SCORE_END) {
                setPhase('SCORE');
                setTimeProgress(1); // Ensure finished

                if (!timeChimePlayed) {
                    musicManager.playMenuSelect();
                    timeChimePlayed = true;
                }

                const p = (elapsed - TIME_END) / SCORE_DUR;
                setScoreProgress(p);

                if (now - lastTickTime.current > TICK_INTERVAL) {
                    musicManager.playUiTick();
                    lastTickTime.current = now;
                }
            }
            // TRANSITION TO RESOURCE
            else if (elapsed < RES_END) {
                setPhase('RESOURCE');
                setScoreProgress(1); // Ensure finished

                if (!scoreChimePlayed) {
                    musicManager.playMenuSelect();
                    scoreChimePlayed = true;
                }

                const p = (elapsed - SCORE_END) / RES_DUR;
                setResourceProgress(p);

                if (now - lastTickTime.current > TICK_INTERVAL) {
                    musicManager.playUiTick();
                    lastTickTime.current = now;
                }
            }
            // DONE
            else {
                setPhase('DONE');
                setResourceProgress(1);

                if (!resourceChimePlayed) {
                    musicManager.playPowerUp();
                    resourceChimePlayed = true;
                    // Finalize Res
                    resourceChimePlayed = true;
                }
                return; // Stop Loop
            }

            frameId = requestAnimationFrame(loop);
        };

        frameId = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(frameId);
    }, [isSkipped, firstClearBonusApplied]);


    // Navigation Refs
    const nextTrackRef = useRef<HTMLButtonElement>(null);
    const upgradeRef = useRef<HTMLButtonElement>(null);
    const retryRef = useRef<HTMLButtonElement>(null);
    const selectTrackRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLButtonElement>(null);

    const gameMode = useGameStore(state => state.gameMode);
    const isTokkun99 = gameMode === 'TOKKUN99';
    const isChallenge = gameMode === 'CHALLENGE';
    const showUpgradeButton = Boolean(onUpgrade) && !isTokkun99;

    // 0: Next Track (Optional), 1: Upgrade (Hidden in Tokkun 99), 2: Retry, 3: Select Track (Optional), 4: Menu
    const validNavIndices = React.useMemo(() => {
        const list: number[] = [];
        if (onNextLevel) list.push(0);
        if (showUpgradeButton) list.push(1);
        list.push(2);
        if (onSelectTrack) list.push(3);
        list.push(4);
        return list;
    }, [onNextLevel, showUpgradeButton, onSelectTrack]);

    const [navIndex, setNavIndex] = useState(onNextLevel ? 0 : 2);
    const userMovedNavRef = useRef(false);

    // Handle Skip
    const handleSkip = () => {
        if (phase !== 'DONE') {
            setIsSkipped(true);
            musicManager.playMenuConfirm();
        }
    };

    // Keyboard & Universal Gamepad Logic
    useEffect(() => {
        const triggerFocusedButton = () => {
            if (navIndex === 0 && onNextLevel) nextTrackRef.current?.click();
            if (navIndex === 1 && showUpgradeButton) upgradeRef.current?.click();
            if (navIndex === 2) retryRef.current?.click();
            if (navIndex === 3 && onSelectTrack) selectTrackRef.current?.click();
            if (navIndex === 4) menuRef.current?.click();
        };

        const stepNav = (delta: -1 | 1) => {
            userMovedNavRef.current = true;
            setNavIndex(prev => {
                const pos = validNavIndices.indexOf(prev);
                if (pos === -1) return validNavIndices[0];
                const nextPos = Math.max(0, Math.min(validNavIndices.length - 1, pos + delta));
                return validNavIndices[nextPos];
            });
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            // SKIP Logic: If not done, any key triggers skip without leaking to other listeners
            if (phase !== 'DONE') {
                e.preventDefault();
                e.stopPropagation();
                handleSkip();
                return;
            }

            // NAVIGATION Logic (Only when DONE)
            if (phase === 'DONE') {
                if (e.code === 'ArrowUp' || e.code === 'KeyW') {
                    e.preventDefault();
                    stepNav(-1);
                    musicManager.playUISwipe();
                } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
                    e.preventDefault();
                    stepNav(1);
                    musicManager.playUISwipe();
                } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyJ') {
                    e.preventDefault();
                    triggerFocusedButton();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        const unsubscribeGamepad = gamepadManager.subscribeMenu((frame) => {
            if (frame.actions.length === 0) return;

            if (phase !== 'DONE') {
                if (frame.actions.includes('confirm') || frame.actions.includes('cancel') || frame.actions.includes('pause')) {
                    handleSkip();
                }
                return;
            }

            for (const action of frame.actions) {
                if (action === 'up') {
                    stepNav(-1);
                    musicManager.playUISwipe();
                    return;
                }
                if (action === 'down') {
                    stepNav(1);
                    musicManager.playUISwipe();
                    return;
                }
                if (action === 'confirm') {
                    triggerFocusedButton();
                    return;
                }
            }
        });

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            unsubscribeGamepad();
        };
    }, [phase, onNextLevel, onSelectTrack, showUpgradeButton, validNavIndices, navIndex]);

    // SETTLEMENT TUTORIAL POPUP (Never overrides smart default button selection!)
    const [showGuide, setShowGuide] = useState(false);

    useEffect(() => {
        if (phase === 'DONE') {
            const { tutorials, markTutorialSeen } = useGameSaveStore.getState();
            if (!tutorials.settlementGuideSeen) {
                // Only show the Upgrade System guide when player did NOT clear to a next track
                if (!onNextLevel && showUpgradeButton) {
                    const timer = window.setTimeout(() => {
                        setShowGuide(true);
                        markTutorialSeen('settlementGuideSeen');
                    }, 500);
                    return () => window.clearTimeout(timer);
                } else {
                    markTutorialSeen('settlementGuideSeen');
                }
            }
        }
    }, [phase, onNextLevel, showUpgradeButton]);

    // Focus Effect — always keeps browser DOM focus 1:1 synchronized with visual navIndex
    useEffect(() => {
        if (phase === 'DONE') {
            if (navIndex === 0 && onNextLevel) nextTrackRef.current?.focus();
            else if (navIndex === 1 && showUpgradeButton) upgradeRef.current?.focus();
            else if (navIndex === 2) retryRef.current?.focus();
            else if (navIndex === 3 && onSelectTrack) selectTrackRef.current?.focus();
            else if (navIndex === 4) menuRef.current?.focus();
        }
    }, [navIndex, phase, onNextLevel, onSelectTrack, showUpgradeButton]);

    // One-time atomic Resource Claim + Previous-Run Snapshot Recording
    const resourcesAddedRef = useRef(resourcesAlreadyClaimed);
    useEffect(() => {
        if (phase === 'DONE' && !resourcesAddedRef.current) {
            const store = useGameSaveStore.getState();
            if (!isTokkun99 && !resourcesAlreadyClaimed) {
                store.saveSettlementSnapshot({
                    blueGained,
                    yellowGained,
                    redGained,
                    starterBoostApplied,
                    firstClearBonusApplied,
                    prevRunSnapshot,
                });
                const claimed = store.claimSettlementResources(blueGained, yellowGained, redGained);
                if (claimed) {
                    console.log(`[Settlement] Claimed B:${blueGained} Y:${yellowGained} R:${redGained}`);
                    if (firstClearBonusApplied) {
                        store.markFirstStage1ClearClaimed();
                    }
                    if (blueGained > 0 || yellowGained > 0 || redGained > 0) {
                        onboardingTelemetry.recordMilestone('firstResource');
                    }
                }
            }
            if (!isManualExit && !resourcesAlreadyClaimed) {
                onboardingTelemetry.recordRunCompleted();
                store.recordTrackRunSnapshot(currentTrackId, {
                    totalScore,
                    survivalTime: survivalTimeMs,
                    grazeScore: grazeScore + freezeGrazeScore + flashGrazeScore,
                });
            }
            resourcesAddedRef.current = true;
        }
    }, [phase, blueGained, yellowGained, redGained, starterBoostApplied, firstClearBonusApplied, prevRunSnapshot, isTokkun99, resourcesAlreadyClaimed, isManualExit, currentTrackId, totalScore, survivalTimeMs, grazeScore, freezeGrazeScore, flashGrazeScore]);

    // Check affordable StarMap upgrades & next motivating unlock goal (updates reactively once resources are credited)
    const savedResources = useGameSaveStore(state => state.resources);
    const savedStarMapNodes = useGameSaveStore(state => state.starmap?.nodes);
    const savedScoresMap = useGameSaveStore(state => state.scores);
    const stage19Cleared = React.useMemo(() => isStage19Cleared(savedScoresMap), [savedScoresMap]);
    const affordableUpgradeCount = React.useMemo(() => {
        if (phase !== 'DONE') return 0;
        return countAffordableStarNodes(savedStarMapNodes, savedResources, totalScore, stage19Cleared);
    }, [phase, savedStarMapNodes, savedResources, totalScore, stage19Cleared]);

    // Smart default focus: prefer Next Track on clear, Upgrade ONLY when an upgrade is affordable, otherwise Retry
    useEffect(() => {
        if (phase !== 'DONE' || userMovedNavRef.current) return;
        const smartDefault = onNextLevel
            ? 0
            : (showUpgradeButton && affordableUpgradeCount > 0 ? 1 : 2);
        setNavIndex(smartDefault);
    }, [phase, onNextLevel, showUpgradeButton, affordableUpgradeCount]);

    const nextGoal = React.useMemo(() => {
        if (phase !== 'DONE' || isTokkun99) return null;
        return findNextStarMapGoal(savedStarMapNodes, savedResources, stage19Cleared);
    }, [phase, isTokkun99, savedStarMapNodes, savedResources, stage19Cleared]);

    const totalGrazeThisRun = grazeScore + freezeGrazeScore + flashGrazeScore;
    const scorePctDelta = React.useMemo(() => {
        if (!prevRunSnapshot || prevRunSnapshot.totalScore <= 0) return null;
        return Math.round(((totalScore - prevRunSnapshot.totalScore) / prevRunSnapshot.totalScore) * 100);
    }, [prevRunSnapshot, totalScore]);

    const getCurrencyName = (cur: 'blue' | 'yellow' | 'red') => {
        if (currentLanguage === 'zh') return cur === 'blue' ? '藍色數據' : cur === 'yellow' ? '黃色數據' : '紅色數據';
        if (currentLanguage === 'zh-CN') return cur === 'blue' ? '蓝色数据' : cur === 'yellow' ? '黄色数据' : '红色数据';
        if (currentLanguage === 'ja') return cur === 'blue' ? '青データ' : cur === 'yellow' ? '黄データ' : '赤データ';
        return cur === 'blue' ? 'Blue Data' : cur === 'yellow' ? 'Yellow Data' : 'Red Data';
    };

    const getNodeDisplayName = (nodeId: string, fallback: string) => {
        const entry = (t.starmapNodes as Record<string, { title?: string } | undefined>)?.[nodeId];
        return entry?.title || fallback;
    };

    return (
        <div
            onClick={handleSkip}
            className="absolute inset-0 z-[100] flex bg-slate-950/[0.86] backdrop-blur-[5px] overflow-hidden animate-in fade-in duration-300"
        >
            {/* Subtle 7-9% Ambient Continuity Backdrop (soft battle-arena bleed + ultra-low-opacity cyber data rain) */}
            <style>{`
                @keyframes settlementDataDrift {
                    0%   { transform: translateY(-35%); }
                    100% { transform: translateY(115%); }
                }
            `}</style>
            <div
                className="pointer-events-none absolute inset-0"
                style={{
                    background: isCleared && !isManualExit
                        ? 'radial-gradient(ellipse 68% 54% at 50% 24%, rgba(34,211,238,0.11) 0%, rgba(251,191,36,0.04) 42%, rgba(2,6,23,0.45) 100%)'
                        : 'radial-gradient(ellipse 64% 50% at 50% 26%, rgba(56,189,248,0.08) 0%, rgba(15,23,42,0.18) 46%, rgba(2,6,23,0.52) 100%)',
                }}
            />
            <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.075]">
                {SETTLEMENT_RAIN_COLS.map((leftPct, idx) => (
                    <div
                        key={leftPct}
                        className="absolute top-0 w-px h-36 bg-gradient-to-b from-transparent via-cyan-300 to-transparent"
                        style={{
                            left: `${leftPct}%`,
                            animation: `settlementDataDrift ${5.5 + (idx % 4) * 1.4}s linear -${(idx * 1.1).toFixed(1)}s infinite`,
                        }}
                    />
                ))}
            </div>
            <div className="absolute top-3 xl:top-5 left-1/2 -translate-x-1/2 z-10 text-center pointer-events-none flex flex-col items-center">
                <h1 className="text-5xl xl:text-6xl font-black italic text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-gray-400 drop-shadow-[0_0_20px_rgba(255,255,255,0.4)] tracking-tighter leading-none">
                    RESULT
                </h1>
                {isChallenge && (
                    <span className="mt-1 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-gradient-to-r from-rose-600/80 to-amber-500/80 border border-amber-300/70 text-white font-mono text-xs font-black tracking-[0.25em] uppercase shadow-[0_0_18px_rgba(244,63,94,0.65)]">
                        <Flame size={13} />
                        CHALLENGE MODE
                    </span>
                )}
                {isTokkun99 && (
                    <span className="mt-1 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-600/40 border border-emerald-400/70 text-emerald-200 font-mono text-xs font-black tracking-[0.25em] uppercase shadow-[0_0_18px_rgba(52,211,153,0.45)]">
                        <Gauge size={13} />
                        TOKKUN 999 • PURE SKILL
                    </span>
                )}
            </div>

            {/* LEFT PANEL: STATS */}
            <div className="w-1/2 h-full flex flex-col justify-center px-10 xl:px-14 relative pt-16 xl:pt-20 overflow-hidden">
                {/* Decoration Lines */}
                <div className="absolute top-0 bottom-0 left-0 w-1 bg-gradient-to-b from-cyan-500/0 via-cyan-500/50 to-cyan-500/0" />

                {/* TOTAL SCORE & CLEAR STATUS */}
                <div className="flex flex-wrap items-end gap-x-5 gap-y-2 mb-2">
                    <div className="flex flex-col relative">
                        <span className="text-cyan-500 font-bold font-mono text-lg xl:text-xl">{t.settlement.totalScore}</span>
                        {isNewRecord && (phase === 'SCORE' || phase === 'RESOURCE' || phase === 'DONE') && (
                            <span className="absolute -top-4 -right-12 bg-yellow-400 text-black font-black text-xs px-2.5 py-0.5 rounded shadow-lg shadow-yellow-500/50 animate-bounce transform rotate-6 z-20 whitespace-nowrap">
                                🏆 {t.settlement.newRecord}{scorePctDelta !== null && scorePctDelta > 0 ? ` +${scorePctDelta}%` : ''}
                            </span>
                        )}
                        <span className={clsx(
                            "font-mono font-black text-white tracking-tight drop-shadow-[0_0_15px_rgba(255,255,255,0.4)] leading-tight",
                            displayTotalScore.toLocaleString().length >= 13 ? "text-3xl xl:text-4xl" :
                                displayTotalScore.toLocaleString().length >= 10 ? "text-4xl xl:text-5xl" :
                                    displayTotalScore.toLocaleString().length >= 8 ? "text-5xl xl:text-6xl" : "text-6xl xl:text-7xl"
                        )}>
                            {displayTotalScore.toLocaleString()}
                        </span>
                    </div>
                    {/* CLEAR / SIGNAL LOST BADGE */}
                    {isCleared && !isManualExit ? (
                        <div className="mb-1 px-4 xl:px-5 py-1.5 border border-cyan-400 bg-cyan-900/30 rounded-lg text-2xl xl:text-3xl font-black font-mono text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.8)] tracking-widest animate-pulse shadow-[inset_0_0_15px_rgba(34,211,238,0.4),0_0_10px_rgba(34,211,238,0.2)]">
                            CLEAR
                        </div>
                    ) : (
                        <div className="mb-1.5 px-3 py-1 border border-amber-500/35 bg-amber-950/30 rounded-md text-sm xl:text-base font-bold font-mono text-amber-300/85 tracking-[0.22em]">
                            {isManualExit ? "ABORTED" : "SIGNAL LOST"}
                        </div>
                    )}
                </div>

                {/* SURVIVAL TIME & NEW RECORD */}
                <div className="flex items-center gap-4 mb-4">
                    {isNewTimeRecord && (phase === 'TIME' || phase === 'SCORE' || phase === 'RESOURCE' || phase === 'DONE') && (
                        <span className="bg-yellow-500 text-black font-black text-xs px-2 py-0.5 rounded shadow shadow-yellow-500/50 animate-bounce">
                            {t.settlement.newRecord}
                        </span>
                    )}
                    <span className="text-slate-300 font-mono tracking-widest text-sm">{t.settlement.survivalTime}</span>
                    <span className="text-3xl font-mono text-slate-100">
                        {formatTime(displayTime)}
                    </span>
                </div>

                {/* PREVIOUS RUN COMPARISON STRIP (本次 vs 上次) */}
                {prevRunSnapshot && (phase === 'SCORE' || phase === 'RESOURCE' || phase === 'DONE') && (
                    <div className="mb-5 mr-8 rounded-lg border border-cyan-500/25 bg-slate-900/70 px-4 py-3 text-[13px] font-mono">
                        <div className="grid grid-cols-3 gap-3">
                            <div>
                                <div className="text-[11px] text-slate-300 uppercase tracking-wider mb-0.5">
                                    {t.settlement.survivalTime}
                                </div>
                                <div className="flex items-baseline gap-2 flex-wrap">
                                    <span className="text-white font-bold">{formatSecondsTrunc(survivalTimeMs)}</span>
                                    <span className="text-xs text-slate-300">
                                        {currentLanguage === 'zh' ? '上次' : currentLanguage === 'zh-CN' ? '上次' : currentLanguage === 'ja' ? '前回' : 'Prev'} {formatSecondsTrunc(prevRunSnapshot.survivalTime)}
                                    </span>
                                </div>
                            </div>
                            <div>
                                <div className="text-[11px] text-slate-300 uppercase tracking-wider mb-0.5">
                                    {t.settlement.grazeScore}
                                </div>
                                <div className="flex items-baseline gap-2 flex-wrap">
                                    <span className={clsx("font-bold", totalGrazeThisRun >= prevRunSnapshot.grazeScore ? "text-pink-300" : "text-slate-100")}>
                                        {totalGrazeThisRun.toLocaleString()}
                                    </span>
                                    <span className="text-xs text-slate-300">
                                        {prevRunSnapshot.grazeScore.toLocaleString()}
                                    </span>
                                </div>
                            </div>
                            <div>
                                <div className="text-[11px] text-slate-300 uppercase tracking-wider mb-0.5">
                                    {t.settlement.totalScore}
                                </div>
                                <div className="flex items-baseline gap-2 flex-wrap">
                                    <span className={clsx("font-bold", totalScore >= prevRunSnapshot.totalScore ? "text-emerald-300" : "text-slate-100")}>
                                        {totalScore.toLocaleString()}
                                    </span>
                                    {scorePctDelta !== null && (
                                        <span className={clsx("text-xs font-bold", scorePctDelta >= 0 ? "text-emerald-300" : "text-slate-300")}>
                                            {scorePctDelta >= 0 ? `+${scorePctDelta}%` : `${scorePctDelta}%`}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* SCORE BREAKDOWN */}
                <div className="flex flex-col gap-4 pr-8 overflow-y-auto min-h-[40vh] max-h-[50vh] scrollbar-thin scrollbar-thumb-cyan-900 scrollbar-track-transparent pb-12">

                    {/* Survival Categorization */}
                    {(displayScores.survival > 0 || displayScores.timeThunder > 0 || displayScores.thunderstorm > 0) && (
                        <div className="space-y-1">
                            <div className="text-cyan-500 font-bold font-mono text-sm border-b-2 border-cyan-900/50 pb-1 mb-2 flex justify-between">
                                <span className="tracking-widest">{t.settlement.survivalScore}</span>
                                <span className="text-white text-lg font-black">
                                    {(displayScores.survival + displayScores.timeThunder + displayScores.thunderstorm).toLocaleString()}
                                </span>
                            </div>
                            {displayScores.survival > 0 && (
                                <div className="flex justify-between items-end border-b border-gray-800/50 pb-1 pl-4">
                                    <span className="text-gray-400 font-mono text-sm">{t.settlement.baseSurvival}</span>
                                    <div className="flex items-baseline gap-4">
                                        <span className="text-lg font-mono text-gray-300">{displayScores.survival.toLocaleString()}</span>
                                        <span className="text-xs font-mono text-gray-500 text-right w-12">{totalScore > 0 ? ((displayScores.survival / totalScore) * 100).toFixed(1) : 0}%</span>
                                    </div>
                                </div>
                            )}
                            {displayScores.timeThunder > 0 && (
                                <div className="flex justify-between items-end border-b border-gray-800/50 pb-1 pl-4">
                                    <span className="text-cyan-600 font-mono text-sm">{t.settlement.timeThunder}</span>
                                    <div className="flex items-baseline gap-4">
                                        <span className="text-lg font-mono text-cyan-300">{displayScores.timeThunder.toLocaleString()}</span>
                                        <span className="text-xs font-mono text-gray-500 text-right w-12">{totalScore > 0 ? ((displayScores.timeThunder / totalScore) * 100).toFixed(1) : 0}%</span>
                                    </div>
                                </div>
                            )}
                            {displayScores.thunderstorm > 0 && (
                                <div className="flex justify-between items-end border-b border-gray-800/50 pb-1 pl-4">
                                    <span className="text-cyan-500 font-mono text-sm">{t.settlement.thunderstorm}</span>
                                    <div className="flex items-baseline gap-4">
                                        <span className="text-lg font-mono text-cyan-200 font-bold">{displayScores.thunderstorm.toLocaleString()}</span>
                                        <span className="text-xs font-mono text-gray-500 text-right w-12">{totalScore > 0 ? ((displayScores.thunderstorm / totalScore) * 100).toFixed(1) : 0}%</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Graze Categorization */}
                    {(displayScores.graze > 0 || displayScores.freezeGraze > 0 || displayScores.flashGraze > 0) && (
                        <div className="space-y-1">
                            <div className="text-pink-600 font-bold font-mono text-sm border-b-2 border-pink-900/50 pb-1 mb-2 flex justify-between">
                                <span className="tracking-widest">{t.settlement.grazeScore}</span>
                                <span className="text-white text-lg font-black">
                                    {(displayScores.graze + displayScores.freezeGraze + displayScores.flashGraze).toLocaleString()}
                                </span>
                            </div>
                            {displayScores.graze > 0 && (
                                <div className="flex justify-between items-end border-b border-gray-800/50 pb-1 pl-4">
                                    <span className="text-gray-400 font-mono text-sm">{t.settlement.baseGraze}</span>
                                    <div className="flex items-baseline gap-4">
                                        <span className="text-lg font-mono text-pink-300">{displayScores.graze.toLocaleString()}</span>
                                        <span className="text-xs font-mono text-gray-500 text-right w-12">{totalScore > 0 ? ((displayScores.graze / totalScore) * 100).toFixed(1) : 0}%</span>
                                    </div>
                                </div>
                            )}
                            {displayScores.freezeGraze > 0 && (
                                <div className="flex justify-between items-end border-b border-gray-800/50 pb-1 pl-4">
                                    <span className="text-teal-400 font-mono text-sm">{t.settlement.freezeGraze}</span>
                                    <div className="flex items-baseline gap-4">
                                        <span className="text-lg font-mono text-teal-200">{displayScores.freezeGraze.toLocaleString()}</span>
                                        <span className="text-xs font-mono text-gray-500 text-right w-12">{totalScore > 0 ? ((displayScores.freezeGraze / totalScore) * 100).toFixed(1) : 0}%</span>
                                    </div>
                                </div>
                            )}
                            {displayScores.flashGraze > 0 && (
                                <div className="flex justify-between items-end border-b border-gray-800/50 pb-1 pl-4">
                                    <span className="text-purple-400 font-mono text-sm">{t.settlement.flashGraze}</span>
                                    <div className="flex items-baseline gap-4">
                                        <span className="text-lg font-mono text-purple-200 font-bold drop-shadow-[0_0_5px_rgba(168,85,247,0.5)]">{displayScores.flashGraze.toLocaleString()}</span>
                                        <span className="text-xs font-mono text-gray-500 text-right w-12">{totalScore > 0 ? ((displayScores.flashGraze / totalScore) * 100).toFixed(1) : 0}%</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Weapons Categorization */}
                    {(displayScores.plasma > 0 || displayScores.overload > 0) && (
                        <div className="space-y-1">
                            <div className="text-yellow-600 font-bold font-mono text-sm border-b-2 border-yellow-900/50 pb-1 mb-2 flex justify-between">
                                <span className="tracking-widest">{t.settlement.weaponScores}</span>
                                <span className="text-white text-lg font-black">
                                    {(displayScores.plasma + displayScores.overload).toLocaleString()}
                                </span>
                            </div>
                            {displayScores.plasma > 0 && (
                                <div className="flex justify-between items-end border-b border-gray-800/50 pb-1 pl-4">
                                    <span className="text-yellow-500 font-mono text-sm">{t.settlement.plasmaScore}</span>
                                    <div className="flex items-baseline gap-4">
                                        <span className="text-lg font-mono text-yellow-300">{displayScores.plasma.toLocaleString()}</span>
                                        <span className="text-xs font-mono text-gray-500 text-right w-12">{totalScore > 0 ? ((displayScores.plasma / totalScore) * 100).toFixed(1) : 0}%</span>
                                    </div>
                                </div>
                            )}
                            {displayScores.overload > 0 && (
                                <div className="flex justify-between items-end border-b border-gray-800/50 pb-1 pl-4">
                                    <span className="text-red-500 font-mono font-bold text-sm">{t.settlement.overloadBuster}</span>
                                    <div className="flex items-baseline gap-4">
                                        <span className="text-xl font-mono text-red-400 font-black tracking-tighter drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]">{displayScores.overload.toLocaleString()}</span>
                                        <span className="text-xs font-mono text-gray-500 text-right w-12">{totalScore > 0 ? ((displayScores.overload / totalScore) * 100).toFixed(1) : 0}%</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                </div>
            </div>

            {/* RIGHT PANEL: ACTIONS */}
            <div className="w-1/2 h-full flex flex-col justify-center items-center gap-3.5 py-6 overflow-y-auto relative">
                {/* Skip Hint */}
                {phase !== 'DONE' && (
                    <div className="absolute top-12 right-12 flex items-center gap-2 text-gray-600 animate-pulse">
                        <Keyboard size={16} />
                        <span className="text-xs font-mono">{t.settlement.skip}</span>
                    </div>
                )}

                {/* RESOURCE CONVERSION (Hidden in Tokkun 99 -> replaced with Pure Skill Telemetry Card) */}
                {isTokkun99 ? (
                    <div className={clsx(
                        "shrink-0 w-80 bg-emerald-950/25 px-6 py-4 rounded-xl border border-emerald-400/35 backdrop-blur-md transition-all duration-700 delay-300",
                        phase === 'RESOURCE' || phase === 'DONE' ? "opacity-100 translate-x-0" : "opacity-0 translate-x-10"
                    )}>
                        <div className="flex justify-between items-center mb-2 border-b border-emerald-500/20 pb-2">
                            <span className="text-xs font-mono text-emerald-300 tracking-widest flex items-center gap-1.5 font-bold">
                                <Gauge size={14} />
                                TOKKUN 999 RECORD
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                                PURE SKILL
                            </span>
                        </div>
                        <div className="text-xs font-mono text-slate-300/85 leading-relaxed">
                            {currentLanguage === 'zh'
                                ? '無超能力特訓完成！僅憑 1-5 檔操控、基礎擦彈與 3 格熱量達成本次紀錄。'
                                : currentLanguage === 'zh-CN'
                                    ? '无超能力特训完成！仅凭 1-5 档操控、基础擦弹与 3 格热量达成本次纪录。'
                                    : currentLanguage === 'ja'
                                        ? '超能力なし特訓完了！ギア1-5・基本グレイズ・3ゲージ熱量のみで記録達成。'
                                        : 'Pure-skill run logged! Gear 1-5, base Graze & 3-bar Heat only.'}
                        </div>
                    </div>
                ) : (
                <div className={clsx(
                    "shrink-0 w-80 bg-blue-950/20 px-6 py-4 rounded-xl border border-blue-500/20 backdrop-blur-md transition-all duration-700 delay-300",
                    phase === 'RESOURCE' || phase === 'DONE' ? "opacity-100 translate-x-0" : "opacity-0 translate-x-10"
                )}>
                    <div className="flex justify-between items-center mb-3 border-b border-blue-500/10 pb-2">
                        <span className="text-xs font-mono text-blue-300 tracking-widest">{t.settlement.scoreConversion}</span>
                        <span className={clsx("text-[10px] font-bold px-2 py-0.5 rounded", phase === 'RESOURCE' ? "bg-amber-500/20 text-amber-400 animate-pulse" : "bg-green-500/20 text-green-400")}>
                            {phase === 'RESOURCE' ? t.settlement.extracting : t.settlement.complete}
                        </span>
                    </div>

                    <div className="flex flex-col gap-2.5">
                        {/* RED (Expert) */}
                        {isRedUnlocked && (
                            <div className={clsx("flex items-center justify-between text-red-400", !redAllowed && "opacity-55")}>
                                <div className="flex items-center gap-3">
                                    <div className="relative">
                                        <Pentagon size={20} className="fill-red-500/20 text-red-500" />
                                    </div>
                                    <span className="font-mono text-slate-200 text-[13px]">{getCurrencyName('red')} ({redRate}:1)</span>
                                </div>
                                {redAllowed ? (
                                    <span className="text-xl font-black font-mono tabular-nums" title={displayResourcesRed.toLocaleString()}>
                                        {formatCompactNumber(displayResourcesRed)}
                                    </span>
                                ) : (
                                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-red-950/70 border border-red-500/35 text-red-300/90">
                                        {stageNotDroppedText(13)}
                                    </span>
                                )}
                            </div>
                        )}

                        {/* YELLOW (Advanced) */}
                        {isYellowUnlocked && (
                            <div className={clsx("flex items-center justify-between text-yellow-400", !yellowAllowed && "opacity-55")}>
                                <div className="flex items-center gap-3">
                                    <div className="relative">
                                        <Square size={20} className="fill-yellow-500/20 text-yellow-500 rotate-45" />
                                    </div>
                                    <span className="font-mono text-slate-200 text-[13px]">{getCurrencyName('yellow')} ({yellowRate}:1)</span>
                                </div>
                                {yellowAllowed ? (
                                    <span className="text-xl font-black font-mono tabular-nums" title={displayResourcesYellow.toLocaleString()}>
                                        {formatCompactNumber(displayResourcesYellow)}
                                    </span>
                                ) : (
                                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/35 text-amber-300/90">
                                        {stageNotDroppedText(6)}
                                    </span>
                                )}
                            </div>
                        )}

                        {/* BLUE (Standard) */}
                        <div className="flex items-center justify-between text-cyan-400">
                            <div className="flex items-center gap-3">
                                <div className="relative">
                                    <Triangle size={24} className="fill-cyan-400/20 text-cyan-400" />
                                </div>
                                <div className="flex flex-col">
                                    <span className="font-mono text-slate-100 text-sm">{t.settlement.blueData} ({conversionRate}:1)</span>
                                    {starterBoostApplied && (
                                        <span className="text-[11px] font-mono text-amber-300">
                                            {currentLanguage === 'zh' ? '★ 首次戰鬥保底補給' : currentLanguage === 'zh-CN' ? '★ 首次战斗保底补给' : currentLanguage === 'ja' ? '★ 初回出撃ボーナス適用' : '★ First-Run Starter Boost'}
                                        </span>
                                    )}
                                    {firstClearBonusApplied && (
                                        <span className="text-[11px] font-mono text-emerald-300 font-bold">
                                            {currentLanguage === 'zh' ? '🏆 首次擊破唱片獎勵 +50' : currentLanguage === 'zh-CN' ? '🏆 首次击破唱片奖励 +50' : currentLanguage === 'ja' ? '🏆 初回クリア報酬 +50' : '🏆 First Clear Bonus +50'}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <span className="text-2xl xl:text-3xl font-black font-mono tabular-nums shrink-0 drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]" title={displayResourcesBlue.toLocaleString()}>
                                +{formatCompactNumber(displayResourcesBlue)}
                            </span>
                        </div>
                    </div>

                    {/* INCREMENTAL GOAL & NEXT UNLOCK MOTIVATOR */}
                    {phase === 'DONE' && (affordableUpgradeCount > 0 || nextGoal) && (
                        <div className="mt-3 pt-3 border-t border-blue-500/20 space-y-2">
                            {affordableUpgradeCount > 0 && (
                                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-xs font-mono text-amber-200">
                                    <span className="flex items-center gap-1.5 font-bold">
                                        <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                                        {currentLanguage === 'zh'
                                            ? `目前有 ${affordableUpgradeCount} 項科技可以升級`
                                            : currentLanguage === 'zh-CN'
                                                ? `目前有 ${affordableUpgradeCount} 项科技可以升级`
                                                : currentLanguage === 'ja'
                                                    ? `現在 ${affordableUpgradeCount} 件の強化が可能です`
                                                    : `${affordableUpgradeCount} upgrade${affordableUpgradeCount > 1 ? 's' : ''} ready in StarMap`}
                                    </span>
                                </div>
                            )}

                            {nextGoal && (
                                <div className="space-y-1.5 text-[13px] font-mono">
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                        <span className="text-slate-300">
                                            {currentLanguage === 'zh' ? '下一個目標' : currentLanguage === 'zh-CN' ? '下一个目标' : currentLanguage === 'ja' ? '次の目標' : 'Next Goal'}
                                        </span>
                                        <span className={clsx(
                                            "shrink-0 font-bold tabular-nums",
                                            nextGoal.remaining === 0 ? "text-emerald-300" : nextGoal.currencyType === 'yellow' ? "text-yellow-300" : nextGoal.currencyType === 'red' ? "text-rose-300" : "text-cyan-300"
                                        )} title={`${nextGoal.current.toLocaleString()} / ${nextGoal.cost.toLocaleString()}`}>
                                            {formatCompactNumber(nextGoal.current)} / {formatCompactNumber(nextGoal.cost)} ({nextGoal.pct}%)
                                        </span>
                                    </div>
                                    <div className="text-sm font-bold text-white leading-snug break-words">
                                        {getNodeDisplayName(nextGoal.node.id, nextGoal.node.label)}
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-slate-800/90 overflow-hidden border border-white/15">
                                        <div
                                            className={clsx(
                                                "h-full rounded-full transition-all duration-700",
                                                nextGoal.remaining === 0
                                                    ? "bg-gradient-to-r from-emerald-400 to-cyan-300"
                                                    : nextGoal.currencyType === 'yellow'
                                                        ? "bg-gradient-to-r from-amber-500 to-yellow-300"
                                                        : nextGoal.currencyType === 'red'
                                                            ? "bg-gradient-to-r from-rose-600 to-red-400"
                                                            : "bg-gradient-to-r from-cyan-500 to-sky-300"
                                            )}
                                            style={{ width: `${Math.max(4, nextGoal.pct)}%` }}
                                        />
                                    </div>
                                    <div className={clsx("text-xs", nextGoal.remaining === 0 ? "text-emerald-300 font-bold" : "text-slate-200")}>
                                        {nextGoal.remaining === 0
                                            ? (currentLanguage === 'zh'
                                                ? '✨ 已達成解鎖條件！前往升級系統解鎖！'
                                                : currentLanguage === 'zh-CN'
                                                    ? '✨ 已达成解锁条件！前往升级系统解锁！'
                                                    : currentLanguage === 'ja'
                                                        ? '✨ 解除条件を達成！強化画面で解放できます！'
                                                        : '✨ Ready to unlock in Upgrade System!')
                                            : (currentLanguage === 'zh'
                                                ? `再獲得 ${formatCompactNumber(nextGoal.remaining)} 點${getCurrencyName(nextGoal.currencyType)}即可解鎖！`
                                                : currentLanguage === 'zh-CN'
                                                    ? `再获得 ${formatCompactNumber(nextGoal.remaining)} 点${getCurrencyName(nextGoal.currencyType)}即可解锁！`
                                                    : currentLanguage === 'ja'
                                                        ? `あと ${formatCompactNumber(nextGoal.remaining)} ${getCurrencyName(nextGoal.currencyType)}で解放！`
                                                        : `Only ${formatCompactNumber(nextGoal.remaining)} more ${getCurrencyName(nextGoal.currencyType)} to unlock!`)}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                )}

                {/* NEXT TRACK (Conditional) */}
                {onNextLevel && phase === 'DONE' && (
                    <button
                        ref={nextTrackRef}
                        onMouseEnter={() => { if (phase === 'DONE') setNavIndex(0); musicManager.playUISwipe(); }}
                        onClick={(e) => {
                            e.stopPropagation();
                            musicManager.playMenuConfirm();
                            onNextLevel();
                        }}
                        className={clsx(
                            "shrink-0 w-80 group relative px-8 py-4 bg-cyan-900/30 border border-cyan-500/50 hover:bg-cyan-800/50 hover:border-cyan-400 text-cyan-400 rounded-xl transition-all hover:scale-105 overflow-hidden hover:shadow-[0_0_30px_rgba(34,211,238,0.3)] focus:outline-none flex items-center justify-center",
                            navIndex === 0 ? "ring-4 ring-cyan-400 scale-105" : ""
                        )}
                    >
                        <div className="absolute inset-0 bg-cyan-500/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 skew-x-12 pointer-events-none" />
                        <span className="relative text-2xl font-black italic leading-none flex items-center justify-center gap-3">
                            {t.settlement.nextTrack}
                            <Play size={22} className="fill-current" />
                        </span>
                    </button>
                )}

                {/* UPGRADE BUTTON - PRIMARY CTA (Hidden in Tokkun 99 Mode) */}
                {showUpgradeButton && onUpgrade && (
                <button
                    ref={upgradeRef}
                    onMouseEnter={() => { if (phase === 'DONE') setNavIndex(1); musicManager.playUISwipe(); }}
                    onClick={(e) => {
                        e.stopPropagation();
                        musicManager.playMenuConfirm();
                        onUpgrade();
                    }}
                    className={clsx(
                        "relative shrink-0 w-80 px-8 py-4 rounded-xl transition-all duration-500 flex flex-col items-center justify-center gap-1.5 group ring-onset focus:outline-none",
                        phase === 'DONE'
                            ? "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-lg cursor-pointer"
                            : "bg-gray-800 scale-90 opacity-50 cursor-not-allowed grayscale",
                        // Focus State
                        phase === 'DONE' && navIndex === 1 ? "ring-4 ring-white scale-105 z-10" : ""
                    )}
                    disabled={phase !== 'DONE'}
                >
                    {/* Red Notification LED Badge when affordable StarMap upgrades are available */}
                    {phase === 'DONE' && affordableUpgradeCount > 0 && (
                        <span
                            className="absolute -top-2.5 -right-2.5 z-20 flex items-center justify-center pointer-events-none"
                            aria-label={`${affordableUpgradeCount} upgrades available`}
                        >
                            <span className="absolute inline-flex h-7 w-7 rounded-full bg-red-500/80 animate-ping" />
                            <span className="relative inline-flex items-center justify-center min-w-[26px] h-[26px] px-1.5 rounded-full bg-red-500 border-2 border-red-200 text-white text-xs font-mono font-black shadow-[0_0_16px_rgba(239,68,68,0.95)] tabular-nums">
                                {affordableUpgradeCount > 99 ? '99+' : affordableUpgradeCount}
                            </span>
                        </span>
                    )}

                    <div className="flex items-center gap-3">
                        <ArrowUpCircle size={28} className="text-white group-hover:animate-bounce" />
                        <span className="text-3xl font-black italic text-white tracking-widest leading-none">{t.settlement.upgrade}</span>
                    </div>
                    {phase === 'DONE' && (
                        <span className="text-xs font-mono text-indigo-200 uppercase tracking-[0.2em] group-hover:text-white">
                            {t.settlement.spendResources}
                        </span>
                    )}
                </button>
                )}

                <div className="shrink-0 h-px w-32 bg-gray-800 my-1" />

                {/* SECONDARY ACTIONS */}
                <div className={clsx(
                    "shrink-0 flex flex-col gap-2.5 transition-all duration-500 delay-200",
                    phase === 'DONE' ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
                )}>
                    <button
                        ref={retryRef}
                        onMouseEnter={() => { setNavIndex(2); musicManager.playUISwipe(); }}
                        onClick={(e) => {
                            e.stopPropagation();
                            musicManager.playMenuConfirm();
                            onboardingTelemetry.recordRetryClicked();
                            onRetry();
                        }}
                        className={clsx(
                            "w-64 px-6 py-2.5 border hover:border-white hover:bg-white/5 text-gray-400 hover:text-white rounded-lg transition-colors flex items-center justify-center gap-3 focus:outline-none",
                            navIndex === 2 ? "border-white bg-white/10 text-white ring-2 ring-white/50" : "border-gray-700"
                        )}
                    >
                        <RotateCcw size={18} />
                        <span className="font-mono font-bold">{t.settlement.retry}</span>
                    </button>

                    {onSelectTrack && (
                        <button
                            ref={selectTrackRef}
                            onMouseEnter={() => { setNavIndex(3); musicManager.playUISwipe(); }}
                            onClick={(e) => {
                                e.stopPropagation();
                                musicManager.playMenuConfirm();
                                onSelectTrack();
                            }}
                            className={clsx(
                                "w-64 px-6 py-2.5 border hover:border-cyan-400 hover:bg-cyan-500/15 text-cyan-300/90 hover:text-cyan-200 rounded-lg transition-colors flex items-center justify-center gap-3 focus:outline-none",
                                navIndex === 3 ? "border-cyan-400 bg-cyan-500/20 text-cyan-200 ring-2 ring-cyan-400/60" : "border-cyan-700/60"
                            )}
                        >
                            <Disc3 size={18} />
                            <span className="font-mono font-bold">{t.settlement.selectTrack}</span>
                        </button>
                    )}

                    <button
                        ref={menuRef}
                        onMouseEnter={() => { setNavIndex(4); musicManager.playUISwipe(); }}
                        onClick={(e) => {
                            e.stopPropagation();
                            musicManager.playMenuConfirm();
                            onMainMenu();
                        }}
                        className={clsx(
                            "w-64 px-6 py-2.5 hover:bg-red-500/10 text-gray-500 hover:text-red-400 rounded-lg transition-colors flex items-center justify-center gap-3 text-sm focus:outline-none",
                            navIndex === 4 ? "bg-red-500/20 text-red-400 ring-2 ring-red-500/50" : ""
                        )}
                    >
                        <Home size={16} />
                        <span className="font-mono">{t.settlement.abort}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};
