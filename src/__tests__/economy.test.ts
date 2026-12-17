import { describe, it, expect } from 'vitest';
import {
    calculateResources,
    calculateCompression,
    BLUE_TO_YELLOW_RATIO,
    YELLOW_TO_RED_RATIO,
    type ResourceCalcParams,
} from '../game/utils/calculateResources';
import { useGameSaveStore } from '../game/managers/GameSaveStore';

// Default rates (no upgrades)
const BASE_BLUE_RATE = 100;
const BASE_YELLOW_RATE = 10000;
const BASE_RED_RATE = 1000000;
const ALL_ALLOWED = ['blue', 'yellow', 'red'];

/** Helper to create params with sensible defaults */
function makeParams(overrides: Partial<ResourceCalcParams> = {}): ResourceCalcParams {
    return {
        totalScore: 0,
        isDataUnlocked: true,
        isSynchro: false,
        isYellowUnlocked: false,
        isRedUnlocked: false,
        conversionRate: BASE_BLUE_RATE,
        yellowRate: BASE_YELLOW_RATE,
        redRate: BASE_RED_RATE,
        allowed: ALL_ALLOWED,
        ...overrides,
    };
}

// ═══════════════════════════════════════════════════════════
// 1. DATA NOT UNLOCKED
// ═══════════════════════════════════════════════════════════
describe('Data Not Unlocked', () => {
    it('returns zero resources when data collection is not unlocked', () => {
        const result = calculateResources(makeParams({
            totalScore: 1000000,
            isDataUnlocked: false,
        }));
        expect(result).toEqual({ blueGained: 0, yellowGained: 0, redGained: 0 });
    });
});

// ═══════════════════════════════════════════════════════════
// 2. EARLY GAME (Blue only)
// ═══════════════════════════════════════════════════════════
describe('Early Game - Blue Only', () => {
    it('converts 50,000 score to 500 blue', () => {
        const result = calculateResources(makeParams({ totalScore: 50000 }));
        expect(result.blueGained).toBe(500);
        expect(result.yellowGained).toBe(0);
        expect(result.redGained).toBe(0);
    });

    it('converts 100,000 score to 1000 blue', () => {
        const result = calculateResources(makeParams({ totalScore: 100000 }));
        expect(result.blueGained).toBe(1000);
    });

    it('converts 200,000 score to 2000 blue', () => {
        const result = calculateResources(makeParams({ totalScore: 200000 }));
        expect(result.blueGained).toBe(2000);
    });

    it('does NOT apply pity bonus when only blue is unlocked', () => {
        // Pity only triggers when yellow/red is unlocked
        const result = calculateResources(makeParams({ totalScore: 100000 }));
        // Without pity: 100000 / 100 = 1000 (exact, no bonus)
        expect(result.blueGained).toBe(1000);
    });
});

// ═══════════════════════════════════════════════════════════
// 3. MID GAME (Yellow Unlocked, NO Synchro)
// ═══════════════════════════════════════════════════════════
describe('Mid Game - Yellow Unlocked, No Synchro', () => {
    it('500k score: yellow gets modulo share, blue gets +10% pity', () => {
        const result = calculateResources(makeParams({
            totalScore: 500000,
            isYellowUnlocked: true,
        }));
        // Modulo: 500000 / 10000 = 50 yellow, remainder = 0, blue = 0
        // Pity: fullBlue = 500000/100 = 5000, bonus = 500
        expect(result.yellowGained).toBe(50);
        expect(result.blueGained).toBe(500); // 0 + 500 pity
    });

    it('1M score: properly distributes with pity', () => {
        const result = calculateResources(makeParams({
            totalScore: 1000000,
            isYellowUnlocked: true,
        }));
        expect(result.yellowGained).toBe(100);
        expect(result.blueGained).toBe(1000); // 0 + 1000 pity
    });

    it('partial remainder goes to blue AND pity adds on top', () => {
        // 55000: yellow = 5 (remainder 5000), blue = 50 base + 55 pity = 105
        const result = calculateResources(makeParams({
            totalScore: 55000,
            isYellowUnlocked: true,
        }));
        expect(result.yellowGained).toBe(5);
        // base blue = 5000/100 = 50, pity = floor(550*0.1) = 55 -> total 105
        expect(result.blueGained).toBe(105);
    });
});

