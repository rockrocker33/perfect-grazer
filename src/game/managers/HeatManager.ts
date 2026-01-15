import { create } from 'zustand';
import { StatsHelper } from '../data/StatsHelper';

// Zustand store for UI to bind to
interface GameState {
    score: number;
    survivalScore: number;
    grazeScore: number;
    heat: number;
    multiplier: number;
    setScore: (s: number) => void;
    setSplitScores: (survival: number, graze: number) => void;
    setHeat: (h: number) => void;
    setMultiplier: (m: number) => void;
}

export const useGameStore = create<GameState>((set) => ({
    score: 0,
    survivalScore: 0,
    grazeScore: 0,
    heat: 0,
    multiplier: 1.0,
    setScore: (s) => set({ score: s }),
    setSplitScores: (survival, graze) => set({ survivalScore: survival, grazeScore: graze }),
    setHeat: (h) => set({ heat: h }),
    setMultiplier: (m) => set({ multiplier: m }),
}));

export default class HeatManager {
    private heat: number = 0;
    // private maxHeat: number = 1000; // Removed, dynamic now
    private decayRate: number = 10; // Heat lost per second
    private score: number = 0;
    private survivalScore: number = 0;
    private grazeScore: number = 0;
    private lastHeatTime: number = 0;

    constructor() {
        this.decayRate = StatsHelper.getHeatDecayRate();
        this.reset();
    }

    reset() {
        this.heat = 0;
        this.score = 0;
        this.survivalScore = 0;
        this.grazeScore = 0;
        // Recalculate stats on reset
        this.decayRate = StatsHelper.getHeatDecayRate();
        this.updateStore();
        useGameStore.getState().setScore(0);
        useGameStore.getState().setSplitScores(0, 0);
    }

    addHeat(amount: number) {
        this.lastHeatTime = Date.now();
        const maxHeat = StatsHelper.getMaxHeat();
        if (maxHeat <= 0) return; // Locked

        let effectiveAmount = amount;

        // OVERLOAD PENALTY (Level 900+)
        if (this.heat >= 900) {
            effectiveAmount *= StatsHelper.getOverloadHeatGainMultiplier();
        }

        this.heat = Math.min(this.heat + effectiveAmount, maxHeat);

        // OVER HEAT RESET CHECk
        if (this.heat >= 1000) {
            // Trigger Reset
            this.heat = 0;
            // Play Sound / dispatch event
            window.dispatchEvent(new CustomEvent('game:overheat'));
        }

        this.updateStore();
    }

    getHeatRatio(): number {
        const max = StatsHelper.getMaxHeat();
        if (max === 0) return 0;
        return this.heat / max;
    }

    getHeat(): number {
        return this.heat;
    }

    getScore(): number {
        return Math.floor(this.score);
    }

    getSplitScores() {
        return {
            survival: Math.floor(this.survivalScore),
            graze: Math.floor(this.grazeScore)
        };
    }

    update(_time: number, delta: number) {
        // Only decay if 1 second has passed since last heat gain
        if (this.heat > 0 && Date.now() - this.lastHeatTime > StatsHelper.getHeatMaintainDuration()) {
            this.heat -= this.decayRate * (delta / 1000);
            if (this.heat < 0) this.heat = 0;
        }
        this.updateStore();
    }

    getMultiplier(): number {
        // Base 1.0, +Gain per 100 Heat
        const gainPerLevel = StatsHelper.getHeatLevelMultiplierGain();
        const base = 1.0 + (Math.floor((this.heat + 50) / 100) * gainPerLevel);

        // OVERLOAD BONUS
        if (this.heat >= 900) {
            return base + StatsHelper.getOverloadScoreBonus(); // +1.0
        }

        return base;
    }

    /**
     * @param points Raw points to add
     * @param type 'SURVIVAL' | 'GRAZE' | 'OTHER'
     */
    addScore(points: number, type: 'SURVIVAL' | 'GRAZE' | 'OTHER' = 'OTHER') {
        const finalPoints = points * this.getMultiplier();

        this.score += finalPoints;

        if (type === 'SURVIVAL' || type === 'OTHER') {
            this.survivalScore += finalPoints;
        } else if (type === 'GRAZE') {
            this.grazeScore += finalPoints;
        }

        useGameStore.getState().setScore(Math.floor(this.score));
        useGameStore.getState().setSplitScores(Math.floor(this.survivalScore), Math.floor(this.grazeScore));
    }

    private lastSentHeat: number = -1;
    private lastSentMultiplier: number = -1;

    private updateStore() {
        const currentHeat = Math.floor(this.heat);
        const currentMult = this.getMultiplier();

        // Only update if changed
        if (currentHeat !== this.lastSentHeat) {
            useGameStore.getState().setHeat(currentHeat);
            this.lastSentHeat = currentHeat;
        }

        if (currentMult !== this.lastSentMultiplier) {
            useGameStore.getState().setMultiplier(currentMult);
            this.lastSentMultiplier = currentMult;
        }
    }
}
