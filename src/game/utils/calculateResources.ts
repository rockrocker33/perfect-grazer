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

    // Check BOTH player unlock AND stage resource allowance BEFORE modulo consumption
    // so disallowed higher tiers (e.g. Red on Stage 12) never eat score away from Yellow/Blue!
    const canRed = isRedUnlocked && allowed.includes('red');
    const canYellow = isYellowUnlocked && allowed.includes('yellow');
    const canBlue = allowed.includes('blue');

    let remaining = totalScore;
    let r = 0, y = 0, b = 0;

    if (isSynchro) {
        // Parallel Calculation
        if (canRed) r = Math.floor(totalScore / redRate);
        if (canYellow) y = Math.floor(totalScore / yellowRate);
        if (canBlue) b = Math.floor(totalScore / conversionRate);
    } else {
        // Modulo Calculation (only deduct for resources actually produced by this stage)
        if (canRed) {
            r = Math.floor(remaining / redRate);
            remaining %= redRate;
        }
        if (canYellow) {
            y = Math.floor(remaining / yellowRate);
            remaining %= yellowRate;
        }
        if (canBlue) {
            b = Math.floor(remaining / conversionRate);
        }
    }

    // ── Conditional Pity: extra +10% when higher active tiers cannibalize lower tiers ──
    const fullBlue = canBlue ? Math.floor(totalScore / conversionRate) : 0;
    const fullYellow = canYellow ? Math.floor(totalScore / yellowRate) : 0;

    // Blue bonus: when yellow/red is actively converting on this stage, add 10% of full independent blue potential
    if (canBlue && (canYellow || canRed)) {
        b += Math.floor(fullBlue * 0.1);
    }
    // Yellow bonus: when red is actively converting on this stage, add 10% of full independent yellow potential
    if (canRed && canYellow) {
        y += Math.floor(fullYellow * 0.1);
    }

    // Pity System (fallback)
    if (r === 0 && y === 0 && b === 0 && canBlue) {
        b = 1;
    }

    return { redGained: r, yellowGained: y, blueGained: b };
}

/**
 * Data Compression ratios (Option B overflow sink):
 * 2x natural late-game parity so direct high-stage farming remains best,
 * while excess Blue/Yellow resources always convert smoothly upward.
 */
export const BLUE_TO_YELLOW_RATIO = 200;
export const YELLOW_TO_RED_RATIO = 500;

export function calculateCompression(
    available: number,
    ratio: number,
    fraction: 0.5 | 1
): { inputCost: number; outputGain: number } {
    if (!Number.isFinite(available) || available < ratio || ratio <= 0) {
        return { inputCost: 0, outputGain: 0 };
    }
    const maxOutput = Math.floor(available / ratio);
    const outputGain = fraction === 1 ? maxOutput : Math.max(1, Math.floor(maxOutput * 0.5));
    return {
        inputCost: outputGain * ratio,
        outputGain,
    };
}
