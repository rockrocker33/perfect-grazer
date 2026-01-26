const fs = require('fs');
const path = 'src/game/data/star-map-config.json';

if (!fs.existsSync(path)) {
    console.error(`Error: ${path} not found`);
    process.exit(1);
}

const data = JSON.parse(fs.readFileSync(path, 'utf-8'));
const nodes = data.nodes;

// Check if already updated (if data_extractor exists)
if (nodes.find(n => n.id === 'data_extractor')) {
    console.log('data_extractor already exists. Skipping add/shift.');
} else {
    // 1. Shift Overlay (Y >= 0) down by 100
    // Only shift if we haven't already shifted? How to detect?
    // Based on the fact data_extractor is missing, we assume old state.
    nodes.forEach(node => {
        if (node.y >= 0) {
            node.y += 100;
        }
    });

    // 2. Add Data Extractor
    const newNode = {
        "id": "data_extractor",
        "type": "start",
        "x": 0,
        "y": 0,
        "label": "Data Extractor",
        "description": "Unlock Blue Data Collection",
        "cost": 0,
        "currencyType": "blue",
        "unlocked": false, // Buyable
        "level": 0,
        "maxLevel": 1
    };
    nodes.unshift(newNode);
}

// 3. Modify Grazer
const grazer = nodes.find(n => n.id === 'Grazer');
if (grazer) {
    // Check if updated logic
    if (grazer.type === 'start') {
        grazer.type = 'passive_mechanic';
        grazer.prerequisites = [{ nodeId: 'data_extractor', reqLevel: 1 }];
        grazer.unlocked = false;
        console.log('Modified Grazer');
    }
    // Also enforce prereqs if script runs again? 
    // Just force set properties to be safe
    grazer.type = 'passive_mechanic';
    grazer.prerequisites = [{ nodeId: 'data_extractor', reqLevel: 1 }];
    // Ensure unlocked is false if not already bought? 
    // If user save exists, it overrides this. This config is for new games/defaults.
    grazer.unlocked = false;
}

// 4. Modify Heat Unlock
const heat = nodes.find(n => n.id === 'heat_unlock');
if (heat) {
    heat.prerequisites = [{ nodeId: 'data_extractor', reqLevel: 1 }];
    heat.unlocked = false;
    console.log('Modified Heat Unlock');
}

fs.writeFileSync(path, JSON.stringify(data, null, 2));
console.log('Updated star-map-config.json');
