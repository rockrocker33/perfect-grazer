import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface LevelConfig {
    trackId: string;
    clearScore?: number; // Added to match DEFAULT_LEVEL_CONFIG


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
        [patternId: string]: number;
    };

    // Time Difficulty Curve (Rate Cap)
    // Defined as stages. Engine interpolates or steps between them?
    // User requested "Set [Seconds] -> Cap [Amount]".
    // MainScene currently steps: <10s: 8, <20s: 20...
    // We will use a list of stages sorted by time.
    difficultyStages: {
        time: number; // Seconds
        rateCap: number; // Max bullets spawning per second
    }[];

    // Endless Ramp Config
    endlessRampStart: number; // Seconds (e.g. 40s) for +rate/sec
    endlessRampRate?: number; // Bullets per second added (Default 1)
}

export const DEFAULT_LEVEL_CONFIG: Omit<LevelConfig, 'trackId'> = {
    clearScore: 3000,
    starThresholds: {
        bronze: 30000,
        silver: 60000,
        gold: 90000
    },
    patternSchedule: {
        'BASIC': 0,
        'ADVANCED': 30, // Default logic was >30s for KICK variant
        'BOSS': 60,     // Default logic was >60s for PAD variant
        // Specific Internal Patterns (Mapped in DifficultyManager)
        'HOMING': 30,
        'RAIN': 0,
        'CHAOTIC_RAIN': 50,
        'LASER': 20,    // "Laser" (Basic Crossfire)
        'CROSSFIRE': 60, // "Crossfire" (Chaos Crossfire)
        'SNIPER': 45,
        'MANDALA': 20,  // Basic: Available early
        'SPIRAL': 60,   // Advanced/Upper: Late game
        'SWEEP': 30,    // New Sweep
        'CROSS_SWEEP': 60,
        'LOTUS': 15,    // Creative
        'DNA': 25,
        'PRISM': 40,
        'GALAXY': 70,
        'WAVE': 35,
        'LOCK_ON_LASER': 25,
        'MULTI_LASER': 60,
        'RING': 50,
        'BOUNCE': 25
    },
    difficultyStages: [
        { time: 0, rateCap: 8 },
        { time: 10, rateCap: 20 },
        { time: 20, rateCap: 40 },
        { time: 30, rateCap: 80 }
    ],
    endlessRampStart: 40,
    endlessRampRate: 1
};

interface LevelConfigState {
    configs: Record<string, LevelConfig>; // trackId -> Config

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

                // Return Default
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
