import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { ChoreographyEvent } from '../patterns/GeometricChoreographyPattern';
import { getBuiltInLevelConfig } from '../data/BuiltInLevels';

export interface LevelConfig {
    trackId: string;
    clearScore?: number;
    allowedResources?: ('blue' | 'yellow' | 'red')[];

    // Beat Sync & Special Mode Metadata
    bpm?: number;
    beatOffset?: number;
    isEndless?: boolean; // Stage 20: Reaching clearScore awards Clear without stopping the run!

    // Fixed-Timestamp Geometric Danmaku Choreography
    choreographyEvents?: ChoreographyEvent[];

    // Star Thresholds (Survival Time in ms)
    starThresholds: {
        bronze: number; // default 30000
        silver: number; // default 60000
        gold: number;   // default 90000
    };

    // Pattern Schedule (Pattern ID -> Start Time in Seconds)
    // If a pattern is not in this map or value is -1, it is DISABLED.
    // If value is >= 0, it starts becoming available after that many seconds.
    patternSchedule: {
        [patternId: string]: number | { start: number; end?: number };
    };

    // Time Difficulty Curve (Rate Cap)
    difficultyStages: {
        time: number; // Seconds
        rateCap: number; // Max bullets spawning per second
    }[];

    // Endless Ramp Config
    endlessRampStart: number; // Seconds (e.g. 40s) for +rate/sec
    endlessRampRate?: number; // Bullets per second added (Default 1)
}

export const DEFAULT_LEVEL_CONFIG: Omit<LevelConfig, 'trackId'> = {
    clearScore: 10000,
    allowedResources: ['blue', 'yellow', 'red'],
    bpm: 128,
    beatOffset: 0,
    isEndless: false,
    starThresholds: {
        bronze: 30000,
        silver: 60000,
        gold: 90000
    },
    patternSchedule: {
        'BASIC': 0,
        'RAIN': 0,
        'MANDALA': 15,
        'WAVE': 20,
        'LOTUS': 25,
        'LASER': 25,
        'LOCK_ON_LASER': 30,
        'DNA': 30,
        'BOUNCE': 35,
        'HOMING': 35,
        'PRISM': 40,
        'SWEEP': 45,
        'RING': 45,
        'SNIPER': 50,
        'SPIRAL': 55,
        'CHAOTIC_RAIN': 60,
        'CROSSFIRE': 65,
        'CROSS_SWEEP': 70,
        'MULTI_LASER': 75,
        'GALAXY': 80,
    },
    difficultyStages: [
        { time: 0, rateCap: 10 },
        { time: 20, rateCap: 25 },
        { time: 40, rateCap: 50 },
        { time: 60, rateCap: 80 }
    ],
    endlessRampStart: 70,
    endlessRampRate: 1.5
};

interface LevelConfigState {
    configs: Record<string, LevelConfig>; // trackId -> Custom User Override Config

    getConfig: (trackId: string) => LevelConfig;
    saveConfig: (trackId: string, config: LevelConfig) => void;
    resetConfig: (trackId: string) => void;
}

export const useLevelConfigStore = create<LevelConfigState>()(
    persist(
        (set, get) => ({
            configs: {},

            getConfig: (trackId) => {
                const stored = get().configs[trackId];
                if (stored) return stored;

                // Use Built-In 20-Stage Campaign Preset if available
                const builtIn = getBuiltInLevelConfig(trackId);
                if (builtIn) return builtIn;

                // Fallback for custom imported MP3s
                return {
                    trackId,
                    ...DEFAULT_LEVEL_CONFIG
                };
            },

            saveConfig: (trackId, config) => set((state) => ({
                configs: {
                    ...state.configs,
                    [trackId]: config
                }
            })),

            resetConfig: (trackId) => set((state) => {
                const newConfigs = { ...state.configs };
                delete newConfigs[trackId];
                return { configs: newConfigs };
            })
        }),
        {
            name: 'level-config-storage',
            storage: createJSONStorage(() => localStorage),
        }
    )
);
