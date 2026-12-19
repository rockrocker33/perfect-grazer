import { describe, it, expect } from 'vitest';
import manifest from '../../public/music_manifest.json';
import {
    BUILT_IN_LEVELS_BY_STAGE,
    STAGE_DURATION_SEC,
    TOKKUN99_CLEAR_SCORES,
    TOKKUN999_UNFAIR_PATTERNS,
    getBuiltInLevelConfig,
    getStageDurationSec,
    getTokkun99LevelConfig,
} from '../game/data/BuiltInLevels';
import { isChallengeModeUnlocked, isTokkun99Unlocked } from '../game/managers/GameSaveStore';
import {
    ALL_GEOMETRIC_PATTERNS,
    estimateChoreographyBullets,
} from '../game/patterns/GeometricChoreographyTypes';
import { starMapNodes, starMapEdges, countAffordableStarNodes, findNextStarMapGoal, isStage19Cleared } from '../game/data/StarMapData';
import { formatCompactNumber } from '../game/utils/formatNumber';
import HeatManager from '../game/managers/HeatManager';
import { ACHIEVEMENTS } from '../game/managers/AchievementManager';
import { zh } from '../game/data/locales/zh';
import { en } from '../game/data/locales/en';
import { ja } from '../game/data/locales/ja';

describe('20-Stage Built-In Level Progression & Manifest Integrity', () => {
    it('defines all 20 campaign stages with strictly increasing clearScore', () => {
        let prevScore = 0;
        for (let stage = 1; stage <= 20; stage++) {
            const cfg = BUILT_IN_LEVELS_BY_STAGE[stage];
            expect(cfg, `Missing stage ${stage}`).toBeDefined();
            expect(cfg.clearScore).toBeGreaterThan(prevScore);
            expect(cfg.bpm).toBeGreaterThanOrEqual(100);
            expect(cfg.difficultyStages.length).toBeGreaterThanOrEqual(3);
            expect(cfg.choreographyEvents && cfg.choreographyEvents.length).toBeGreaterThanOrEqual(2);
            prevScore = cfg.clearScore!;
        }
    });

    it('marks only Stage 20 as isEndless with 48 choreography movements', () => {
        for (let stage = 1; stage <= 19; stage++) {
            expect(BUILT_IN_LEVELS_BY_STAGE[stage].isEndless).toBeFalsy();
        }
        const s20 = BUILT_IN_LEVELS_BY_STAGE[20];
        expect(s20.isEndless).toBe(true);
        expect(s20.clearScore).toBe(300000000000);
        expect(s20.choreographyEvents?.length).toBe(48);
    });

    it('features all 14 geometric curtains with distinct per-stage identities and scaling bullet counts', () => {
        const usedAcrossCampaign = new Set<string>();
        const totalBulletsByStage: Record<number, number> = {};

        for (let stage = 1; stage <= 20; stage++) {
            const events = BUILT_IN_LEVELS_BY_STAGE[stage].choreographyEvents ?? [];
            expect(events.length, `Stage ${stage} should have >= 3 choreography events`).toBeGreaterThanOrEqual(3);

            const stagePatterns = new Set<string>();
            let prevTime = -1;
            let stageTotal = 0;

            for (const ev of events) {
                expect(ev.time, `Stage ${stage} timestamps must be strictly increasing`).toBeGreaterThan(prevTime);
                prevTime = ev.time;
                stagePatterns.add(ev.pattern);
                usedAcrossCampaign.add(ev.pattern);

                const est = estimateChoreographyBullets(ev);
                expect(est, `Stage ${stage} ${ev.pattern} must spawn bullets`).toBeGreaterThan(0);
                expect(est, `Stage ${stage} ${ev.pattern} stays safely within pool budget`).toBeLessThanOrEqual(360);
                stageTotal += est;
            }

            expect(stagePatterns.size, `Stage ${stage} should showcase >= 2 distinct geometric patterns`).toBeGreaterThanOrEqual(2);
            totalBulletsByStage[stage] = stageTotal;
        }

        // Every single one of the 14 geometric patterns must appear in the campaign
        for (const pattern of ALL_GEOMETRIC_PATTERNS) {
            expect(usedAcrossCampaign.has(pattern), `Pattern ${pattern} never used`).toBe(true);
        }

        // Average geometric bullet volume scales smoothly across Act I -> Act II -> Act III -> Stage 19 Finale
        const avg = (stages: number[]) =>
            stages.reduce((sum, s) => sum + totalBulletsByStage[s], 0) / stages.length;

        const act1Avg = avg([1, 2, 3, 4, 5, 6]);
        const act2Avg = avg([7, 8, 9, 10, 11, 12, 13]);
        const act3Avg = avg([14, 15, 16, 17, 18, 19]);

        expect(totalBulletsByStage[1]).toBeLessThan(act1Avg);
        expect(act1Avg).toBeLessThan(act2Avg);
        expect(act2Avg).toBeLessThan(act3Avg);
        expect(act3Avg).toBeLessThan(totalBulletsByStage[19]);
        expect(totalBulletsByStage[19]).toBeLessThan(totalBulletsByStage[20]);
    });

    it('resolves built-in level configs regardless of spacing in trackId', () => {
        expect(getBuiltInLevelConfig('01_ Neon Space_mp3')?.clearScore).toBe(10000);
        expect(getBuiltInLevelConfig('01_Neon Space_mp3')?.clearScore).toBe(10000);
        expect(getBuiltInLevelConfig('14_ Beat Them_mp3')?.clearScore).toBe(1300000000);
        expect(getBuiltInLevelConfig('20_ The End of the world_mp3')?.isEndless).toBe(true);
        expect(getBuiltInLevelConfig('custom_user_song_mp3')).toBeNull();
    });

    it('progressively introduces all 20 bullet patterns across Stages 1-19', () => {
        const seen = new Set<string>();
        const countsByStage: number[] = [];
        for (let stage = 1; stage <= 19; stage++) {
            const sched = BUILT_IN_LEVELS_BY_STAGE[stage].patternSchedule;
            Object.keys(sched).forEach(k => seen.add(k));
            countsByStage.push(seen.size);
        }
        // Stage 1 starts with just 2 simple patterns (RAIN + BASIC)
        expect(countsByStage[0]).toBe(2);
        // By Stage 19 all 20 patterns have been introduced
        expect(seen.size).toBe(20);
        // Monotonically non-decreasing pattern pool
        for (let i = 1; i < countsByStage.length; i++) {
            expect(countsByStage[i]).toBeGreaterThanOrEqual(countsByStage[i - 1]);
        }
    });

    it('music_manifest.json contains exactly 20 active campaign tracks (excluding Fanfare)', () => {
        expect(manifest.length).toBe(20);
        expect(manifest.some((t) => /fanfare/i.test(t.file))).toBe(false);

        manifest.forEach((t, idx) => {
            expect(t.stageNumber).toBe(idx + 1);
            expect(t.bpm).toBeGreaterThanOrEqual(100);
        });
    });
});

