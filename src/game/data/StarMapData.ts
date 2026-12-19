export type NodeType =
    | 'start'
    | 'stat_speed'
    | 'stat_heat_decay'
    | 'stat_graze_range'
    | 'passive_mechanic'
    | 'stat_graze_score'
    | 'stat_score_rate'
    | 'stat_graze_heat'
    | 'stat_heat_maintain'
    | 'stat_size_reduction'
    | 'stat_heat_capacity'
    | 'stat_heat_multiplier'
    | 'stat_overload_multiplier'
    | 'stat_heat_dampener'
    | 'plasma_transfer'
    | 'stat_plasma_radius'
    | 'stat_plasma_duration'
    | 'stat_plasma_cost'
    | 'stat_plasma_cooldown'
    | 'stat_flash_duration'
    | 'stat_flash_cost'
    | 'stat_flash_window'
    | 'stat_flash_discount'
    | 'stat_flash_score'
    | 'stat_flash_safety'
    | 'stat_flash_meteor_multi'
    | 'stat_meteor_shower'
    | 'stat_time_thunder_chance'
    | 'stat_time_thunder_multi'
    | 'stat_freeze_slow'
    | 'stat_freeze_duration'
    | 'stat_freeze_heat'
    | 'stat_freeze_cooldown'
    | 'stat_extraction_efficiency'
    | 'stat_extraction_efficiency_yellow'
    | 'stat_extraction_efficiency_red'
    | 'stat_plasma_duplicate'
    | 'stat_plasma_score'
    | 'stat_plasma_gem'
    | 'stat_ice_fire_heat'
    | 'stat_ice_fire_score'
    | 'stat_energy_recovery'
    | 'thunderstorm_unlock'
    | 'stat_thunder_chance'
    | 'stat_thunder_count'
    | 'stage_20_unlock'
    | 'infinite_dmg'
    | 'infinite_heat'
    | 'infinite_score'
    | 'special';

export interface StarNode {
    id: string;
    type: NodeType;
    x: number;
    y: number;
    label: string;
    description: string;
    cost: number;
    currencyType?: 'score' | 'blue' | 'yellow' | 'red'; // Default to 'score'
    unlocked: boolean;
    level: number;       // Current Level
    maxLevel: number;    // Max Possible Level
    scalingCost?: boolean; // If true, cost = baseCost * (level + 1)
    levelCosts?: number[]; // Optional per-level cost: levelCosts[0] = Cost 0->1, levelCosts[1] = Cost 1->2
}

export interface StarEdge {
    from: string;
    to: string;
}

import config from './star-map-config.json';
import type { ScoreData } from '../managers/GameSaveStore';

export const starMapNodes: StarNode[] = config.nodes as unknown as StarNode[];
export const starMapEdges: StarEdge[] = config.edges;

export function getStarNodeCost(node: StarNode): number {
    const levelIndex = node.level || 0;
    if (node.levelCosts && node.levelCosts[levelIndex] !== undefined) {
        return node.levelCosts[levelIndex];
    }
    if (node.scalingCost && (node.maxLevel || 1) >= 999) {
        return Math.round(node.cost * Math.pow(1.18, levelIndex));
    }
    if (node.scalingCost) {
        return node.cost * (levelIndex + 1);
    }
    return node.cost;
}

/**
 * Returns true if Stage 19 (or Stage 20 on an existing save) has been cleared in Normal campaign scores.
 * Uses the authoritative `ScoreData.isCleared` field from GameSaveStore.
 */
export function isStage19Cleared(
    scores: Record<string, Pick<ScoreData, 'isCleared'>> | undefined
): boolean {
    if (!scores) return false;
    for (const [trackId, rec] of Object.entries(scores)) {
        if (!rec?.isCleared) continue;
        const m = trackId.match(/^(\d{1,2})\b|^(\d{1,2})[_.\-\s]/);
        const stageNum = m ? parseInt(m[1] || m[2], 10) : 0;
        if (stageNum === 19 || stageNum === 20) return true;
    }
    return false;
}

export function countAffordableStarNodes(
    savedNodes: StarNode[] | undefined,
    resources: { blue?: number; yellow?: number; red?: number } | undefined,
    score: number = 0,
    stage19Cleared: boolean = true
): number {
    const nodes = savedNodes && savedNodes.length > 0 ? savedNodes : starMapNodes;
    const nodeById = new Map<string, StarNode>();
    for (const n of nodes) nodeById.set(n.id, n);

    const parentMap = new Map<string, string[]>();
    for (const edge of starMapEdges) {
        const list = parentMap.get(edge.to);
        if (list) list.push(edge.from);
        else parentMap.set(edge.to, [edge.from]);
    }

    let count = 0;
    for (const node of nodes) {
        const maxLv = node.maxLevel || 1;
        if ((node.level || 0) >= maxLv) continue;
        if (node.id === 'unlock_stage_20' && !stage19Cleared) continue;

        // Check visibility / prerequisite satisfaction (matches StarMap.isNodeVisible)
        if (!node.unlocked && node.type !== 'start') {
            const parents = parentMap.get(node.id);
            if (parents && parents.length > 0) {
                const allParentsUnlocked = parents.every((pid) => Boolean(nodeById.get(pid)?.unlocked));
                if (!allParentsUnlocked) continue;
            }
        }

        const cost = getStarNodeCost(node);
        const avail = node.currencyType === 'blue'
            ? (resources?.blue || 0)
            : node.currencyType === 'yellow'
                ? (resources?.yellow || 0)
                : node.currencyType === 'red'
                    ? (resources?.red || 0)
                    : score;

        if (avail >= cost) count++;
    }
    return count;
}

