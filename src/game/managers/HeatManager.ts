import { create } from 'zustand';
import { StatsHelper } from '../data/StatsHelper';
import { useLevelConfigStore } from './LevelConfigStore';
import { getTokkun99LevelConfig } from '../data/BuiltInLevels';
import { musicManager } from '../audio/MusicManager';

export type GameMode = 'NORMAL' | 'CHALLENGE' | 'TOKKUN99';

// Plan A: Balanced independent Gear Score Multiplier (Gear 1..5)
export const GEAR_SCORE_MULTIPLIERS = [1.0, 1.0, 1.1, 1.2, 1.35] as const;
export const GEAR_RAMP_UP_DURATION_MS = 1200;

export function getGearTargetMultiplier(gear: number): number {
    const idx = Math.max(0, Math.min(GEAR_SCORE_MULTIPLIERS.length - 1, Math.round(gear) - 1));
    return GEAR_SCORE_MULTIPLIERS[idx];
}

// Zustand store for UI to bind to
interface GameState {
    score: number;
    survivalScore: number;
    grazeScore: number;
    heat: number;
    totalMultiplier: number;
    heatMultiplier: number;
    overloadMultiplier: number;
    iceFireMultiplier: number;
    gearMultiplier: number;
    trackVisuals: { title: string; color: string; } | null;
    trackId: string | null;  // <--- Added reactive track ID
    edgePenalty: boolean;
    gameMode: GameMode;
    challengeElapsedMs: number;
    challengeDurationMs: number;
    setScore: (s: number) => void;
    setSplitScores: (survival: number, graze: number) => void;
    setHeat: (h: number) => void;
    setMultipliers: (total: number, heat: number, overload: number, iceFire: number, gear?: number) => void;
    setTrackVisuals: (v: { title: string; color: string; } | null) => void;
    setTrackId: (id: string | null) => void;
    setEdgePenalty: (active: boolean) => void;
    setGameMode: (mode: GameMode) => void;
    setChallengeProgress: (elapsedMs: number, durationMs: number) => void;
}

export const useGameStore = create<GameState>((set) => ({
    score: 0,
    survivalScore: 0,
    grazeScore: 0,
    heat: 0,
    totalMultiplier: 1.0,
    heatMultiplier: 1.0,
    overloadMultiplier: 1.0,
    iceFireMultiplier: 1.0,
    gearMultiplier: 1.0,
    trackVisuals: null,
    trackId: null, // Initial State
    edgePenalty: false,
    gameMode: 'NORMAL',
    challengeElapsedMs: 0,
    challengeDurationMs: 60000,
    setScore: (s) => set({ score: s }),
    setSplitScores: (survival, graze) => set({ survivalScore: survival, grazeScore: graze }),
    setHeat: (h) => set({ heat: h }),
    setMultipliers: (total, heat, overload, iceFire, gear = 1.0) => set({
        totalMultiplier: total,
        heatMultiplier: heat,
        overloadMultiplier: overload,
        iceFireMultiplier: iceFire,
        gearMultiplier: gear
    }),
    setTrackVisuals: (v) => set({ trackVisuals: v }),
    setTrackId: (id) => set({ trackId: id }),
    setEdgePenalty: (active) => set({ edgePenalty: active }),
    setGameMode: (mode) => {
        StatsHelper.setGameMode(mode);
        set({ gameMode: mode });
    },
    setChallengeProgress: (elapsedMs, durationMs) => set({ challengeElapsedMs: elapsedMs, challengeDurationMs: durationMs }),
}));

export type ScoreType = 'SURVIVAL' | 'TIME_THUNDER' | 'THUNDER_STORM' | 'GRAZE' | 'FREEZE_GRAZE' | 'FLASH_GRAZE' | 'PLASMA' | 'OVERLOAD_BUSTER' | 'OTHER';

export default class HeatManager {
    private heat: number = 0;
    private decayRate: number = 10; // Heat lost per second
    private score: number = 0;

