const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, 'src', 'game', 'data', 'star-map-config.json');
const data = JSON.parse(fs.readFileSync(configPath, 'utf8'));

// Delete existing thunderstorm nodes/edges if any (for idempotency)
data.nodes = data.nodes.filter(n => !n.id.startsWith('thunderstorm_') && !n.id.startsWith('thunder_'));
data.edges = data.edges.filter(e => !e.to.startsWith('thunderstorm_') && !e.to.startsWith('thunder_') && !e.from.startsWith('thunderstorm_') && !e.from.startsWith('thunder_'));

// Add nodes
data.nodes.push({
  id: 'thunderstorm_unlock',
  type: 'thunderstorm_unlock',
  x: -250,
  y: 750,
  label: "THUNDERSTORM",
  description: "Triggers red lightning strikes constantly during survival.",
  cost: 500,
  currencyType: "blue",
  unlocked: false,
  level: 0,
  maxLevel: 1
});

data.nodes.push({
  id: 'thunder_chance_1',
  type: 'stat_thunder_chance',
  x: -375,
  y: 875,
  label: "Storm Probability",
  description: "Thunderstorm Chance +5%",
  cost: 300,
  currencyType: "blue",
  unlocked: false,
  level: 0,
  maxLevel: 4
});

data.nodes.push({
  id: 'thunder_count_1',
  type: 'stat_thunder_count',
  x: -125,
  y: 875,
  label: "Storm Intensity",
  description: "Thunderstorm Bolts +1",
  cost: 300,
  currencyType: "blue",
  unlocked: false,
  level: 0,
  maxLevel: 5
});

// Add edges
// Link from a known node to thunderstorm_unlock, e.g. 'burst_unlock' or 'plasma_score_1'
data.edges.push({ from: 'burst_unlock', to: 'thunderstorm_unlock' });
data.edges.push({ from: 'thunderstorm_unlock', to: 'thunder_chance_1' });
data.edges.push({ from: 'thunderstorm_unlock', to: 'thunder_count_1' });

fs.writeFileSync(configPath, JSON.stringify(data, null, 2), 'utf8');
console.log('Successfully injected Thunderstorm nodes into star-map-config.json');
