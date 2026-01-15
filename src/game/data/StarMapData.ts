export type NodeType = 'start' | 'stat_speed' | 'stat_heat_decay' | 'stat_graze_range' | 'passive_mechanic' | 'stat_graze_score' | 'stat_score_rate' | 'stat_graze_heat' | 'stat_heat_maintain' | 'stat_size_reduction' | 'stat_heat_capacity' | 'stat_heat_multiplier' | 'plasma_transfer';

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
    prerequisites?: { nodeId: string; reqLevel: number }[]; // Requirements to SEE/UNLOCK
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

// Data Definition End