describe('128-Node StarMap Economy & Graph Integrity', () => {
    it('contains 128 unique nodes with zero coordinate overlaps and starter unlocks only on data_extractor & Grazer', () => {
        expect(starMapNodes.length).toBe(128);

        const starterUnlockedIds = new Set(['data_extractor', 'Grazer']);
        const ids = new Set<string>();
        const coords = new Set<string>();
        for (const n of starMapNodes) {
            expect(ids.has(n.id), `Duplicate node id: ${n.id}`).toBe(false);
            ids.add(n.id);

            const key = `${n.x},${n.y}`;
            expect(coords.has(key), `Overlapping coord (${key}) for ${n.id}`).toBe(false);
            coords.add(key);

            if (starterUnlockedIds.has(n.id)) {
                expect(n.unlocked, `Starter node ${n.id} should begin unlocked`).toBe(true);
                expect(n.level, `Starter node ${n.id} should begin at level 1`).toBe(1);
            } else {
                expect(n.unlocked, `Non-starter node ${n.id} should begin locked`).toBe(false);
                expect(n.level, `Non-starter node ${n.id} should begin at level 0`).toBe(0);
            }
            expect(['blue', 'yellow', 'red']).toContain(n.currencyType);

            if (n.maxLevel > 1 && n.maxLevel < 999) {
                expect(n.levelCosts?.length, `Missing levelCosts for ${n.id}`).toBe(n.maxLevel);
            }
        }
    });

    it('keeps yellow resource pricing smooth with zero severe late-branch inversions and guides next goal cleanly', () => {
        const parents = new Map<string, string[]>();
        for (const e of starMapEdges) {
            const list = parents.get(e.to);
            if (list) list.push(e.from);
            else parents.set(e.to, [e.from]);
        }
        const depth = new Map<string, number>();
        const getDepth = (id: string): number => {
            if (depth.has(id)) return depth.get(id)!;
            const ps = parents.get(id) || [];
            const d = ps.length ? 1 + Math.max(...ps.map(getDepth)) : 0;
            depth.set(id, d);
            return d;
        };
        starMapNodes.forEach(n => getDepth(n.id));

        const yellowFinite = starMapNodes
            .filter(n => n.currencyType === 'yellow' && n.maxLevel < 999 && n.id !== 'data_extractor_red')
            .sort((a, b) => getDepth(a.id) - getDepth(b.id) || a.cost - b.cost);

        expect(yellowFinite[0].cost).toBeLessThanOrEqual(200);
        let maxSeen = 0;
        for (const n of yellowFinite) {
            expect(n.cost, `Yellow node ${n.id} cost (${n.cost}) inverted sharply below prior max (${maxSeen})`).toBeGreaterThanOrEqual(maxSeen * 0.65);
            maxSeen = Math.max(maxSeen, n.cost);
        }

        // Fresh save targets score_rate_1 (cost 10); after unlocking score_rate_1, targets heat_unlock (cost 50)
        const goal1 = findNextStarMapGoal(starMapNodes, { blue: 10, yellow: 0, red: 0 });
        expect(goal1?.node.id).toBe('score_rate_1');
        expect(goal1?.cost).toBe(10);
        expect(goal1?.remaining).toBe(0);

        const afterFirst = starMapNodes.map(n => n.id === 'score_rate_1' ? { ...n, unlocked: true, level: 1 } : n);
        const goal2 = findNextStarMapGoal(afterFirst, { blue: 29, yellow: 0, red: 0 });
        expect(goal2?.node.id).toBe('heat_unlock');
        expect(goal2?.cost).toBe(50);
        expect(goal2?.remaining).toBe(21);
        expect(goal2?.pct).toBe(58);
    });

    it('every single node is reachable from data_extractor with zero deadlocks', () => {
        const adj = new Map<string, string[]>();
        const inDeg = new Map<string, number>();
        starMapNodes.forEach(n => { adj.set(n.id, []); inDeg.set(n.id, 0); });

        for (const e of starMapEdges) {
            expect(adj.has(e.from), `Invalid edge.from: ${e.from}`).toBe(true);
            expect(adj.has(e.to), `Invalid edge.to: ${e.to}`).toBe(true);
            adj.get(e.from)!.push(e.to);
            inDeg.set(e.to, (inDeg.get(e.to) || 0) + 1);
        }

        const roots = [...inDeg.entries()].filter(([, d]) => d === 0).map(([id]) => id);
        expect(roots).toEqual(['data_extractor']);

        const unlocked = new Set<string>(['data_extractor']);
        let progress = true;
        while (progress) {
            progress = false;
            for (const n of starMapNodes) {
                if (unlocked.has(n.id)) continue;
                const parents = starMapEdges.filter(e => e.to === n.id).map(e => e.from);
                if (parents.length > 0 && parents.every(p => unlocked.has(p))) {
                    unlocked.add(n.id);
                    progress = true;
                }
            }
        }
        expect(unlocked.size).toBe(starMapNodes.length);
    });

    it('has zero edges passing through unrelated nodes', () => {
        const byId = new Map(starMapNodes.map(n => [n.id, n]));
        for (const e of starMapEdges) {
            const a = byId.get(e.from)!;
            const b = byId.get(e.to)!;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const l2 = dx * dx + dy * dy;
            for (const n of starMapNodes) {
                if (n.id === e.from || n.id === e.to) continue;
                const t = ((n.x - a.x) * dx + (n.y - a.y) * dy) / l2;
                if (t <= 0.01 || t >= 0.99) continue;
                const dist = Math.hypot(n.x - (a.x + t * dx), n.y - (a.y + t * dy));
                expect(dist, `Edge ${e.from}->${e.to} passes through ${n.id}`).toBeGreaterThanOrEqual(45);
            }
        }
    });

    it('enforces all currency and mechanic prerequisites strictly downstream of their unlocks', () => {
        const parentsOf = new Map<string, string[]>();
        for (const n of starMapNodes) parentsOf.set(n.id, []);
        for (const e of starMapEdges) parentsOf.get(e.to)!.push(e.from);

        const getAncestors = (id: string, vis = new Set<string>()): Set<string> => {
            for (const p of parentsOf.get(id) || []) {
                if (!vis.has(p)) {
                    vis.add(p);
                    getAncestors(p, vis);
                }
            }
            return vis;
        };

        for (const n of starMapNodes) {
            const anc = getAncestors(n.id);
            if (n.currencyType === 'yellow') {
                expect(anc.has('data_extractor_yellow'), `${n.id} needs data_extractor_yellow`).toBe(true);
            }
            if (n.currencyType === 'red') {
                expect(anc.has('data_extractor_red'), `${n.id} needs data_extractor_red`).toBe(true);
            }
        }

        const mechRules: Array<[string, (id: string) => boolean]> = [
            ['heat_unlock', id => (id.startsWith('heat_') && id !== 'heat_unlock') || id.startsWith('graze_heat_')],
            ['flash_unlock', id => (id.startsWith('flash_') && id !== 'flash_unlock') || id === 'unlock_beat_flash' || id.startsWith('meteor_shower_')],
            ['burst_unlock', id => id.startsWith('plasma_') && id !== 'burst_unlock'],
            ['freeze_unlock', id => (id.startsWith('freeze_') && id !== 'freeze_unlock') || id === 'unlock_ice_fire'],
            ['unlock_gear', id => id.startsWith('unlock_gear_') && id !== 'unlock_gear'],
            ['overload_unlock', id => (id.startsWith('overload_') && id !== 'overload_unlock') || id === 'energy_recovery'],
            ['unlock_ice_fire', id => id.startsWith('ice_fire_')],
            ['time_thunder', id => id.startsWith('time_thunder_')],
            ['thunderstorm_unlock', id => id.startsWith('thunder_')],
            ['flash_meteor', id => id.startsWith('flash_meteor_') || id.startsWith('meteor_shower_')],
            ['unlock_beat_flash', id => id.startsWith('flash_window') || id.startsWith('flash_discount') || id.startsWith('flash_score') || id === 'flash_safety'],
        ];

        for (const [req, pred] of mechRules) {
            for (const n of starMapNodes) {
                if (!pred(n.id)) continue;
                expect(getAncestors(n.id).has(req), `${n.id} must be downstream of ${req}`).toBe(true);
            }
        }
    });

    it('gates unlock_stage_20 behind energy_recovery (after overload_buster) and separates overload_multiplier type', () => {
        const parentsOf20 = starMapEdges.filter(e => e.to === 'unlock_stage_20').map(e => e.from).sort();
        expect(parentsOf20).toEqual(['energy_recovery']);

        const childrenOf20 = starMapEdges.filter(e => e.from === 'unlock_stage_20').map(e => e.to).sort();
        expect(childrenOf20).toEqual(['infinite_dmg_blue', 'infinite_heat_yellow', 'infinite_overload_red']);

        const om1 = starMapNodes.find(n => n.id === 'overload_multiplier_1');
        const om2 = starMapNodes.find(n => n.id === 'overload_multiplier_2');
        expect(om1?.type).toBe('stat_overload_multiplier');
        expect(om2?.type).toBe('stat_overload_multiplier');
    });

    it('lays out all 127 edges strictly outward left-to-right with zero edge crossings', () => {
        const byId = new Map(starMapNodes.map(n => [n.id, n]));
        expect(starMapEdges.length).toBe(127);

        for (const e of starMapEdges) {
            const a = byId.get(e.from)!;
            const b = byId.get(e.to)!;
            expect(b.x, `Edge ${e.from}->${e.to} backtracks in X`).toBeGreaterThan(a.x);
        }

        const cross = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) =>
            (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

        for (let i = 0; i < starMapEdges.length; i++) {
            const e1 = starMapEdges[i];
            const a = byId.get(e1.from)!;
            const b = byId.get(e1.to)!;
            for (let j = i + 1; j < starMapEdges.length; j++) {
                const e2 = starMapEdges[j];
                if (e1.from === e2.from || e1.from === e2.to || e1.to === e2.from || e1.to === e2.to) continue;
                const c = byId.get(e2.from)!;
                const d = byId.get(e2.to)!;
                const d1 = cross(a.x, a.y, b.x, b.y, c.x, c.y);
                const d2 = cross(a.x, a.y, b.x, b.y, d.x, d.y);
                const d3 = cross(c.x, c.y, d.x, d.y, a.x, a.y);
                const d4 = cross(c.x, c.y, d.x, d.y, b.x, b.y);
                const intersects = ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
                expect(intersects, `Edges ${e1.from}->${e1.to} and ${e2.from}->${e2.to} cross`).toBe(false);
            }
        }
    });
});

