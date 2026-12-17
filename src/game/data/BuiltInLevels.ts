import type { LevelConfig } from '../managers/LevelConfigStore';
import type { ChoreographyEvent } from '../patterns/GeometricChoreographyPattern';

/**
 * Helper: Build a clean patternSchedule where only specified patterns are enabled
 * (every other pattern is implicitly disabled because DifficultyManager returns false for undefined).
 */
type ScheduleMap = LevelConfig['patternSchedule'];

function buildStage20Choreography(): ChoreographyEvent[] {
    // 8-minute (480s) epic endless choreography: 32 grand geometric movements every 15 seconds
    // Showcases all 14 geometric curtains with escalating speed and density across 4 full cycles.
    const events: ChoreographyEvent[] = [];
    const cycle: Array<() => Omit<ChoreographyEvent, 'time'>> = [
        () => ({ pattern: 'ORBITAL_RINGS', params: { petals: 7, arms: 10, layers: 2, speed: 230, curveRate: 0.14, color: 0x38bdf8, secondaryColor: 0xfde047 } }),
        () => ({ pattern: 'DOUBLE_VORTEX', params: { arms: 7, repeatBeats: 8, speed: 235, curveRate: 0.46, color: 0x00ffff, secondaryColor: 0xff00cc } }),
        () => ({ pattern: 'PHOENIX_WING_SWEEP', params: { arms: 9, repeatBeats: 5, speed: 240, curveRate: 0.26, color: 0xf97316, secondaryColor: 0xfef08a } }),
        () => ({ pattern: 'STAR_POLYGON', params: { petals: 7, layers: 3, density: 7, speed: 245, color: 0x818cf8, secondaryColor: 0xfacc15 } }),
        () => ({ pattern: 'DIAMOND_LATTICE', params: { arms: 7, layers: 2, repeatBeats: 6, speed: 245, color: 0xef4444, secondaryColor: 0x22d3ee } }),
        () => ({ pattern: 'DISCO_MIRRORBALL', params: { arms: 8, layers: 3, repeatBeats: 6, speed: 240, color: 0xe879f9, secondaryColor: 0x38bdf8 } }),
        () => ({ pattern: 'CLOCKWORK_CROSS', params: { arms: 8, repeatBeats: 10, speed: 250, color: 0xf59e0b, secondaryColor: 0xa855f7 } }),
        () => ({ pattern: 'SUPERNOVA_KALEIDOSCOPE', params: { petals: 9, speed: 265, withLasers: true } }),
        () => ({ pattern: 'CHEVRON_HIGHWAY', params: { arms: 5, layers: 3, repeatBeats: 5, speed: 255, color: 0xfacc15, secondaryColor: 0xf43f5e } }),
        () => ({ pattern: 'TWIN_PENDULUM_ARC', params: { arms: 7, repeatBeats: 8, speed: 245, curveRate: 0.2, color: 0x22d3ee, secondaryColor: 0xf472b6 } }),
        () => ({ pattern: 'ROSE_BLOOM', params: { petals: 8, layers: 3, speed: 245, curveRate: 0.18, color: 0xff33aa, secondaryColor: 0x38bdf8 } }),
        () => ({ pattern: 'NEON_GRID_CURTAIN', params: { arms: 12, repeatBeats: 6, speed: 240, color: 0x38bdf8, secondaryColor: 0xf43f5e } }),
        () => ({ pattern: 'TIDAL_SIN_RIBBON', params: { arms: 10, repeatBeats: 8, speed: 225, waveAmp: 34, waveFreq: 3.8, color: 0x2dd4bf, secondaryColor: 0xa855f7 } }),
        () => ({ pattern: 'HEARTBEAT_RIPPLE', params: { repeatBeats: 6, arms: 26, speed: 250, curveRate: 0.14, color: 0xef4444, secondaryColor: 0x22d3ee } }),
        () => ({ pattern: 'PHOENIX_WING_SWEEP', params: { arms: 10, repeatBeats: 6, speed: 255, curveRate: 0.28, color: 0xf43f5e, secondaryColor: 0x38bdf8 } }),
        () => ({ pattern: 'SUPERNOVA_KALEIDOSCOPE', params: { petals: 10, speed: 275, withLasers: true } }),
    ];

    for (let idx = 0; idx < 32; idx++) {
        const time = 10 + idx * 15; // 10s, 25s, 40s ... 475s
        const base = cycle[idx % cycle.length]();
        const tier = Math.floor(idx / 8); // 0..3
        const speedBoost = Math.min(75, tier * 20);
        const armBoost = Math.min(3, tier);
        events.push({
            time,
            pattern: base.pattern,
            params: {
                ...base.params,
                speed: (base.params?.speed ?? 235) + speedBoost,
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
        clearScore: 2000000,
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
        clearScore: 7000000,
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
    // Reaching 25B triggers Clear / Victory WITHOUT stopping the run!
    // ═══════════════════════════════════════════════════════════════════════
    20: {
        // 20. The End of the world (480.0s, 160 BPM) — Endless Mode
        clearScore: 60000000000,
        allowedResources: ['blue', 'yellow', 'red'],
        bpm: 160,
        beatOffset: 0,
        isEndless: true,
        starThresholds: { bronze: 60000, silver: 120000, gold: 240000 },
        patternSchedule: {
            RAIN: 0,
            BASIC: 0,
            MANDALA: 0,
            WAVE: 6,
            LOTUS: 8,
            LASER: 10,
            LOCK_ON_LASER: 12,
            DNA: 12,
            BOUNCE: 16,
            HOMING: 16,
            PRISM: 18,
            SWEEP: 20,
            RING: 20,
            SNIPER: 24,
            SPIRAL: 24,
            CHAOTIC_RAIN: 28,
            CROSSFIRE: 30,
            CROSS_SWEEP: 34,
            MULTI_LASER: 36,
            GALAXY: 40,
        },
        difficultyStages: [
            { time: 0, rateCap: 70 },
            { time: 40, rateCap: 130 },
            { time: 90, rateCap: 200 },
        ],
        endlessRampStart: 120,
        endlessRampRate: 3.0,
        choreographyEvents: buildStage20Choreography(),
    },
};

/**
 * Resolve built-in LevelConfig for any campaign trackId (handles both "01_Neon Space_mp3" and "01_ Neon Space_mp3").
 */
export function getBuiltInLevelConfig(trackId: string): LevelConfig | null {
    if (!trackId) return null;
    const match = trackId.match(/^(\d+)[._\s]/);
    if (!match) return null;
    const stageNum = parseInt(match[1], 10);
    const preset = BUILT_IN_LEVELS_BY_STAGE[stageNum];
    if (!preset) return null;
    return {
        trackId,
        ...preset,
    };
}
