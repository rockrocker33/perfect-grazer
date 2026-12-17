import { starMapNodes, type StarNode } from './StarMapData';
import { useGameSaveStore } from '../managers/GameSaveStore';

export class StatsHelper {
    private static activeMode: 'NORMAL' | 'CHALLENGE' | 'TOKKUN99' = 'NORMAL';

    static setGameMode(mode: 'NORMAL' | 'CHALLENGE' | 'TOKKUN99') {
        this.activeMode = mode;
    }

    static getGameMode(): 'NORMAL' | 'CHALLENGE' | 'TOKKUN99' {
        return this.activeMode;
    }

    static isTokkun99Mode(): boolean {
        return this.activeMode === 'TOKKUN99';
    }

    /** Base global bullet speed multiplier for the active game mode (Tokkun 999 = 2/3 speed for pure-dodge readability). */
    static getBaseBulletSpeedMultiplier(): number {
        return this.activeMode === 'TOKKUN99' ? 2 / 3 : 1.0;
    }

    private static getUnlockedNodes(): StarNode[] {
        // In Tokkun 99 mode, ALL StarMap superpowers & passive upgrades are stripped!
        if (this.activeMode === 'TOKKUN99') return [];
        const nodes = useGameSaveStore.getState().starmap.nodes;
        return nodes.length > 0 ? nodes : starMapNodes;
    }

    static getPlayerSpeed(): number {
        let speed = 400; // Base speed



        return speed;
    }

    static getHeatDecayRate(): number {
        // Base Decay: 10 per second
        let decay = 10;

        const nodes = this.getUnlockedNodes();

        // Heat Decay I (heat_1): Was multiplier, now Flat -1? 
        // User request: "Level 1: 1 HEAT per second reduction"
        // Let's standardize ALL decay upgrades to Flat Reduction.

        // heat_1 (Provide HEAT I)
        if (nodes.find(n => n.id === 'heat_1' && n.unlocked)) {
            decay -= 1;
        }

        // heat_decay_2 to 5
        const decayNodes = nodes.filter(n => n.id.startsWith('heat_decay_') && n.unlocked);
        decayNodes.forEach(n => {
            // heat_decay_2, 3, 4, 5
            // Each level reduces 1
            decay -= (n.level || 0) * 1;
        });

        return Math.max(0, decay);
    }

    static getGrazeRadius(): number {
        // Tokkun 999 pure-skill baseline includes +1 graze radius level (30 + 5 = 35px)
        if (this.activeMode === 'TOKKUN99') return 35;

        const nodes = this.getUnlockedNodes();
        let radius = 30; // Base radius

        // graze_1 (Sensors I): +5
        if (nodes.find(n => n.id === 'graze_1' && n.unlocked)) {
            radius += 5;
        }

        // graze_range_2, 3...
        const rangeNodes = nodes.filter(n => n.id.startsWith('graze_range_') && n.unlocked);
        rangeNodes.forEach(n => {
            radius += (n.level || 0) * 5;
        });

        return radius;
    }

    static isDataCollectionUnlocked(): boolean {
        if (this.activeMode === 'TOKKUN99') return false;
        return !!useGameSaveStore.getState().starmap.nodes.find(n => n.id === 'data_extractor')?.unlocked;
    }

    static isSynchroConverterUnlocked(): boolean {
        if (this.activeMode === 'TOKKUN99') return false;
        return !!useGameSaveStore.getState().starmap.nodes.find(n => n.id === 'synchro_converter')?.unlocked;
    }