describe('20 Achievements & Secret File Localization Integrity', () => {
    it('defines exactly 20 unique achievements localized across zh, en, and ja', () => {
        expect(ACHIEVEMENTS.length).toBe(20);
        const ids = new Set(ACHIEVEMENTS.map(a => a.id));
        expect(ids.size).toBe(20);

        for (const ach of ACHIEVEMENTS) {
            expect(zh.achievementData[ach.id]?.title, `Missing zh title for ${ach.id}`).toBeTruthy();
            expect(zh.achievementData[ach.id]?.description, `Missing zh desc for ${ach.id}`).toBeTruthy();
            expect(en.achievementData[ach.id]?.title, `Missing en title for ${ach.id}`).toBeTruthy();
            expect(en.achievementData[ach.id]?.description, `Missing en desc for ${ach.id}`).toBeTruthy();
            expect(ja.achievementData[ach.id]?.title, `Missing ja title for ${ach.id}`).toBeTruthy();
            expect(ja.achievementData[ach.id]?.description, `Missing ja desc for ${ach.id}`).toBeTruthy();
        }

        const stage20Ach = ACHIEVEMENTS.find(a => a.id === 'ACH_STAGE_20_CLEAR');
        expect(stage20Ach?.hidden).toBe(true);
    });

    it('renames unlock_stage_20 to Secret File across all locales', () => {
        expect(zh.starmapNodes['unlock_stage_20']?.title).toContain('秘密檔案');
        expect(en.starmapNodes['unlock_stage_20']?.title).toContain('SECRET FILE');
        expect(ja.starmapNodes['unlock_stage_20']?.title).toContain('極秘ファイル');
    });
});