// ═══════════════════════════════════════════════════════════
// 4. LATE GAME (Red + Yellow, NO Synchro)
// ═══════════════════════════════════════════════════════════
describe('Late Game - Red+Yellow, No Synchro', () => {
    it('2M score: red gets share, yellow+blue get pity', () => {
        const result = calculateResources(makeParams({
            totalScore: 2000000,
            isYellowUnlocked: true,
            isRedUnlocked: true,
        }));
        // Modulo: red = 2, remainder = 0 -> yellow = 0, blue = 0
        // Pity: fullBlue = 20000, +10% = 2000; fullYellow = 200, +10% = 20
        expect(result.redGained).toBe(2);
        expect(result.yellowGained).toBe(20);
        expect(result.blueGained).toBe(2000);
    });

    it('5M score: proportional pity', () => {
        const result = calculateResources(makeParams({
            totalScore: 5000000,
            isYellowUnlocked: true,
            isRedUnlocked: true,
        }));
        expect(result.redGained).toBe(5);
        expect(result.yellowGained).toBe(50);
        expect(result.blueGained).toBe(5000);
    });
});

// ═══════════════════════════════════════════════════════════
// 5. SYNCHRO CONVERTER (Parallel Mode)
// ═══════════════════════════════════════════════════════════
describe('Synchro Converter - Parallel Mode', () => {
    it('2M score: all tiers get full independent share + pity', () => {
        const result = calculateResources(makeParams({
            totalScore: 2000000,
            isYellowUnlocked: true,
            isRedUnlocked: true,
            isSynchro: true,
        }));
        // Parallel: red = 2, yellow = 200, blue = 20000
        // Pity STILL applies: blue += 2000, yellow += 20
        expect(result.redGained).toBe(2);
        expect(result.yellowGained).toBe(220); // 200 + 20
        expect(result.blueGained).toBe(22000); // 20000 + 2000
    });

    it('5M score: synchro gives much more than non-synchro', () => {
        const noSync = calculateResources(makeParams({
            totalScore: 5000000,
            isYellowUnlocked: true,
            isRedUnlocked: true,
            isSynchro: false,
        }));
        const sync = calculateResources(makeParams({
            totalScore: 5000000,
            isYellowUnlocked: true,
            isRedUnlocked: true,
            isSynchro: true,
        }));
        // Synchro should give significantly more blue and yellow
        expect(sync.blueGained).toBeGreaterThan(noSync.blueGained);
        expect(sync.yellowGained).toBeGreaterThan(noSync.yellowGained);
        expect(sync.redGained).toBe(noSync.redGained); // Red is always the same
    });
});

// ═══════════════════════════════════════════════════════════
// 6. EDGE CASES
// ═══════════════════════════════════════════════════════════
describe('Edge Cases', () => {
    it('zero score returns zero (with pity fallback = 1 blue)', () => {
        const result = calculateResources(makeParams({ totalScore: 0 }));
        expect(result.blueGained).toBe(1); // Pity fallback
        expect(result.yellowGained).toBe(0);
        expect(result.redGained).toBe(0);
    });

    it('level limits restrict resources to allowed types without eating lower-tier score', () => {
        const result = calculateResources(makeParams({
            totalScore: 5000000,
            isYellowUnlocked: true,
            isRedUnlocked: true,
            allowed: ['blue'], // Only blue allowed
        }));
        expect(result.redGained).toBe(0);
        expect(result.yellowGained).toBe(0);
        // Full 5,000,000 / 100 = 50,000 blue (not eaten by disallowed red/yellow!)
        expect(result.blueGained).toBe(50000);
    });

    it('Stage 12 (blue+yellow only) with Red unlocked does NOT eat score away from Yellow', () => {
        const result = calculateResources(makeParams({
            totalScore: 400000000,
            isYellowUnlocked: true,
            isRedUnlocked: true,
            conversionRate: 40,
            yellowRate: 4000,
            redRate: 1000000,
            allowed: ['blue', 'yellow'],
        }));
        expect(result.redGained).toBe(0);
        // Full 400,000,000 / 4,000 = 100,000 yellow (not cannibalized by disallowed red!)
        expect(result.yellowGained).toBe(100000);
        // Blue gets 10% pity of full blue (10,000,000 * 0.1 = 1,000,000)
        expect(result.blueGained).toBe(1000000);
    });

    it('very small score with all unlocked still gives pity', () => {
        const result = calculateResources(makeParams({
            totalScore: 50,
            isYellowUnlocked: true,
            isRedUnlocked: true,
        }));
        // Modulo: red=0, yellow=0, blue=0
        // Pity: fullBlue=0, bonus=0
        // All zero -> fallback pity = 1 blue
        expect(result.blueGained).toBe(1);
    });

    it('upgraded conversion rates produce more resources', () => {
        // Simulating extraction_efficiency upgrades (6 levels * 10% = 60% reduction)
        const upgradedRate = Math.floor(100 * (1 - 0.6)); // = 40
        const result = calculateResources(makeParams({
            totalScore: 100000,
            conversionRate: upgradedRate,
        }));
        // 100000 / 40 = 2500 (vs 1000 at base rate)
        expect(result.blueGained).toBe(2500);
    });
});

