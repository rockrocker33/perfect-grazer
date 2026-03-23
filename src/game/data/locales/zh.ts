import type { Translations } from './types';

export const zh: Translations = {
    menu: {
        start: "開始任務",
        settings: "系統設定",
        quit: "離開遊戲",
        upgrade: "強化戰機",
        generate: "生成樂曲",
        levelDesign: "關卡設計",
        starMap: "星圖系統",
        systemReady: "系統就緒",
        exitTitle: "中斷連線?",
        exitMessage: "確定要離開遊戲嗎？",
        exitConfirm: "確認離開",
        cancel: "取消"
    },
    hud: {
        survivalTime: "存活時間",
        heat: "HEAT",
        score: "分數",
        heatOffline: "熱能系統離線",
        overload: ">>> 系統過載 <<<",
        overdrive: ">>> 極限運轉 <<<",
        speedGear: "變速齒輪",
        skillFreeze: "凍結系統",
        skillPlasma: "電漿系統"
    },
    pause: {
        title: "暫停",
        resume: "繼續遊戲",
        restart: "重新開始",
        exit: "離開任務",
        restartConfirm: "確認重新開始?",
        restartMessage: "目前的關卡進度將會遺失。",
        exitConfirm: "確認離開?",
        exitMessage: "返回主選單？未儲存的進度將會遺失。"
    },
    settlement: {
        title: "任務結算",
        survivalTime: "存活時間",
        newRecord: "新紀錄",
        survivalScore: "存活分數",
        grazeScore: "擦彈分數",
        plasmaScore: "電漿分數",
        totalScore: "總分",
        scoreConversion: "分數轉換",
        extracting: "數據提取中...",
        complete: "提取完成",
        blueData: "藍色數據",
        nextTrack: "下一首",
        upgrade: "升級系統",
        spendResources: "花費資源",
        retry: "重試關卡",
        abort: "返回選單",
        skip: "按任意鍵跳過"
    },
    gameOver: {
        title: "任務失敗",
        survivalTime: "存活時間",
        finalScore: "最終分數",
        restart: "重啟系統",
        exit: "結束連線"
    },
    musicSelect: {
        title: "選擇樂曲",
        import: "匯入",
        importFile: "匯入音檔",
        back: "返回",
        play: "開始任務",
        delete: "刪除",
        noTracks: "未發現樂曲",
        confirmDelete: "確認刪除",
        confirmDeleteMessage: "確定要刪除此樂曲嗎？此動作無法復原。",
        systemText: "VINYL_SYSTEM_V2.0",
        noAudio: "無音頻數據",
        reqAudio: "系統需要音頻輸入。",
        abortSeq: "[ 中止程序 ]",
        highScore: "最高分數",
        maxSurvival: "最長存活",
        tip: "提示: 點擊「匯入 MP3」載入自定義樂曲",
        importBtn: "匯入"
    },
    settings: {
        title: "系統設定",
        language: "語言 (LANGUAGE)",
        displayConfig: "顯示設定",
        audioConfig: "音效設定",
        fullscreen: "全螢幕",
        enabled: "開啟",
        disabled: "關閉",
        masterVolume: "主音量",
        bgmVolume: "背景音樂",
        sfxVolume: "音效",
        resolution: "解析度",
        back: "返回",
        confirm: "確認",
        achievements: "成就列表",
        controls: "操作說明",
        resetData: "重置存檔",
        resetTitle: "重置進度?",
        resetMessage: "這將會永久刪除所有存檔與進度。此動作無法復原。",
        resetConfirmBtn: "刪除所有資料",
        cancel: "取消"
    },
    achievementsMenu: {
        title: "成就列表",
        unlocked: "已解鎖",
        close: "關閉"
    },
    achievementData: {
        ACH_FIRST_DEATH: { title: "一路順風！", description: "經歷第一次遊戲結束。" }
    },
    generate: {
        title: "神經網路作曲",
        promptPlaceholder: "輸入提示詞 (例如：高速鐵克諾)...",
        generateBtn: "開始生成",
        generating: "演算中...",
        back: "取消"
    },
    starmap: {},
    tutorial: {
        alert: "系統警報",
        tag: "新機制發現",
        graze: "擦彈系統 (GRAZE)",
        online: " 已上線。",
        desc1: "近距離掠過敵方子彈可吸收殘餘能量。",
        desc2_pre: "擦彈可增加 ",
        desc2_heat: "熱度",
        desc2_mid: " 與 ",
        desc2_score: "分數",
        desc2_post: "。",
        desc3: "高風險，高回報。",
        acknowledge: "收到",
        intro: {
            title: "系統初始化",
            movementTitle: "移動操作",
            movementDesc: "使用 W A S D 或方向鍵操作戰機。\n閃避彈幕。判定點為機體中央的青色核心。",
            scoringTitle: "傷害與得分機制",
            scoringDesc: "射擊傷害取決於你的生存時間與擦彈次數！\n持續擦彈將同時累積高額熱能 (HEAT)。\n熱能越高，造成的傷害倍率越驚人！",
            engage: "系統啟動"
        },
        systems: {
            heatTitle: "系統解鎖：熱能 (HEAT)",
            heatDesc: "熱能代表機體的動能！\n透過擦彈累積熱能。\n高熱能將大幅提升傷害倍率。\n熱能會隨時間衰退—保持擦彈以維持熱度！",
            freezeTitle: "系統解鎖：凍結 (FREEZE)",
            freezeDesc: "按下 [L] 發動時間凍結。\n大幅減緩子彈與自身速度。\n持續 3 秒。\n用於穿越無法閃避的彈幕！",
            gearTitle: "系統解鎖：手排檔 (GEAR)",
            gearDesc: "使用 [滑鼠滾輪] 或 [ ] / [ [] 換檔。\n低速檔：精密移動 (慢速)。\n高速檔：快速穿越 (高速)。\n根據彈幕密度切換合適檔位！",
            flashTitle: "系統解鎖：閃現 (FLASH)",
            flashDesc: "按下 [K] 進行短程傳送。\n消耗 30% 熱能。\n縮小並向前穿越彈幕。\n落地點將自動消除子彈！",
            plasmaTitle: 'PLASMA (F)',
            plasmaDesc: '消耗熱能清除彈幕',
            plasmaTransferTitle: '能量轉換',
            plasmaTransferDesc: 'Plasma 將子彈轉化為黃金光球',
            overloadTitle: '系統解鎖：超載運轉',
            overloadDesc: '熱能槽最後階段 (901-1000%) 已解鎖！\n區域顏色：暗紅。\n熱能獲取：+50%。\n傷害倍率：+100%。\n警告：達到 1000% 將觸發過熱 (熱能歸零)！',
            starMapIntroTitle: "科研系統上線",
            starMapIntroDesc: "歡迎來到科研網絡。\n\n解鎖 [數據收集器] 節點以開始從戰鬥中收集研究數據。\n\n(選擇中央閃爍的節點進行解鎖！)",
            dataExtractorInitTitle: "數據收集模組初始化",
            dataExtractorInitDesc: "數據提取演算法已上線。\n\n現在可從戰鬥數據中生成 [藍色數據]。\n\n執行高技巧操作以生成研究數據。\n\n(數據將在結算階段開始時根據您的戰鬥表現進行處理與發放。)"
        }
    },
    starmapNodes: {
        Grazer: { title: "GRAZER", desc: "解鎖擦彈系統" },
        heat_unlock: { title: "HEAT", desc: "解鎖熱能系統" },
        burst_unlock: { title: "PLASMA", desc: "解鎖 PLASMA 系統" },
        flash_unlock: { title: "FLASH", desc: "解鎖 FLASH 系統" },
        freeze_unlock: { title: "FREEZE", desc: "解鎖 FREEZE 系統" },
        unlock_gear: { title: "手排檔", desc: "解鎖手排檔與 2-3 檔" }, // Translation guess
        data_extractor: { title: "數據收集器", desc: "解鎖藍色數據收集" },
        data_extractor_yellow: { title: "高級數據收集器", desc: "解鎖黃色方塊資源" },
        data_extractor_red: { title: "進階數據收集器", desc: "解鎖紅色五角資源" },
        extraction_efficiency_1: { title: "效率優化 I", desc: "轉換比率 -10%" },
        extraction_efficiency_2: { title: "效率優化 II", desc: "轉換比率 -10%" },
        extraction_efficiency_yellow_1: { title: "高級效率優化 I", desc: "黃色方塊轉換 -10%" },
        extraction_efficiency_yellow_2: { title: "高級效率優化 II", desc: "黃色方塊轉換 -10%" },
        extraction_efficiency_red_1: { title: "進階效率優化 I", desc: "紅色資源轉換 -10%" },
        extraction_efficiency_red_2: { title: "進階效率優化 II", desc: "紅色資源轉換 -10%" },
        plasma_duplicate: { title: "複製轉換", desc: "雙重光球機率 +20%" },
        plasma_duplicate_2: { title: "複製轉換 II", desc: "三重光球機率 +20%" },
        plasma_score_1: { title: "提升光點得分 I", desc: "光球得分 +500" },
        plasma_score_2: { title: "提升光點得分 II", desc: "光球得分 +2500" },
        plasma_score_3: { title: "提升光點得分 III", desc: "光球得分 +5000" },
        plasma_gem: { title: "寶石轉換", desc: "光球轉換寶石(5萬分)機率 +5%" },
        overload_unlock: { title: "過載系統", desc: "解鎖過載領域 (900-1000%)" },
        flash_window: { title: "連擊窗口", desc: "判定時間 +0.1秒" },
        flash_window_2: { title: "連擊窗口 II", desc: "判定時間 +0.2秒" },
        flash_safety: { title: "閃現安全", desc: "安全判定提前 +0.1秒" },
        flash_discount_1: { title: "閃現節能 I", desc: "連擊消耗 -0.5%" },
        flash_discount_2: { title: "閃現節能 II", desc: "連擊消耗 -0.5%" },
        flash_score_1: { title: "閃現得分 I", desc: "連擊得分 +2%" },
        flash_score_2: { title: "閃現得分 II", desc: "連擊得分 +2%" },

        unlock_ice_fire: { title: "冰與火", desc: "凍結期間擦彈熱能 +50%" },
        unlock_beat_flash: { title: "節奏閃現", desc: "解鎖 Flash Combo" },
        plasma_unlock_transfer: { title: "能量轉換", desc: "Plasma 將子彈轉化為黃金光球" },

        size_reduction_1: { title: "微型化 I", desc: "體積 -15% / 判定點 7px" },
        size_reduction_2: { title: "微型化 II", desc: "體積 -10% / 判定點 -1" },
        size_reduction_3: { title: "微型化 III", desc: "體積 -10% / 判定點 -1" },

        unlock_gear_1: { title: "低速檔", desc: "解鎖 1 檔 (精密機動)" },
        unlock_gear_4: { title: "高速檔 I", desc: "解鎖 4 檔 (高速巡航)" },
        unlock_gear_5: { title: "高速檔 II", desc: "解鎖 5 檔 (極速過載)" },

        heat_1: { title: "Warmer I", desc: "熱能衰退 +10%" },
        heat_decay_2: { title: "熱防護 II", desc: "熱能衰退 -1/s" },
        heat_decay_3: { title: "熱防護 III", desc: "熱能衰退 -1/s" },
        heat_decay_4: { title: "熱防護 IV", desc: "熱能衰退 -1/s" },
        heat_decay_5: { title: "熱防護 V", desc: "熱能衰退 -1/s" },

        heat_maintain_1: { title: "穩定器 I", desc: "熱能維持 +0.5s" },
        heat_maintain_2: { title: "穩定器 II", desc: "熱能維持 +0.5s" },
        heat_maintain_3: { title: "穩定器 III", desc: "熱能維持 +0.5s" },
        heat_maintain_4: { title: "穩定器 IV", desc: "熱能維持 +0.5s" },
        heat_maintain_5: { title: "穩定器 V", desc: "熱能維持 +0.5s" },

        heat_capacity_1: { title: "HEAT Gauge EXTEND I", desc: "熱能上限 +100%" },
        heat_capacity_2: { title: "HEAT Gauge EXTEND II", desc: "熱能上限 +100%" },
        heat_capacity_3: { title: "HEAT Gauge EXTEND III", desc: "熱能上限 +100%" },

        heat_multiplier_1: { title: "積分增幅 I", desc: "倍率成長幅度 +10%" },
        heat_multiplier_2: { title: "積分增幅 II", desc: "倍率成長幅度 +10%" },
        heat_multiplier_3: { title: "積分增幅 III", desc: "倍率成長幅度 +10%" },
        heat_multiplier_4: { title: "積分增幅 IV", desc: "倍率成長幅度 +10%" },
        heat_multiplier_5: { title: "積分增幅 V", desc: "倍率成長幅度 +10%" },

        overload_multiplier_1: { title: "過載倍率 I", desc: "過載倍率 +50%" },
        overload_multiplier_2: { title: "過載倍率 II", desc: "過載倍率 +50%" },

        overload_dampener_1: { title: "阻尼器 I", desc: "過載熱能獲取 -10%" },
        overload_dampener_2: { title: "阻尼器 II", desc: "過載熱能獲取 -10%" },

        graze_1: { title: "傳感器 I", desc: "擦彈範圍 +5" },
        graze_range_2: { title: "傳感器 II", desc: "擦彈範圍 +5" },
        graze_range_3: { title: "傳感器 III", desc: "擦彈範圍 +5" },

        graze_score_1: { title: "擦彈射擊傷害 I", desc: "擦彈分數 +50" },
        graze_score_2: { title: "擦彈射擊傷害 II", desc: "擦彈分數 +100" },
        graze_score_3: { title: "擦彈射擊傷害 III", desc: "擦彈分數 +500" },
        graze_score_4: { title: "擦彈射擊傷害 IV", desc: "擦彈分數 +1000" },
        graze_score_5: { title: "擦彈射擊傷害 V", desc: "擦彈分數 +5000" },

        graze_heat_1: { title: "熱能增幅 I", desc: "擦彈熱能 +5" },
        graze_heat_2: { title: "熱能增幅 II", desc: "擦彈熱能 +5" },
        graze_heat_3: { title: "熱能增幅 III", desc: "擦彈熱能 +5" },
        graze_heat_4: { title: "熱能增幅 IV", desc: "擦彈熱能 +5" },
        graze_heat_5: { title: "熱能增幅 V", desc: "擦彈熱能 +5" },

        score_rate_1: { title: "時間射擊傷害 I", desc: "生存分數 +5/0.1s" },
        score_rate_2: { title: "時間射擊傷害 II", desc: "生存分數 +10/0.1s" },
        score_rate_3: { title: "時間射擊傷害 III", desc: "生存分數 +50/0.1s" },
        score_rate_4: { title: "時間射擊傷害 IV", desc: "生存分數 +100/0.1s" },
        score_rate_5: { title: "時間射擊傷害 V", desc: "生存分數 +500/0.1s" },

        // Plasma
        plasma_radius_1: { title: "Gigantic Plasma I", desc: "Plasma 半徑 +25" },
        plasma_radius_2: { title: "Gigantic Plasma II", desc: "Plasma 半徑 +50" },
        plasma_radius_3: { title: "Gigantic Plasma III", desc: "Plasma 半徑 +50" },

        plasma_duration_1: { title: "Stasic Field I", desc: "Plasma 時間 +250ms" },
        plasma_duration_2: { title: "Stasic Field II", desc: "Plasma 時間 +250ms" },
        plasma_duration_3: { title: "Stasic Field III", desc: "Plasma 時間 +250ms" },

        plasma_cost_1: { title: "高效核心 I", desc: "Plasma 消耗 -10" },
        plasma_cost_2: { title: "高效核心 II", desc: "Plasma 消耗 -10" },
        plasma_cost_3: { title: "高效核心 III", desc: "Plasma 消耗 -10" },

        // Flash
        flash_meteor: { title: "反擊流星", desc: "解鎖基本版 Flash 爆風流星" },
        flash_meteor_multiplier: { title: "流星增幅", desc: "反擊流星基礎得分倍率 +0.2" },

        // Time Thunder
        time_thunder: { title: "時間雷鳴", desc: "生存光彈隨機變異為雷電重擊 Boss，獲得 3.0 倍加成分數" },
        time_thunder_chance: { title: "雷暴頻率", desc: "雷鳴觸發機率 +5%" },
        time_thunder_multiplier: { title: "落雷過載", desc: "雷鳴加成倍率 +0.5" },

        overload_buster: { title: "過載衝擊", desc: "解鎖 1000% 時射擊巨型雷射的權限" },
        energy_recovery: { title: "能量回收", desc: "雷射發射後回復些微 Heat 值 (上限 250 點)" },

        flash_duration_1: { title: "相位轉移 I", desc: "無敵時間 +100ms" },
        flash_duration_2: { title: "相位轉移 II", desc: "無敵時間 +100ms" },
        flash_duration_3: { title: "相位轉移 III", desc: "無敵時間 +100ms" },

        flash_cost_1: { title: "躍傳引擎 I", desc: "Flash 消耗 -5" },
        flash_cost_2: { title: "躍傳引擎 II", desc: "Flash 消耗 -5" },
        flash_cost_3: { title: "躍傳引擎 III", desc: "Flash 消耗 -5" },

        // Freeze
        freeze_slow_1: { title: "絕對零度 I", desc: "Freeze 減速 +10%" },
        freeze_slow_2: { title: "絕對零度 II", desc: "Freeze 減速 +10%" },
        freeze_slow_3: { title: "絕對零度 III", desc: "Freeze 減速 +10%" },

        freeze_duration_1: { title: "深度凍結 I", desc: "時間 +1s / 冷卻 +1s" },
        freeze_duration_2: { title: "深度凍結 II", desc: "時間 +1s / 冷卻 +1s" },
        freeze_duration_3: { title: "深度凍結 III", desc: "時間 +1s / 冷卻 +1s" },

        freeze_cooldown_1: { title: "急速冷卻 I", desc: "冷卻 -1s (最低 3s)" },
        freeze_cooldown_2: { title: "急速冷卻 II", desc: "冷卻 -1s (最低 3s)" },
        freeze_cooldown_3: { title: "急速冷卻 III", desc: "冷卻 -1s (最低 3s)" },

        // Ice & Fire Upgrades
        ice_fire_heat_1: { title: "熱能增幅 I", desc: "冰火熱能獲取 +10%" },
        ice_fire_heat_2: { title: "熱能增幅 II", desc: "冰火熱能獲取 +10%" },
        ice_fire_score_1: { title: "霜寒字節 I", desc: "冰火分數倍率 +0.2x" },
        ice_fire_score_2: { title: "霜寒字節 II", desc: "冰火分數倍率 +0.4x" },

        freeze_heat_1: { title: "效能優化 I", desc: "Freeze 消耗 -10" },
        freeze_heat_2: { title: "效能優化 II", desc: "Freeze 消耗 -10" },
        freeze_heat_3: { title: "效能優化 III", desc: "Freeze 消耗 -10" },
    }
};