describe('Post-Clear Challenge Mode & Tokkun 999 Integrity', () => {
    it('provides exact real song durations for all 20 stages', () => {
        for (let stage = 1; stage <= 20; stage++) {
            expect(STAGE_DURATION_SEC[stage], `Missing duration for Stage ${stage}`).toBeGreaterThanOrEqual(40);
        }
        expect(getStageDurationSec('01_ Neon Space_mp3')).toBeCloseTo(50.6, 1);
        expect(getStageDurationSec('20_ The End of the world_mp3')).toBeCloseTo(480.0, 1);
    });

    it('unlocks Challenge Mode after Stage 19 clear and Tokkun 999 after Stage 20 clear', () => {
        expect(isChallengeModeUnlocked({})).toBe(false);
        expect(isTokkun99Unlocked({})).toBe(false);

        const cleared19 = {
            '19_ Eternal Void_mp3': { score: 99999999999, time: 60000, isCleared: true },
        };
        expect(isChallengeModeUnlocked(cleared19)).toBe(true);
        expect(isTokkun99Unlocked(cleared19)).toBe(false);

        const cleared20 = {
            ...cleared19,
            '20_ The End of the world_mp3': { score: 350000000000, time: 180000, isCleared: true },
        };
        expect(isChallengeModeUnlocked(cleared20)).toBe(true);
        expect(isTokkun99Unlocked(cleared20)).toBe(true);
    });

    it('generates song-themed, 100% pure-dodgeable & achievable Tokkun 999 configs for all 20 stages', () => {
        let prevClear = 0;
        for (const track of manifest) {
            const cfg = getTokkun99LevelConfig(track.id);
            const base = getBuiltInLevelConfig(track.id)!;
            expect(cfg, `Missing Tokkun 999 config for ${track.id}`).not.toBeNull();
            expect(cfg!.clearScore).toBe(TOKKUN99_CLEAR_SCORES[track.stageNumber]);
            expect(cfg!.clearScore!).toBeGreaterThan(prevClear);
            expect(cfg!.isEndless).toBe(false);
            expect(cfg!.allowedResources).toEqual([]);

            // Zero unfair / i-frame-requiring patterns allowed in Tokkun 999
            const activePatterns = Object.keys(cfg!.patternSchedule);
            expect(activePatterns.length, `Stage ${track.stageNumber} needs >= 2 fair patterns`).toBeGreaterThanOrEqual(2);
            for (const pid of activePatterns) {
                expect(TOKKUN999_UNFAIR_PATTERNS.has(pid), `Stage ${track.stageNumber} contains unfair pattern ${pid}`).toBe(false);
            }

            // Signature geometric choreography preserved for song identity, with fair pure-dodge speed & gaps
            const choreo = cfg!.choreographyEvents || [];
            expect(choreo.length).toBe((base.choreographyEvents || []).length);
            for (const ev of choreo) {
                if (ev.params) {
                    expect(ev.params.withLasers).toBe(false);
                    expect(ev.params.speed ?? 0, `Stage ${track.stageNumber} choreo speed too fast`).toBeLessThanOrEqual(200);
                    expect(ev.params.layers ?? 1).toBeLessThanOrEqual(2);
                }
            }

            // Fair rateCap & pure-dodge achievable clear time (< 135s even for conservative pure dodger)
            const maxCap = Math.max(...cfg!.difficultyStages.map(d => d.rateCap));
            expect(maxCap, `Stage ${track.stageNumber} Tokkun 999 rateCap too high`).toBeLessThanOrEqual(56);
            const safeGrazePerSec = Math.min(4.2, 0.55 + (maxCap * 0.78) * 0.055);
            const conservativeSps = (100 + safeGrazePerSec * 200 + 25) * 1.18;
            const estConservativeSec = cfg!.clearScore! / conservativeSps;
            expect(estConservativeSec, `Stage ${track.stageNumber} clearScore unreachable for pure-dodge`).toBeLessThanOrEqual(135);

            prevClear = cfg!.clearScore!;
        }
    });

    it('gates unlock_stage_20 behind clearing Stage 19 (ScoreData.isCleared) and compacts large resource numbers cleanly', () => {
        expect(isStage19Cleared({})).toBe(false);
        expect(isStage19Cleared({ '18_ Track_mp3': { isCleared: true } })).toBe(false);
        expect(isStage19Cleared({ '19_ Final_mp3': { isCleared: false } })).toBe(false);
        expect(isStage19Cleared({ '19_ Final_mp3': { isCleared: true } })).toBe(true);
        // Existing saves that already cleared Stage 20 remain unlocked without re-clearing Stage 19
        expect(isStage19Cleared({ '20_ Secret_mp3': { isCleared: true } })).toBe(true);

        // Unlock all finite nodes EXCEPT unlock_stage_20 and infinite nodes
        const preStage20Nodes = starMapNodes.map(n =>
            n.id === 'unlock_stage_20' || n.maxLevel >= 999
                ? { ...n, unlocked: false, level: 0 }
                : { ...n, unlocked: true, level: n.maxLevel || 1 }
        );
        const richResources = { blue: 999_999_999, yellow: 999_999_999, red: 500_000 };
        expect(countAffordableStarNodes(preStage20Nodes, richResources, 0, false)).toBe(0);
        expect(countAffordableStarNodes(preStage20Nodes, richResources, 0, true)).toBe(1);

        // Compact resource number formatting
        expect(formatCompactNumber(999_999)).toBe('999,999');
        expect(formatCompactNumber(1_250_000)).toBe('1.25M');
        expect(formatCompactNumber(142_600_000)).toBe('142.6M');
        expect(formatCompactNumber(57_011_363_500)).toBe('57.01B');
        expect(formatCompactNumber(1_450_000_000_000)).toBe('1.45T');
    });

    it('uses largest-remainder rounding in HeatManager.getSplitScores so sum(splitScores) === getScore() with zero drift', () => {
        const hm = new HeatManager();
        // Trigger a fractional mid-ramp gear multiplier (spooling from Gear 1 -> Gear 5)
        hm.setGear(1);
        hm.setGear(5);
        hm.update(0, 370); // Partial spool -> fractional multiplier

        const types = [
            'SURVIVAL',
            'TIME_THUNDER',
            'THUNDER_STORM',
            'GRAZE',
            'FREEZE_GRAZE',
            'FLASH_GRAZE',
            'PLASMA',
            'OVERLOAD_BUSTER',
        ] as const;

        for (let i = 0; i < 20; i++) {
            hm.update(i * 40, 41);
            for (const t of types) {
                hm.addScore(13 + i, t);
            }
            const split = hm.getSplitScores();
            const splitSum = Object.values(split).reduce((a, b) => a + b, 0);
            expect(splitSum).toBe(hm.getScore());
        }
    });
});
