export interface Achievement {
    id: string;
    title: string;
    description: string;
    icon?: string;
    hidden?: boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
    { id: 'ACH_FIRST_DEATH',     title: 'Bon Voyage!',            description: 'Experience your first Game Over.' },
    { id: 'ACH_FIRST_CLEAR',     title: 'First Signal Cleared',   description: 'Clear any stage for the first time.' },
    { id: 'ACH_GRAZE_50',        title: 'Dancing on the Edge',    description: 'Graze 50 bullets in a single run.' },
    { id: 'ACH_GRAZE_200',       title: 'Bullet Stylist',         description: 'Graze 200 bullets in a single run.' },
    { id: 'ACH_HEAT_500',        title: 'Running Hot!',           description: 'Reach 500% Heat during a mission.' },
    { id: 'ACH_OVERLOAD_ZONE',   title: 'Playing With Fire',      description: 'Enter the 900%+ Overload zone.' },
    { id: 'ACH_FIRST_FLASH',     title: 'Blink and Miss',         description: 'Use FLASH [K] to warp through bullets.' },
    { id: 'ACH_BEAT_FLASH_3',    title: 'Phantom on the Beat',    description: 'Chain a Flash Combo x3 in a row.' },
    { id: 'ACH_METEOR_BARRAGE',  title: 'Shooting Star Wish',     description: 'Launch 8 or more Counter Meteors in a single Flash.' },
    { id: 'ACH_FIRST_PLASMA',    title: 'Clean Slate!',           description: 'Activate PLASMA [J] to vaporize bullets.' },
    { id: 'ACH_FIRST_FREEZE',    title: 'Time Stop!',             description: 'Activate FREEZE [L] to slow time.' },
    { id: 'ACH_GEAR_SHIFTER',    title: 'Touge Drifter',          description: 'Shift manual gears 10 times in a single run.' },
    { id: 'ACH_MEGA_LASER',      title: 'Orbital Cannon Ready',   description: 'Fire the 1000% Overload Buster Mega Laser [I].' },
    { id: 'ACH_FIRST_TEN_NODES', title: 'Neural Sprout',          description: 'Unlock 10 nodes on the StarMap.' },
    { id: 'ACH_YELLOW_AGE',      title: 'Golden Era',             description: 'Unlock the Advanced Data Extractor (Yellow Data).' },
    { id: 'ACH_RED_AGE',         title: 'Code Red',               description: 'Unlock the Expert Data Extractor (Red Data).' },
    { id: 'ACH_HALF_STARMAP',    title: 'Expanding Network',      description: 'Unlock at least half of all StarMap nodes.' },
    { id: 'ACH_STAGE_10_CLEAR',  title: 'Halfway Mastery',        description: 'Clear Stage 10.' },
    { id: 'ACH_ALL_STARMAP',     title: 'Omniscient Researcher',  description: 'Unlock every finite StarMap node — including the Secret File at the very end.' },
    { id: 'ACH_STAGE_20_CLEAR',  title: 'Witness of the End',     description: 'Decrypt the Secret File and clear the final hidden stage.', hidden: true },
];

export const getAchievement = (id: string) => ACHIEVEMENTS.find(a => a.id === id);
