const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '../src/game/data/star-map-config.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

let ttNode = data.nodes.find(n => n.id === 'time_thunder');
let chanceNode = data.nodes.find(n => n.id === 'time_thunder_chance');
let multiNode = data.nodes.find(n => n.id === 'time_thunder_multiplier');

if (!ttNode) {
    ttNode = { id: 'time_thunder', type: 'passive_mechanic', x: 500, y: 0, label: 'Time Thunder', description: 'Survival score becomes lightning', cost: 1000, currencyType: 'blue', unlocked: false, level: 0, maxLevel: 1 };
    data.nodes.push(ttNode);
    data.edges.push({ from: 'score_rate_1', to: 'time_thunder' });
}

if (!chanceNode) {
    chanceNode = { id: 'time_thunder_chance', type: 'stat_time_thunder_chance', x: 500, y: 0, label: 'Thunder Chance', description: 'Trigger Chance +5%', cost: 200, currencyType: 'yellow', unlocked: false, level: 0, maxLevel: 5 };
    data.nodes.push(chanceNode);
    data.edges.push({ from: 'time_thunder', to: 'time_thunder_chance' });
}

if (!multiNode) {
    multiNode = { id: 'time_thunder_multiplier', type: 'stat_time_thunder_multi', x: 500, y: 0, label: 'Thunder Yield', description: 'Score Multiplier +0.5x', cost: 200, currencyType: 'yellow', unlocked: false, level: 0, maxLevel: 5 };
    data.nodes.push(multiNode);
    data.edges.push({ from: 'time_thunder', to: 'time_thunder_multiplier' });
}

function isOccupied(x, y, ignore) { return data.nodes.some(n => n.x === x && n.y === y && !ignore.includes(n.id)); }

function placeSafely(node, sx, sy, ignore) {
    if (!node) return;
    let rx = sx, ry = sy, off = 0;
    while (isOccupied(rx, ry, ignore)) {
        off += 125;
        if (!isOccupied(sx + off, sy, ignore)) { rx = sx + off; break; }
        if (!isOccupied(sx - off, sy, ignore)) { rx = sx - off; break; }
        if (!isOccupied(sx, sy + off, ignore)) { ry = sy + off; break; }
        if (!isOccupied(sx, sy - off, ignore)) { ry = sy - off; break; }
        if (!isOccupied(sx + off, sy - off, ignore)) { rx = sx + off; ry = sy - off; break; }
    }
    node.x = rx; node.y = ry;
}

const ignore = ['time_thunder', 'time_thunder_chance', 'time_thunder_multiplier'];
placeSafely(ttNode, 500, -250, ignore);
placeSafely(chanceNode, ttNode.x + 125, ttNode.y, ignore);
placeSafely(multiNode, ttNode.x, ttNode.y - 125, ignore);

fs.writeFileSync(file, JSON.stringify(data, null, 2));
console.log('Time Thunder Nodes appended safely!');