    // Detailed Scores
    private survivalScore: number = 0;
    private timeThunderScore: number = 0;
    private thunderstormScore: number = 0;
    private grazeScore: number = 0;
    private freezeGrazeScore: number = 0;
    private flashGrazeScore: number = 0;
    private plasmaScore: number = 0;
    private overloadBusterScore: number = 0;

    private isCleared: boolean = false; // Prevent multiple clear dispatches
    private lastHeatTime: number = 0;
    private isFrozen: boolean = false;

    // High-Gear Score Multiplier with 1.2s Engine Spool-Up (prevents 0.1s gear-flicking cheese)
    private currentGearMultiplier: number = 1.0;
    private targetGearMultiplier: number = 1.0;
    private gearRampFrom: number = 1.0;
    private gearRampElapsedMs: number = GEAR_RAMP_UP_DURATION_MS;

    constructor() {
        this.decayRate = StatsHelper.getHeatDecayRate();
        this.reset();
    }

    reset() {
        this.heat = 0;
        this.score = 0;

        this.survivalScore = 0;
        this.timeThunderScore = 0;
        this.thunderstormScore = 0;
        this.grazeScore = 0;
        this.freezeGrazeScore = 0;
        this.flashGrazeScore = 0;
        this.plasmaScore = 0;
        this.overloadBusterScore = 0;
        this.isCleared = false;
        this.currentGearMultiplier = 1.0;
        this.targetGearMultiplier = 1.0;
        this.gearRampFrom = 1.0;
        this.gearRampElapsedMs = GEAR_RAMP_UP_DURATION_MS;
        this.lastSentMultiplier = -1;
        this.lastSentGearMultiplier = -1;
        // Recalculate stats on reset
        this.decayRate = StatsHelper.getHeatDecayRate();
        this.updateStore();
        useGameStore.getState().setScore(0);
        useGameStore.getState().setSplitScores(0, 0);
        useGameStore.getState().setEdgePenalty(false);
    }

    /**
     * Update current gear for independent score bonus:
     * - Shifting UP ramps smoothly over 1.2s (anti gear-flicking cheese)
     * - Shifting DOWN drops immediately to the lower gear's multiplier
     */
    public setGear(gear: number) {
        const nextTarget = getGearTargetMultiplier(gear);
        if (nextTarget < this.currentGearMultiplier) {
            // Instant drop when downshifting
            this.currentGearMultiplier = nextTarget;
            this.targetGearMultiplier = nextTarget;
            this.gearRampFrom = nextTarget;
            this.gearRampElapsedMs = GEAR_RAMP_UP_DURATION_MS;
        } else if (nextTarget > this.targetGearMultiplier) {
            // Smooth 1.2s engine spool-up when upshifting
            this.gearRampFrom = this.currentGearMultiplier;
            this.targetGearMultiplier = nextTarget;
            this.gearRampElapsedMs = 0;
        } else {
            this.targetGearMultiplier = nextTarget;
        }
        this.updateStore();
    }

    public getGearMultiplier(): number {
        return this.currentGearMultiplier;
    }

    /** Gentle extra heat drain applied while camping against arena walls */
    public applyEdgePenaltyDecay(deltaMs: number, extraDecayPerSec = 6) {
        if (this.heat <= 0) return;
        this.heat = Math.max(0, this.heat - extraDecayPerSec * (deltaMs / 1000));
        this.updateStore();
    }


    setFrozen(active: boolean) {
        if (this.isFrozen !== active) {
            this.isFrozen = active;
            this.updateStore();
        }
    }

    addHeat(amount: number) {
        this.lastHeatTime = Date.now();
        const maxHeat = StatsHelper.getMaxHeat();
        if (maxHeat <= 0) return; // Locked

        let effectiveAmount = amount;

        // Apply Infinite Yellow Node multiplier
        effectiveAmount *= (1.0 + StatsHelper.getInfiniteHeatGainMultiplier());

        // OVERLOAD PENALTY (Level 900+)
        if (this.heat >= 900) {
            effectiveAmount *= StatsHelper.getOverloadHeatGainMultiplier();
        }

        this.heat = Math.min(this.heat + effectiveAmount, maxHeat);

        this.updateStore();
    }

