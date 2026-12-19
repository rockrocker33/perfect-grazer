/**
 * Lightweight 100% local (localStorage) First-10-Minutes Onboarding Telemetry Tracker.
 * Records key player milestones from first launch so playtesters can copy a single-click
 * diagnostic summary from the Settings screen without any external network calls.
 */

const STORAGE_KEY = 'perfect-grazer-onboarding-telemetry-v1';

export interface OnboardingTelemetryData {
    sessionStartedAtMs: number;
    totalPlaytimeSec: number;
    totalRuns: number;
    retriedAfterRun1: boolean;
    milestones: {
        firstGrazeSec: number | null;
        firstResourceSec: number | null;
        firstUpgradeSec: number | null;
        firstHeatUnlockSec: number | null;
        firstStage1ClearSec: number | null;
        firstActiveSkillSec: number | null;
    };
}

function createEmptyTelemetry(): OnboardingTelemetryData {
    return {
        sessionStartedAtMs: Date.now(),
        totalPlaytimeSec: 0,
        totalRuns: 0,
        retriedAfterRun1: false,
        milestones: {
            firstGrazeSec: null,
            firstResourceSec: null,
            firstUpgradeSec: null,
            firstHeatUnlockSec: null,
            firstStage1ClearSec: null,
            firstActiveSkillSec: null,
        },
    };
}

function safeLoad(): OnboardingTelemetryData {
    try {
        if (typeof localStorage === 'undefined') return createEmptyTelemetry();
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            const init = createEmptyTelemetry();
            localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
            return init;
        }
        const parsed = JSON.parse(raw) as Partial<OnboardingTelemetryData>;
        const base = createEmptyTelemetry();
        return {
            sessionStartedAtMs: typeof parsed.sessionStartedAtMs === 'number' ? parsed.sessionStartedAtMs : base.sessionStartedAtMs,
            totalPlaytimeSec: typeof parsed.totalPlaytimeSec === 'number' ? parsed.totalPlaytimeSec : 0,
            totalRuns: typeof parsed.totalRuns === 'number' ? parsed.totalRuns : 0,
            retriedAfterRun1: Boolean(parsed.retriedAfterRun1),
            milestones: {
                ...base.milestones,
                ...(parsed.milestones || {}),
            },
        };
    } catch {
        return createEmptyTelemetry();
    }
}

function safeSave(data: OnboardingTelemetryData): void {
    try {
        if (typeof localStorage === 'undefined') return;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
        // Ignore storage errors in restricted environments
    }
}

function elapsedSec(data: OnboardingTelemetryData): number {
    return Math.max(0, Math.round((Date.now() - data.sessionStartedAtMs) / 100) / 10);
}

export const onboardingTelemetry = {
    getSnapshot(): OnboardingTelemetryData {
        return safeLoad();
    },

    reset(): OnboardingTelemetryData {
        const fresh = createEmptyTelemetry();
        safeSave(fresh);
        return fresh;
    },

    recordRunCompleted(survivalMs: number): void {
        const data = safeLoad();
        data.totalRuns += 1;
        data.totalPlaytimeSec = Math.round((data.totalPlaytimeSec + Math.max(0, survivalMs) / 1000) * 10) / 10;
        safeSave(data);
    },

    recordRetryClicked(): void {
        const data = safeLoad();
        if (data.totalRuns >= 1 && !data.retriedAfterRun1) {
            data.retriedAfterRun1 = true;
            safeSave(data);
        }
    },

    recordMilestone(key: keyof OnboardingTelemetryData['milestones']): void {
        const data = safeLoad();
        if (data.milestones[key] !== null) return;
        data.milestones[key] = elapsedSec(data);
        safeSave(data);
    },

    formatReport(): string {
        const d = safeLoad();
        const fmt = (v: number | null, target: string) =>
            v === null ? `未達成 (目標 ${target})` : `${v.toFixed(1)}s (目標 ${target})`;
        const m = d.milestones;
        return [
            '=== Perfect Grazer 前 10 分鐘試玩遙測摘要 ===',
            `總出擊場次: ${d.totalRuns} 場 | 累計戰鬥時間: ${d.totalPlaytimeSec.toFixed(1)}s`,
            `第一場後主動重試: ${d.retriedAfterRun1 ? '是' : '否'}`,
            `1. 首次成功擦彈: ${fmt(m.firstGrazeSec, '≤15s')}`,
            `2. 首次獲得資源: ${fmt(m.firstResourceSec, '≤60s')}`,
            `3. 首次永久升級: ${fmt(m.firstUpgradeSec, '≤90s')}`,
            `4. 首次解鎖熱能: ${fmt(m.firstHeatUnlockSec, '≤180s')}`,
            `5. 首次擊破第1關: ${fmt(m.firstStage1ClearSec, '≤300s')}`,
            `6. 首次解鎖主動技能: ${fmt(m.firstActiveSkillSec, '≤420s')}`,
        ].join('\n');
    },
};
