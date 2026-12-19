import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { starMapNodes, type StarNode } from '../data/StarMapData';
import { SteamBridge } from './SteamBridge';

export interface ScoreData {
    highScore: number;
    maxSurvivalTime: number; // ms
    isCleared?: boolean; // Track if the level has been beaten
}

export type SaveGameMode = 'NORMAL' | 'CHALLENGE' | 'TOKKUN99';

/** Challenge Mode unlocks once Stage 19 (Main Campaign) is cleared (or Stage 20 cleared). */
export function isChallengeModeUnlocked(scores?: Record<string, ScoreData>): boolean {
    if (!scores) return false;
    return Object.entries(scores).some(([id, data]) => data?.isCleared && (/^19[._\s]/.test(id) || /^20[._\s]/.test(id)));
}

/** Tokkun 99 Mode unlocks once Stage 20 (True Finale) is cleared. */
export function isTokkun99Unlocked(scores?: Record<string, ScoreData>): boolean {
    if (!scores) return false;
    return Object.entries(scores).some(([id, data]) => data?.isCleared && /^20[._\s]/.test(id));
}

// StarmapNode definition removed in favor of Shared StarNode

export interface GameSaveState {
    settings: {
        language: 'en' | 'zh' | 'zh-CN' | 'ja';
        masterVolume: number;
        bgmVolume: number; // Music
        sfxVolume: number; // Sound Effects
        resolution: string;
        fullscreen: boolean;
        bulletStyle?: 'neon_energy' | 'glyph' | 'classic';
        bulletGlowIntensity?: number;
        controlScheme?: 'kbm' | 'keyboard';
        showHitbox?: boolean;
    };
    scores: Record<string, ScoreData>; // Keyed by Track ID (Normal Campaign)
    challengeScores: Record<string, ScoreData>; // Keyed by Track ID (Challenge Mode)
    tokkun99Scores: Record<string, ScoreData>; // Keyed by Track ID (Tokkun 99 Mode)
    starmap: {
        nodes: StarNode[];
        currentPosition: string | null;
        lastUnlockedNodeId: string | null; // Track last unlock
    };
    resources: {
        blue: number;
        yellow: number;
        red: number;
    };
    tutorials: {
        grazeSeen: boolean;
        introSeen: boolean;
        dataIntroSeen: boolean;
        settlementGuideSeen: boolean;
        starMapGuideSeen: boolean;
    };
    achievements: string[];
    unlockedTracks: string[]; // List of Track IDs
    lastSelectedGear?: number;
    firstRunPityUsed?: boolean; // Ensures first normal settlement grants >= 10 Blue Data
    firstStage1ClearBonusClaimed?: boolean; // Grants +50 Blue Data + climax animation on first Stage 1 clear
    lastRunByTrack?: Record<string, {
        totalScore: number;
        survivalTime: number;
        grazeScore: number;
    }>;
    recentUpgrades?: Array<{
        nodeId: string;
        title: string;
        statLine: string;
        deltaBadge?: string;
    }>;


    // Transient / Session Data (Persisted for simplicity)
    lastSettlementResult: {
        survivalTime: number;
        survivalScore: number;
        timeThunderScore: number;
        thunderstormScore: number;
        grazeScore: number;
        freezeGrazeScore: number;
        flashGrazeScore: number;
        plasmaScore: number;
        overloadBusterScore: number;
        isCleared: boolean;
        isNewRecord: boolean; // Score Record
        isNewTimeRecord: boolean; // Time Record
        resourcesClaimed?: boolean; // Prevents re-granting resources when returning from StarMap via ESC
        settlementSnapshot?: {
            blueGained: number;
            yellowGained: number;
            redGained: number;
            starterBoostApplied: boolean;
            firstClearBonusApplied: boolean;
            prevRunSnapshot: { totalScore: number; survivalTime: number; grazeScore: number } | null;
        };
    } | null;

    // Actions
    setSettings: (settings: Partial<GameSaveState['settings']>) => void;
    setLastSettlementResult: (result: GameSaveState['lastSettlementResult']) => void;
    saveSettlementSnapshot: (snapshot: NonNullable<NonNullable<GameSaveState['lastSettlementResult']>['settlementSnapshot']>) => void;
    claimSettlementResources: (blue: number, yellow: number, red: number) => boolean;
    saveScore: (trackId: string, score: number, time: number, isCleared: boolean) => void;
    saveModeScore: (mode: SaveGameMode, trackId: string, score: number, time: number, isCleared: boolean) => void;
    unlockNode: (nodeId: string) => void;
    visitNode: (nodeId: string) => void;
    updateStarmapNodes: (nodes: any[], lastUnlockedId?: string) => void; // Optional tracking
    addResources: (type: 'blue' | 'yellow' | 'red', amount: number) => void;
    convertResources: (from: 'blue' | 'yellow', to: 'yellow' | 'red', inputCost: number, outputGain: number) => boolean;
    addResearchPoints: (amount: number) => void; // Shortcut for Settlement
    syncWithDefinitions: () => void;
    markTutorialSeen: (key: 'grazeSeen' | 'introSeen' | 'dataIntroSeen' | 'settlementGuideSeen' | 'starMapGuideSeen') => void;

