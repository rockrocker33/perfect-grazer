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

export function countAffordableStarNodes(
    savedNodes: StarNode[] | undefined,
    resources: { blue?: number; yellow?: number; red?: number } | undefined,
    score: number = 0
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

// Data Definition End