    getHeatRatio(): number {
        const max = StatsHelper.getMaxHeat();
        if (max === 0) return 0;
        return this.heat / max;
    }

    setHeat(value: number) {
        this.heat = Math.max(0, Math.min(value, StatsHelper.getMaxHeat()));
        this.updateStore();
    }

    getHeat(): number {
        return this.heat;
    }

    getScore(): number {
        return Math.floor(this.score);
    }

    getIsCleared(): boolean {
        return this.isCleared;
    }

    getSplitScores() {
        const rawEntries: Array<[
            'survival' | 'timeThunder' | 'thunderstorm' | 'graze' | 'freezeGraze' | 'flashGraze' | 'plasma' | 'overloadBuster',
            number
        ]> = [
            ['survival', Math.max(0, this.survivalScore)],
            ['timeThunder', Math.max(0, this.timeThunderScore)],
            ['thunderstorm', Math.max(0, this.thunderstormScore)],
            ['graze', Math.max(0, this.grazeScore)],
            ['freezeGraze', Math.max(0, this.freezeGrazeScore)],
            ['flashGraze', Math.max(0, this.flashGrazeScore)],
            ['plasma', Math.max(0, this.plasmaScore)],
            ['overloadBuster', Math.max(0, this.overloadBusterScore)],
        ];

        const buckets = rawEntries.map(([key, val]) => {
            const floor = Math.floor(val);
            return { key, floor, remainder: val - floor };
        });

        // Largest Remainder Method: distribute fractional flooring deficit back to highest-remainder buckets
        // so sum(getSplitScores()) === getScore() with zero discrepancy across gear multipliers.
        const targetTotal = Math.floor(this.score);
        const floorSum = buckets.reduce((acc, b) => acc + b.floor, 0);
        const deficit = Math.max(0, targetTotal - floorSum);
        if (deficit > 0) {
            const byRemainder = [...buckets]
                .filter(b => b.remainder > 0 || b.floor > 0)
                .sort((a, b) => b.remainder - a.remainder);
            for (let i = 0; i < deficit && i < byRemainder.length; i++) {
                byRemainder[i].floor += 1;
            }
        }

        const out = {
            survival: 0,
            timeThunder: 0,
            thunderstorm: 0,
            graze: 0,
            freezeGraze: 0,
            flashGraze: 0,
            plasma: 0,
            overloadBuster: 0,
        };
        for (const b of buckets) {
            out[b.key] = b.floor;
        }
        return out;
    }

    update(_time: number, delta: number) {
        // Advance 1.2s High-Gear Engine Spool-Up
        if (this.currentGearMultiplier < this.targetGearMultiplier) {
            this.gearRampElapsedMs = Math.min(GEAR_RAMP_UP_DURATION_MS, this.gearRampElapsedMs + delta);
            const t = Math.max(0, Math.min(1, this.gearRampElapsedMs / GEAR_RAMP_UP_DURATION_MS));
            this.currentGearMultiplier = this.gearRampFrom + (this.targetGearMultiplier - this.gearRampFrom) * t;
        }

        // Only decay if maintain duration has passed since last heat gain
        if (this.heat > 0 && Date.now() - this.lastHeatTime > StatsHelper.getHeatMaintainDuration()) {
            this.heat -= this.decayRate * (delta / 1000);
            if (this.heat < 0) this.heat = 0;
        }
        this.updateStore();
    }

    getHeatMultiplier(): number {
        // Base 1.0, +Gain per 100 Heat
        const gainPerLevel = StatsHelper.getHeatLevelMultiplierGain();
        return 1.0 + (Math.floor((this.heat + 50) / 100) * gainPerLevel);
    }


    getOverloadMultiplier(): number {
        // Base 1.0. If >= 900, + Bonus
        if (this.heat >= 900) {
            return 1.0 + StatsHelper.getOverloadScoreBonus(); // e.g. 1.0 + 1.0 = 2.0
        }
        return 1.0;
    }

