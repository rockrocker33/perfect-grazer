/**
 * Lightweight 100% local (localStorage) First-10-Minutes Onboarding Telemetry Tracker (v2).
 * - Initialized immediately at app boot (never lazily at first graze).
 * - Separates real active combat time (`activeCombatSec`) from total visible session time (`activeSessionSec`).
 * - Stops accumulating whenever the game is paused, tabbed away, or closed.
 * - Tracks first death & survival time after first graze alongside the 6 core onboarding milestones.
 */

const STORAGE_KEY = 'perfect-grazer-onboarding-telemetry-v2';

export interface MilestoneTime {
    combatSec: number;
    sessionSec: number;
}

export type OnboardingMilestoneKey =
    | 'firstGraze'
    | 'firstDeath'
    | 'firstResource'
    | 'firstUpgrade'
    | 'firstHeatUnlock'
    | 'firstStage1Clear'
    | 'firstActiveSkill';

export interface OnboardingTelemetryData {
    initializedAtMs: number;
    activeSessionSec: number;
    activeCombatSec: number;
    totalRuns: number;
    retriedAfterRun1: boolean;
    survivalAfterFirstGrazeSec: number | null;
    milestones: Record<OnboardingMilestoneKey, MilestoneTime | null>;
}

function createEmptyTelemetry(): OnboardingTelemetryData {
    return {
        initializedAtMs: Date.now(),
        activeSessionSec: 0,
        activeCombatSec: 0,
        totalRuns: 0,
        retriedAfterRun1: false,
        survivalAfterFirstGrazeSec: null,
        milestones: {
            firstGraze: null,
            firstDeath: null,
            firstResource: null,
            firstUpgrade: null,
            firstHeatUnlock: null,
            firstStage1Clear: null,
            firstActiveSkill: null,
        },
    };
}

let cached: OnboardingTelemetryData | null = null;
let sessionTimerId: number | null = null;
let lastSessionTickMs = 0;
let lastPersistMs = 0;
let visibilityBound = false;

function round1(val: number): number {
    return Math.round(Math.max(0, val) * 10) / 10;
}

function loadState(): OnboardingTelemetryData {
    if (cached) return cached;
    try {
        if (typeof localStorage === 'undefined') {
            cached = createEmptyTelemetry();
            return cached;
        }
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            cached = createEmptyTelemetry();
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
            return cached;
        }
        const parsed = JSON.parse(raw) as Partial<OnboardingTelemetryData>;
        const base = createEmptyTelemetry();
        cached = {
            initializedAtMs: typeof parsed.initializedAtMs === 'number' ? parsed.initializedAtMs : base.initializedAtMs,
            activeSessionSec: typeof parsed.activeSessionSec === 'number' ? parsed.activeSessionSec : 0,
            activeCombatSec: typeof parsed.activeCombatSec === 'number' ? parsed.activeCombatSec : 0,
            totalRuns: typeof parsed.totalRuns === 'number' ? parsed.totalRuns : 0,
            retriedAfterRun1: Boolean(parsed.retriedAfterRun1),
            survivalAfterFirstGrazeSec: typeof parsed.survivalAfterFirstGrazeSec === 'number' ? parsed.survivalAfterFirstGrazeSec : null,
            milestones: {
                ...base.milestones,
                ...(parsed.milestones || {}),
            },
        };
        return cached;
    } catch {
        cached = createEmptyTelemetry();
        return cached;
    }
}

function persist(force = false): void {
    const data = loadState();
    const now = Date.now();
    if (!force && now - lastPersistMs < 1000) return;
    lastPersistMs = now;
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        }
    } catch {
        // Ignore storage errors in restricted environments
    }
}

function tickSessionNow(): void {
    const data = loadState();
    const now = Date.now();
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        lastSessionTickMs = now;
        return;
    }
    if (lastSessionTickMs > 0) {
        const dtSec = Math.min(2.0, Math.max(0, (now - lastSessionTickMs) / 1000));
        data.activeSessionSec = round1(data.activeSessionSec + dtSec);
    }
    lastSessionTickMs = now;
}

