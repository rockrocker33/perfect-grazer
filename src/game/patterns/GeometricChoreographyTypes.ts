export type GeometricPatternId =
    | 'ROSE_BLOOM'
    | 'DOUBLE_VORTEX'
    | 'STAR_POLYGON'
    | 'HEARTBEAT_RIPPLE'
    | 'CLOCKWORK_CROSS'
    | 'SUPERNOVA_KALEIDOSCOPE'
    | 'NEON_GRID_CURTAIN'
    | 'CHEVRON_HIGHWAY'
    | 'DISCO_MIRRORBALL'
    | 'TIDAL_SIN_RIBBON'
    | 'TWIN_PENDULUM_ARC'
    | 'ORBITAL_RINGS'
    | 'DIAMOND_LATTICE'
    | 'PHOENIX_WING_SWEEP';

export const ALL_GEOMETRIC_PATTERNS: readonly GeometricPatternId[] = [
    'ROSE_BLOOM',
    'DOUBLE_VORTEX',
    'STAR_POLYGON',
    'HEARTBEAT_RIPPLE',
    'CLOCKWORK_CROSS',
    'SUPERNOVA_KALEIDOSCOPE',
    'NEON_GRID_CURTAIN',
    'CHEVRON_HIGHWAY',
    'DISCO_MIRRORBALL',
    'TIDAL_SIN_RIBBON',
    'TWIN_PENDULUM_ARC',
    'ORBITAL_RINGS',
    'DIAMOND_LATTICE',
    'PHOENIX_WING_SWEEP',
] as const;

export interface ChoreographyParams {
    petals?: number;
    arms?: number;
    layers?: number;
    speed?: number;
    color?: number;
    secondaryColor?: number;
    curveRate?: number;
    repeatBeats?: number;
    scale?: number;
    withLasers?: boolean;
    /** Optional density multiplier or per-edge/per-wave count override */
    density?: number;
    /** Optional wave amplitude/frequency for sinusoidal curtains */
    waveAmp?: number;
    waveFreq?: number;
}

export interface ChoreographyEvent {
    time: number; // Fixed trigger timestamp in seconds (snapped to beat grid if desired)
    pattern: GeometricPatternId;
    params?: ChoreographyParams;
}

/**
 * Pure estimate of bullets spawned by a ChoreographyEvent (used for campaign density verification).
 */
export function estimateChoreographyBullets(event: ChoreographyEvent): number {
    const p = event.params ?? {};
    switch (event.pattern) {
        case 'ROSE_BLOOM': {
            const petals = p.petals ?? 5;
            const layers = p.layers ?? 2;
            return Math.min(72, petals * 10) * layers;
        }
        case 'DOUBLE_VORTEX':
            return (p.repeatBeats ?? 8) * (p.arms ?? 6) * 2;
        case 'STAR_POLYGON': {
            const points = p.petals ?? 5;
            const perEdge = Math.max(3, Math.min(10, p.density ?? 6));
            const layers = p.layers ?? 2;
            return points * 2 * perEdge * layers;
        }
        case 'HEARTBEAT_RIPPLE':
            return (p.repeatBeats ?? 4) * (p.arms ?? 20);
        case 'CLOCKWORK_CROSS':
            return (p.repeatBeats ?? 8) * (p.arms ?? 6) * 2;
        case 'SUPERNOVA_KALEIDOSCOPE':
            return 24 + 48 * 2;
        case 'NEON_GRID_CURTAIN': {
            const cols = Math.max(4, Math.min(16, p.arms ?? 8));
            const rows = Math.max(3, Math.min(12, Math.round(cols * 0.65)));
            const waves = Math.max(2, p.repeatBeats ?? 4);
            let total = 0;
            for (let w = 0; w < waves; w++) total += w % 2 === 0 ? cols : rows;
            return total;
        }
        case 'CHEVRON_HIGHWAY': {
            const chevrons = Math.max(2, p.repeatBeats ?? 5);
            const wingPairs = Math.max(3, Math.min(10, p.arms ?? 5));
            const lanes = Math.max(1, Math.min(3, p.layers ?? 1));
            let total = 0;
            for (let c = 0; c < chevrons; c++) {
                const laneCount = lanes === 1 ? 1 : lanes === 2 ? (c % 2 === 0 ? 2 : 1) : 3;
                total += laneCount * (1 + wingPairs * 2);
            }
            return total;
        }
        case 'DISCO_MIRRORBALL': {
            const facets = Math.max(4, Math.min(12, p.arms ?? 6));
            const pulses = Math.max(3, p.repeatBeats ?? 6);
            const cluster = Math.max(2, Math.min(4, p.layers ?? 3));
            return pulses * facets * cluster;
        }
        case 'TIDAL_SIN_RIBBON': {
            const streams = Math.max(4, Math.min(14, p.arms ?? 6));
            const steps = Math.max(3, p.repeatBeats ?? 6);
            return steps * streams;
        }
        case 'TWIN_PENDULUM_ARC': {
            const swings = Math.max(4, p.repeatBeats ?? 8);
            const fanWays = Math.max(3, Math.min(9, p.arms ?? 5));
            return swings * fanWays * 2;
        }
        case 'ORBITAL_RINGS': {
            const satellites = Math.max(3, Math.min(10, p.petals ?? 5));
            const perRing = Math.max(6, Math.min(16, p.arms ?? 8));
            const waves = Math.max(1, Math.min(3, p.layers ?? 2));
            return satellites * perRing * waves;
        }
        case 'DIAMOND_LATTICE': {
            const waves = Math.max(2, p.repeatBeats ?? 4);
            const rays = Math.max(3, Math.min(10, p.arms ?? 5));
            return waves * 2 * rays;
        }
        case 'PHOENIX_WING_SWEEP': {
            const feathers = Math.max(4, Math.min(12, p.arms ?? 7));
            const flaps = Math.max(2, p.repeatBeats ?? 4);
            return flaps * feathers * 2;
        }
        default:
            return 0;
    }
}
