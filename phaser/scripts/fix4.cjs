const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '../src/game/data/star-map-config.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

const buster = data.nodes.find(n => n.id === 'overload_buster');
const recovery = data.nodes.find(n => n.id === 'energy_recovery');

// Place them exactly at unused space at the bottom left of the Overload Unlock node (125, 1000)
buster.x = -125;
buster.y = 1250;

recovery.x = -125;
recovery.y = 1375;

fs.writeFileSync(file, JSON.stringify(data, null, 2));
console.log('Fixed node positions to -125, 1250 and -125, 1375');