    getIceFireMultiplier(): number {
        if (this.isFrozen && StatsHelper.isIceAndFireUnlocked()) {
            return StatsHelper.getIceAndFireScoreMultiplier();
        }
        return 1.0;
    }

    getTotalMultiplier(): number {
        const h = this.getHeatMultiplier();
        const o = this.getOverloadMultiplier();
        const g = this.getGearMultiplier();
        const infDmg = 1.0 + StatsHelper.getInfiniteDamageMultiplier();
        const infScore = 1.0 + StatsHelper.getInfiniteScoreMultiplier();

        return h * o * g * infDmg * infScore;
    }

    /**
     * @param points Raw points to add
     * @param type ScoreType
     */
    addScore(points: number, type: ScoreType = 'OTHER') {
        const finalPoints = points * this.getTotalMultiplier();

        this.score += finalPoints;

        switch (type) {
            case 'SURVIVAL':
            case 'OTHER':
                this.survivalScore += finalPoints;
                break;
            case 'TIME_THUNDER':
                this.timeThunderScore += finalPoints;
                break;
            case 'THUNDER_STORM':
                this.thunderstormScore += finalPoints;
                break;
            case 'GRAZE':
                this.grazeScore += finalPoints;
                break;
            case 'FREEZE_GRAZE':
                this.freezeGrazeScore += finalPoints;
                break;
            case 'FLASH_GRAZE':
                this.flashGrazeScore += finalPoints;
                break;
            case 'PLASMA':
                this.plasmaScore += finalPoints;
                break;
            case 'OVERLOAD_BUSTER':
                this.overloadBusterScore += finalPoints;
                break;
        }

        useGameStore.getState().setScore(Math.floor(this.score));
        // We only send survival and graze to the basic HUD store for now, can expand if needed
        useGameStore.getState().setSplitScores(Math.floor(this.survivalScore), Math.floor(this.grazeScore));

        // Check for Level Clear Condition
        if (!this.isCleared) {
            const mode = useGameStore.getState().gameMode;
            // In CHALLENGE mode, victory is strictly surviving until the full track finishes (handled by MainScene clock!)
            if (mode !== 'CHALLENGE') {
                const trackId = musicManager.getCurrentTrackId();
                const config = mode === 'TOKKUN99'
                    ? (getTokkun99LevelConfig(trackId) || useLevelConfigStore.getState().getConfig(trackId))
                    : useLevelConfigStore.getState().getConfig(trackId);
                const clearScore = config.clearScore || 10000;
                if (this.score >= clearScore) {
                    this.isCleared = true;
                    if (config.isEndless && mode === 'NORMAL') {
                        console.log("[HeatManager] STAGE 20 TARGET REACHED! Endless Clear triggered (continuing run)!");
                        window.dispatchEvent(new CustomEvent('game:endless-clear', {
                            detail: { score: Math.floor(this.score), clearScore }
                        }));
                    } else {
                        console.log("[HeatManager] TARGET SCORE REACHED! Triggering Level Clear Animation!");
                        window.dispatchEvent(new CustomEvent('game:level-clear-start'));
                    }
                }
            }
        }
    }

    private lastSentHeat: number = -1;
    private lastSentMultiplier: number = -1;
    private lastSentGearMultiplier: number = -1;

    private updateStore() {
        const currentHeat = Math.floor(this.heat);
        const totalMult = this.getTotalMultiplier();
        const gearMult = this.getGearMultiplier();

        // Only update if changed
        if (currentHeat !== this.lastSentHeat) {
            useGameStore.getState().setHeat(currentHeat);
            this.lastSentHeat = currentHeat;
        }

        if (
            Math.abs(totalMult - this.lastSentMultiplier) >= 0.002 ||
            Math.abs(gearMult - this.lastSentGearMultiplier) >= 0.002
        ) {
            useGameStore.getState().setMultipliers(
                totalMult,
                this.getHeatMultiplier(),
                this.getOverloadMultiplier(),
                this.getIceFireMultiplier(),
                gearMult
            );
            this.lastSentMultiplier = totalMult;
            this.lastSentGearMultiplier = gearMult;
        }
    }
}
