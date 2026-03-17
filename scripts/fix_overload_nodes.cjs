const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '../src/game/data/star-map-config.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

// Delete existing bad edges
data.edges = data.edges.filter(e => !(e.to === 'overload_buster' || e.to === 'energy_recovery' || e.from === 'overload_buster'));

// Get root node coordinates
const root = data.nodes.find(n => n.id === 'overload_unlock');
const sx = root ? root.x : 0;
const sy = root ? root.y : 1000;

// Re-link correctly
data.edges.push({ from: 'overload_unlock', to: 'overload_buster' });
data.edges.push({ from: 'overload_buster', to: 'energy_recovery' });

function isOccupied(x, y, ignore) { return data.nodes.some(n => n.x === x && n.y === y && !ignore.includes(n.id)); }

function placeSafely(node, startX, startY, ignore) {
    if (!node) return;
    let rx = startX, ry = startY, off = 0;
    while (isOccupied(rx, ry, ignore)) {
        off += 125;
        if (!isOccupied(startX + off, startY, ignore)) { rx = startX + off; break; }
        if (!isOccupied(startX - off, startY, ignore)) { rx = startX - off; break; }
        if (!isOccupied(startX, startY + off, ignore)) { ry = startY + off; break; }
        if (!isOccupied(startX, startY - off, ignore)) { ry = startY - off; break; }
        if (!isOccupied(startX + off, startY - off, ignore)) { rx = startX + off; ry = startY - off; break; }
        if (!isOccupied(startX - off, startY + off, ignore)) { rx = startX - off; ry = startY + off; break; }
    }
    node.x = rx; node.y = ry;
}

const ignore = ['overload_buster', 'energy_recovery'];
const busterNode = data.nodes.find(n => n.id === 'overload_buster');
const recoveryNode = data.nodes.find(n => n.id === 'energy_recovery');

// Place Overload Buster safely near Overload Unlock (e.g. above it, Y - 125)
placeSafely(busterNode, sx, sy - 125, ignore);
// Place recovery node near buster
placeSafely(recoveryNode, busterNode.x, busterNode.y - 125, ignore);

fs.writeFileSync(file, JSON.stringify(data, null, 2));
console.log('Fixed Overload Nodes positioning and edges!');
