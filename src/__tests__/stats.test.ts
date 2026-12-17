import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock useGameSaveStore BEFORE importing StatsHelper
// StatsHelper.getUnlockedNodes() falls back to real starMapNodes when nodes.length === 0,
// so we use a sentinel node '__test_sentinel__' to prevent the fallback.
vi.mock('../game/managers/GameSaveStore', () => {
    const SENTINEL = { id: '__test_sentinel__', type: 'start', x: 0, y: 0, label: '', description: '', cost: 0, unlocked: false, level: 0, maxLevel: 0 };
    let mockNodes: any[] = [SENTINEL];
    return {
        useGameSaveStore: {
            getState: () => ({
                starmap: { nodes: mockNodes }
            }),
            __setMockNodes: (nodes: any[]) => { mockNodes = [SENTINEL, ...nodes]; },
        }
    };
});

// Import AFTER mock is set up
import { StatsHelper } from '../game/data/StatsHelper';
import { useGameSaveStore } from '../game/managers/GameSaveStore';
import HeatManager, { GEAR_RAMP_UP_DURATION_MS, getGearTargetMultiplier } from '../game/managers/HeatManager';

function setNodes(nodes: any[]) {
    (useGameSaveStore as any).__setMockNodes(nodes);
}

function makeNode(id: string, type: string, opts: Partial<{ unlocked: boolean; level: number; maxLevel: number }> = {}) {
    return {
        id,
        type,
        x: 0, y: 0,
        label: id,
        description: '',
        cost: 0,
        currencyType: 'blue',
        unlocked: opts.unlocked ?? true,
        level: opts.level ?? 1,
        maxLevel: opts.maxLevel ?? 1,
    };
}

// ═══════════════════════════════════════════════════════════
// 1. CONVERSION RATES
// ═══════════════════════════════════════════════════════════
describe('Data Conversion Rates', () => {
    beforeEach(() => setNodes([]));

    it('base blue conversion rate is 100 with no upgrades', () => {
        expect(StatsHelper.getDataConversionRate()).toBe(100);
    });

    it('extraction_efficiency_1 at level 3 reduces rate by 30%', () => {
        setNodes([
            makeNode('extraction_efficiency_1', 'stat_extraction_efficiency', { level: 3 }),
        ]);
        // 100 * (1 - 0.3) = 70
        expect(StatsHelper.getDataConversionRate()).toBe(70);
    });

    it('both efficiency nodes at max level reduce rate by 60%', () => {
        setNodes([
            makeNode('extraction_efficiency_1', 'stat_extraction_efficiency', { level: 3 }),
            makeNode('extraction_efficiency_2', 'stat_extraction_efficiency', { level: 3 }),
        ]);
        // 100 * (1 - 0.6) = 40 (Math.round avoids IEEE 754 drift)
        expect(StatsHelper.getDataConversionRate()).toBe(40);
    });

    it('reduction caps at 90%', () => {
        setNodes([
            makeNode('extraction_efficiency_1', 'stat_extraction_efficiency', { level: 5 }),
            makeNode('extraction_efficiency_2', 'stat_extraction_efficiency', { level: 5 }),
        ]);
        // 100 * (1 - 0.9) = 10
        expect(StatsHelper.getDataConversionRate()).toBe(10);
    });

    it('yellow base rate is 10000', () => {
        expect(StatsHelper.getYellowConversionRate()).toBe(10000);
    });

    it('red base rate is 1000000', () => {
        expect(StatsHelper.getRedConversionRate()).toBe(1000000);
    });

    it('yellow rate reduces with upgrades', () => {
        setNodes([
            makeNode('extraction_efficiency_yellow_1', 'stat_extraction_efficiency_yellow', { level: 2 }),
        ]);
        // 10000 * (1 - 0.2) = 8000
        expect(StatsHelper.getYellowConversionRate()).toBe(8000);
    });
});

// ═══════════════════════════════════════════════════════════
// 2. SKILL UNLOCK CHECKS
// ═══════════════════════════════════════════════════════════
describe('Skill Unlock Checks', () => {
    beforeEach(() => setNodes([]));

    it('data collection is locked by default', () => {
        expect(StatsHelper.isDataCollectionUnlocked()).toBe(false);
    });

    it('data collection is unlocked when data_extractor node is unlocked', () => {
        setNodes([makeNode('data_extractor', 'start')]);
        expect(StatsHelper.isDataCollectionUnlocked()).toBe(true);
    });

    it('synchro converter is locked by default', () => {
        expect(StatsHelper.isSynchroConverterUnlocked()).toBe(false);
    });

    it('synchro converter detects unlocked state', () => {
        setNodes([makeNode('synchro_converter', 'special')]);
        expect(StatsHelper.isSynchroConverterUnlocked()).toBe(true);
    });

    it('flash is not unlocked when node exists but unlocked=false', () => {
        setNodes([makeNode('flash_unlock', 'passive_mechanic', { unlocked: false })]);
        expect(StatsHelper.isFlashUnlocked()).toBe(false);
    });

    it('plasma is unlocked when burst_unlock exists', () => {
        setNodes([makeNode('burst_unlock', 'passive_mechanic')]);
        expect(StatsHelper.isPlasmaUnlocked()).toBe(true);
    });
});