// ═══════════════════════════════════════════════════════════
// 7. DATA COMPRESSION (Option B Overflow Resource Sink)
// ═══════════════════════════════════════════════════════════
describe('Data Compression (Blue -> Yellow, Yellow -> Red)', () => {
    it('compresses excess blue into yellow at 200:1 for 50% and MAX cleanly', () => {
        const maxPlan = calculateCompression(1000793, BLUE_TO_YELLOW_RATIO, 1);
        expect(maxPlan.outputGain).toBe(5003);
        expect(maxPlan.inputCost).toBe(1000600);
        expect(1000793 - maxPlan.inputCost).toBe(193); // clean remainder < 200

        const halfPlan = calculateCompression(1000793, BLUE_TO_YELLOW_RATIO, 0.5);
        expect(halfPlan.outputGain).toBe(2501);
        expect(halfPlan.inputCost).toBe(500200);
    });

    it('compresses excess yellow into red at 500:1 and returns 0 below threshold', () => {
        expect(calculateCompression(499, YELLOW_TO_RED_RATIO, 1)).toEqual({ inputCost: 0, outputGain: 0 });
        expect(calculateCompression(500, YELLOW_TO_RED_RATIO, 0.5)).toEqual({ inputCost: 500, outputGain: 1 });
        expect(calculateCompression(100000, YELLOW_TO_RED_RATIO, 1)).toEqual({ inputCost: 100000, outputGain: 200 });
    });
});

// ═══════════════════════════════════════════════════════════
// 8. SETTLEMENT RESOURCE CLAIM IDEMPOTENCY (No ESC-to-StarMap Exploit)
// ═══════════════════════════════════════════════════════════
describe('Settlement Resource Claim Idempotency', () => {
    it('credits settlement resources strictly once per run even across repeated StarMap ESC round-trips', () => {
        const store = useGameSaveStore.getState();
        store.resetProgress();

        // Simulate run #1 finishing -> fresh settlement result with resourcesClaimed: false
        store.setLastSettlementResult({
            survivalTime: 45000,
            survivalScore: 5000,
            timeThunderScore: 0,
            thunderstormScore: 0,
            grazeScore: 15000,
            freezeGrazeScore: 0,
            flashGrazeScore: 0,
            plasmaScore: 0,
            overloadBusterScore: 0,
            isCleared: true,
            isNewRecord: true,
            isNewTimeRecord: true,
            resourcesClaimed: false,
        });

        // First claim on SettlementScreen DONE -> succeeds once
        expect(useGameSaveStore.getState().claimSettlementResources(500, 12, 1)).toBe(true);
        expect(useGameSaveStore.getState().resources).toEqual({ blue: 500, yellow: 12, red: 1 });
        expect(useGameSaveStore.getState().lastSettlementResult?.resourcesClaimed).toBe(true);

        // User enters StarMap, spends all resources, then presses ESC back to SettlementScreen
        useGameSaveStore.getState().addResources('blue', -500);
        useGameSaveStore.getState().addResources('yellow', -12);
        useGameSaveStore.getState().addResources('red', -1);
        expect(useGameSaveStore.getState().resources).toEqual({ blue: 0, yellow: 0, red: 0 });

        // Remounted SettlementScreen tries to claim again -> blocked!
        expect(useGameSaveStore.getState().claimSettlementResources(500, 12, 1)).toBe(false);
        expect(useGameSaveStore.getState().claimSettlementResources(500, 12, 1)).toBe(false);
        expect(useGameSaveStore.getState().resources).toEqual({ blue: 0, yellow: 0, red: 0 });

        // Run #2 finishes -> fresh unclaimed settlement result allows claiming once again
        useGameSaveStore.getState().setLastSettlementResult({
            ...useGameSaveStore.getState().lastSettlementResult!,
            resourcesClaimed: false,
        });
        expect(useGameSaveStore.getState().claimSettlementResources(120, 3, 0)).toBe(true);
        expect(useGameSaveStore.getState().resources).toEqual({ blue: 120, yellow: 3, red: 0 });
    });
});
