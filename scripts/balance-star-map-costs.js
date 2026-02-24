import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configPath = path.join(__dirname, '../src/game/data/star-map-config.json');

// --- COST BALANCING CONFIGURATION (INFLATION AWARE) ---
const TIER_COSTS = {
    // Blue Phase (Early Game) - Growth is Linear to Slight Exponential
    BLUE_TIER_1: 50,    // Basic upgrades (Level 1)
    BLUE_TIER_2: 250,   // Tier 2 (Level 2+) - Jumped from 150
    BLUE_TIER_3: 1000,  // Tier 3 (Advanced) - Significant jump to account for Multipliers coming online

    // Yellow Phase (Mid Game) - Score is likely x5 to x10 here
    YELLOW_UNLOCK: 2000, // 2000 Blue Data (Prev 500) - Needs decent run to unlock
    YELLOW_TIER_1: 10,   // Basic Yellow
    YELLOW_TIER_2: 30,   // Advanced Yellow

    // Red Phase (Late Game) - Score is x50 to x100 here
    RED_UNLOCK: 100,     // 100 Yellow Data (Prev 40)
    RED_TIER_1: 25,      // Basic Red
    RED_TIER_2: 75,      // Advanced Red
};

try {
    const rawData = fs.readFileSync(configPath, 'utf8');
    const config = JSON.parse(rawData);

    if (config.nodes && Array.isArray(config.nodes)) {
        config.nodes.forEach(node => {

            // 1. Identify Tier based on ID patterns or Types

            // --- BLUE CURRENCY NODES ---
            if (node.currencyType === 'blue' || !node.currencyType) {
                if (node.id === 'data_extractor_yellow') {
                    // GATEKEEPER TO YELLOW
                    node.cost = TIER_COSTS.YELLOW_UNLOCK;
                } else if (node.id.includes('_1') || node.id === 'Grazer' || node.id.includes('unlock')) {
                    // Tier 1 Blue - Basic
                    node.cost = TIER_COSTS.BLUE_TIER_1;

                    // Special Case: "Unlock" mechanics are cheaper than Tier 3 but more than Tier 1
                    if (node.id.includes('unlock') && node.id !== 'Grazer') {
                        node.cost = 300;
                    }

                } else if (node.id.includes('_2')) {
                    // Tier 2 Blue
                    node.cost = TIER_COSTS.BLUE_TIER_2;
                } else if (node.id.includes('_3') || node.id.includes('multiplier') || node.id.includes('plasma_score')) {
                    // Tier 3 Blue / High Value Stats
                    node.cost = TIER_COSTS.BLUE_TIER_3;
                } else {
                    // Default Fallback
                    node.cost = TIER_COSTS.BLUE_TIER_2;
                }
            }

            // --- YELLOW CURRENCY NODES ---
            else if (node.currencyType === 'yellow') {
                if (node.id === 'data_extractor_red') {
                    // GATEKEEPER TO RED
                    node.cost = TIER_COSTS.RED_UNLOCK;
                } else if (node.id.includes('_1')) {
                    node.cost = TIER_COSTS.YELLOW_TIER_1;
                } else {
                    node.cost = TIER_COSTS.YELLOW_TIER_2;
                }
            }

            // --- RED CURRENCY NODES ---
            else if (node.currencyType === 'red') {
                if (node.id.includes('_1')) {
                    node.cost = TIER_COSTS.RED_TIER_1;
                } else {
                    node.cost = TIER_COSTS.RED_TIER_2;
                }
            }

            // Special Overrides (Manual Tweaks)
            if (node.id === 'Grazer') node.cost = 0; // Free starter
            if (node.id === 'data_extractor') node.cost = 0;

            // Super High Level Scalers (e.g. Heat Multiplier 5)
            if (node.id === 'heat_multiplier_5') {
                node.cost = 5000; // Legendary Status
            }
            if (node.id === 'plasma_score_3') {
                node.cost = 2500;
            }

        });
    }

    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    console.log('Successfully updated Star Map costs with Inflation Logic.');
} catch (error) {
    console.error('Error updating star map costs:', error);
    process.exit(1);
}