// ═══════════════════════════════════════════════════════════
// 3. STAT SCALING FORMULAS
// ═══════════════════════════════════════════════════════════
describe('Stat Scaling Formulas', () => {
    beforeEach(() => setNodes([]));

    it('flash cost is 30 base, reduces by 5 per upgrade tier', () => {
        expect(StatsHelper.getFlashCost()).toBe(30);

        setNodes([makeNode('flash_cost_1', 'stat_flash_cost')]);
        expect(StatsHelper.getFlashCost()).toBe(25);

        setNodes([
            makeNode('flash_cost_1', 'stat_flash_cost'),
            makeNode('flash_cost_2', 'stat_flash_cost'),
            makeNode('flash_cost_3', 'stat_flash_cost'),
        ]);
        expect(StatsHelper.getFlashCost()).toBe(15);
    });

    it('flash cost has a minimum of 5', () => {
        setNodes([
            makeNode('flash_cost_1', 'stat_flash_cost'),
            makeNode('flash_cost_2', 'stat_flash_cost'),
            makeNode('flash_cost_3', 'stat_flash_cost'),
        ]);
        expect(StatsHelper.getFlashCost()).toBeGreaterThanOrEqual(5);
    });

    it('max heat is 0 when heat is not unlocked', () => {
        expect(StatsHelper.getMaxHeat()).toBe(0);
    });

    it('max heat starts at 100 when heat is unlocked', () => {
        setNodes([makeNode('heat_unlock', 'passive_mechanic')]);
        expect(StatsHelper.getMaxHeat()).toBe(100);
    });

    it('heat capacity upgrades add 100 per level', () => {
        setNodes([
            makeNode('heat_unlock', 'passive_mechanic'),
            makeNode('heat_cap_1', 'stat_heat_capacity', { level: 2 }),
        ]);
        // 100 base + 2 * 100 = 300
        expect(StatsHelper.getMaxHeat()).toBe(300);
    });

    it('overload unlock adds 100 to max heat', () => {
        setNodes([
            makeNode('heat_unlock', 'passive_mechanic'),
            makeNode('overload_unlock', 'passive_mechanic'),
        ]);
        expect(StatsHelper.getMaxHeat()).toBe(200);
    });

    it('plasma orb score base is 2000, scales per tier, and gem is 5x jackpot', () => {
        expect(StatsHelper.getPlasmaOrbScore()).toBe(2000);
        expect(StatsHelper.getPlasmaGemScore()).toBe(150000);

        setNodes([
            makeNode('plasma_score_1', 'stat_plasma_score', { level: 2 }),
            makeNode('plasma_score_2', 'stat_plasma_score', { level: 3 }),
            makeNode('plasma_score_3', 'stat_plasma_score', { level: 1 }),
        ]);
        // 2000 + 2*2000 + 3*8000 + 1*30000 = 60,000; gem = 5 * 60,000 = 300,000
        expect(StatsHelper.getPlasmaOrbScore()).toBe(60000);
        expect(StatsHelper.getPlasmaGemScore()).toBe(300000);
    });

    it('graze score and survival score scale exponentially across tiers', () => {
        setNodes([
            makeNode('graze_score_1', 'stat_graze_score', { level: 3 }),
            makeNode('graze_score_2', 'stat_graze_score', { level: 2 }),
            makeNode('score_rate_1', 'stat_score_rate', { level: 2 }),
            makeNode('score_rate_2', 'stat_score_rate', { level: 2 }),
        ]);
        // Graze: 200 base + 3*100 + 2*300 = 1100
        expect(StatsHelper.getGrazeScoreReward()).toBe(1100);
        // Survival: 100 base + 2*50 + 2*150 = 500
        expect(StatsHelper.getSurvivalScoreRate()).toBe(500);
    });

    it('freeze duration starts at 3000ms', () => {
        expect(StatsHelper.getFreezeDuration()).toBe(3000);
    });

    it('freeze duration increases by 1000ms per upgrade', () => {
        setNodes([
            makeNode('freeze_duration_1', 'stat_freeze_duration'),
            makeNode('freeze_duration_2', 'stat_freeze_duration'),
        ]);
        expect(StatsHelper.getFreezeDuration()).toBe(5000);
    });

    it('Stage 20 is locked by default and unlocks with unlock_stage_20 node', () => {
        expect(StatsHelper.isStage20Unlocked()).toBe(false);
        setNodes([makeNode('unlock_stage_20', 'stage_20_unlock')]);
        expect(StatsHelper.isStage20Unlocked()).toBe(true);
    });

    it('overload_multiplier nodes do not leak into base heat level multiplier gain', () => {
        setNodes([
            makeNode('heat_multiplier_1', 'stat_heat_multiplier', { level: 4 }),
            makeNode('overload_multiplier_1', 'stat_overload_multiplier', { level: 5 }),
            makeNode('overload_multiplier_2', 'stat_heat_multiplier', { level: 5 }), // Even legacy saves ignored by id prefix!
        ]);
        // Base 0.1 + 4 * 0.1 = 0.5 (overload_multiplier must NOT add to heat multiplier gain)
        expect(StatsHelper.getHeatLevelMultiplierGain()).toBeCloseTo(0.5, 5);
        // Overload bonus: base 1.0 + 10 * 0.5 = 6.0
        expect(StatsHelper.getOverloadScoreBonus()).toBeCloseTo(6.0, 5);
    });

    it('defaults a fresh game to Gear 2 (no premature Gear 3 x1.10 bonus) until unlock_gear is unlocked', () => {
        setNodes([]);
        expect(StatsHelper.isGearSystemUnlocked()).toBe(false);
        expect(StatsHelper.getMinGear()).toBe(2);
        expect(StatsHelper.getMaxGear()).toBe(2);
        expect(getGearTargetMultiplier(StatsHelper.getMaxGear())).toBeCloseTo(1.0, 5);

        setNodes([makeNode('unlock_gear', 'gear_unlock')]);
        expect(StatsHelper.isGearSystemUnlocked()).toBe(true);
        expect(StatsHelper.getMinGear()).toBe(2);
        expect(StatsHelper.getMaxGear()).toBe(3);
    });

    it('Plan A Gear score multiplier scales 1.00 / 1.00 / 1.10 / 1.20 / 1.35 with 1.2s upshift ramp-up and instant downshift', () => {
        expect(getGearTargetMultiplier(1)).toBeCloseTo(1.0, 5);
        expect(getGearTargetMultiplier(2)).toBeCloseTo(1.0, 5);
        expect(getGearTargetMultiplier(3)).toBeCloseTo(1.1, 5);
        expect(getGearTargetMultiplier(4)).toBeCloseTo(1.2, 5);
        expect(getGearTargetMultiplier(5)).toBeCloseTo(1.35, 5);

        const hm = new HeatManager();
        expect(hm.getGearMultiplier()).toBeCloseTo(1.0, 5);

        // Upshift to Gear 5: starts ramping from 1.0, NOT instant 1.35 (blocks 0.1s gear-flicking cheese)
        hm.setGear(5);
        expect(hm.getGearMultiplier()).toBeCloseTo(1.0, 5);

        // Halfway through 1.2s ramp (600ms) -> 1.175
        hm.update(0, GEAR_RAMP_UP_DURATION_MS / 2);
        expect(hm.getGearMultiplier()).toBeCloseTo(1.175, 4);

        // Full 1.2s ramp completed -> 1.35 and multiplied into totalMultiplier
        hm.update(0, GEAR_RAMP_UP_DURATION_MS / 2);
        expect(hm.getGearMultiplier()).toBeCloseTo(1.35, 5);
        expect(hm.getTotalMultiplier()).toBeCloseTo(1.35, 5);

        // Downshift to Gear 2 -> drops immediately to 1.0
        hm.setGear(2);
        expect(hm.getGearMultiplier()).toBeCloseTo(1.0, 5);
        expect(hm.getTotalMultiplier()).toBeCloseTo(1.0, 5);
    });
});