    static isYellowDataUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'data_extractor_yellow' && n.unlocked);
    }

    static isRedDataUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'data_extractor_red' && n.unlocked);
    }

    static isStage20Unlocked(): boolean {
        const rawNodes = useGameSaveStore.getState().starmap.nodes;
        const list = rawNodes.length > 0 ? rawNodes : starMapNodes;
        return list.some(n => n.id === 'unlock_stage_20' && n.unlocked);
    }

    static getInfiniteDamageMultiplier(): number {
        const node = this.getUnlockedNodes().find(n => n.id === 'infinite_dmg_blue' && n.unlocked);
        return node ? (node.level || 0) * 0.01 : 0;
    }

    static getInfiniteHeatGainMultiplier(): number {
        const node = this.getUnlockedNodes().find(n => n.id === 'infinite_heat_yellow' && n.unlocked);
        return node ? (node.level || 0) * 0.01 : 0;
    }

    static getInfiniteScoreMultiplier(): number {
        const node = this.getUnlockedNodes().find(n => n.id === 'infinite_overload_red' && n.unlocked);
        return node ? (node.level || 0) * 0.01 : 0;
    }

    static getDataConversionRate(): number {
        let reduction = 0;
        const nodes = this.getUnlockedNodes();

        // extraction_efficiency_1: Rate -10% per level
        const eff1 = nodes.find(n => n.id === 'extraction_efficiency_1' && n.unlocked);
        if (eff1) reduction += (eff1.level || 0) * 0.10;

        // extraction_efficiency_2: Rate -10% per level
        const eff2 = nodes.find(n => n.id === 'extraction_efficiency_2' && n.unlocked);
        if (eff2) reduction += (eff2.level || 0) * 0.10;

        // Cap reduction at 90% (just in case)
        reduction = Math.min(0.9, reduction);

        return Math.round(100 * (1 - reduction));
    }

    static getYellowConversionRate(): number {
        let reduction = 0;
        const nodes = this.getUnlockedNodes();

        const eff1 = nodes.find(n => n.id === 'extraction_efficiency_yellow_1' && n.unlocked);
        if (eff1) reduction += (eff1.level || 0) * 0.10;

        const eff2 = nodes.find(n => n.id === 'extraction_efficiency_yellow_2' && n.unlocked);
        if (eff2) reduction += (eff2.level || 0) * 0.10;

        reduction = Math.min(0.9, reduction);
        return Math.round(10000 * (1 - reduction));
    }

    static getRedConversionRate(): number {
        let reduction = 0;
        const nodes = this.getUnlockedNodes();

        const eff1 = nodes.find(n => n.id === 'extraction_efficiency_red_1' && n.unlocked);
        if (eff1) reduction += (eff1.level || 0) * 0.10;

        const eff2 = nodes.find(n => n.id === 'extraction_efficiency_red_2' && n.unlocked);
        if (eff2) reduction += (eff2.level || 0) * 0.10;

        reduction = Math.min(0.9, reduction);
        return Math.round(1000000 * (1 - reduction));
    }

    static isGrazeUnlocked(): boolean {
        if (this.activeMode === 'TOKKUN99') return true;
        const nodes = this.getUnlockedNodes();
        return !!nodes.find(n => n.id === 'Grazer' && n.unlocked);
    }

    static isHeatUnlocked(): boolean {
        if (this.activeMode === 'TOKKUN99') return true;
        const nodes = this.getUnlockedNodes();
        return !!nodes.find(n => n.id === 'heat_unlock' && n.unlocked);
    }

    static isPlasmaUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'burst_unlock' && n.unlocked);
    }

    static isOverloadUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'overload_unlock' && n.unlocked);
    }

    static isFlashUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'flash_unlock' && n.unlocked);
    }

    static getFlashCost(): number {
        let cost = 30;
        const nodes = this.getUnlockedNodes();

        // flash_cost_1: -5
        if (nodes.find(n => n.id === 'flash_cost_1' && n.unlocked)) cost -= 5;
        // flash_cost_2: -5
        if (nodes.find(n => n.id === 'flash_cost_2' && n.unlocked)) cost -= 5;
        // flash_cost_3: -5
        if (nodes.find(n => n.id === 'flash_cost_3' && n.unlocked)) cost -= 5;

        return Math.max(5, cost);
    }

    static getFlashDuration(): number {
        let duration = 500;
        const nodes = this.getUnlockedNodes();

        // flash_duration_1: +100
        if (nodes.find(n => n.id === 'flash_duration_1' && n.unlocked)) duration += 100;
        // flash_duration_2: +100
        if (nodes.find(n => n.id === 'flash_duration_2' && n.unlocked)) duration += 100;
        // flash_duration_3: +100
        if (nodes.find(n => n.id === 'flash_duration_3' && n.unlocked)) duration += 100;

        return duration;
    }

    static getFreezeSlowFactor(): number {
        let factor = 0.8;
        const nodes = this.getUnlockedNodes();

        // freeze_slow_1: -0.1 (multiplicative? No, description said "Freeze Slow +10%" which implies reduction of speed factor)
        // User clarified: "Use twice is 50%*50%=0.25%". This implies the BASE factor is what stacks in MainScene.
        // BUT, for the *Upgrade Node itself*, it says "Increase Slow Ratio".
        // Let's assume the NODE changes the BASE factor.
        // Default: 0.8.
        // Level 1: -0.1 -> 0.7
        // Level 2: -0.1 -> 0.6
        // Level 3: -0.1 -> 0.5

        if (nodes.find(n => n.id === 'freeze_slow_1' && n.unlocked)) factor -= 0.1;
        if (nodes.find(n => n.id === 'freeze_slow_2' && n.unlocked)) factor -= 0.1;
        if (nodes.find(n => n.id === 'freeze_slow_3' && n.unlocked)) factor -= 0.1;

        return Math.max(0.1, factor);
    }

    static getFreezeDuration(): number {
        let duration = 3000;
        const nodes = this.getUnlockedNodes();

        // freeze_duration_1: +1000
        if (nodes.find(n => n.id === 'freeze_duration_1' && n.unlocked)) duration += 1000;
        // freeze_duration_2: +1000
        if (nodes.find(n => n.id === 'freeze_duration_2' && n.unlocked)) duration += 1000;
        // freeze_duration_3: +1000
        if (nodes.find(n => n.id === 'freeze_duration_3' && n.unlocked)) duration += 1000;

        return duration;
    }

    static getFreezeHeatCost(): number {
        let cost = 70;
        const nodes = this.getUnlockedNodes();

        if (nodes.find(n => n.id === 'freeze_heat_1' && n.unlocked)) cost -= 10;
        if (nodes.find(n => n.id === 'freeze_heat_2' && n.unlocked)) cost -= 10;
        if (nodes.find(n => n.id === 'freeze_heat_3' && n.unlocked)) cost -= 10;

        return Math.max(10, cost);
    }

    static getFreezeCooldown(): number {
        let cooldown = 3000;
        const nodes = this.getUnlockedNodes();

        // Duration nodes INCREASE cooldown by same amount
        if (nodes.find(n => n.id === 'freeze_duration_1' && n.unlocked)) cooldown += 1000;
        if (nodes.find(n => n.id === 'freeze_duration_2' && n.unlocked)) cooldown += 1000;
        if (nodes.find(n => n.id === 'freeze_duration_3' && n.unlocked)) cooldown += 1000;

        // Cooldown nodes DECREASE cooldown
        if (nodes.find(n => n.id === 'freeze_cooldown_1' && n.unlocked)) cooldown -= 1000;
        if (nodes.find(n => n.id === 'freeze_cooldown_2' && n.unlocked)) cooldown -= 1000;
        if (nodes.find(n => n.id === 'freeze_cooldown_3' && n.unlocked)) cooldown -= 1000;

        return Math.max(3000, cooldown);
    }

    static isFreezeUnlocked(): boolean {
        const nodes = this.getUnlockedNodes();
        const node = nodes.find(n => n.id === 'freeze_unlock');
        return node ? node.unlocked : false;
    }

    static getMaxHeat(): number {
        if (this.activeMode === 'TOKKUN99') return 300; // Tokkun 99: strictly 3 heat bars (0-300%)
        if (!this.isHeatUnlocked()) return 0;

        // Base 100 (1 Bar)
        let maxHeat = 100;

        // Original logic checked explicit IDs. 
        // Updated logic should check type 'stat_heat_capacity' OR ID naming convention.
        // The original IDs were: heat_capacity_1, heat_capacity_2, heat_capacity_3
        // New request adds heat_capacity_4, 5? Or just "Increase Heat Bars II, III".
        // Current JSON has heat_capacity_1, 2, 3.
        // User request: "Increase Heat Bars II: 3 Levels, III: 3 Levels".
        // This likely maps to `heat_capacity_2` (II) and `heat_capacity_3` (III)?
        // If so, we can just use the generic filter.

        const capNodes = this.getUnlockedNodes().filter(n => n.type === 'stat_heat_capacity' && n.unlocked);
        capNodes.forEach(n => {
            // Each level adds 1 bar (100 heat)
            maxHeat += (n.level || 0) * 100;
        });

        // Overload Unlock (+100)
        if (this.isOverloadUnlocked()) {
            maxHeat += 100;
        }

        return maxHeat;
    }

    static getOverloadHeatGainMultiplier(): number {
        // Base penalty: 50% gain (0.5)
        let multiplier = 0.5;

        // Dampener I & II (Reduction)
        // Each level reduces gain by 10% (additive)
        let reduction = 0;

        const nodes = this.getUnlockedNodes();

        // Dampener I (Max 3 Lv = 30%)
        const node1 = nodes.find(n => n.id === 'overload_dampener_1');
        if (node1 && node1.unlocked) reduction += (node1.level || 0) * 0.1;

        // Dampener II (Max 3 Lv = 30%)
        const node2 = nodes.find(n => n.id === 'overload_dampener_2');
        if (node2 && node2.unlocked) reduction += (node2.level || 0) * 0.1;

        // Cap reduction at 100% (just in case)
        reduction = Math.min(reduction, 1.0);

        // Apply reduction
        multiplier *= (1.0 - reduction);

        return Math.max(0, multiplier);
    }

    static isOverloadBusterUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'overload_buster' && n.unlocked);
    }

    static getEnergyRecoveryRate(): number {
        const node = this.getUnlockedNodes().find(n => n.id === 'energy_recovery' && n.unlocked);
        return node ? (node.level || 0) * 50 : 0;
    }

    static getOverloadScoreBonus(): number {
        // Base bonus: +100% (1.0)
        let bonus = 1.0;

        // New: Overload Multiplier Upgrades (I, II)
        // 5 Levels, +50% per level.
        const multNodes = this.getUnlockedNodes().filter(n => n.id.startsWith('overload_multiplier_') && n.unlocked);
        multNodes.forEach(n => {
            bonus += (n.level || 0) * 0.5;
        });

        return bonus;
    }

    static getHeatLevelMultiplierGain(): number {
        // Base: 0.1 per 100% Heat level
        // Tiered scaling prevents late-game diminishing returns:
        // I: +10% (+0.10), II: +15% (+0.15), III: +20% (+0.20), IV: +25% (+0.25), V: +30% (+0.30)
        let gain = 0.1;

        const tierMap: Record<string, number> = {
            heat_multiplier_1: 0.10,
            heat_multiplier_2: 0.15,
            heat_multiplier_3: 0.20,
            heat_multiplier_4: 0.25,
            heat_multiplier_5: 0.30,
        };

        const nodes = this.getUnlockedNodes().filter(
            n => n.type === 'stat_heat_multiplier' && !n.id.startsWith('overload_multiplier_') && n.unlocked
        );
        nodes.forEach(n => {
            const perLevel = tierMap[n.id] ?? 0.10;
            gain += (n.level || 0) * perLevel;
        });

        return gain;
    }

    static getGrazeHeatReward(): number {
        // Base 10% (10 points)
        let reward = 10;

        // graze_heat_1: +5
        // graze_heat_2, 3, 4, 5: +5 each level
        const nodes = this.getUnlockedNodes().filter(n => n.id.startsWith('graze_heat_') && n.unlocked);
        nodes.forEach(n => {
            reward += (n.level || 0) * 5;
        });

        return reward;
    }

    static getPlasmaRadius(): number {
        let radius = 125;
        const nodes = this.getUnlockedNodes();

        // plasma_radius_1: +25
        if (nodes.find(n => n.id === 'plasma_radius_1' && n.unlocked)) radius += 25;
        // plasma_radius_2: +50
        if (nodes.find(n => n.id === 'plasma_radius_2' && n.unlocked)) radius += 50;
        // plasma_radius_3: +50
        if (nodes.find(n => n.id === 'plasma_radius_3' && n.unlocked)) radius += 50;

        return radius;
    }

    static getPlasmaDuration(): number {
        let duration = 500;
        const nodes = this.getUnlockedNodes();

        // plasma_duration_1: +250
        if (nodes.find(n => n.id === 'plasma_duration_1' && n.unlocked)) duration += 250;
        // plasma_duration_2: +250
        if (nodes.find(n => n.id === 'plasma_duration_2' && n.unlocked)) duration += 250;
        // plasma_duration_3: +250
        if (nodes.find(n => n.id === 'plasma_duration_3' && n.unlocked)) duration += 250;

        return duration;
    }

    static getPlasmaCooldown(): number {
        let cooldown = 3000;
        const nodes = this.getUnlockedNodes();

        // plasma_cooldown_1: -1s
        if (nodes.find(n => n.id === 'plasma_cooldown_1' && n.unlocked)) cooldown -= 1000;
        // plasma_cooldown_2: -1s
        if (nodes.find(n => n.id === 'plasma_cooldown_2' && n.unlocked)) cooldown -= 1000;

        return Math.max(1000, cooldown); // Minimum 1 second CD
    }

    static isPlasmaTransferUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'plasma_unlock_transfer' && n.unlocked);
    }

    static getPlasmaOrbScore(): number {
        let score = 2000;
        const nodes = this.getUnlockedNodes();

        // plasma_score_1: +2,000 per level (3 Lv -> 8,000)
        const s1 = nodes.find(n => n.id === 'plasma_score_1' && n.unlocked);
        if (s1) score += (s1.level || 0) * 2000;

        // plasma_score_2: +8,000 per level (3 Lv -> 32,000)
        const s2 = nodes.find(n => n.id === 'plasma_score_2' && n.unlocked);
        if (s2) score += (s2.level || 0) * 8000;

        // plasma_score_3: +30,000 per level (3 Lv -> 122,000)
        const s3 = nodes.find(n => n.id === 'plasma_score_3' && n.unlocked);
        if (s3) score += (s3.level || 0) * 30000;

        return score;
    }

    static getPlasmaGemScore(): number {
        // Always a 5x Gold Orb jackpot (min 150,000 -> up to 610,000 base before multipliers)
        return Math.max(150000, this.getPlasmaOrbScore() * 5);
    }

    static getPlasmaHeatCost(): number {
        let cost = 50;
        const nodes = this.getUnlockedNodes();

        // plasma_cost_1: -10
        if (nodes.find(n => n.id === 'plasma_cost_1' && n.unlocked)) cost -= 10;
        // plasma_cost_2: -10
        if (nodes.find(n => n.id === 'plasma_cost_2' && n.unlocked)) cost -= 10;
        // plasma_cost_3: -10
        if (nodes.find(n => n.id === 'plasma_cost_3' && n.unlocked)) cost -= 10;

        return Math.max(10, cost);
    }

    static getPlasmaDuplicateChance(): number {
        let chance = 0;
        const nodes = this.getUnlockedNodes();
        const node = nodes.find(n => n.id === 'plasma_duplicate' && n.unlocked);

        if (node) {
            // Level 1: 0.2 (20%)
            // Level 5: 1.0 (100%)
            chance = (node.level || 0) * 0.2;
        }

        return Math.min(1.0, chance);
    }

    static getPlasmaDuplicate2Chance(): number {
        let chance = 0;
        const nodes = this.getUnlockedNodes();
        const node = nodes.find(n => n.id === 'plasma_duplicate_2' && n.unlocked);

        if (node) {
            // Level 1: 0.2 (20%)
            // Level 5: 1.0 (100%)
            chance = (node.level || 0) * 0.2;
        }

        return Math.min(1.0, chance);
    }

    static getPlasmaGemChance(): number {
        let chance = 0;
        const nodes = this.getUnlockedNodes();
        const node = nodes.find(n => n.id === 'plasma_gem' && n.unlocked);

        if (node) {
            // Level 1: 0.05 (5%)
            // Level 5: 0.25 (25%)
            chance = (node.level || 0) * 0.05;
        }

        return Math.min(1.0, chance);
    }

    // REPLACED ABOVE
    static getFreezeHeatCost_OLD(): number {
        return 70;
    }

    // --- REFACTORED PARAMETERS ---

    static getGrazeScoreReward(): number {
        let reward = 200; // Base graze score (scales ~3x per tier so late nodes stay impactful)

        const nodes = this.getUnlockedNodes();

        // graze_score_1: 5 Levels, +100 per Lv (200 -> 700, +250%)
        const score1 = nodes.find(n => n.id === 'graze_score_1');
        if (score1 && score1.unlocked) reward += (score1.level || 0) * 100;

        // graze_score_2: 5 Levels, +300 per Lv (700 -> 2,200, +214%)
        const score2 = nodes.find(n => n.id === 'graze_score_2');
        if (score2 && score2.unlocked) reward += (score2.level || 0) * 300;

        // graze_score_3: 5 Levels, +1,200 per Lv (2,200 -> 8,200, +273%)
        const score3 = nodes.find(n => n.id === 'graze_score_3');
        if (score3 && score3.unlocked) reward += (score3.level || 0) * 1200;

        // graze_score_4: 5 Levels, +5,000 per Lv (8,200 -> 33,200, +305%)
        const score4 = nodes.find(n => n.id === 'graze_score_4');
        if (score4 && score4.unlocked) reward += (score4.level || 0) * 5000;

        // graze_score_5: 5 Levels, +20,000 per Lv (33,200 -> 133,200, +301%)
        const score5 = nodes.find(n => n.id === 'graze_score_5');
        if (score5 && score5.unlocked) reward += (score5.level || 0) * 20000;

        return reward;
    }

    static getHeatMaintainDuration(): number {
        let duration = 1000; // ms

        // heat_maintain_1...5: +0.5s (500ms) per level
        const nodes = this.getUnlockedNodes().filter(n => n.id.startsWith('heat_maintain_') && n.unlocked);
        nodes.forEach(n => {
            duration += (n.level || 0) * 500;
        });

        return duration;
    }

    static getPlayerHitboxSize(): number {
        let size = 8;
        const nodes = this.getUnlockedNodes();

        // size_reduction_1: -1
        if (nodes.find(n => n.id === 'size_reduction_1' && n.unlocked)) size -= 1;
        // size_reduction_2: -1
        if (nodes.find(n => n.id === 'size_reduction_2' && n.unlocked)) size -= 1;
        // size_reduction_3: -1
        if (nodes.find(n => n.id === 'size_reduction_3' && n.unlocked)) size -= 1;

        return Math.max(1, size);
    }

    static getPlayerVisualScale(): number {
        let reductionSteps = 0;
        const nodes = this.getUnlockedNodes();

        // size_reduction_1: 1 step
        if (nodes.find(n => n.id === 'size_reduction_1' && n.unlocked)) reductionSteps++;
        // size_reduction_2: 1 step
        if (nodes.find(n => n.id === 'size_reduction_2' && n.unlocked)) reductionSteps++;
        // size_reduction_3: 1 step
        if (nodes.find(n => n.id === 'size_reduction_3' && n.unlocked)) reductionSteps++;

        // Each step reduces scale by 10% (0.1)
        // 1 step: 0.9 | 2 steps: 0.8 | 3 steps: 0.7
        return Math.max(0.1, 1.0 - (reductionSteps * 0.1));
    }

    static getSurvivalScoreRate(): number {
        let rate = 100; // Score per 1000ms (scales ~3x per tier so late nodes stay impactful)
        const nodes = this.getUnlockedNodes();

        // score_rate_1: +50/s (100 -> 350/s, +250%)
        const rate1 = nodes.find(n => n.id === 'score_rate_1');
        if (rate1 && rate1.unlocked) rate += (rate1.level || 0) * 50;

        // score_rate_2: +150/s (350 -> 1,100/s, +214%)
        const rate2 = nodes.find(n => n.id === 'score_rate_2');
        if (rate2 && rate2.unlocked) rate += (rate2.level || 0) * 150;

        // score_rate_3: +500/s (1,100 -> 3,600/s, +227%)
        const rate3 = nodes.find(n => n.id === 'score_rate_3');
        if (rate3 && rate3.unlocked) rate += (rate3.level || 0) * 500;

        // score_rate_4: +2,000/s (3,600 -> 13,600/s, +278%)
        const rate4 = nodes.find(n => n.id === 'score_rate_4');
        if (rate4 && rate4.unlocked) rate += (rate4.level || 0) * 2000;

        // score_rate_5: +8,000/s (13,600 -> 53,600/s, +294%)
        const rate5 = nodes.find(n => n.id === 'score_rate_5');
        if (rate5 && rate5.unlocked) rate += (rate5.level || 0) * 8000;

        return rate;
    }

    // Data Extraction
    static getDataEfficiency(): number {
        let chance = 0; // 0% chance for double drop
        // Future: upgrades
        return chance;
    }

    static getDataThreshold(): number {
        let threshold = 1000; // Points per Blue Square
        // Future: upgrades (lower is better)
        return threshold;
    }

    static isYellowConverterUnlocked(): boolean {
        // Future: check 'converter_yellow' node
        return this.getUnlockedNodes().some(n => n.id === 'converter_yellow' && n.unlocked);
    }

    static isRedConverterUnlocked(): boolean {
        // Future: check 'converter_red' node
        return this.getUnlockedNodes().some(n => n.id === 'converter_red' && n.unlocked);
    }

    // --- GEAR SYSTEM ---
    static isGearSystemUnlocked(): boolean {
        if (this.activeMode === 'TOKKUN99') return true;
        return this.getUnlockedNodes().some(n => n.id === 'unlock_gear' && n.unlocked);
    }

    static getMinGear(): number {
        if (this.activeMode === 'TOKKUN99') return 1;
        // Default (before unlock_gear): 2 | If System Unlocked: 2 | If Gear 1 Unlocked: 1
        if (!this.isGearSystemUnlocked()) return 2;

        const hasLowGear = this.getUnlockedNodes().some(n => n.id === 'unlock_gear_1' && n.unlocked);
        return hasLowGear ? 1 : 2;
    }

    static getMaxGear(): number {
        if (this.activeMode === 'TOKKUN99') return 5;
        // Default (before unlock_gear): 2 | If System Unlocked: 3 | If Gear 4/5: higher
        if (!this.isGearSystemUnlocked()) return 2;

        const hasGear5 = this.getUnlockedNodes().some(n => n.id === 'unlock_gear_5' && n.unlocked);
        if (hasGear5) return 5;

        const hasGear4 = this.getUnlockedNodes().some(n => n.id === 'unlock_gear_4' && n.unlocked);
        return hasGear4 ? 4 : 3;
    }

    // --- FLASH METEOR SKILL ---
    static isFlashMeteorUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'flash_meteor' && n.unlocked);
    }

    static getFlashMeteorMultiplier(): number {
        let multi = 1.5; // Base multiplier 1.5x

        const nodes = this.getUnlockedNodes();
        const m1 = nodes.find(n => n.id === 'flash_meteor_multiplier' && n.unlocked);
        if (m1) multi += (m1.level || 0) * 0.5;

        return multi;
    }

    // --- TIME THUNDER SKILL ---
    static isTimeThunderUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'time_thunder' && n.unlocked);
    }

    static getTimeThunderChance(): number {
        let chance = 0.05; // Base 5% chance
        const nodes = this.getUnlockedNodes();
        const c1 = nodes.find(n => n.id === 'time_thunder_chance' && n.unlocked);
        if (c1) chance += (c1.level || 0) * 0.05; // Each level +5%
        return chance;
    }

    static getTimeThunderMultiplier(): number {
        let multi = 3.0; // Base multiplier 3.0x
        const nodes = this.getUnlockedNodes();
        const m1 = nodes.find(n => n.id === 'time_thunder_multiplier' && n.unlocked);
        if (m1) multi += (m1.level || 0) * 0.5; // Each level +0.5x
        return multi;
    }

    // --- THUNDERSTORM SKILL ---
    static isThunderstormUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'thunderstorm_unlock' && n.unlocked);
    }

    static getThunderstormChance(): number {
        let chance = 0.05; // Base 5%
        const nodes = this.getUnlockedNodes();
        const node = nodes.find(n => n.id === 'thunder_chance_1' && n.unlocked);
        if (node) chance += (node.level || 0) * 0.05; // +5% per level, max 4 levels = +20% (Total 25%)
        return chance;
    }

    static getThunderstormCount(): number {
        let count = 3; // Base 3 bolts
        const nodes = this.getUnlockedNodes();
        const node = nodes.find(n => n.id === 'thunder_count_1' && n.unlocked);
        if (node) count += (node.level || 0) * 1; // +1 bolt per level, max 5 levels = +5 (Total 8)
        return count;
    }

    // --- BEAT FLASH SKILL ---
    static isBeatFlashUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'unlock_beat_flash' && n.unlocked);
    }

    static getBeatFlashWindow(): number {
        let window = 500; // New Base 500ms
        const nodes = this.getUnlockedNodes().filter(n => n.type === 'stat_flash_window' && n.unlocked);

        nodes.forEach(n => {
            if (n.id === 'flash_window') {
                window += (n.level || 0) * 100; // +0.1s
            } else if (n.id === 'flash_window_2') {
                window += (n.level || 0) * 200; // +0.2s
            }
        });

        return window;
    }

    static getBeatFlashCostReductionPerStack(): number {
        let reduction = 0.05; // Base 5%

        // flash_discount_1: +0.5% (0.005) per level
        const nodes = this.getUnlockedNodes();
        const d1 = nodes.find(n => n.id === 'flash_discount_1' && n.unlocked);
        if (d1) reduction += (d1.level || 0) * 0.005;

        const d2 = nodes.find(n => n.id === 'flash_discount_2' && n.unlocked);
        if (d2) reduction += (d2.level || 0) * 0.005;

        return reduction;
    }

    static getBeatFlashMinCostRatio(): number {
        return 0.10; // 10% min
    }

    static getBeatFlashScoreBonusPerStack(): number {
        if (!this.isBeatFlashUnlocked()) return 0;
        let bonus = 0.05; // Base +5% Flash Combo multiplier per stack upon unlocking Beat Flash
        const nodes = this.getUnlockedNodes();
        const s1 = nodes.find(n => n.id === 'flash_score_1' && n.unlocked);
        if (s1) bonus += (s1.level || 0) * 0.02;
        const s2 = nodes.find(n => n.id === 'flash_score_2' && n.unlocked);
        if (s2) bonus += (s2.level || 0) * 0.02;
        return bonus;
    }

    static getFlashMeteorCount(combo: number): number {
        let count = 1;

        // Chance for 2 meteors: base 5% + 1% per combo step
        const chance2 = Math.min(1.0, 0.05 + combo * 0.01);
        if (Math.random() <= chance2) {
            count = 2;

            const nodes = this.getUnlockedNodes();

            // Chance for 3 meteors
            const s1 = nodes.find(n => n.id === 'meteor_shower_1' && n.unlocked);
            if (s1) {
                const chance3 = Math.min(1.0, 0.10 + (s1.level || 0) * 0.10);
                if (Math.random() <= chance3) {
                    count = 3;

                    // Chance for 4 meteors
                    const s2 = nodes.find(n => n.id === 'meteor_shower_2' && n.unlocked);
                    if (s2) {
                        const chance4 = Math.min(1.0, 0.10 + (s2.level || 0) * 0.10);
                        if (Math.random() <= chance4) {
                            count = 4;
                        }
                    }
                }
            }
        }

        return count;
    }

    static getBeatFlashConsecutiveBeats(): number {
        return 4; // Deprecated
    }

    static getFlashSafetyOffset(): number {
        let offset = 0;
        const nodes = this.getUnlockedNodes().filter(n => n.type === 'stat_flash_safety' && n.unlocked);
        nodes.forEach(n => {
            offset += (n.level || 0) * 100;
        });
        return offset;
    }

    // --- ICE AND FIRE SKILL ---
    static isIceAndFireUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'unlock_ice_fire' && n.unlocked);
    }

    static getIceAndFireHeatBonus(): number {
        let bonus = 1.5; // +50% Heat Base

        const nodes = this.getUnlockedNodes();

        // ice_fire_heat_1: +10% (0.1) per level
        const h1 = nodes.find(n => n.id === 'ice_fire_heat_1' && n.unlocked);
        if (h1) bonus += (h1.level || 0) * 0.1;

        // ice_fire_heat_2: +10% (0.1) per level
        const h2 = nodes.find(n => n.id === 'ice_fire_heat_2' && n.unlocked);
        if (h2) bonus += (h2.level || 0) * 0.1;

        return bonus;
    }

    static getIceAndFireScoreMultiplier(): number {
        let multiplier = 1.0; // Base 1.0x (No bonus initially, or maybe 1.0 IS the multiplier?)
        // If this returns 1.0, and we Multiply, then it does nothing.
        // User said: "Increase... Multiplier... +0.2x".
        // If we want it to be additive to the score, we returns Mult.
        // E.g. BaseScore * Mult.
        // If Mult is 1.0, score is normal.
        // If Mult is 1.2, score is +20%.

        const nodes = this.getUnlockedNodes();

        // ice_fire_score_1: +0.2x per level
        const s1 = nodes.find(n => n.id === 'ice_fire_score_1' && n.unlocked);
        if (s1) multiplier += (s1.level || 0) * 0.2;

        // ice_fire_score_2: +0.4x per level
        const s2 = nodes.find(n => n.id === 'ice_fire_score_2' && n.unlocked);
        if (s2) multiplier += (s2.level || 0) * 0.4;

        return multiplier;
    }
}