export const onboardingTelemetry = {
    /** Call once at app startup so clocks begin immediately and pause cleanly when tab is hidden/closed. */
    initSession(): void {
        loadState();
        lastSessionTickMs = Date.now();
        persist(true);

        if (typeof window === 'undefined') return;
        if (sessionTimerId === null) {
            sessionTimerId = window.setInterval(() => {
                tickSessionNow();
                persist(false);
            }, 1000);
        }
        if (!visibilityBound && typeof document !== 'undefined') {
            visibilityBound = true;
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') {
                    tickSessionNow();
                    persist(true);
                } else {
                    lastSessionTickMs = Date.now();
                }
            });
            window.addEventListener('pagehide', () => {
                tickSessionNow();
                persist(true);
            });
        }
    },

    /** Called strictly during active unpaused gameplay frames in MainScene.update(). */
    tickCombat(deltaMs: number): void {
        const data = loadState();
        const clampedSec = Math.min(0.1, Math.max(0, deltaMs / 1000));
        data.activeCombatSec += clampedSec;
        persist(false);
    },

    getSnapshot(): OnboardingTelemetryData {
        tickSessionNow();
        const d = loadState();
        return {
            ...d,
            activeSessionSec: round1(d.activeSessionSec),
            activeCombatSec: round1(d.activeCombatSec),
            milestones: { ...d.milestones },
        };
    },

    reset(): OnboardingTelemetryData {
        cached = createEmptyTelemetry();
        lastSessionTickMs = Date.now();
        persist(true);
        return this.getSnapshot();
    },

    recordRunCompleted(): void {
        tickSessionNow();
        const data = loadState();
        data.totalRuns += 1;
        persist(true);
    },

    recordRetryClicked(): void {
        tickSessionNow();
        const data = loadState();
        if (data.totalRuns >= 1 && !data.retriedAfterRun1) {
            data.retriedAfterRun1 = true;
            persist(true);
        }
    },

    recordSurvivalAfterFirstGraze(sec: number): void {
        const data = loadState();
        if (data.survivalAfterFirstGrazeSec !== null) return;
        data.survivalAfterFirstGrazeSec = round1(sec);
        persist(true);
    },

    recordMilestone(key: OnboardingMilestoneKey): void {
        tickSessionNow();
        const data = loadState();
        if (data.milestones[key] !== null) return;
        data.milestones[key] = {
            combatSec: round1(data.activeCombatSec),
            sessionSec: round1(data.activeSessionSec),
        };
        persist(true);
    },

    formatReport(): string {
        const d = this.getSnapshot();
        const fmt = (m: MilestoneTime | null, target?: string) => {
            const suffix = target ? ` (目標 ${target})` : '';
            if (!m) return `未達成${suffix}`;
            return `戰鬥 ${m.combatSec.toFixed(1)}s / 總遊玩 ${m.sessionSec.toFixed(1)}s${suffix}`;
        };
        const m = d.milestones;
        return [
            '=== Perfect Grazer 前 10 分鐘試玩遙測摘要 (v2) ===',
            `總出擊場次: ${d.totalRuns} 場 | 實際戰鬥時間: ${d.activeCombatSec.toFixed(1)}s | 含選單總遊玩: ${d.activeSessionSec.toFixed(1)}s`,
            `第一場後主動重試: ${d.retriedAfterRun1 ? '是' : '否'}`,
            `首次擦彈後存活: ${d.survivalAfterFirstGrazeSec !== null ? `${d.survivalAfterFirstGrazeSec.toFixed(1)}s` : '未達成'}`,
            `1. 首次成功擦彈: ${fmt(m.firstGraze, '≤15s')}`,
            `2. 首次死亡時間: ${fmt(m.firstDeath)}`,
            `3. 首次獲得資源: ${fmt(m.firstResource, '≤60s')}`,
            `4. 首次永久升級: ${fmt(m.firstUpgrade, '≤90s')}`,
            `5. 首次解鎖熱能: ${fmt(m.firstHeatUnlock, '≤180s')}`,
            `6. 首次擊破第1關: ${fmt(m.firstStage1Clear, '≤300s')}`,
            `7. 首次解鎖主動技能: ${fmt(m.firstActiveSkill, '≤420s')}`,
        ].join('\n');
    },
};
