import { starMapNodes, type StarNode } from './StarMapData';
import { useGameSaveStore } from '../managers/GameSaveStore';

export class StatsHelper {
    private static getUnlockedNodes(): StarNode[] {
        const nodes = useGameSaveStore.getState().starmap.nodes;
        return nodes.length > 0 ? nodes : starMapNodes;
    }

    static getPlayerSpeed(): number {
        let speed = 400; // Base speed



        return speed;
    }

    static getHeatDecayRate(): number {
        const nodes = this.getUnlockedNodes();
        let decay = 10; // Base decay

        // heat_1: +10% (means faster decay? or slower? description said "Heat Decay +10%")
        // Usually in heat systems you want SLOWER decay to keep multiplier, 
        // OR FASTER decay if heat is dangerous.
        // In this game: "Heat level increases score multiplier". So we want to KEEP heat.
        // So "Heat Decay +10%" might be bad naming or means "Efficiency +10%" -> Decay -10%.
        // Let's assume the upgrade HELPS the player: "Heat Protection" -> Less decay.

        if (nodes.find(n => n.id === 'heat_1' && n.unlocked)) {
            decay *= 0.9; // 10% less decay
        }

        return decay;
    }

    static getGrazeRadius(): number {
        const nodes = this.getUnlockedNodes();
        let radius = 30; // Base radius

        // graze_1: +5 flat
        if (nodes.find(n => n.id === 'graze_1' && n.unlocked)) {
            radius += 5;
        }

        return radius;
    }

    static isGrazeUnlocked(): boolean {
        const nodes = this.getUnlockedNodes();
        return !!nodes.find(n => n.id === 'Grazer' && n.unlocked);
    }

    static isHeatUnlocked(): boolean {
        const nodes = this.getUnlockedNodes();
        return !!nodes.find(n => n.id === 'heat_unlock' && n.unlocked);
    }

    static isPlasmaUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'burst_unlock');
    }

    static isOverloadUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'overload_unlock' && n.unlocked);
    }

    static isFlashUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'flash_unlock');
    }

    static isFreezeUnlocked(): boolean {
        const nodes = this.getUnlockedNodes();
        const node = nodes.find(n => n.id === 'freeze_unlock');
        return node ? node.unlocked : false;
    }

    static getMaxHeat(): number {
        if (!this.isHeatUnlocked()) return 0;

        // Base 100 (1 Bar)
        let maxHeat = 100;

        // Heat Capacity Node I (Levels 1-2)
        const capNodes = this.getUnlockedNodes().filter(n => ['heat_capacity_1', 'heat_capacity_2', 'heat_capacity_3'].includes(n.id) && n.unlocked);

        capNodes.forEach(n => {
            maxHeat += (n.level || 0) * 100;
        });

        // Overload Unlock (+100, totals 1000)
        if (this.isOverloadUnlocked()) {
            maxHeat += 100;
        }

        return maxHeat;
    }

    static getOverloadHeatGainMultiplier(): number {
        // Base penalty: 50% gain (0.5)
        let multiplier = 0.5;
        // Future: Add upgrades
        return multiplier;
    }

    static getOverloadScoreBonus(): number {
        // Base bonus: +100% (1.0)
        let bonus = 1.0;
        // Future: Add upgrades
        return bonus;
    }

    static getHeatLevelMultiplierGain(): number {
        // Base: 0.1 per level
        let gain = 0.1;

        const node = this.getUnlockedNodes().find(n => n.id === 'heat_multiplier_1');
        if (node && node.unlocked) {
            gain += (node.level || 0) * 0.01; // +10% of base (0.01) per level
        }

        return gain;
    }

    static getGrazeHeatReward(): number {
        // Base 10% (10 points)
        let reward = 10;

        const heatNode = this.getUnlockedNodes().find(n => n.id === 'graze_heat_1');
        if (heatNode && heatNode.unlocked) {
            reward += (heatNode.level || 0) * 5;
        }

        return reward;
    }

    static getPlasmaRadius(): number {
        let radius = 125;
        // Future: Add range upgrades here
        return radius;
    }

    static getPlasmaDuration(): number {
        let duration = 500;
        // Future: Add duration upgrades here
        return duration;
    }

    static isPlasmaTransferUnlocked(): boolean {
        return this.getUnlockedNodes().some(n => n.id === 'plasma_unlock_transfer' && n.unlocked);
    }

    static getPlasmaOrbScore(): number {
        let score = 500;
        // Future: Add upgrades
        return score;
    }

    static getPlasmaHeatCost(): number {
        let cost = 50;
        // Future: Add cost reduction upgrades here
        return cost;
    }

    // --- NEW PARAMETERS (Refactor) ---

    static getGrazeScoreReward(): number {
        let reward = 100;

        const scoreNode = this.getUnlockedNodes().find(n => n.id === 'graze_score_1');
        if (scoreNode && scoreNode.unlocked) {
            reward += (scoreNode.level || 0) * 50;
        }

        return reward;
    }

    static getHeatMaintainDuration(): number {
        let duration = 1000; // ms

        const maintainNode = this.getUnlockedNodes().find(n => n.id === 'heat_maintain_1');
        if (maintainNode && maintainNode.unlocked) {
            duration += (maintainNode.level || 0) * 500;
        }

        return duration;
    }

    static getPlayerHitboxSize(): number {
        let size = 8;

        const node = this.getUnlockedNodes().find(n => n.id === 'size_reduction_1');
        if (node && node.unlocked) {
            size = 7;
        }

        return size;
    }

    static getPlayerVisualScale(): number {
        let scale = 1.0;

        const node = this.getUnlockedNodes().find(n => n.id === 'size_reduction_1');
        if (node && node.unlocked) {
            scale = 0.85; // 15% reduction
        }

        return scale;
    }

    static getSurvivalScoreRate(): number {
        let rate = 10; // Score per 100ms

        const rateNode = this.getUnlockedNodes().find(n => n.id === 'score_rate_1');
        if (rateNode && rateNode.unlocked) {
            rate += (rateNode.level || 0) * 5;
        }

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
        return this.getUnlockedNodes().some(n => n.id === 'unlock_gear' && n.unlocked);
    }

    static getMinGear(): number {
        // Default: 3 | If System Unlocked: 2 | If Gear 1 Unlocked: 1
        if (!this.isGearSystemUnlocked()) return 3;

        const hasLowGear = this.getUnlockedNodes().some(n => n.id === 'unlock_gear_1' && n.unlocked);
        return hasLowGear ? 1 : 2;
    }

    static getMaxGear(): number {
        // Default: 3 | If System Unlocked: 3 | If Gear 4/5: higher
        if (!this.isGearSystemUnlocked()) return 3;

        const hasGear5 = this.getUnlockedNodes().some(n => n.id === 'unlock_gear_5' && n.unlocked);
        if (hasGear5) return 5;

        const hasGear4 = this.getUnlockedNodes().some(n => n.id === 'unlock_gear_4' && n.unlocked);
        return hasGear4 ? 4 : 3;
    }
}
