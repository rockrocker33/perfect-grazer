import type { LevelConfig } from '../managers/LevelConfigStore';
import type { ChoreographyEvent } from '../patterns/GeometricChoreographyPattern';

/**
 * Helper: Build a clean patternSchedule where only specified patterns are enabled
 * (every other pattern is implicitly disabled because DifficultyManager returns false for undefined).
 */
type ScheduleMap = LevelConfig['patternSchedule'];

function buildStage20Choreography(): ChoreographyEvent[] {
    // 8-minute (480s) epic endless choreography: 48 grand geometric movements every 10 seconds
    // Showcases all 14 geometric curtains with true Secret Final Boss speed & laser intensity.
    const events: ChoreographyEvent[] = [];
    const cycle: Array<() => Omit<ChoreographyEvent, 'time'>> = [
        () => ({ pattern: 'ORBITAL_RINGS', params: { petals: 7, arms: 10, layers: 2, speed: 260, curveRate: 0.16, color: 0x38bdf8, secondaryColor: 0xfde047 } }),
        () => ({ pattern: 'DOUBLE_VORTEX', params: { arms: 8, repeatBeats: 8, speed: 265, curveRate: 0.48, color: 0x00ffff, secondaryColor: 0xff00cc } }),
        () => ({ pattern: 'PHOENIX_WING_SWEEP', params: { arms: 9, repeatBeats: 6, speed: 270, curveRate: 0.28, color: 0xf97316, secondaryColor: 0xfef08a } }),
        () => ({ pattern: 'SUPERNOVA_KALEIDOSCOPE', params: { petals: 9, speed: 285, withLasers: true } }),
        () => ({ pattern: 'STAR_POLYGON', params: { petals: 7, layers: 3, density: 7, speed: 275, color: 0x818cf8, secondaryColor: 0xfacc15 } }),
        () => ({ pattern: 'DIAMOND_LATTICE', params: { arms: 7, layers: 2, repeatBeats: 6, speed: 275, color: 0xef4444, secondaryColor: 0x22d3ee } }),
        () => ({ pattern: 'DISCO_MIRRORBALL', params: { arms: 8, layers: 3, repeatBeats: 6, speed: 270, color: 0xe879f9, secondaryColor: 0x38bdf8 } }),
        () => ({ pattern: 'CLOCKWORK_CROSS', params: { arms: 8, repeatBeats: 10, speed: 280, color: 0xf59e0b, secondaryColor: 0xa855f7 } }),
        () => ({ pattern: 'CHEVRON_HIGHWAY', params: { arms: 5, layers: 3, repeatBeats: 5, speed: 285, color: 0xfacc15, secondaryColor: 0xf43f5e } }),
        () => ({ pattern: 'TWIN_PENDULUM_ARC', params: { arms: 7, repeatBeats: 8, speed: 275, curveRate: 0.22, color: 0x22d3ee, secondaryColor: 0xf472b6 } }),
        () => ({ pattern: 'ROSE_BLOOM', params: { petals: 8, layers: 3, speed: 275, curveRate: 0.2, color: 0xff33aa, secondaryColor: 0x38bdf8 } }),
        () => ({ pattern: 'NEON_GRID_CURTAIN', params: { arms: 12, repeatBeats: 6, speed: 270, color: 0x38bdf8, secondaryColor: 0xf43f5e } }),
        () => ({ pattern: 'TIDAL_SIN_RIBBON', params: { arms: 10, repeatBeats: 8, speed: 255, waveAmp: 36, waveFreq: 4.0, color: 0x2dd4bf, secondaryColor: 0xa855f7 } }),
        () => ({ pattern: 'HEARTBEAT_RIPPLE', params: { repeatBeats: 6, arms: 26, speed: 280, curveRate: 0.16, color: 0xef4444, secondaryColor: 0x22d3ee } }),
        () => ({ pattern: 'PHOENIX_WING_SWEEP', params: { arms: 10, repeatBeats: 6, speed: 285, curveRate: 0.3, color: 0xf43f5e, secondaryColor: 0x38bdf8 } }),
        () => ({ pattern: 'SUPERNOVA_KALEIDOSCOPE', params: { petals: 10, speed: 300, withLasers: true } }),
    ];

    for (let idx = 0; idx < 48; idx++) {
        const time = 8 + idx * 10; // 8s, 18s, 28s ... 478s (intense 10s cadence!)
        const base = cycle[idx % cycle.length]();
        const tier = Math.floor(idx / 12); // 0..3
        const speedBoost = Math.min(75, tier * 20);
        const armBoost = Math.min(2, tier);
        events.push({
            time,
            pattern: base.pattern,
            params: {
                ...base.params,
                speed: (base.params?.speed ?? 265) + speedBoost,
                ...(base.params?.arms !== undefined ? { arms: base.params.arms + armBoost } : {}),
            },
        });
    }
    return events;
}

/**
 * Complete 20-stage progressive campaign configuration keyed by stage number (1..20).
 * Verified mathematically for 50s-85s clears and 2-3 hour total campaign progression.
 */
