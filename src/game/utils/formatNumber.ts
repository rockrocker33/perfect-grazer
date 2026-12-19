/**
 * Compact display formatter for large incremental resource counts (Blue/Yellow/Red Data).
 * Keeps exact comma-separated integers below 1,000,000 for early/mid-game precision,
 * and compacts >= 1M into crisp M / B / T notation so billions never truncate in HUD/Settlement cards.
 */
export function formatCompactNumber(value: number): string {
    if (!Number.isFinite(value)) return '0';
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    if (abs < 1_000_000) {
        return Math.floor(value).toLocaleString();
    }
    if (abs < 1_000_000_000) {
        const n = abs / 1_000_000;
        return `${sign}${n >= 100 ? n.toFixed(1) : n.toFixed(2)}M`;
    }
    if (abs < 1_000_000_000_000) {
        const n = abs / 1_000_000_000;
        return `${sign}${n >= 100 ? n.toFixed(1) : n.toFixed(2)}B`;
    }
    const n = abs / 1_000_000_000_000;
    return `${sign}${n >= 100 ? n.toFixed(1) : n.toFixed(2)}T`;
}
