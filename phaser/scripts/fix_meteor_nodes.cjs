const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../src/game/data/star-map-config.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

let meteorNode = data.nodes.find(n => n.id === 'flash_meteor');
let multiNode = data.nodes.find(n => n.id === 'flash_meteor_multiplier');

if (!meteorNode) {
    meteorNode = {
        id: 'flash_meteor',
        type: 'passive_mechanic',
        x: 375,
        y: -125,
        label: 'Flash Meteor',
        description: 'Flash ends with meteor burst.',
        cost: 500,
        currencyType: 'blue',
        unlocked: false,
        level: 0,
        maxLevel: 1
    };
    data.nodes.push(meteorNode);
    data.edges.push({ from: 'flash_unlock', to: 'flash_meteor' });
}

if (!multiNode) {
    multiNode = {
        id: 'flash_meteor_multiplier',
        type: 'stat_flash_meteor_multi',
        x: 375,
        y: -250,
        label: 'Meteor Yield I',
        description: 'Meteor Base Score Multiplier +0.5x',
        cost: 80,
        currencyType: 'yellow',
        unlocked: false,
        level: 0,
        maxLevel: 3
    };
    data.nodes.push(multiNode);
    data.edges.push({ from: 'flash_meteor', to: 'flash_meteor_multiplier' });
} else {
    multiNode.maxLevel = 3;
}

// Function to check content
function isOccupied(x, y, ignoreIds) {
    return data.nodes.some(n => n.x === x && n.y === y && !ignoreIds.includes(n.id));
}

// Check and move
function placeSafely(node, startX, startY, ignoreIds) {
    if (!node) return;
    let rx = startX;
    let ry = startY;
    let offset = 0;
    while (isOccupied(rx, ry, ignoreIds)) {
        offset += 125;
        if (!isOccupied(startX + offset, startY, ignoreIds)) { rx = startX + offset; ry = startY; break; }
        if (!isOccupied(startX - offset, startY, ignoreIds)) { rx = startX - offset; ry = startY; break; }
        if (!isOccupied(startX, startY + offset, ignoreIds)) { rx = startX; ry = startY + offset; break; }
        if (!isOccupied(startX, startY - offset, ignoreIds)) { rx = startX; ry = startY - offset; break; }
        if (!isOccupied(startX + offset, startY - offset, ignoreIds)) { rx = startX + offset; ry = startY - offset; break; }
    }
    node.x = rx;
    node.y = ry;
}

placeSafely(meteorNode, 375, -250, ['flash_meteor', 'flash_meteor_multiplier']);
if (meteorNode) {
    placeSafely(multiNode, meteorNode.x, meteorNode.y - 125, ['flash_meteor', 'flash_meteor_multiplier']);
}

fs.writeFileSync(file, JSON.stringify(data, null, 2));

console.log('Nodes checked and updated:');
console.log('flash_meteor => x:', meteorNode.x, 'y:', meteorNode.y);
console.log('flash_meteor_multiplier => x:', multiNode.x, 'y:', multiNode.y, 'maxLevel:', multiNode.maxLevel);