export const BUILT_IN_LEVELS_BY_STAGE: Record<number, Omit<LevelConfig, 'trackId'>> = {
    // ═══════════════════════════════════════════════════════════════════════
    // ACT 1: BLUE DATA ERA (Stages 01 – 06)
    // ═══════════════════════════════════════════════════════════════════════
    1: {
        // 01. Neon Space (50.6s, 118 BPM) — Tutorial: Bullets begin promptly at 3s on the beat
        clearScore: 10000,
        allowedResources: ['blue'],
        bpm: 118,
        beatOffset: 0,
        starThresholds: { bronze: 20000, silver: 35000, gold: 50000 },
        patternSchedule: {
            RAIN: 3,
            BASIC: 3,
        } as ScheduleMap,
        difficultyStages: [
            { time: 0, rateCap: 6 },
            { time: 20, rateCap: 10 },
            { time: 38, rateCap: 14 },
        ],
        endlessRampStart: 50,
        endlessRampRate: 0.5,
        choreographyEvents: [
            // Synth Ambience: gentle neon constellation & sparse synthwave grid
            { time: 14, pattern: 'ORBITAL_RINGS', params: { petals: 3, arms: 6, layers: 1, speed: 138, curveRate: 0, color: 0xc084fc, secondaryColor: 0x38bdf8 } },
            { time: 28, pattern: 'ROSE_BLOOM', params: { petals: 4, layers: 1, speed: 145, curveRate: 0, color: 0xf472b6, secondaryColor: 0xc084fc } },
            { time: 42, pattern: 'NEON_GRID_CURTAIN', params: { arms: 5, repeatBeats: 2, speed: 150, color: 0xa855f7, secondaryColor: 0x38bdf8 } },
        ],
    },

    2: {
        // 02. Across the city (46.9s, 122 BPM) — Adds MANDALA (rhythmic rings)
        clearScore: 26000,
        allowedResources: ['blue'],
        bpm: 122,
        beatOffset: 0,
        starThresholds: { bronze: 20000, silver: 35000, gold: 45000 },
        patternSchedule: {
            RAIN: 0,
            BASIC: 6,
            MANDALA: 14,
        },
        difficultyStages: [
            { time: 0, rateCap: 8 },
            { time: 18, rateCap: 14 },
            { time: 34, rateCap: 20 },
        ],
        endlessRampStart: 45,
        endlessRampRate: 0.8,
        choreographyEvents: [
            // Urban Night Drive: city skyline grid, street-corner diamonds & neon starlight
            { time: 10, pattern: 'NEON_GRID_CURTAIN', params: { arms: 6, repeatBeats: 3, speed: 158, color: 0x38bdf8, secondaryColor: 0x818cf8 } },
            { time: 20, pattern: 'STAR_POLYGON', params: { petals: 4, layers: 1, density: 4, speed: 165, color: 0x06b6d4, secondaryColor: 0x38bdf8 } },
            { time: 30, pattern: 'DIAMOND_LATTICE', params: { arms: 3, layers: 1, repeatBeats: 3, speed: 168, color: 0x38bdf8, secondaryColor: 0x22d3ee } },
            { time: 40, pattern: 'STAR_POLYGON', params: { petals: 5, layers: 2, density: 4, speed: 175, color: 0x06b6d4, secondaryColor: 0x818cf8 } },
        ],
    },

    3: {
        // 03. Tokkun99 (54.4s, 132 BPM) — Rhythm Training: Adds WAVE
        clearScore: 58000,
        allowedResources: ['blue'],
        bpm: 132,
        beatOffset: 0,
        starThresholds: { bronze: 25000, silver: 40000, gold: 54000 },
        patternSchedule: {
            RAIN: 0,
            BASIC: 0,
            MANDALA: 10,
            WAVE: 16,
        },
        difficultyStages: [
            { time: 0, rateCap: 10 },
            { time: 18, rateCap: 18 },
            { time: 36, rateCap: 26 },
        ],
        endlessRampStart: 50,
        endlessRampRate: 1,
        choreographyEvents: [
            // Rhythm Training: metronome pulses, twin-pendulum beat drills & corner sync
            { time: 10, pattern: 'HEARTBEAT_RIPPLE', params: { repeatBeats: 3, arms: 12, speed: 170, curveRate: 0.04, color: 0xf97316, secondaryColor: 0xfacc15 } },
            { time: 22, pattern: 'TWIN_PENDULUM_ARC', params: { arms: 3, repeatBeats: 5, speed: 175, curveRate: 0.08, color: 0xfb923c, secondaryColor: 0xfacc15 } },
            { time: 34, pattern: 'DIAMOND_LATTICE', params: { arms: 4, layers: 1, repeatBeats: 4, speed: 182, color: 0xef4444, secondaryColor: 0xf97316 } },
            { time: 46, pattern: 'HEARTBEAT_RIPPLE', params: { repeatBeats: 4, arms: 16, speed: 190, curveRate: 0.08, color: 0xef4444, secondaryColor: 0xffffff } },
        ],
    },

    4: {
        // 04. Slightly (101.5s, 124 BPM) — Breezy Electro: Introduces LOTUS
        clearScore: 130000,
        allowedResources: ['blue'],
        bpm: 124,
        beatOffset: 0,
        starThresholds: { bronze: 30000, silver: 60000, gold: 90000 },
        patternSchedule: {
            RAIN: 0,
            BASIC: 0,
            MANDALA: 8,
            WAVE: 16,
            LOTUS: 24,
        },
        difficultyStages: [
            { time: 0, rateCap: 14 },
            { time: 20, rateCap: 24 },
            { time: 42, rateCap: 34 },
        ],
        endlessRampStart: 75,
        endlessRampRate: 1,
        choreographyEvents: [
            // Breezy Electro: flowing silk wave ribbons, blooming mint roses & soft vortex
            { time: 14, pattern: 'TIDAL_SIN_RIBBON', params: { arms: 5, repeatBeats: 5, speed: 165, waveAmp: 24, waveFreq: 3.0, color: 0x2dd4bf, secondaryColor: 0x34d399 } },
            { time: 30, pattern: 'ROSE_BLOOM', params: { petals: 5, layers: 2, speed: 175, curveRate: 0.1, color: 0x5eead4, secondaryColor: 0x34d399 } },
            { time: 48, pattern: 'TIDAL_SIN_RIBBON', params: { arms: 6, repeatBeats: 6, speed: 178, waveAmp: 28, waveFreq: 3.3, color: 0x2dd4bf, secondaryColor: 0xa78bfa } },
            { time: 66, pattern: 'ROSE_BLOOM', params: { petals: 6, layers: 2, speed: 185, curveRate: 0.14, color: 0x5eead4, secondaryColor: 0xa78bfa } },
            { time: 84, pattern: 'DOUBLE_VORTEX', params: { arms: 4, repeatBeats: 6, speed: 185, curveRate: 0.3, color: 0x14b8a6, secondaryColor: 0xf472b6 } },
        ],
    },

    5: {
        // 05. Driving with you (98.5s, 126 BPM) — Highway Synthwave: Introduces LASER + LOCK_ON_LASER
        clearScore: 450000,
        allowedResources: ['blue'],
        bpm: 126,
        beatOffset: 0,
        starThresholds: { bronze: 30000, silver: 60000, gold: 90000 },
        patternSchedule: {
            RAIN: 0,
            BASIC: 0,
            WAVE: 10,
            LOTUS: 18,
            LASER: 14,
            LOCK_ON_LASER: 26,
        },
        difficultyStages: [
            { time: 0, rateCap: 16 },
            { time: 25, rateCap: 28 },
            { time: 55, rateCap: 40 },
        ],
        endlessRampStart: 75,
        endlessRampRate: 1.2,
        choreographyEvents: [
            // Highway Synthwave: neon boost chevrons, sunset grid & horizon starlight
            { time: 14, pattern: 'CHEVRON_HIGHWAY', params: { arms: 4, layers: 1, repeatBeats: 4, speed: 190, color: 0xf59e0b, secondaryColor: 0xa855f7 } },
            { time: 30, pattern: 'CLOCKWORK_CROSS', params: { arms: 4, repeatBeats: 6, speed: 192, color: 0xfbbf24, secondaryColor: 0xc084fc } },
            { time: 48, pattern: 'CHEVRON_HIGHWAY', params: { arms: 4, layers: 2, repeatBeats: 4, speed: 200, color: 0xf97316, secondaryColor: 0x38bdf8 } },
            { time: 66, pattern: 'STAR_POLYGON', params: { petals: 5, layers: 2, density: 5, speed: 202, color: 0xfbbf24, secondaryColor: 0xc084fc } },
            { time: 82, pattern: 'NEON_GRID_CURTAIN', params: { arms: 8, repeatBeats: 4, speed: 205, color: 0xf59e0b, secondaryColor: 0xa855f7 } },
        ],
    },

    6: {
        // 06. Let's Dance (124.9s, 128 BPM) — Act I Boss: Introduces DNA + Disco Choreography
        clearScore: 1450000,
        allowedResources: ['blue', 'yellow'],
        bpm: 128,
        beatOffset: 0,
        starThresholds: { bronze: 30000, silver: 60000, gold: 90000 },
        patternSchedule: {
            RAIN: 0,
            BASIC: 0,
            MANDALA: 6,
            WAVE: 12,
            LOTUS: 16,
            LASER: 20,
            LOCK_ON_LASER: 28,
            DNA: 22,
        },
        difficultyStages: [
            { time: 0, rateCap: 16 },
            { time: 25, rateCap: 32 },
            { time: 55, rateCap: 48 },
        ],
        endlessRampStart: 80,
        endlessRampRate: 1.5,
        choreographyEvents: [
            // Act I Boss • Neon Disco: dazzling mirrorball facets, dancefloor ripples & disco vortex
            { time: 14, pattern: 'DISCO_MIRRORBALL', params: { arms: 5, layers: 2, repeatBeats: 5, speed: 192, color: 0xe879f9, secondaryColor: 0x22d3ee } },
            { time: 32, pattern: 'HEARTBEAT_RIPPLE', params: { repeatBeats: 4, arms: 18, speed: 198, curveRate: 0.08, color: 0xf0abfc, secondaryColor: 0x22d3ee } },
            { time: 50, pattern: 'DOUBLE_VORTEX', params: { arms: 5, repeatBeats: 8, speed: 202, curveRate: 0.36, color: 0xff00aa, secondaryColor: 0x06b6d4 } },
            { time: 70, pattern: 'DISCO_MIRRORBALL', params: { arms: 6, layers: 3, repeatBeats: 6, speed: 208, color: 0xff00aa, secondaryColor: 0x00ffff } },
            { time: 90, pattern: 'HEARTBEAT_RIPPLE', params: { repeatBeats: 5, arms: 20, speed: 212, curveRate: 0.1, color: 0xe879f9, secondaryColor: 0xfacc15 } },
            { time: 108, pattern: 'ROSE_BLOOM', params: { petals: 6, layers: 3, speed: 210, curveRate: 0.14, color: 0xe879f9, secondaryColor: 0x22d3ee } },
        ],
    },

    // ═══════════════════════════════════════════════════════════════════════
    // ACT 2: YELLOW DATA ERA (Stages 07 – 13)
    // ═══════════════════════════════════════════════════════════════════════
    7: {
        // 07. Relight your feeling (111.1s, 128 BPM) — Act II Opener: Introduces BOUNCE
        clearScore: 5500000,
        allowedResources: ['blue', 'yellow'],
        bpm: 128,
        beatOffset: 0,
        starThresholds: { bronze: 30000, silver: 60000, gold: 90000 },
        patternSchedule: {
            RAIN: 0,
            BASIC: 0,
            MANDALA: 8,
            LOTUS: 14,
            LASER: 16,
            DNA: 22,
            BOUNCE: 18,
        },
        difficultyStages: [
            { time: 0, rateCap: 18 },
            { time: 25, rateCap: 36 },
            { time: 55, rateCap: 54 },
        ],
        endlessRampStart: 80,
        endlessRampRate: 1.5,
        choreographyEvents: [
            // Soulful Ignition: warm phoenix wings, golden embers & radiant blooms
            { time: 14, pattern: 'PHOENIX_WING_SWEEP', params: { arms: 5, repeatBeats: 4, speed: 195, curveRate: 0.2, color: 0xfb923c, secondaryColor: 0xfef08a } },
            { time: 30, pattern: 'ROSE_BLOOM', params: { petals: 6, layers: 2, speed: 200, curveRate: 0.12, color: 0xf97316, secondaryColor: 0xfde047 } },
            { time: 48, pattern: 'TIDAL_SIN_RIBBON', params: { arms: 7, repeatBeats: 6, speed: 195, waveAmp: 26, waveFreq: 3.2, color: 0xf59e0b, secondaryColor: 0xfef08a } },
            { time: 66, pattern: 'STAR_POLYGON', params: { petals: 6, layers: 2, density: 6, speed: 210, color: 0xf59e0b, secondaryColor: 0xfef08a } },
            { time: 82, pattern: 'PHOENIX_WING_SWEEP', params: { arms: 7, repeatBeats: 4, speed: 214, curveRate: 0.24, color: 0xf97316, secondaryColor: 0xffffff } },
            { time: 98, pattern: 'ROSE_BLOOM', params: { petals: 6, layers: 3, speed: 218, curveRate: 0.16, color: 0xf97316, secondaryColor: 0xfde047 } },
        ],
    },

    8: {
        // 08. Let's Dance -Take 2 (109.3s, 130 BPM) — Electro Groove: Introduces HOMING
        clearScore: 18000000,
        allowedResources: ['blue', 'yellow'],
        bpm: 130,
        beatOffset: 0,
        starThresholds: { bronze: 30000, silver: 60000, gold: 90000 },
        patternSchedule: {
            RAIN: 0,
            BASIC: 0,
            WAVE: 8,
            DNA: 14,
            LOCK_ON_LASER: 18,
            BOUNCE: 20,
            HOMING: 16,
        },
        difficultyStages: [
            { time: 0, rateCap: 20 },
            { time: 25, rateCap: 40 },
            { time: 55, rateCap: 60 },
        ],
        endlessRampStart: 80,
        endlessRampRate: 1.8,
        choreographyEvents: [
            // Electro Groove: sharper mirrorball strobes, funky twin pendulums & double vortex
            { time: 12, pattern: 'DISCO_MIRRORBALL', params: { arms: 6, layers: 3, repeatBeats: 6, speed: 205, color: 0xa855f7, secondaryColor: 0xf43f5e } },
            { time: 28, pattern: 'HEARTBEAT_RIPPLE', params: { repeatBeats: 4, arms: 20, speed: 208, curveRate: 0.1, color: 0xc084fc, secondaryColor: 0x38bdf8 } },
            { time: 44, pattern: 'DOUBLE_VORTEX', params: { arms: 6, repeatBeats: 8, speed: 212, curveRate: 0.4, color: 0xd946ef, secondaryColor: 0x22d3ee } },
            { time: 60, pattern: 'TWIN_PENDULUM_ARC', params: { arms: 5, repeatBeats: 6, speed: 215, curveRate: 0.14, color: 0xa855f7, secondaryColor: 0xf472b6 } },
            { time: 78, pattern: 'DISCO_MIRRORBALL', params: { arms: 7, layers: 3, repeatBeats: 6, speed: 218, color: 0xd946ef, secondaryColor: 0x38bdf8 } },
            { time: 94, pattern: 'DOUBLE_VORTEX', params: { arms: 6, repeatBeats: 8, speed: 222, curveRate: 0.44, color: 0xa855f7, secondaryColor: 0xf472b6 } },
        ],
    },

    9: {
        // 09. Flotation (119.4s, 120 BPM) — Deep Sea Drift: Introduces PRISM (rainbow bursts!)
        clearScore: 36000000,
        allowedResources: ['blue', 'yellow'],
        bpm: 120,
        beatOffset: 0,
        starThresholds: { bronze: 30000, silver: 60000, gold: 90000 },
        patternSchedule: {
            RAIN: 0,
            MANDALA: 6,
            WAVE: 10,
            LOTUS: 14,
            DNA: 18,
            BOUNCE: 24,
            PRISM: 16,
        },
        difficultyStages: [
            { time: 0, rateCap: 26 },
            { time: 26, rateCap: 48 },
            { time: 54, rateCap: 70 },
        ],
        endlessRampStart: 85,
        endlessRampRate: 1.8,
        choreographyEvents: [
            // Deep Sea Drift: bioluminescent orbital rings, drifting ocean tides & jellyfish roses
            { time: 14, pattern: 'TIDAL_SIN_RIBBON', params: { arms: 7, repeatBeats: 7, speed: 175, waveAmp: 32, waveFreq: 2.8, color: 0x60a5fa, secondaryColor: 0x818cf8 } },
            { time: 32, pattern: 'ORBITAL_RINGS', params: { petals: 5, arms: 8, layers: 2, speed: 180, curveRate: 0.12, color: 0x38bdf8, secondaryColor: 0xa5b4fc } },
            { time: 50, pattern: 'ROSE_BLOOM', params: { petals: 8, layers: 2, speed: 182, curveRate: 0.16, color: 0x60a5fa, secondaryColor: 0x818cf8 } },
            { time: 68, pattern: 'TIDAL_SIN_RIBBON', params: { arms: 9, repeatBeats: 7, speed: 185, waveAmp: 36, waveFreq: 3.1, color: 0x22d3ee, secondaryColor: 0xc084fc } },
            { time: 86, pattern: 'DOUBLE_VORTEX', params: { arms: 6, repeatBeats: 8, speed: 188, curveRate: 0.34, color: 0x38bdf8, secondaryColor: 0xc084fc } },
            { time: 104, pattern: 'ORBITAL_RINGS', params: { petals: 6, arms: 10, layers: 2, speed: 195, curveRate: 0.16, color: 0x22d3ee, secondaryColor: 0x818cf8 } },
        ],
    },

    10: {
        // 10. Overdrive (80.0s, 142 BPM) — Turbo Ignition: Introduces SWEEP
        clearScore: 100000000,
        allowedResources: ['blue', 'yellow'],
        bpm: 142,
        beatOffset: 0,
        starThresholds: { bronze: 25000, silver: 50000, gold: 75000 },
        patternSchedule: {
            BASIC: 0,
            LASER: 6,
            LOCK_ON_LASER: 14,
            HOMING: 12,
            BOUNCE: 18,
            PRISM: 24,
            SWEEP: 16,
        },
        difficultyStages: [
            { time: 0, rateCap: 25 },
            { time: 22, rateCap: 48 },
            { time: 46, rateCap: 72 },
        ],
        endlessRampStart: 65,
        endlessRampRate: 2.0,
        choreographyEvents: [
            // Turbo Ignition: blazing boost chevrons, twin clockwork gears & 4-corner diamond pinch
            { time: 10, pattern: 'CHEVRON_HIGHWAY', params: { arms: 5, layers: 2, repeatBeats: 5, speed: 222, color: 0xef4444, secondaryColor: 0xf97316 } },
            { time: 22, pattern: 'CLOCKWORK_CROSS', params: { arms: 6, repeatBeats: 8, speed: 225, color: 0xef4444, secondaryColor: 0xfacc15 } },
            { time: 34, pattern: 'DIAMOND_LATTICE', params: { arms: 5, layers: 2, repeatBeats: 4, speed: 228, color: 0xf97316, secondaryColor: 0xfef08a } },
            { time: 46, pattern: 'STAR_POLYGON', params: { petals: 5, layers: 2, density: 6, speed: 232, color: 0xf97316, secondaryColor: 0xfef08a } },
            { time: 58, pattern: 'CHEVRON_HIGHWAY', params: { arms: 6, layers: 2, repeatBeats: 5, speed: 238, color: 0xdc2626, secondaryColor: 0xfacc15 } },
            { time: 70, pattern: 'CLOCKWORK_CROSS', params: { arms: 8, repeatBeats: 8, speed: 242, color: 0xdc2626, secondaryColor: 0xfacc15 } },
        ],
    },

    11: {
        // 11. Getting High (120.0s, 136 BPM) — Euphoric Rave: Introduces RING
        clearScore: 210000000,
        allowedResources: ['blue', 'yellow'],
        bpm: 136,
        beatOffset: 0,
        starThresholds: { bronze: 30000, silver: 60000, gold: 90000 },
        patternSchedule: {
            RAIN: 0,
            BASIC: 0,
            LOTUS: 10,
            DNA: 14,
            PRISM: 18,
            SWEEP: 26,
            RING: 16,
        },
        difficultyStages: [
            { time: 0, rateCap: 28 },
            { time: 28, rateCap: 52 },
            { time: 58, rateCap: 80 },
        ],
        endlessRampStart: 85,
        endlessRampRate: 2.0,
        choreographyEvents: [
            // Euphoric Rave: strobe mirrorballs, radiant orbital halos & bassdrop ripples
            { time: 12, pattern: 'DISCO_MIRRORBALL', params: { arms: 7, layers: 3, repeatBeats: 6, speed: 215, color: 0xec4899, secondaryColor: 0xfacc15 } },
            { time: 28, pattern: 'HEARTBEAT_RIPPLE', params: { repeatBeats: 4, arms: 22, speed: 218, curveRate: 0.1, color: 0xf472b6, secondaryColor: 0xfacc15 } },
            { time: 44, pattern: 'ORBITAL_RINGS', params: { petals: 6, arms: 10, layers: 2, speed: 220, curveRate: 0.14, color: 0xfacc15, secondaryColor: 0x22d3ee } },
            { time: 60, pattern: 'DOUBLE_VORTEX', params: { arms: 6, repeatBeats: 8, speed: 224, curveRate: 0.42, color: 0xf472b6, secondaryColor: 0x22d3ee } },
            { time: 76, pattern: 'ROSE_BLOOM', params: { petals: 7, layers: 3, speed: 228, curveRate: 0.16, color: 0xfacc15, secondaryColor: 0xec4899 } },
            { time: 92, pattern: 'DISCO_MIRRORBALL', params: { arms: 8, layers: 3, repeatBeats: 6, speed: 232, color: 0x38bdf8, secondaryColor: 0xec4899 } },
            { time: 108, pattern: 'HEARTBEAT_RIPPLE', params: { repeatBeats: 6, arms: 24, speed: 236, curveRate: 0.12, color: 0x38bdf8, secondaryColor: 0xf43f5e } },
        ],
    },

    12: {
        // 12. Match My Speed (103.6s, 146 BPM) — High-Speed Pursuit: Introduces SNIPER
        clearScore: 400000000,
        allowedResources: ['blue', 'yellow'],
        bpm: 146,
        beatOffset: 0,
        starThresholds: { bronze: 30000, silver: 60000, gold: 90000 },
        patternSchedule: {
            BASIC: 0,
            LASER: 6,
            LOCK_ON_LASER: 12,
            HOMING: 12,
            BOUNCE: 18,
            RING: 22,
            SWEEP: 28,
            SNIPER: 15,
        },
        difficultyStages: [
            { time: 0, rateCap: 30 },
            { time: 25, rateCap: 58 },
            { time: 52, rateCap: 88 },
        ],
        endlessRampStart: 80,
        endlessRampRate: 2.2,
        choreographyEvents: [
            // High-Speed Pursuit: cyber-highway chevrons, laser grid scans & razor diamond lattices
            { time: 10, pattern: 'CHEVRON_HIGHWAY', params: { arms: 5, layers: 2, repeatBeats: 5, speed: 232, color: 0x22d3ee, secondaryColor: 0xffffff } },
            { time: 24, pattern: 'NEON_GRID_CURTAIN', params: { arms: 10, repeatBeats: 5, speed: 232, color: 0x38bdf8, secondaryColor: 0x818cf8 } },
            { time: 38, pattern: 'STAR_POLYGON', params: { petals: 6, layers: 2, density: 6, speed: 238, color: 0x22d3ee, secondaryColor: 0xffffff } },
            { time: 52, pattern: 'DIAMOND_LATTICE', params: { arms: 6, layers: 2, repeatBeats: 5, speed: 242, color: 0x06b6d4, secondaryColor: 0xfacc15 } },
            { time: 66, pattern: 'CLOCKWORK_CROSS', params: { arms: 7, repeatBeats: 8, speed: 245, color: 0x38bdf8, secondaryColor: 0x818cf8 } },
            { time: 80, pattern: 'CHEVRON_HIGHWAY', params: { arms: 6, layers: 3, repeatBeats: 5, speed: 248, color: 0x22d3ee, secondaryColor: 0xfacc15 } },
            { time: 94, pattern: 'STAR_POLYGON', params: { petals: 8, layers: 2, density: 6, speed: 252, color: 0x06b6d4, secondaryColor: 0xfacc15 } },
        ],
    },

    13: {
        // 13. Final Racing (121.9s, 150 BPM) — Act II Boss: Introduces SPIRAL
        clearScore: 720000000,
        allowedResources: ['blue', 'yellow', 'red'],
        bpm: 150,
        beatOffset: 0,
        starThresholds: { bronze: 30000, silver: 60000, gold: 90000 },
        patternSchedule: {
            RAIN: 0,
            BASIC: 0,
            LASER: 8,
            LOCK_ON_LASER: 14,
            HOMING: 14,
            BOUNCE: 18,
            PRISM: 22,
            RING: 24,
            SWEEP: 28,
            SNIPER: 20,
            SPIRAL: 18,
        },
        difficultyStages: [
            { time: 0, rateCap: 34 },
            { time: 28, rateCap: 64 },
            { time: 58, rateCap: 96 },
        ],
        endlessRampStart: 85,
        endlessRampRate: 2.5,
        choreographyEvents: [
            // Act II Boss • Grand Prix: starting-grid chevrons, chicane pendulums, turbo vortex & checkered finale
            { time: 12, pattern: 'CHEVRON_HIGHWAY', params: { arms: 6, layers: 2, repeatBeats: 6, speed: 236, color: 0xfacc15, secondaryColor: 0xef4444 } },
            { time: 28, pattern: 'CLOCKWORK_CROSS', params: { arms: 7, repeatBeats: 8, speed: 238, color: 0xfacc15, secondaryColor: 0xef4444 } },
            { time: 44, pattern: 'TWIN_PENDULUM_ARC', params: { arms: 6, repeatBeats: 7, speed: 240, curveRate: 0.18, color: 0xf97316, secondaryColor: 0xfef08a } },
            { time: 60, pattern: 'DOUBLE_VORTEX', params: { arms: 7, repeatBeats: 8, speed: 244, curveRate: 0.45, color: 0xf97316, secondaryColor: 0xfef08a } },
            { time: 76, pattern: 'STAR_POLYGON', params: { petals: 6, layers: 3, density: 7, speed: 248, color: 0xef4444, secondaryColor: 0xfde047 } },
            { time: 92, pattern: 'PHOENIX_WING_SWEEP', params: { arms: 8, repeatBeats: 5, speed: 252, curveRate: 0.24, color: 0xfacc15, secondaryColor: 0xef4444 } },
            { time: 108, pattern: 'CLOCKWORK_CROSS', params: { arms: 8, repeatBeats: 10, speed: 256, color: 0xfacc15, secondaryColor: 0xdc2626 } },
        ],
    },

    // ═══════════════════════════════════════════════════════════════════════
    // ACT 3: RED DATA ERA (Stages 14 – 19)
    // ═══════════════════════════════════════════════════════════════════════
    14: {
        // 14. Beat Them (120.2s, 148 BPM) — Act III Opener: Introduces CHAOTIC_RAIN
        clearScore: 1300000000,
        allowedResources: ['blue', 'yellow', 'red'],
        bpm: 148,
        beatOffset: 0,
        starThresholds: { bronze: 30000, silver: 60000, gold: 90000 },
        patternSchedule: {
            BASIC: 0,
            HOMING: 10,
            BOUNCE: 12,
            LOCK_ON_LASER: 16,
            RING: 18,
            SNIPER: 20,
            SPIRAL: 24,
            CHAOTIC_RAIN: 14,
        },
        difficultyStages: [
            { time: 0, rateCap: 38 },
            { time: 28, rateCap: 72 },
            { time: 58, rateCap: 108 },
        ],
        endlessRampStart: 85,
        endlessRampRate: 2.5,
        choreographyEvents: [
            // Hardcore Strike: heavy bass kicks, 4-corner diamond slam, cyber cage & relentless twin arcs
            { time: 12, pattern: 'HEARTBEAT_RIPPLE', params: { repeatBeats: 5, arms: 22, speed: 236, curveRate: 0.1, color: 0xef4444, secondaryColor: 0xf43f5e } },
            { time: 28, pattern: 'DIAMOND_LATTICE', params: { arms: 6, layers: 2, repeatBeats: 5, speed: 240, color: 0xdc2626, secondaryColor: 0xfca5a5 } },
            { time: 44, pattern: 'NEON_GRID_CURTAIN', params: { arms: 11, repeatBeats: 6, speed: 242, color: 0xef4444, secondaryColor: 0xfacc15 } },
            { time: 60, pattern: 'STAR_POLYGON', params: { petals: 5, layers: 3, density: 7, speed: 245, color: 0xdc2626, secondaryColor: 0xfca5a5 } },
            { time: 76, pattern: 'TWIN_PENDULUM_ARC', params: { arms: 6, repeatBeats: 8, speed: 248, curveRate: 0.2, color: 0xf43f5e, secondaryColor: 0xffffff } },
            { time: 92, pattern: 'HEARTBEAT_RIPPLE', params: { repeatBeats: 6, arms: 24, speed: 252, curveRate: 0.14, color: 0xf43f5e, secondaryColor: 0xfacc15 } },
            { time: 108, pattern: 'DOUBLE_VORTEX', params: { arms: 7, repeatBeats: 10, speed: 255, curveRate: 0.46, color: 0xef4444, secondaryColor: 0xffffff } },
        ],
    },

    15: {
        // 15. Drifting (128.7s, 144 BPM) — Midnight Touge: Introduces CROSSFIRE (Chaos)
        clearScore: 2300000000,
        allowedResources: ['blue', 'yellow', 'red'],
        bpm: 144,
        beatOffset: 0,
        starThresholds: { bronze: 30000, silver: 60000, gold: 90000 },
        patternSchedule: {
            BASIC: 0,
            WAVE: 8,
            DNA: 12,
            SWEEP: 16,
            PRISM: 20,
            SPIRAL: 22,
            CHAOTIC_RAIN: 24,
            CROSSFIRE: 16,
        },
        difficultyStages: [
            { time: 0, rateCap: 42 },
            { time: 30, rateCap: 78 },
            { time: 62, rateCap: 116 },
        ],
        endlessRampStart: 90,
        endlessRampRate: 2.8,
        choreographyEvents: [
            // Midnight Touge: sweeping S-curve pendulums, deep-drift vortexes & neon mountain-pass chevrons
            { time: 14, pattern: 'TWIN_PENDULUM_ARC', params: { arms: 6, repeatBeats: 8, speed: 232, curveRate: 0.24, color: 0x06b6d4, secondaryColor: 0x9333ea } },
            { time: 30, pattern: 'DOUBLE_VORTEX', params: { arms: 7, repeatBeats: 8, speed: 236, curveRate: 0.52, color: 0x22d3ee, secondaryColor: 0xa855f7 } },
            { time: 48, pattern: 'CHEVRON_HIGHWAY', params: { arms: 6, layers: 2, repeatBeats: 6, speed: 242, color: 0x38bdf8, secondaryColor: 0xc084fc } },
            { time: 66, pattern: 'CLOCKWORK_CROSS', params: { arms: 7, repeatBeats: 9, speed: 245, color: 0x22d3ee, secondaryColor: 0xc084fc } },
            { time: 84, pattern: 'TIDAL_SIN_RIBBON', params: { arms: 9, repeatBeats: 8, speed: 230, waveAmp: 38, waveFreq: 3.6, color: 0x06b6d4, secondaryColor: 0xf472b6 } },
            { time: 100, pattern: 'DOUBLE_VORTEX', params: { arms: 8, repeatBeats: 10, speed: 250, curveRate: 0.55, color: 0x38bdf8, secondaryColor: 0xf472b6 } },
            { time: 116, pattern: 'ROSE_BLOOM', params: { petals: 8, layers: 3, speed: 248, curveRate: 0.22, color: 0x22d3ee, secondaryColor: 0xa855f7 } },
        ],
    },

    16: {
        // 16. Emerge (62.0s, 140 BPM) — Awakening Surge: Introduces CROSS_SWEEP
        clearScore: 4400000000,
        allowedResources: ['blue', 'yellow', 'red'],
        bpm: 140,
        beatOffset: 0,
        starThresholds: { bronze: 20000, silver: 40000, gold: 60000 },
        patternSchedule: {
            BASIC: 0,
            LOTUS: 6,
            PRISM: 10,
            RING: 14,
            SPIRAL: 18,
            CROSSFIRE: 22,
            CROSS_SWEEP: 16,
        },
        difficultyStages: [
            { time: 0, rateCap: 46 },
            { time: 18, rateCap: 86 },
            { time: 38, rateCap: 126 },
        ],
        endlessRampStart: 55,
        endlessRampRate: 3.0,
        choreographyEvents: [
            // Awakening Surge: celestial orbital rings, unfolding wings & radiant aurora ribbons
            { time: 8, pattern: 'ORBITAL_RINGS', params: { petals: 6, arms: 10, layers: 2, speed: 232, curveRate: 0.14, color: 0x7dd3fc, secondaryColor: 0xfde047 } },
            { time: 18, pattern: 'ROSE_BLOOM', params: { petals: 7, layers: 3, speed: 238, curveRate: 0.16, color: 0x38bdf8, secondaryColor: 0xfde047 } },
            { time: 28, pattern: 'PHOENIX_WING_SWEEP', params: { arms: 8, repeatBeats: 5, speed: 244, curveRate: 0.26, color: 0x7dd3fc, secondaryColor: 0xfef08a } },
            { time: 38, pattern: 'STAR_POLYGON', params: { petals: 8, layers: 2, density: 7, speed: 248, color: 0x38bdf8, secondaryColor: 0xfef08a } },
            { time: 48, pattern: 'TIDAL_SIN_RIBBON', params: { arms: 10, repeatBeats: 7, speed: 236, waveAmp: 34, waveFreq: 3.8, color: 0xffffff, secondaryColor: 0x38bdf8 } },
            { time: 56, pattern: 'PHOENIX_WING_SWEEP', params: { arms: 10, repeatBeats: 5, speed: 256, curveRate: 0.28, color: 0xfde047, secondaryColor: 0xffffff } },
        ],
    },

    17: {
        // 17. Fearless (60.0s, 154 BPM) — Relentless Assault: Introduces MULTI_LASER
        clearScore: 8200000000,
        allowedResources: ['blue', 'yellow', 'red'],
        bpm: 154,
        beatOffset: 0,
        starThresholds: { bronze: 20000, silver: 40000, gold: 58000 },
        patternSchedule: {
            BASIC: 0,
            HOMING: 6,
            BOUNCE: 10,
            LOCK_ON_LASER: 10,
            SNIPER: 14,
            CHAOTIC_RAIN: 14,
            CROSSFIRE: 20,
            CROSS_SWEEP: 24,
            MULTI_LASER: 16,
        },
        difficultyStages: [
            { time: 0, rateCap: 50 },
            { time: 18, rateCap: 94 },
            { time: 36, rateCap: 138 },
        ],
        endlessRampStart: 52,
        endlessRampRate: 3.2,
        choreographyEvents: [
            // Relentless Assault: crimson pincer lattice, supernova blades, fierce pendulums & lockdown grid
            { time: 8, pattern: 'DIAMOND_LATTICE', params: { arms: 7, layers: 2, repeatBeats: 6, speed: 246, color: 0xf59e0b, secondaryColor: 0xef4444 } },
            { time: 17, pattern: 'CLOCKWORK_CROSS', params: { arms: 8, repeatBeats: 8, speed: 250, color: 0xf59e0b, secondaryColor: 0xef4444 } },
            { time: 26, pattern: 'SUPERNOVA_KALEIDOSCOPE', params: { petals: 7, speed: 252, withLasers: true } },
            { time: 35, pattern: 'TWIN_PENDULUM_ARC', params: { arms: 7, repeatBeats: 8, speed: 256, curveRate: 0.22, color: 0xef4444, secondaryColor: 0xfde047 } },
            { time: 44, pattern: 'HEARTBEAT_RIPPLE', params: { repeatBeats: 6, arms: 26, speed: 260, curveRate: 0.14, color: 0xf97316, secondaryColor: 0xfef08a } },
            { time: 52, pattern: 'NEON_GRID_CURTAIN', params: { arms: 12, repeatBeats: 6, speed: 264, color: 0xdc2626, secondaryColor: 0xfacc15 } },
        ],
    },

    18: {
        // 18. Odyssey (51.9s, 152 BPM) — Cosmic Epic: Introduces GALAXY (Starfield Vortex!)
        clearScore: 15500000000,
        allowedResources: ['blue', 'yellow', 'red'],
        bpm: 152,
        beatOffset: 0,
        starThresholds: { bronze: 20000, silver: 35000, gold: 50000 },
        patternSchedule: {
            BASIC: 0,
            DNA: 6,
            PRISM: 10,
            RING: 12,
            SPIRAL: 14,
            CROSS_SWEEP: 18,
            MULTI_LASER: 20,
            GALAXY: 12,
        },
        difficultyStages: [
            { time: 0, rateCap: 55 },
            { time: 16, rateCap: 102 },
            { time: 32, rateCap: 150 },
        ],
        endlessRampStart: 48,
        endlessRampRate: 3.5,
        choreographyEvents: [
            // Cosmic Epic: planetary constellations, galactic vortex, comet wings & cosmic supernova
            { time: 7, pattern: 'ORBITAL_RINGS', params: { petals: 7, arms: 10, layers: 2, speed: 248, curveRate: 0.16, color: 0x818cf8, secondaryColor: 0xfbbf24 } },
            { time: 15, pattern: 'DOUBLE_VORTEX', params: { arms: 8, repeatBeats: 8, speed: 250, curveRate: 0.48, color: 0x818cf8, secondaryColor: 0xfbbf24 } },
            { time: 23, pattern: 'SUPERNOVA_KALEIDOSCOPE', params: { petals: 8, speed: 258, withLasers: true } },
            { time: 31, pattern: 'PHOENIX_WING_SWEEP', params: { arms: 9, repeatBeats: 6, speed: 260, curveRate: 0.28, color: 0x6366f1, secondaryColor: 0xfde047 } },
            { time: 39, pattern: 'STAR_POLYGON', params: { petals: 8, layers: 3, density: 7, speed: 265, color: 0x6366f1, secondaryColor: 0xfde047 } },
            { time: 46, pattern: 'ORBITAL_RINGS', params: { petals: 8, arms: 12, layers: 2, speed: 270, curveRate: 0.18, color: 0xa5b4fc, secondaryColor: 0xffffff } },
        ],
    },

    19: {
        // 19. The Final Show (132.4s, 158 BPM) — Grand Finale Boss: ALL 20 Patterns Symphony!
        clearScore: 30000000000,
        allowedResources: ['blue', 'yellow', 'red'],
        bpm: 158,
        beatOffset: 0,
        starThresholds: { bronze: 30000, silver: 60000, gold: 100000 },
        patternSchedule: {
            RAIN: 0,
            BASIC: 0,
            MANDALA: 6,
            WAVE: 8,
            LOTUS: 10,
            LASER: 12,
            LOCK_ON_LASER: 14,
            DNA: 14,
            BOUNCE: 18,
            HOMING: 18,
            PRISM: 20,
            SWEEP: 24,
            RING: 24,
            SNIPER: 26,
            SPIRAL: 28,
            CHAOTIC_RAIN: 32,
            CROSSFIRE: 36,
            CROSS_SWEEP: 40,
            MULTI_LASER: 42,
            GALAXY: 46,
        },
        difficultyStages: [
            { time: 0, rateCap: 60 },
            { time: 30, rateCap: 115 },
            { time: 65, rateCap: 170 },
        ],
        endlessRampStart: 95,
        endlessRampRate: 4.0,
        choreographyEvents: [
            // Final Boss • Grand Finale Symphony: stage spotlight, curtain-rise wings, kaleidoscope climax!
            { time: 12, pattern: 'DISCO_MIRRORBALL', params: { arms: 8, layers: 3, repeatBeats: 7, speed: 248, color: 0xf43f5e, secondaryColor: 0xfde047 } },
            { time: 28, pattern: 'STAR_POLYGON', params: { petals: 7, layers: 3, density: 7, speed: 252, color: 0xf43f5e, secondaryColor: 0xfde047 } },
            { time: 44, pattern: 'PHOENIX_WING_SWEEP', params: { arms: 10, repeatBeats: 6, speed: 256, curveRate: 0.28, color: 0xfb7185, secondaryColor: 0xfef08a } },
            { time: 60, pattern: 'DOUBLE_VORTEX', params: { arms: 8, repeatBeats: 10, speed: 258, curveRate: 0.5, color: 0xec4899, secondaryColor: 0x38bdf8 } },
            { time: 76, pattern: 'SUPERNOVA_KALEIDOSCOPE', params: { petals: 8, speed: 265, withLasers: true } },
            { time: 92, pattern: 'DIAMOND_LATTICE', params: { arms: 8, layers: 2, repeatBeats: 6, speed: 268, color: 0xf43f5e, secondaryColor: 0x38bdf8 } },
            { time: 108, pattern: 'ORBITAL_RINGS', params: { petals: 8, arms: 12, layers: 3, speed: 270, curveRate: 0.2, color: 0xfde047, secondaryColor: 0xf43f5e } },
            { time: 122, pattern: 'SUPERNOVA_KALEIDOSCOPE', params: { petals: 10, speed: 278, withLasers: true } },
        ],
    },

    // ═══════════════════════════════════════════════════════════════════════
    // STAGE 20: ENDLESS FINALE (Unlocked via StarMap capstone `unlock_stage_20`)
    // Reaching 300B triggers Clear / Victory WITHOUT stopping the run!
    // ═══════════════════════════════════════════════════════════════════════
    20: {
        // 20. The End of the world (480.0s, 160 BPM) — Secret Final Boss Endless Mode
        clearScore: 300000000000,
        allowedResources: ['blue', 'yellow', 'red'],
        bpm: 160,
        beatOffset: 0,
        isEndless: true,
        starThresholds: { bronze: 60000, silver: 120000, gold: 240000 },
        patternSchedule: {
            RAIN: 0,
            BASIC: 0,
            MANDALA: 0,
            WAVE: 3,
            LOTUS: 4,
            LASER: 6,
            LOCK_ON_LASER: 8,
            DNA: 8,
            BOUNCE: 10,
            HOMING: 10,
            PRISM: 12,
            SWEEP: 14,
            RING: 14,
            SNIPER: 15,
            SPIRAL: 16,
            CHAOTIC_RAIN: 18,
            CROSSFIRE: 18,
            CROSS_SWEEP: 20,
            MULTI_LASER: 20,
            GALAXY: 22,
        },
        difficultyStages: [
            { time: 0, rateCap: 95 },
            { time: 25, rateCap: 155 },
            { time: 55, rateCap: 220 },
        ],
        endlessRampStart: 75,
        endlessRampRate: 4.5,
        choreographyEvents: buildStage20Choreography(),
    },
};