    unlockAchievement: (id: string) => void;
    unlockTrack: (id: string) => void;
    setLastSelectedGear: (gear: number) => void;
    recordTrackRunSnapshot: (trackId: string, snapshot: { totalScore: number; survivalTime: number; grazeScore: number }) => void;
    pushRecentUpgrade: (item: { nodeId: string; title: string; statLine: string; deltaBadge?: string }) => void;
    clearRecentUpgrades: () => void;
    markFirstStage1ClearClaimed: () => void;
    resetProgress: () => void;
}

export const useGameSaveStore = create<GameSaveState>()(
    persist(
        (set) => ({
            settings: {
                language: 'en',
                masterVolume: 50,
                bgmVolume: 50,
                sfxVolume: 50,
                resolution: '1920x1080',
                fullscreen: false,
                bulletStyle: 'neon_energy',
                bulletGlowIntensity: 70,
                controlScheme: 'kbm',
                showHitbox: true,
            },
            scores: {},
            challengeScores: {},
            tokkun99Scores: {},
            starmap: { nodes: starMapNodes.map(n => ({ ...n })), currentPosition: null, lastUnlockedNodeId: null },
            resources: { blue: 0, yellow: 0, red: 0 },
            tutorials: { grazeSeen: false, introSeen: false, dataIntroSeen: false, settlementGuideSeen: false, starMapGuideSeen: false },
            achievements: [],
            unlockedTracks: [],
            lastSelectedGear: 2,
            firstRunPityUsed: false,
            firstStage1ClearBonusClaimed: false,
            lastRunByTrack: {},
            recentUpgrades: [],
            lastSettlementResult: null,

            // ... (settings actions)

            setLastSelectedGear: (gear) => set({ lastSelectedGear: gear }),

            setSettings: (newSettings) => set((state) => ({
                settings: { ...state.settings, ...newSettings }
            })),

            setLastSettlementResult: (result) => set({ lastSettlementResult: result }),

            saveSettlementSnapshot: (snapshot) => set((state) => {
                if (!state.lastSettlementResult) return state;
                return {
                    lastSettlementResult: {
                        ...state.lastSettlementResult,
                        settlementSnapshot: snapshot,
                    },
                };
            }),

            claimSettlementResources: (blue, yellow, red) => {
                let claimedNow = false;
                set((state) => {
                    if (!state.lastSettlementResult || state.lastSettlementResult.resourcesClaimed) {
                        return state;
                    }
                    claimedNow = true;
                    return {
                        resources: {
                            blue: Math.max(0, (state.resources.blue || 0) + Math.max(0, blue)),
                            yellow: Math.max(0, (state.resources.yellow || 0) + Math.max(0, yellow)),
                            red: Math.max(0, (state.resources.red || 0) + Math.max(0, red)),
                        },
                        firstRunPityUsed: state.firstRunPityUsed || blue > 0,
                        lastSettlementResult: {
                            ...state.lastSettlementResult,
                            resourcesClaimed: true,
                        },
                    };
                });
                return claimedNow;
            },

            // ... (score actions)
            saveScore: (trackId, score, time, isCleared) => set((state) => {
                const current = state.scores[trackId] || { highScore: 0, maxSurvivalTime: 0, isCleared: false };
                return {
                    scores: {
                        ...state.scores,
                        [trackId]: {
                            highScore: Math.max(current.highScore, score),
                            maxSurvivalTime: Math.max(current.maxSurvivalTime, time),
                            isCleared: current.isCleared || isCleared // Once cleared, stays cleared
                        }
                    }
                };
            }),

            saveModeScore: (mode, trackId, score, time, isCleared) => set((state) => {
                const bucketKey = mode === 'CHALLENGE' ? 'challengeScores' : mode === 'TOKKUN99' ? 'tokkun99Scores' : 'scores';
                const bucket = state[bucketKey] || {};
                const current = bucket[trackId] || { highScore: 0, maxSurvivalTime: 0, isCleared: false };
                return {
                    [bucketKey]: {
                        ...bucket,
                        [trackId]: {
                            highScore: Math.max(current.highScore, score),
                            maxSurvivalTime: Math.max(current.maxSurvivalTime, time),
                            isCleared: current.isCleared || isCleared,
                        }
                    }
                } as Partial<GameSaveState>;
            }),

            unlockNode: (nodeId) => set((state) => ({
                starmap: {
                    ...state.starmap,
                    nodes: state.starmap.nodes.map(n =>
                        n.id === nodeId ? { ...n, unlocked: true } : n
                    )
                }
            })),

            visitNode: (nodeId) => set((state) => ({
                starmap: {
                    ...state.starmap,
                    currentPosition: nodeId,
                    nodes: state.starmap.nodes.map(n =>
                        n.id === nodeId ? { ...n, visited: true } : n
                    )
                }
            })),

            updateStarmapNodes: (nodes, lastUnlockedId) => set((state) => ({
                starmap: {
                    ...state.starmap,
                    nodes: nodes,
                    lastUnlockedNodeId: lastUnlockedId ?? state.starmap.lastUnlockedNodeId
                }
            })),

            syncWithDefinitions: () => set((state) => {
                if (!state.starmap || !Array.isArray(state.starmap.nodes) || state.starmap.nodes.length === 0) {
                    return { starmap: { nodes: starMapNodes.map(n => ({ ...n })), currentPosition: null, lastUnlockedNodeId: null } };
                }
                const currentById = new Map(state.starmap.nodes.map(n => [n.id, n]));
                const mergedNodes = starMapNodes.map(def => {
                    const existing = currentById.get(def.id);
                    if (existing) {
                        const starterUnlocked = Boolean(def.unlocked);
                        return {
                            ...def,
                            unlocked: existing.unlocked || starterUnlocked,
                            level: Math.max(starterUnlocked ? (def.level || 1) : 0, Math.min(existing.level || 0, def.maxLevel || 1)),
                        };
                    }
                    console.log(`[GameSaveStore] Migrating new node: ${def.id}`);
                    return { ...def };
                });

                return {
                    starmap: {
                        ...state.starmap,
                        nodes: mergedNodes,
                        lastUnlockedNodeId: state.starmap.lastUnlockedNodeId ?? null
                    }
                };
            }),

            addResources: (type, amount) => set((state) => {
                const current = state.resources[type] || 0;
                console.log(`[GameSaveStore] Add ${type}: ${current} + ${amount} = ${current + amount}`);
                return {
                    resources: {
                        ...state.resources,
                        [type]: Math.max(0, current + amount)
                    }
                };
            }),

            convertResources: (from, to, inputCost, outputGain) => {
                if (inputCost <= 0 || outputGain <= 0) return false;
                let converted = false;
                set((state) => {
                    const currentFrom = state.resources[from] || 0;
                    if (currentFrom < inputCost) return state;
                    converted = true;
                    return {
                        resources: {
                            ...state.resources,
                            [from]: currentFrom - inputCost,
                            [to]: (state.resources[to] || 0) + outputGain,
                        }
                    };
                });
                return converted;
            },

            addResearchPoints: (amount) => set((state) => {
                // Defaulting to BLUE for standard score conversion
                const current = state.resources.blue || 0;
                return {
                    resources: {
                        ...state.resources,
                        blue: current + amount
                    }
                };
            }),

            markTutorialSeen: (key) => set((state) => ({
                tutorials: { ...state.tutorials, [key]: true }
            })),

            unlockAchievement: (id) => set((state) => {
                if (state.achievements.includes(id)) return {};

                // Dispatch Event for Notification & sync to Steam if running as desktop build
                window.dispatchEvent(new CustomEvent('achievement-unlocked', { detail: { id } }));
                SteamBridge.unlockAchievement(id);

                return { achievements: [...state.achievements, id] };
            }),

            unlockTrack: (id) => set((state) => {
                const current = state.unlockedTracks || [];
                if (current.includes(id)) return {};
                console.log(`[GameSave] Unlocked Track: ${id}`);
                return { unlockedTracks: [...current, id] };
            }),


            recordTrackRunSnapshot: (trackId, snapshot) => set((state) => ({
                lastRunByTrack: {
                    ...(state.lastRunByTrack || {}),
                    [trackId]: snapshot,
                },
            })),

            pushRecentUpgrade: (item) => set((state) => {
                const prev = (state.recentUpgrades || []).filter(u => u.nodeId !== item.nodeId);
                return {
                    recentUpgrades: [...prev, item].slice(-3),
                };
            }),

            clearRecentUpgrades: () => set({ recentUpgrades: [] }),

            markFirstStage1ClearClaimed: () => set({ firstStage1ClearBonusClaimed: true }),

            resetProgress: () => set({
                scores: {},
                challengeScores: {},
                tokkun99Scores: {},
                starmap: {
                    nodes: starMapNodes.map(n => ({
                        ...n,
                        unlocked: Boolean(n.unlocked),
                        level: n.unlocked ? (n.level || 1) : 0
                    })),
                    currentPosition: null,
                    lastUnlockedNodeId: null
                },
                resources: { blue: 0, yellow: 0, red: 0 },
                tutorials: { grazeSeen: false, introSeen: false, dataIntroSeen: false, settlementGuideSeen: false, starMapGuideSeen: false },

                achievements: [],
                unlockedTracks: [],
                lastSelectedGear: 2,
                firstRunPityUsed: false,
                firstStage1ClearBonusClaimed: false,
                lastRunByTrack: {},
                recentUpgrades: [],
            })
        }),
        {
            name: 'perfect-grazer-save',
            storage: createJSONStorage(() => localStorage),
        }
    )
);
