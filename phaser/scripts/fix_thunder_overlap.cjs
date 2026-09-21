const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../src/game/data/star-map-config.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

// Build set of occupied coordinates, excluding the 3 thunderstorm nodes
const thunderIds = new Set(['thunderstorm_unlock', 'thunder_chance_1', 'thunder_count_1']);
const occupied = new Set();
data.nodes.forEach(n => {
    if (!thunderIds.has(n.id)) {
        occupied.add(n.x + ',' + n.y);
    }
});

function isFree(x, y) {
    return !occupied.has(x + ',' + y);
}

// burst_unlock is the parent node at (250,250)
// We want thunderstorm_unlock somewhere below it, with its two children branching below that
// Try spiral outward from ideal position until we find a free spot
function findFreeNear(idealX, idealY) {
    if (isFree(idealX, idealY)) return { x: idealX, y: idealY };
    // spiral in 125-step increments, preferring same-y offsets first
    for (let r = 125; r <= 500; r += 125) {
        // Try right, left, down, up, then diagonals
        const offsets = [
            [r, 0], [-r, 0], [0, r], [0, -r],
            [r, r], [-r, r], [r, -r], [-r, -r],
            [r, 125], [-r, 125], [r, -125], [-r, -125],
            [125, r], [-125, r], [125, -r], [-125, -r],
        ];
        for (const [dx, dy] of offsets) {
            if (isFree(idealX + dx, idealY + dy)) return { x: idealX + dx, y: idealY + dy };
        }
    }
    return null;
}

// Place thunderstorm_unlock: ideal is 2 rows below burst_unlock (250, 500)
const p1 = findFreeNear(250, 500);
occupied.add(p1.x + ',' + p1.y);
console.log('thunderstorm_unlock -> (' + p1.x + ',' + p1.y + ')');

// thunder_chance_1: left-below thunderstorm_unlock
const p2 = findFreeNear(p1.x - 125, p1.y + 125);
occupied.add(p2.x + ',' + p2.y);
console.log('thunder_chance_1 -> (' + p2.x + ',' + p2.y + ')');

// thunder_count_1: right-below thunderstorm_unlock
const p3 = findFreeNear(p1.x + 125, p1.y + 125);
occupied.add(p3.x + ',' + p3.y);
console.log('thunder_count_1 -> (' + p3.x + ',' + p3.y + ')');

// Apply positions
data.nodes.find(n => n.id === 'thunderstorm_unlock').x = p1.x;
data.nodes.find(n => n.id === 'thunderstorm_unlock').y = p1.y;
data.nodes.find(n => n.id === 'thunder_chance_1').x = p2.x;
data.nodes.find(n => n.id === 'thunder_chance_1').y = p2.y;
data.nodes.find(n => n.id === 'thunder_count_1').x = p3.x;
data.nodes.find(n => n.id === 'thunder_count_1').y = p3.y;

// Final verification
const check = new Map();
let hasOverlap = false;
data.nodes.forEach(n => {
    const k = n.x + ',' + n.y;
    if (check.has(k)) {
        console.log('OVERLAP: ' + check.get(k) + ' vs ' + n.id + ' at (' + k + ')');
        hasOverlap = true;
    }
    check.set(k, n.id);
});

if (!hasOverlap) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
    console.log('\nNo overlaps! File saved successfully.');
} else {
    console.log('\nOverlaps still exist, NOT saving.');
}