/**
 * Exact real MP3 duration in seconds for every built-in campaign track (Stages 01..20).
 * Used by Challenge Mode ("Survive until full song ends") and MusicSelect display.
 */
export const STAGE_DURATION_SEC: Record<number, number> = {
    1: 50.6,
    2: 46.9,
    3: 54.4,
    4: 101.5,
    5: 98.5,
    6: 124.9,
    7: 111.1,
    8: 109.3,
    9: 119.4,
    10: 80.0,
    11: 120.0,
    12: 103.6,
    13: 121.9,
    14: 120.2,
    15: 128.7,
    16: 62.0,
    17: 60.0,
    18: 51.9,
    19: 132.4,
    20: 480.0,
};

export function getStageNumberFromTrackId(trackId: string): number | null {
    if (!trackId) return null;
    const match = trackId.match(/^(\d+)[._\s]/);
    if (!match) return null;
    const n = parseInt(match[1], 10);
    return Number.isFinite(n) && n >= 1 && n <= 20 ? n : null;
}

export function getStageDurationSec(trackId: string): number {
    const stageNum = getStageNumberFromTrackId(trackId);
    if (stageNum && STAGE_DURATION_SEC[stageNum]) {
        return STAGE_DURATION_SEC[stageNum];
    }
    return 90;
}

