import type { Translations } from './types';

export const en: Translations = {
    menu: {
        start: "START MISSION",
        settings: "SYSTEM SETTINGS",
        quit: "TERMINATE",
        upgrade: "UPGRADE SHIP",
        generate: "GENERATE TRACK",
        levelDesign: "LEVEL DESIGN",
        starMap: "STAR MAP",
        systemReady: "SYSTEM READY",
        exitTitle: "TERMINATE CONNECTION?",
        exitMessage: "Are you sure you want to disconnect?",
        exitConfirm: "DISCONNECT",
        cancel: "STAY CONNECTED"
    },
    hud: {
        survivalTime: "SURVIVAL TIME",
        heat: "HEAT",
        score: "SCORE",
        heatOffline: "HEAT SYSTEM OFFLINE",
        overload: ">>> SYSTEM OVERLOAD <<<",
        overdrive: ">>> MAXIMUM OVERDRIVE <<<",
        speedGear: "SPEED GEAR",
        skillFreeze: "FREEZE",
        skillPlasma: "PLASMA"
    },
    pause: {
        title: "PAUSED",
        resume: "RESUME",
        restart: "RESTART",
        exit: "EXIT",
        restartConfirm: "RESTART MISSION?",
        restartMessage: "All progress in this session will be lost.",
        exitConfirm: "ABORT MISSION?",
        exitMessage: "Return to Main Menu? Unsaved progress will be lost."
    },
    settlement: {
        title: "SETTLEMENT",
        survivalTime: "SURVIVAL TIME",
        newRecord: "NEW",
        survivalScore: "SURVIVAL SCORE",
        grazeScore: "GRAZE SCORE",
        plasmaScore: "PLASMA SCORE",
        totalScore: "TOTAL SCORE",
        scoreConversion: "SCORE CONVERSION",
        extracting: "EXTRACTING DATA...",
        complete: "EXTRACTION COMPLETE",
        blueData: "BLUE DATA",
        nextTrack: "NEXT TRACK",
        upgrade: "UPGRADE",
        spendResources: "SPEND RESOURCES",
        retry: "RETRY LEVEL",
        abort: "ABORT TO MENU",
        skip: "PRESS ANY KEY TO SKIP"
    },
    gameOver: {
        title: "GAME OVER",
        survivalTime: "SURVIVAL TIME",
        finalScore: "FINAL SCORE",
        restart: "RESTART SYSTEM",
        exit: "TERMINATE SESSION"
    },
    musicSelect: {
        title: "SELECT TRACK",
        import: "IMPORT",
        importFile: "IMPORT AUDIO FILE",
        back: "BACK",
        play: "START MISSION",
        delete: "DELETE",
        noTracks: "NO TRACKS FOUND",
        confirmDelete: "DELETE TRACK",
        confirmDeleteMessage: "Are you sure you want to delete this track? This cannot be undone.",
        systemText: "VINYL_SYSTEM_V2.0",
        noAudio: "NO AUDIO DATA",
        reqAudio: "System requires audio input.",
        abortSeq: "[ ABORT SEQUENCE ]",
        highScore: "HIGH SCORE",
        maxSurvival: "MAX SURVIVAL",
        tip: "TIP: CLICK 'IMPORT MP3' TO LOAD YOUR OWN TRACKS",
        importBtn: "IMPORT"
    },
    settings: {
        title: "SYSTEM SETTINGS",
        language: "LANGUAGE",
        displayConfig: "DISPLAY CONFIG",
        audioConfig: "AUDIO CONFIG",
        fullscreen: "FULLSCREEN",
        enabled: "ENABLED",
        disabled: "DISABLED",
        masterVolume: "MASTER VOLUME",
        bgmVolume: "BGM VOLUME",
        sfxVolume: "SFX VOLUME",
        resolution: "RESOLUTION",
        back: "BACK",
        confirm: "CONFIRM",
        achievements: "ACHIEVEMENTS",
        controls: "CONTROLS",
        resetData: "RESET SAVE DATA",
        resetTitle: "RESET PROGRESS?",
        resetMessage: "This will permanently delete all save data and progress. This cannot be undone.",
        resetConfirmBtn: "RESET ALL DATA",
        cancel: "CANCEL"
    },
    achievementsMenu: {
        title: "ACHIEVEMENTS",
        unlocked: "UNLOCKED",
        close: "CLOSE"
    },
    achievementData: {
        ACH_FIRST_DEATH: { title: "Bon voyage!", description: "Experience your first Game Over." }
    },
    generate: {
        title: "NEURAL COMPOSER",
        promptPlaceholder: "Enter prompt (e.g. 'High speed techno')...",
        generateBtn: "INITIALIZE GENERATION",
        generating: "PROCESSING...",
        back: "ABORT"
    },
    starmap: {}, // Deprecated, using starmapNodes
    tutorial: {
        alert: "SYSTEM ALERT",
        tag: "NEW MECHANIC",
        graze: "GRAZING",
        online: " system online.",
        desc1: "Flying dangerously close to enemy projectiles absorbs their residue energy.",
        desc2_pre: "Grazing increases ",
        desc2_heat: "HEAT",
        desc2_mid: " and ",
        desc2_score: "SCORE",
        desc2_post: ".",
        desc3: "High risk, high reward.",
        acknowledge: "ACKNOWLEDGE",
        intro: {
            title: "SYSTEM INITIALIZED",
            movementTitle: "MOVEMENT",
            movementDesc: "Use W A S D or Arrow Keys to pilot your ship.\nEvade incoming fire. Your hitbox is the small Cyan Core.",
            scoringTitle: "SCORING & DAMAGE",
            scoringDesc: "SURVIVE and GRAZE bullets to increase your base Damage output!\nGRAZE bullets to also generate HEAT.\nHigh HEAT amplifies your Damage Multiplier!",
            engage: "ENGAGE SYSTEMS"
        },
        systems: {
            heatTitle: "SYSTEM UNLOCKED: HEAT",
            heatDesc: "Heat represents your kinetic energy!\nGraze bullets to build HEAT.\nHigh Heat increases your DAMAGE MULTIPLIER.\nHeat decays over time—keep grazing to maintain it!",
            freezeTitle: "SYSTEM UNLOCKED: FREEZE",
            freezeDesc: "Press [L] to Freeze Time.\nSlows down bullets and yourself.\nLasts for 3 seconds.\nUse this to navigate impossible patterns!",
            gearTitle: "SYSTEM UNLOCKED: MANUAL GEARS",
            gearDesc: "Use [SCROLL WHEEL] or [ ] / [ [] to Shift Gears.\nLow Gear: Precision Movement (Slow).\nHigh Gear: Rapid Traversal (Fast).\nManage your gear to match the bullet density!",
            flashTitle: "SYSTEM UNLOCKED: FLASH",
            flashDesc: "Press [K] to Teleport.\nConsumes 30% Heat.\nShrink and warp forward through bullets.\nClears landing zone!",
            plasmaTitle: 'PLASMA (F)',
            plasmaDesc: 'Consume Heat to clear bullets.',
            plasmaTransferTitle: 'ENERGY CONVERSION',
            plasmaTransferDesc: 'Plasma turns bullets into Gold Orbs.',
            overloadTitle: "SYSTEM UNLOCKED: OVERLOAD",
            overloadDesc: "The final heat bar (901-1000%) is now open!\nZone Color: DARK RED.\nHeat Gain: 50%.\nDamage Bonus: +100% Multiplier.\nWARNING: Reaching 1000% triggers OVER HEAT (0 Heat reset)!",
            starMapIntroTitle: "RESEARCH SYSTEMS ONLINE",
            starMapIntroDesc: "Welcome to the Research Grid.\n\nUnlock the [DATA EXTRACTOR] node to begin collecting research data from combat.\n\n(Select the flashing Center Node to unlock it!)",
            dataExtractorInitTitle: "DATA COLLECTION MODULE INIT",
            dataExtractorInitDesc: "Data Extraction Algorithm Online.\n\n[BLUE DATA] is now generated from combat data.\n\nPerform skilled maneuvers to generate Research Data.\n\n(Data is processed and awarded at the START of the Settlement phase based on your Performance.)"
        }
    },
    starmapNodes: {
        // Core Systems
        Grazer: { title: "GRAZER", desc: "Unlock Graze System" },
        heat_unlock: { title: "HEAT", desc: "Unlock Heat System" },
        burst_unlock: { title: "PLASMA", desc: "Unlock PLASMA System" },
        flash_unlock: { title: "FLASH", desc: "Unlock FLASH System" },
        freeze_unlock: { title: "FREEZE", desc: "Unlock FREEZE System" },
        unlock_gear: { title: "GEAR", desc: "Unlock Manual Gear Shifting (Gear 2-3)" },
        data_extractor: { title: "Data Extractor", desc: "Unlock Blue Data Collection" },
        data_extractor_yellow: { title: "Adv. Data Extractor", desc: "Unlock Yellow Data" },
        data_extractor_red: { title: "Exp. Data Extractor", desc: "Unlock Red Data" },
        extraction_efficiency_1: { title: "Optimization I", desc: "Conversion Rate -10%" },
        extraction_efficiency_2: { title: "Optimization II", desc: "Conversion Rate -10%" },
        extraction_efficiency_yellow_1: { title: "Adv. Optimization I", desc: "Yellow Rate -10%" },
        extraction_efficiency_yellow_2: { title: "Adv. Optimization II", desc: "Yellow Rate -10%" },
        extraction_efficiency_red_1: { title: "Exp. Optimization I", desc: "Red Rate -10%" },
        extraction_efficiency_red_2: { title: "Exp. Optimization II", desc: "Red Rate -10%" },
        plasma_duplicate: { title: "Duplicate Transform", desc: "Double Orb Chance +20%" },
        plasma_duplicate_2: { title: "Duplicate Transform II", desc: "Triple Orb Chance +20%" },
        plasma_score_1: { title: "Plasma Score I", desc: "Orb Score +500" },
        plasma_score_2: { title: "Plasma Score II", desc: "Orb Score +2500" },
        plasma_score_3: { title: "Plasma Score III", desc: "Orb Score +5000" },
        plasma_gem: { title: "Gem Conversion", desc: "Orb -> Gem (50k) Chance +5%" },
        overload_unlock: { title: "Overload System", desc: "Unlock Overload Zone (900-1000%)" },
        flash_window: { title: "Combo Window", desc: "Window +0.1s" },
        flash_window_2: { title: "Combo Window II", desc: "Window +0.2s" },
        flash_safety: { title: "Flash Safety", desc: "Safety Window +0.1s" },
        flash_discount_1: { title: "Efficiency I", desc: "Combo Cost -0.5%" },
        flash_discount_2: { title: "Efficiency II", desc: "Combo Cost -0.5%" },
        flash_score_1: { title: "Flash Score I", desc: "Combo Score +2%" },
        flash_score_2: { title: "Flash Score II", desc: "Combo Score +2%" },

        // Missing        // Flash
        flash_meteor: { title: "Counter Meteor", desc: "Unlock basic Flash blast meteor" },
        flash_meteor_multiplier: { title: "Meteor Amplify", desc: "Flash Meteor Base Score Multiplier +0.2" },

        // Time Thunder
        time_thunder: { title: "Time Thunder", desc: "Survival projectiles gain a chance to strike as Lightning (3.0x Score)." },
        time_thunder_chance: { title: "Storm Frequency", desc: "Thunder Trigger Chance +5%" },
        time_thunder_multiplier: { title: "Lightning Overload", desc: "Thunder Score Multiplier +0.5x" },

        overload_buster: { title: "Overload Buster", desc: "Unlock Mega Laser at 1000% Heat" },
        energy_recovery: { title: "Energy Recovery", desc: "Recover Heat after firing Mega Laser (Max 250)" },

        flash_duration_1: { title: "Phase Shift I", desc: "Invuln Time +100ms" },
        flash_duration_2: { title: "Phase Shift II", desc: "Invuln Time +100ms" },
        flash_duration_3: { title: "Phase Shift III", desc: "Invuln Time +100ms" },
        flash_cost_1: { title: "Flash Capacitor I", desc: "Heat Cost -5" },
        flash_cost_2: { title: "Flash Capacitor II", desc: "Heat Cost -5" },
        flash_cost_3: { title: "Flash Capacitor III", desc: "Heat Cost -5" },

        // Passives
        unlock_ice_fire: { title: "ICE & FIRE", desc: "Graze Heat Bonus while Frozen (+50%)" },
        unlock_beat_flash: { title: "FLASH COMBO", desc: "Unlock Flash Combo" },
        plasma_unlock_transfer: { title: "ENERGY CONVERSION", desc: "Plasma converts bullets into Gold Orbs" },

        // Stat Upgrades
        // Size
        size_reduction_1: { title: "Compact Frame I", desc: "Size -15% / Hitbox 7px" },
        size_reduction_2: { title: "Compact Frame II", desc: "Size -10% / Hitbox -1" },
        size_reduction_3: { title: "Compact Frame III", desc: "Size -10% / Hitbox -1" },

        // Speed
        // (Note: upgrade_starmap says 'speed' type nodes use ID 'speed_X' but I don't see 'speed_1' in the config list I viewed earlier, but it was in LanguageManager. Checking...)
        // Actually I didn't see speed_1 in the grep list. I saw unlock_gear_1, 4, 5.
        unlock_gear_1: { title: "Low Gear", desc: "Unlock Gear 1 (Precision)" },
        unlock_gear_4: { title: "High Gear I", desc: "Unlock Gear 4 (Speed)" },
        unlock_gear_5: { title: "High Gear II", desc: "Unlock Gear 5 (Overdrive)" },

        // Heat
        heat_1: { title: "Warmer I", desc: "Heat Decay +10%" }, // Legacy name?
        heat_decay_2: { title: "Heat Guard II", desc: "Heat Decay -1/s" },
        heat_decay_3: { title: "Heat Guard III", desc: "Heat Decay -1/s" },
        heat_decay_4: { title: "Heat Guard IV", desc: "Heat Decay -1/s" },
        heat_decay_5: { title: "Heat Guard V", desc: "Heat Decay -1/s" },

        heat_maintain_1: { title: "Stabilizer I", desc: "Heat Hold +0.5s" },
        heat_maintain_2: { title: "Stabilizer II", desc: "Heat Hold +0.5s" },
        heat_maintain_3: { title: "Stabilizer III", desc: "Heat Hold +0.5s" },
        heat_maintain_4: { title: "Stabilizer IV", desc: "Heat Hold +0.5s" },
        heat_maintain_5: { title: "Stabilizer V", desc: "Heat Hold +0.5s" },

        heat_capacity_1: { title: "HEAT Gauge EXTEND I", desc: "Max Heat +100%" },
        heat_capacity_2: { title: "HEAT Gauge EXTEND II", desc: "Max Heat +100%" },
        heat_capacity_3: { title: "HEAT Gauge EXTEND III", desc: "Max Heat +100%" },

        heat_multiplier_1: { title: "Score Booster I", desc: "Multiplier Gain +10%" },
        heat_multiplier_2: { title: "Score Booster II", desc: "Multiplier Gain +10%" },
        heat_multiplier_3: { title: "Score Booster III", desc: "Multiplier Gain +10%" },
        heat_multiplier_4: { title: "Score Booster IV", desc: "Multiplier Gain +10%" },
        heat_multiplier_5: { title: "Score Booster V", desc: "Multiplier Gain +10%" },

        overload_multiplier_1: { title: "Overload Mult I", desc: "Overload Mult +50%" },
        overload_multiplier_2: { title: "Overload Mult II", desc: "Overload Mult +50%" },

        overload_dampener_1: { title: "Dampener I", desc: "Overload Heat Gain -10%" },
        overload_dampener_2: { title: "Dampener II", desc: "Overload Heat Gain -10%" },

        // Graze
        graze_1: { title: "Sensors I", desc: "Graze Range +5" },
        graze_range_2: { title: "Sensors II", desc: "Graze Range +5" },
        graze_range_3: { title: "Sensors III", desc: "Graze Range +5" },

        graze_score_1: { title: "Graze shot DMG I", desc: "Graze Score +50" },
        graze_score_2: { title: "Graze shot DMG II", desc: "Graze Score +100" },
        graze_score_3: { title: "Graze shot DMG III", desc: "Graze Score +500" },
        graze_score_4: { title: "Graze shot DMG IV", desc: "Graze Score +1000" },
        graze_score_5: { title: "Graze shot DMG V", desc: "Graze Score +5000" },

        graze_heat_1: { title: "HEATER I", desc: "Graze Heat +5" },
        graze_heat_2: { title: "HEATER II", desc: "Graze Heat +5" },
        graze_heat_3: { title: "HEATER III", desc: "Graze Heat +5" },
        graze_heat_4: { title: "HEATER IV", desc: "Graze Heat +5" },
        graze_heat_5: { title: "HEATER V", desc: "Graze Heat +5" },

        score_rate_1: { title: "Time Shot DMG I", desc: "Survival Score +5/0.1s" },
        score_rate_2: { title: "Time Shot DMG II", desc: "Sec Score +10" },
        score_rate_3: { title: "Time Shot DMG III", desc: "Sec Score +50" },
        score_rate_4: { title: "Time Shot DMG IV", desc: "Sec Score +100" },
        score_rate_5: { title: "Time Shot DMG V", desc: "Sec Score +500" },

        // Plasma Upgrades
        plasma_radius_1: { title: "Gigantic Plasma I", desc: "Plasma Radius +25" },
        plasma_radius_2: { title: "Gigantic Plasma II", desc: "Plasma Radius +50" },
        plasma_radius_3: { title: "Gigantic Plasma III", desc: "Plasma Radius +50" },

        plasma_duration_1: { title: "Stasic Field I", desc: "Plasma Time +250ms" },
        plasma_duration_2: { title: "Stasic Field II", desc: "Plasma Time +250ms" },
        plasma_duration_3: { title: "Stasic Field III", desc: "Plasma Time +250ms" },

        plasma_cost_1: { title: "Efficient Core I", desc: "Plasma Cost -10" },
        plasma_cost_2: { title: "Efficient Core II", desc: "Plasma Cost -10" },
        plasma_cost_3: { title: "Efficient Core III", desc: "Plasma Cost -10" },

        // Freeze Upgrades
        freeze_slow_1: { title: "Absolute Zero I", desc: "Freeze Slow +10%" },
        freeze_slow_2: { title: "Absolute Zero II", desc: "Freeze Slow +10%" },
        freeze_slow_3: { title: "Absolute Zero III", desc: "Freeze Slow +10%" },

        freeze_duration_1: { title: "Deep Freeze I", desc: "Time +1s / CD +1s" },
        freeze_duration_2: { title: "Deep Freeze II", desc: "Time +1s / CD +1s" },
        freeze_duration_3: { title: "Deep Freeze III", desc: "Time +1s / CD +1s" },

        freeze_cooldown_1: { title: "Rapid Cool I", desc: "Cooldown -1s (Min 3s)" },
        freeze_cooldown_2: { title: "Rapid Cool II", desc: "Cooldown -1s (Min 3s)" },
        freeze_cooldown_3: { title: "Rapid Cool III", desc: "Cooldown -1s (Min 3s)" },

        // Ice & Fire Upgrades
        ice_fire_heat_1: { title: "HEATER I", desc: "Ice Fire Heat +10%" },
        ice_fire_heat_2: { title: "HEATER II", desc: "Ice Fire Heat +10%" },
        ice_fire_score_1: { title: "Frost Bytes I", desc: "Ice Fire Score +0.2x" },
        ice_fire_score_2: { title: "Frost Bytes II", desc: "Ice Fire Score +0.4x" },

        freeze_heat_1: { title: "Efficiency I", desc: "Freeze Cost -10" },
        freeze_heat_2: { title: "Efficiency II", desc: "Freeze Cost -10" },
        freeze_heat_3: { title: "Efficiency III", desc: "Freeze Cost -10" },
    }
};
