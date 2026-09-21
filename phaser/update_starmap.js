const fs = require('fs');
const path = 'src/game/data/star-map-config.json';

if (!fs.existsSync(path)) {
    console.error(`Error: ${path} not found`);
    process.exit(1);
}

const data = JSON.parse(fs.readFileSync(path, 'utf-8'));
const nodes = data.nodes;

// 1. Shift Overlay (Y >= 0) down by 100
nodes.forEach(node => {
    if (node.y >= 0) {
        node.y += 100;
    }
});

// 2. Add Data Extractor
if (!nodes.find(n => n.id === 'data_extractor')) {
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
    grazer.type = 'passive_mechanic';
    grazer.prerequisites = [{ nodeId: 'data_extractor', reqLevel: 1 }];
    grazer.unlocked = false;
}

// 4. Modify Heat Unlock
const heat = nodes.find(n => n.id === 'heat_unlock');
if (heat) {
    heat.prerequisites = [{ nodeId: 'data_extractor', reqLevel: 1 }];
    heat.unlocked = false;
}

fs.writeFileSync(path, JSON.stringify(data, null, 2));
console.log('Updated star-map-config.json');
