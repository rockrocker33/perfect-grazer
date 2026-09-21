import fs from 'fs';
import path from 'path';

// User wants to read directly from public/music
const PUBLIC_MUSIC_DIR = path.resolve('public/music');
const OUTPUT_FILE = path.resolve('public/music_manifest.json');

// Ensure directory exists
if (!fs.existsSync(PUBLIC_MUSIC_DIR)) {
    fs.mkdirSync(PUBLIC_MUSIC_DIR, { recursive: true });
}

console.log(`Scanning for music in: ${PUBLIC_MUSIC_DIR}`);

// Get files from PUBLIC music folder directly
const files = fs.readdirSync(PUBLIC_MUSIC_DIR)
    .filter(file => /\.(mp3|wav|ogg)$/i.test(file))
    .map(file => {
        return {
            id: file.replace(/\./g, '_'),
            title: file.toUpperCase(),
            type: 'FILE_PLAYBACK',
            desc: `Local File: ${file}`,
            color: 'from-gray-700 to-gray-600',
            file: `/music/${file}`
        };
    });

// Write Manifest
fs.writeFileSync(OUTPUT_FILE, JSON.stringify(files, null, 2));
console.log(`Generated manifest with ${files.length} tracks found in public/music.`);
