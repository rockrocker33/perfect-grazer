import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configPath = path.join(__dirname, '../src/game/data/star-map-config.json');

try {
    const rawData = fs.readFileSync(configPath, 'utf8');
    const config = JSON.parse(rawData);

    if (config.nodes && Array.isArray(config.nodes)) {
        config.nodes.forEach(node => {
            if (node.prerequisites) {
                delete node.prerequisites;
            }
        });
    }

    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    console.log('Successfully removed prerequisites from star-map-config.json');
} catch (error) {
    console.error('Error cleaning star map config:', error);
    process.exit(1);
}
