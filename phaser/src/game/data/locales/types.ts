export type Language = 'en' | 'zh' | 'ja';

export type Translations = {
    menu: {
        start: string;
        settings: string;
        quit: string;
        upgrade: string; // If used
        generate: string;
        levelDesign: string;
        starMap: string;
        systemReady: string;
        exitTitle: string;
        exitMessage: string;
        exitConfirm: string;
        cancel: string;
    };
    hud: {
        survivalTime: string;
        heat: string;
        score: string;
        heatOffline: string;
        overload: string;
        overdrive: string;
        speedGear: string;
        skillFreeze: string;
        skillPlasma: string;
    };
    pause: {
        title: string;
        resume: string;
        restart: string;
        exit: string;
        restartConfirm: string;
        restartMessage: string;
        exitConfirm: string;
        exitMessage: string;
    };
    settlement: {
        title: string;
        survivalTime: string;
        newRecord: string;
        survivalScore: string;
        grazeScore: string;
        plasmaScore: string;
        totalScore: string;
        scoreConversion: string;
        extracting: string;
        complete: string;
        blueData: string;
        nextTrack: string;
        upgrade: string;
        spendResources: string;
        retry: string;
        abort: string;
        skip: string;
    };
    gameOver: {
        title: string;
        survivalTime: string;
        finalScore: string;
        restart: string;
        exit: string;
    };
    musicSelect: {
        title: string;
        import: string;
        importFile: string;
        back: string;
        play: string;
        delete: string;
        noTracks: string;
        confirmDelete: string;
        confirmDeleteMessage: string;
        systemText: string;
        noAudio: string;
        reqAudio: string;
        abortSeq: string;
        highScore: string;
        maxSurvival: string;
        tip: string;
        importBtn: string;
    };
    settings: {
        title: string;
        language: string;
        displayConfig: string;
        audioConfig: string;
        fullscreen: string;
        enabled: string;
        disabled: string;
        masterVolume: string;
        bgmVolume: string;
        sfxVolume: string;
        resolution: string;
        back: string;
        confirm: string;
        achievements: string;
        controls: string;
        resetData: string;
        resetTitle: string;
        resetMessage: string;
        resetConfirmBtn: string;
        cancel: string;
    };

    achievementsMenu: {
        title: string;
        unlocked: string;
        close: string;
    };
    achievementData: Record<string, { title: string; description: string }>;

    generate: {
        title: string;
        promptPlaceholder: string;
        generateBtn: string;
        generating: string;
        back: string;
    };
    starmap: Record<string, { title: string; desc: string }>;
    tutorial: {
        alert: string;
        tag: string;
        graze: string;
        online: string;
        desc1: string;
        desc2_pre: string;
        desc2_heat: string;
        desc2_mid: string;
        desc2_score: string;
        desc2_post: string;
        desc3: string;
        acknowledge: string;
        intro: {
            title: string;
            movementTitle: string;
            movementDesc: string;
            scoringTitle: string;
            scoringDesc: string;
            engage: string;
        };
        systems: {
            heatTitle: string;
            heatDesc: string;
            freezeTitle: string;
            freezeDesc: string;
            gearTitle: string;
            gearDesc: string;
            flashTitle: string;
            flashDesc: string;
            plasmaTitle: string;
            plasmaDesc: string;
            plasmaTransferTitle: string;
            plasmaTransferDesc: string;
            overloadTitle: string;
            overloadDesc: string;
            starMapIntroTitle: string;
            starMapIntroDesc: string;
            dataExtractorInitTitle: string;
            dataExtractorInitDesc: string;
        };
    };
    starmapNodes: Record<string, { title: string; desc: string }>;
};
