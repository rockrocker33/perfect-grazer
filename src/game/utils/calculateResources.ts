/**
 * Pure function: Calculate resource gains from a game score.
 * Extracted from SettlementScreen for testability.
 */

export interface ResourceCalcParams {
    totalScore: number;
    isDataUnlocked: boolean;
    isSynchro: boolean;
    isYellowUnlocked: boolean;
    isRedUnlocked: boolean;
    conversionRate: number;   // Blue (e.g. 100 = 100 score per 1 blue)
    yellowRate: number;       // Yellow (e.g. 10000)
    redRate: number;          // Red (e.g. 1000000)
    allowed: string[];        // e.g. ['blue', 'yellow', 'red']
}

export interface ResourceCalcResult {
    blueGained: number;
    yellowGained: number;
    redGained: number;
}

export function calculateResources(params: ResourceCalcParams): ResourceCalcResult {
    const {
        totalScore, isDataUnlocked, isSynchro,
        isYellowUnlocked, isRedUnlocked,
        conversionRate, yellowRate, redRate, allowed
    } = params;

    if (!isDataUnlocked) return { redGained: 0, yellowGained: 0, blueGained: 0 };

    let remaining = totalScore;
    let r = 0, y = 0, b = 0;

    if (isSynchro) {
        // Parallel Calculation
        if (isRedUnlocked) r = Math.floor(totalScore / redRate);
        if (isYellowUnlocked) y = Math.floor(totalScore / yellowRate);
        b = Math.floor(totalScore / conversionRate);
    } else {
        // Modulo Calculation
        if (isRedUnlocked) {
            r = Math.floor(remaining / redRate);
            remaining %= redRate;
        }
        if (isYellowUnlocked) {
            y = Math.floor(remaining / yellowRate);
            remaining %= yellowRate;
        }
        b = Math.floor(remaining / conversionRate);
    }

    // ── Conditional Pity: extra +10% when higher tiers cannibalize lower tiers ──
    const fullBlue = Math.floor(totalScore / conversionRate);
    const fullYellow = isYellowUnlocked ? Math.floor(totalScore / yellowRate) : 0;

    // Blue bonus: when yellow/red unlocked, add 10% of full independent blue potential
    if (isYellowUnlocked || isRedUnlocked) {
        b += Math.floor(fullBlue * 0.1);
    }
    // Yellow bonus: when red unlocked, add 10% of full independent yellow potential
    if (isRedUnlocked && isYellowUnlocked) {
        y += Math.floor(fullYellow * 0.1);
    }

    // Apply Level Limits
    if (!allowed.includes('red')) r = 0;
    if (!allowed.includes('yellow')) y = 0;
    if (!allowed.includes('blue')) b = 0;

    // Pity System (fallback)
    if (r === 0 && y === 0 && b === 0 && allowed.includes('blue')) {
        b = 1;
    }

    return { redGained: r, yellowGained: y, blueGained: b };
}