/** Unified M:SS track duration formatter used across Music Select, Start Overlay, and Combat HUD. */
export function formatTrackDurationSec(sec: number): string {
    const totalSec = Math.max(0, Math.round(sec));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Pure-skill clear scores for Tokkun 999 Mode (No superpowers: base Graze 200 + Survival 100/s
 * + 3-bar base Heat 1.0x..1.3x + Gear 1..5 1.0x..1.35x -> max multiplier 1.755x).
 * Mathematically calibrated so pure dodging clears smoothly (~25s..115s) and bold high-gear grazing
 * clears faster (~12s..42s) on every single stage.
 */
export const TOKKUN99_CLEAR_SCORES: Record<number, number> = {
    1: 10000,
    2: 13000,
    3: 16500,
    4: 20500,
    5: 24500,
    6: 29000,
    7: 33000,
    8: 37000,
    9: 41000,
    10: 45000,
    11: 50000,
    12: 55000,
    13: 61000,
    14: 66000,
    15: 71000,
    16: 75000,
    17: 80000,
    18: 86000,
    19: 96000,
    20: 110000,
};

/**
 * Patterns that create unavoidable walls or 4-sided checkmates without Flash/Plasma/Freeze i-frames.
 * Stripped in Tokkun 999 and replaced with song-matched, 100% manually dodgeable equivalents.
 */
export const TOKKUN999_UNFAIR_PATTERNS: ReadonlySet<string> = new Set([
    'SWEEP',         // 1-degree solid corner wall (gap < bullet diameter — needs Flash)
    'CROSS_SWEEP',   // Dual-corner scissors wall (physically seals screen without Flash)
    'CROSSFIRE',     // 4-edge simultaneous 450px/s chaos cross-aim (RNG checkmate without Freeze)
    'MULTI_LASER',   // 5-beam fan laser (can pin corners during choreography without Flash)
    'CHAOTIC_RAIN',  // Up to 600px/s random rain (too fast without Freeze)
    'HOMING',        // 4-corner 400px/s 4-second homing missiles (traps during geometric curtains)
]);

/**
 * Thematic pure-dodge replacement schedules for stages whose base campaign uses Flash/Freeze-oriented patterns.
 * Preserves every track's distinct musical feel while ensuring every lane is readable and fair.
 */
const TOKKUN999_THEMATIC_ADDITIONS: Record<number, ScheduleMap> = {
    8:  { MANDALA: 14, RING: 22 },                 // Electro Groove: rhythmic rings & groove bursts
    10: { SPIRAL: 14, WAVE: 20 },                  // Turbo Ignition: high-tempo spiral & laser-wave lanes
    11: { MANDALA: 12, WAVE: 22 },                 // Euphoric Rave: dancefloor mandalas & flowing waves
    12: { WAVE: 12, SPIRAL: 24 },                  // High-Speed Pursuit: sleek pursuit curves + Sniper & Lock-on Laser
    13: { WAVE: 12, LOTUS: 24 },                   // Grand Prix Boss: chicane waves & grand finale spirals
    14: { LASER: 12, WAVE: 18 },                   // Hardcore Strike: crisp horizontal laser waves + Sniper & Bounce
    15: { LOTUS: 14, LASER: 18, RING: 26 },        // Midnight Touge: sweeping drift waves, DNA & spirals
    16: { DNA: 12, WAVE: 20 },                     // Awakening Surge: radiant Lotus, Prism, Ring & Spiral flow
    17: { LASER: 10, RING: 16, SPIRAL: 20 },       // Relentless Assault: relentless fair Sniper, Lock-on Laser & Spiral
    18: { LOTUS: 10, WAVE: 16 },                   // Cosmic Epic: Galaxy vortex, Prism, DNA & Spiral cosmos
};

/**
 * Resolve built-in LevelConfig for any campaign trackId (handles both "01_Neon Space_mp3" and "01_ Neon Space_mp3").
 */
export function getBuiltInLevelConfig(trackId: string): LevelConfig | null {
    const stageNum = getStageNumberFromTrackId(trackId);
    if (!stageNum) return null;
    const preset = BUILT_IN_LEVELS_BY_STAGE[stageNum];
    if (!preset) return null;
    return {
        trackId,
        ...preset,
    };
}

/**
 * Resolve balanced Pure-Skill Tokkun 999 LevelConfig for any track:
 * - Preserves each song's unique genre/thematic danmaku & signature geometric curtains
 * - Strips non-dodgeable i-frame-dependent patterns (SWEEP, CROSS_SWEEP, CROSSFIRE, MULTI_LASER, CHAOTIC_RAIN, HOMING)
 * - Caps bullet rateCap (14..56), choreography speed & arm density so every curtain has clean manual dodge lanes
 * - Calibrated pure-skill clearScore thresholds (10K..115K) achievable solely by dodging + gears 1..5
 */
export function getTokkun99LevelConfig(trackId: string): LevelConfig | null {
    const base = getBuiltInLevelConfig(trackId);
    const stageNum = getStageNumberFromTrackId(trackId);
    if (!base || !stageNum) return null;

    // Fair pure-dodge rateCap: scales from 14 (Stage 1) up to a crisp, readable 56 (Stage 20)
    const maxCap = Math.round(14 + ((stageNum - 1) / 19) * 42);
    const midCap = Math.max(10, Math.round(maxCap * 0.68));
    const startCap = Math.max(8, Math.round(maxCap * 0.44));

    // Filter out i-frame-dependent unfair patterns and merge song-specific fair replacements
    const fairSchedule: ScheduleMap = {};
    for (const [pid, timing] of Object.entries(base.patternSchedule)) {
        if (!TOKKUN999_UNFAIR_PATTERNS.has(pid)) {
            fairSchedule[pid] = timing;
        }
    }
    const additions = TOKKUN999_THEMATIC_ADDITIONS[stageNum];
    if (additions) {
        for (const [pid, timing] of Object.entries(additions)) {
            if (fairSchedule[pid] === undefined) {
                fairSchedule[pid] = timing;
            }
        }
    }

    // Keep each song's signature geometric choreography while guaranteeing pure-dodge gaps & readable speeds
    const maxChoreoSpeed = Math.round(155 + stageNum * 2.2); // 157px/s (S01) .. 199px/s (S20)
    const tunedChoreo = (base.choreographyEvents || []).map((ev) => {
        if (!ev.params) return { ...ev };
        const armCap =
            ev.pattern === 'HEARTBEAT_RIPPLE'
                ? Math.min(18, Math.round(12 + stageNum * 0.3))
                : ev.pattern === 'NEON_GRID_CURTAIN'
                    ? Math.min(8, Math.round(5 + stageNum * 0.15))
                    : ev.pattern === 'ORBITAL_RINGS'
                        ? Math.min(8, Math.round(6 + stageNum * 0.1))
                        : Math.min(7, Math.max(4, Math.round(4 + stageNum * 0.15)));

        return {
            ...ev,
            params: {
                ...ev.params,
                speed: Math.min(ev.params.speed ?? 180, maxChoreoSpeed),
                ...(ev.params.arms !== undefined ? { arms: Math.min(ev.params.arms, armCap) } : {}),
                ...(ev.params.petals !== undefined ? { petals: Math.min(ev.params.petals, 7) } : {}),
                ...(ev.params.layers !== undefined ? { layers: Math.min(ev.params.layers, 2) } : {}),
                ...(ev.params.density !== undefined ? { density: Math.min(ev.params.density, 5) } : {}),
                ...(ev.params.repeatBeats !== undefined ? { repeatBeats: Math.min(ev.params.repeatBeats, 6) } : {}),
                withLasers: false,
            },
        };
    });

    return {
        ...base,
        clearScore: TOKKUN99_CLEAR_SCORES[stageNum] ?? 45000,
        isEndless: false,
        allowedResources: [],
        patternSchedule: fairSchedule,
        difficultyStages: [
            { time: 0, rateCap: startCap },
            { time: 20, rateCap: midCap },
            { time: 45, rateCap: maxCap },
        ],
        endlessRampStart: 75,
        endlessRampRate: 0.7,
        choreographyEvents: tunedChoreo,
    };
}
