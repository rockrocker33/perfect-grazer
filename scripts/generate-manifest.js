import fs from 'fs';
import path from 'path';

// Read directly from public/music
const PUBLIC_MUSIC_DIR = path.resolve('public/music');
const OUTPUT_FILE = path.resolve('public/music_manifest.json');

// Slow alternate backup kept on disk per design decision (not included in active 1-20 campaign)
const isExcludedFile = (file) => /fanfare/i.test(file);

// Curated metadata keyed by stage number (1..20) so minor filename spacing never breaks metadata matching
const STAGE_METADATA = {
    1:  { title: '01. Neon Space',            desc: 'Synth Ambience • Act I',       color: 'from-purple-500 to-pink-500',             bpm: 118, beatOffset: 0.0 },
    2:  { title: '02. Across the city',       desc: 'Urban Night Drive • Act I',    color: 'from-blue-500 to-cyan-500',               bpm: 122, beatOffset: 0.0 },
    3:  { title: '03. Tokkun99',              desc: 'Rhythm Training • Act I',      color: 'from-orange-500 to-red-500',              bpm: 132, beatOffset: 0.0 },
    4:  { title: '04. Slightly',              desc: 'Breezy Electro • Act I',       color: 'from-teal-400 to-emerald-500',            bpm: 124, beatOffset: 0.0 },
    5:  { title: '05. Driving with you',      desc: 'Highway Synthwave • Act I',    color: 'from-amber-400 to-purple-600',            bpm: 126, beatOffset: 0.0 },
    6:  { title: "06. Let's Dance",           desc: 'Act I Boss • Neon Disco',      color: 'from-fuchsia-500 to-cyan-400',            bpm: 128, beatOffset: 0.0 },
    7:  { title: '07. Relight your feeling',  desc: 'Soulful Ignition • Act II',    color: 'from-orange-400 to-yellow-400',           bpm: 128, beatOffset: 0.0 },
    8:  { title: "08. Let's Dance -Take 2",   desc: 'Electro Groove • Act II',      color: 'from-violet-500 to-fuchsia-500',          bpm: 130, beatOffset: 0.0 },
    9:  { title: '09. Flotation',             desc: 'Deep Sea Drift • Act II',      color: 'from-blue-600 to-indigo-400',             bpm: 120, beatOffset: 0.0 },
    10: { title: '10. Overdrive',             desc: 'Turbo Ignition • Act II',      color: 'from-red-600 to-orange-500',              bpm: 142, beatOffset: 0.0 },
    11: { title: '11. Getting High',          desc: 'Euphoric Rave • Act II',       color: 'from-pink-500 to-yellow-400',             bpm: 136, beatOffset: 0.0 },
    12: { title: '12. Match My Speed',        desc: 'High-Speed Pursuit • Act II',  color: 'from-cyan-400 to-sky-200',                bpm: 146, beatOffset: 0.0 },
    13: { title: '13. Final Racing',          desc: 'Act II Boss • Grand Prix',     color: 'from-yellow-400 to-red-600',              bpm: 150, beatOffset: 0.0 },
    14: { title: '14. Beat Them',             desc: 'Hardcore Strike • Act III',    color: 'from-red-700 to-rose-500',                bpm: 148, beatOffset: 0.0 },
    15: { title: '15. Drifting',              desc: 'Midnight Touge • Act III',     color: 'from-cyan-500 to-purple-600',             bpm: 144, beatOffset: 0.0 },
    16: { title: '16. Emerge',                desc: 'Awakening Surge • Act III',    color: 'from-sky-300 to-amber-300',               bpm: 140, beatOffset: 0.0 },
    17: { title: '17. Fearless',              desc: 'Relentless Assault • Act III', color: 'from-amber-500 to-red-600',               bpm: 154, beatOffset: 0.0 },
    18: { title: '18. Odyssey',               desc: 'Cosmic Epic • Act III',        color: 'from-indigo-600 to-amber-400',            bpm: 152, beatOffset: 0.0 },
    19: { title: '19. The Final Show',        desc: 'Final Boss • Grand Finale',    color: 'from-rose-500 to-amber-300',              bpm: 158, beatOffset: 0.0 },
    20: { title: '20. The End of the world',  desc: 'ENDLESS FINALE • Infinite',    color: 'from-red-600 via-purple-600 to-cyan-400', bpm: 160, beatOffset: 0.0, isEndless: true },
};

if (!fs.existsSync(PUBLIC_MUSIC_DIR)) {
    fs.mkdirSync(PUBLIC_MUSIC_DIR, { recursive: true });
}

console.log(`Scanning for music in: ${PUBLIC_MUSIC_DIR}`);

function extractOrder(file) {
    const m = file.match(/^(\d+)\./);
    return m ? parseInt(m[1], 10) : 9999;
}

const files = fs.readdirSync(PUBLIC_MUSIC_DIR)
    .filter(file => /\.(mp3|wav|ogg)$/i.test(file) && !isExcludedFile(file))
    .sort((a, b) => {
        const diff = extractOrder(a) - extractOrder(b);
        return diff !== 0 ? diff : a.localeCompare(b);
    })
    .map(file => {
        const stageNum = extractOrder(file);
        const meta = STAGE_METADATA[stageNum] || {};
        return {
            id: file.replace(/\./g, '_'),
            stageNumber: stageNum <= 20 ? stageNum : undefined,
            title: meta.title || file.replace(/\.[^.]+$/, ''),
            type: meta.isEndless ? 'ENDLESS_FINALE' : 'FILE_PLAYBACK',
            desc: meta.desc || `Local File: ${file}`,
            color: meta.color || 'from-purple-500 to-pink-500',
            file: `./music/${file}`,
            bpm: meta.bpm || 128,
            beatOffset: meta.beatOffset ?? 0,
            ...(meta.isEndless ? { isEndless: true } : {}),
        };
    });

fs.writeFileSync(OUTPUT_FILE, JSON.stringify(files, null, 2));
console.log(`Generated manifest with ${files.length} campaign tracks found in public/music.`);