// ═══════════════════════════════════════════════════════════
// 4. TOKKUN 99 PURE-SKILL MODE OVERRIDES
// ═══════════════════════════════════════════════════════════
describe('Tokkun 99 Pure-Skill Mode Overrides', () => {
    afterEach(() => {
        StatsHelper.setGameMode('NORMAL');
        setNodes([]);
    });

    it('strips all superpowers & StarMap passives while granting base Graze, 3-bar Heat, and Gears 1-5', () => {
        // Simulate a fully maxed save with every major superpower & upgrade unlocked
        setNodes([
            makeNode('data_extractor', 'start'),
            makeNode('synchro_converter', 'special'),
            makeNode('graze_unlock', 'passive_mechanic'),
            makeNode('graze_score_1', 'stat_graze_score', { level: 5 }),
            makeNode('graze_radius_1', 'stat_graze_radius', { level: 3 }),
            makeNode('score_rate_1', 'stat_score_rate', { level: 5 }),
            makeNode('heat_unlock', 'passive_mechanic'),
            makeNode('heat_cap_1', 'stat_heat_capacity', { level: 5 }),
            makeNode('heat_multiplier_1', 'stat_heat_multiplier', { level: 5 }),
            makeNode('burst_unlock', 'passive_mechanic'),
            makeNode('flash_unlock', 'passive_mechanic'),
            makeNode('freeze_unlock', 'passive_mechanic'),
            makeNode('overload_unlock', 'passive_mechanic'),
            makeNode('time_thunder', 'passive_mechanic'),
            makeNode('thunderstorm_unlock', 'passive_mechanic'),
            makeNode('unlock_stage_20', 'stage_20_unlock'),
        ]);

        // Sanity check: in NORMAL mode everything is active
        StatsHelper.setGameMode('NORMAL');
        expect(StatsHelper.isPlasmaUnlocked()).toBe(true);
        expect(StatsHelper.isFlashUnlocked()).toBe(true);
        expect(StatsHelper.isFreezeUnlocked()).toBe(true);
        expect(StatsHelper.isOverloadUnlocked()).toBe(true);
        expect(StatsHelper.isDataCollectionUnlocked()).toBe(true);
        expect(StatsHelper.getMaxHeat()).toBeGreaterThan(300);

        // Switch to TOKKUN99: all superpowers off, pure-skill baseline active
        StatsHelper.setGameMode('TOKKUN99');
        expect(StatsHelper.isTokkun99Mode()).toBe(true);
        expect(StatsHelper.isPlasmaUnlocked()).toBe(false);
        expect(StatsHelper.isFlashUnlocked()).toBe(false);
        expect(StatsHelper.isFreezeUnlocked()).toBe(false);
        expect(StatsHelper.isOverloadUnlocked()).toBe(false);
        expect(StatsHelper.isTimeThunderUnlocked()).toBe(false);
        expect(StatsHelper.isThunderstormUnlocked()).toBe(false);
        expect(StatsHelper.isDataCollectionUnlocked()).toBe(false);
        expect(StatsHelper.isSynchroConverterUnlocked()).toBe(false);

        // Pure-skill baseline: Graze (+1 radius level = 35px), 2/3 bullet speed, 3-bar Heat, Gears 1-5
        expect(StatsHelper.isGrazeUnlocked()).toBe(true);
        expect(StatsHelper.getGrazeScoreReward()).toBe(200);
        expect(StatsHelper.getGrazeRadius()).toBe(35);
        expect(StatsHelper.getBaseBulletSpeedMultiplier()).toBeCloseTo(2 / 3, 5);
        expect(StatsHelper.getSurvivalScoreRate()).toBe(100);
        expect(StatsHelper.isHeatUnlocked()).toBe(true);
        expect(StatsHelper.getMaxHeat()).toBe(300);
        expect(StatsHelper.getHeatLevelMultiplierGain()).toBeCloseTo(0.1, 5);
        expect(StatsHelper.isGearSystemUnlocked()).toBe(true);
        expect(StatsHelper.getMinGear()).toBe(1);
        expect(StatsHelper.getMaxGear()).toBe(5);

        // Stage 20 unlock still reads real saved node
        expect(StatsHelper.isStage20Unlocked()).toBe(true);
    });

    it('gates Beat Flash score bonus behind unlock_beat_flash and scales Phase Shift duration cleanly', () => {
        StatsHelper.setGameMode('NORMAL');
        setNodes([makeNode('flash_unlock', 'passive_mechanic')]);
        expect(StatsHelper.isBeatFlashUnlocked()).toBe(false);
        expect(StatsHelper.getBeatFlashScoreBonusPerStack()).toBe(0);
        expect(StatsHelper.getFlashDuration()).toBe(500);

        setNodes([
            makeNode('flash_unlock', 'passive_mechanic'),
            makeNode('unlock_beat_flash', 'passive_mechanic'),
            makeNode('flash_duration_1', 'stat_flash_duration'),
            makeNode('flash_duration_2', 'stat_flash_duration'),
            makeNode('flash_score_1', 'stat_flash_score', { level: 3 }),
        ]);
        expect(StatsHelper.isBeatFlashUnlocked()).toBe(true);
        expect(StatsHelper.getFlashDuration()).toBe(700);
        // Base 0.05 + 3 * 0.02 = 0.11 per stack
        expect(StatsHelper.getBeatFlashScoreBonusPerStack()).toBeCloseTo(0.11, 5);
    });
});
