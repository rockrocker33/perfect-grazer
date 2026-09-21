const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '../src/game/data/star-map-config.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

const buster = data.nodes.find(n => n.id === 'overload_buster');
const recovery = data.nodes.find(n => n.id === 'energy_recovery');

function isOcc(x, y) { return data.nodes.some(n => n.x === x && n.y === y && n.id !== 'overload_buster' && n.id !== 'energy_recovery'); }

// Find a free spot for buster above overload_unlock (which is at 125, 1000)
let bx = 125, by = 875;
while (isOcc(bx, by)) { by -= 125; }
buster.x = bx; buster.y = by;

// Find a free spot for recovery above buster
let rx = bx, ry = by - 125;
while (isOcc(rx, ry)) { ry -= 125; }
recovery.x = rx; recovery.y = ry;

fs.writeFileSync(file, JSON.stringify(data, null, 2));
console.log('Fixed overlapping coordinates:', buster.x, buster.y, 'and', recovery.x, recovery.y);
