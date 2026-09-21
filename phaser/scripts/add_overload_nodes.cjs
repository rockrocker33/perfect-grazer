const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '../src/game/data/star-map-config.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

let busterNode = data.nodes.find(n => n.id === 'overload_buster');
let recoveryNode = data.nodes.find(n => n.id === 'energy_recovery');

if (!busterNode) {
    busterNode = { id: 'overload_buster', type: 'passive_mechanic', x: 0, y: -750, label: 'Overload Buster', description: 'Unlock Mega Laser at 1000%', cost: 1500, currencyType: 'red', unlocked: false, level: 0, maxLevel: 1 };
    data.nodes.push(busterNode);
    data.edges.push({ from: 'overload', to: 'overload_buster' }); // Overload must exist
}

if (!recoveryNode) {
    recoveryNode = { id: 'energy_recovery', type: 'stat_energy_recovery', x: 125, y: -750, label: 'Energy Recovery', description: 'Recover Heat post-laser', cost: 300, currencyType: 'yellow', unlocked: false, level: 0, maxLevel: 5 };
    data.nodes.push(recoveryNode);
    data.edges.push({ from: 'overload_buster', to: 'energy_recovery' });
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

const ignore = ['overload_buster', 'energy_recovery'];
placeSafely(busterNode, 0, -875, ignore); // Above overload
placeSafely(recoveryNode, busterNode.x, busterNode.y - 125, ignore);

fs.writeFileSync(file, JSON.stringify(data, null, 2));
console.log('Overload Nodes appended safely!');