const KEY_MILESTONE_IDS = new Set<string>([
    'score_rate_1',
    'heat_unlock',
    'flash_unlock',
    'unlock_gear',
    'burst_unlock',
    'flash_meteor',
    'time_thunder',
    'freeze_unlock',
    'data_extractor_yellow',
    'plasma_unlock_transfer',
    'unlock_ice_fire',
    'unlock_beat_flash',
    'data_extractor_red',
    'synchro_converter',
    'thunderstorm_unlock',
    'overload_unlock',
    'overload_buster',
    'unlock_stage_20',
]);

export interface NextStarMapGoal {
    node: StarNode;
    cost: number;
    current: number;
    remaining: number;
    pct: number;
    currencyType: 'blue' | 'yellow' | 'red';
}

/**
 * Finds the most motivating next StarMap unlock target for the Settlement progress bar:
 * prefers the nearest reachable un-unlocked major milestone (e.g. Survivor -> HEAT -> FLASH -> PLASMA),
 * falling back to the cheapest visible locked/upgradeable node.
 */
export function findNextStarMapGoal(
    savedNodes: StarNode[] | undefined,
    resources: { blue?: number; yellow?: number; red?: number } | undefined,
    stage19Cleared: boolean = true
): NextStarMapGoal | null {
    const nodes = savedNodes && savedNodes.length > 0 ? savedNodes : starMapNodes;
    const nodeById = new Map<string, StarNode>();
    for (const n of nodes) nodeById.set(n.id, n);

    const parentMap = new Map<string, string[]>();
    for (const edge of starMapEdges) {
        const list = parentMap.get(edge.to);
        if (list) list.push(edge.from);
        else parentMap.set(edge.to, [edge.from]);
    }

    const isReachable = (node: StarNode): boolean => {
        if (node.unlocked || node.type === 'start') return true;
        const parents = parentMap.get(node.id);
        if (!parents || parents.length === 0) return true;
        return parents.every(pid => Boolean(nodeById.get(pid)?.unlocked));
    };

    const getAvail = (cur: string | undefined): { amt: number; type: 'blue' | 'yellow' | 'red' } => {
        if (cur === 'yellow') return { amt: resources?.yellow || 0, type: 'yellow' };
        if (cur === 'red') return { amt: resources?.red || 0, type: 'red' };
        return { amt: resources?.blue || 0, type: 'blue' };
    };

    const candidates: Array<{ node: StarNode; cost: number; current: number; currencyType: 'blue' | 'yellow' | 'red'; isMilestone: boolean; directReachable: boolean }> = [];

    for (const node of nodes) {
        if (node.maxLevel >= 999) continue;
        if (node.unlocked && (node.level || 0) >= (node.maxLevel || 1)) continue;
        if (node.id === 'unlock_stage_20' && !stage19Cleared) continue;
        const cur = getAvail(node.currencyType);
        const cost = getStarNodeCost(node);
        if (cost <= 0) continue;

        const directReachable = isReachable(node);
        const isMilestone = KEY_MILESTONE_IDS.has(node.id) && !node.unlocked;

        // Include directly reachable nodes, plus milestones whose parent is directly reachable (1 step ahead)
        let oneStepMilestone = false;
        if (isMilestone && !directReachable) {
            const parents = parentMap.get(node.id) || [];
            oneStepMilestone = parents.length > 0 && parents.every(pid => {
                const p = nodeById.get(pid);
                return p ? isReachable(p) : false;
            });
        }

        if (directReachable || oneStepMilestone) {
            candidates.push({
                node,
                cost,
                current: cur.amt,
                currencyType: cur.type,
                isMilestone,
                directReachable,
            });
        }
    }

    if (candidates.length === 0) return null;

    // 1. Prefer directly reachable un-unlocked milestone (especially one we are working toward or just reached!)
    const directMilestones = candidates.filter(c => c.isMilestone && c.directReachable);
    const pool = directMilestones.length > 0
        ? directMilestones
        : candidates.filter(c => c.isMilestone).length > 0
            ? candidates.filter(c => c.isMilestone)
            : candidates;

    // Pick lowest-cost target in current currency progression (blue -> yellow -> red)
    const tierOrder = { blue: 0, yellow: 1, red: 2 };
    pool.sort((a, b) => {
        if (tierOrder[a.currencyType] !== tierOrder[b.currencyType]) {
            return tierOrder[a.currencyType] - tierOrder[b.currencyType];
        }
        return a.cost - b.cost;
    });

    const pick = pool[0];
    const remaining = Math.max(0, pick.cost - pick.current);
    const pct = Math.min(100, Math.round((pick.current / Math.max(1, pick.cost)) * 100));
    return {
        node: pick.node,
        cost: pick.cost,
        current: pick.current,
        remaining,
        pct,
        currencyType: pick.currencyType,
    };
}

// Data Definition End
