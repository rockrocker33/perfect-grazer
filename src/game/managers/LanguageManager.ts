

export type Language = 'en' | 'zh' | 'ja';

type Translations = {
    menu: {
        start: string;
        settings: string;
        quit: string;
        upgrade: string; // If used
        generate: string;
    };
    hud: {
        survivalTime: string;
        heat: string;
        score: string;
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
        back: string;
        play: string;
        delete: string;
        noTracks: string;
        confirmDelete: string;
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
        resolution: string;
        back: string;
        confirm: string;
        achievements: string;
        controls: string;
        resetData: string;
        resetTitle: string;
        resetMessage: string;
        resetConfirmBtn: string;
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
        };
    };
    starmapNodes: {
        grazer: { title: string; desc: string };
        speed: { title: string; desc: string };
        heatDecay: { title: string; desc: string };
        grazeRange: { title: string; desc: string };
        passive: { title: string; desc: string };
        grazeScore: { title: string; desc: string };
        scoreRate: { title: string; desc: string };
        grazeHeat: { title: string; desc: string };
        heatMaintain: { title: string; desc: string };
        size: { title: string; desc: string };
        heatCapacity: { title: string; desc: string };
        heatMultiplier: { title: string; desc: string };
        plasmaTransfer: { title: string; desc: string };
    };
};

const translations: Record<Language, Translations> = {
    en: {
        menu: {
            start: "START MISSION",
            settings: "SYSTEM SETTINGS",
            quit: "TERMINATE",
            upgrade: "UPGRADE SHIP",
            generate: "GENERATE TRACK"
        },
        hud: {
            survivalTime: "SURVIVAL TIME",
            heat: "HEAT",
            score: "SCORE"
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
            import: "IMPORT MP3",
            back: "RETURN",
            play: "ENGAGE",
            delete: "DELETE",
            noTracks: "NO TRACKS FOUND",
            confirmDelete: "DELETE TRACK?"
        },
        settings: {
            title: "SYSTEM SETTINGS",
            language: "LANGUAGE",
            displayConfig: "DISPLAY CONFIGURATION",
            audioConfig: "AUDIO CONFIGURATION",
            fullscreen: "FULLSCREEN MODE",
            enabled: "ENABLED",
            disabled: "DISABLED",
            masterVolume: "MASTER VOLUME",
            resolution: "RESOLUTION",
            back: "RETURN",
            confirm: "CONFIRM",
            achievements: "ACHIEVEMENTS",
            controls: "CONTROLS",
            resetData: "RESET SAVE DATA",
            resetTitle: "DANGER: WIPE DATA?",
            resetMessage: "Are you sure you want to RESET ALL PROGRESS?\n\nThis will delete:\n• High Scores\n• Unlocked Skills\n• Music Data\n\nThis action CANNOT be undone.",
            resetConfirmBtn: "WIPE DATA"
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
        starmap: {
            Grazer: { title: "GRAZER", desc: "Unlock Graze System" },
            speed_1: { title: "Thrusters I", desc: "Move Speed +10%" },
            heat_1: { title: "Cooling I", desc: "Heat Decay +10%" },
            graze_1: { title: "Sensors I", desc: "Graze Range +15%" },
            heat_unlock: { title: "HEAT", desc: "Unlock Heat System" },
            heat_capacity_1: { title: "Heat Sink I", desc: "Max Heat +100%" },
            heat_capacity_2: { title: "Heat Sink II", desc: "Max Heat +100%" },
            heat_capacity_3: { title: "Heat Sink III", desc: "Max Heat +100%" },
            overload_unlock: { title: "Overload System", desc: "Unlock Overload Zone (900-1000%)" },
            heat_multiplier_1: { title: "Score Booster", desc: "Multiplier Gain +10%" }
        },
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
                scoringTitle: "SCORING",
                scoringDesc: "SURVIVE to earn points.\nGRAZE bullets to earn Score and Heat.\nHigh HEAT = Higher Score Multiplier!",
                engage: "ENGAGE SYSTEMS"
            },
            systems: {
                heatTitle: "SYSTEM UNLOCKED: HEAT",
                heatDesc: "Heat represents your kinetic energy!\nGraze bullets to build HEAT.\nHigh Heat increases your SCORE MULTIPLIER.\nHeat decays over time—keep grazing to maintain it!",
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
                overloadDesc: "The final heat bar (901-1000%) is now open!\nZone Color: DARK RED.\nHeat Gain: 50%.\nScore Bonus: +100% Multiplier.\nWARNING: Reaching 1000% triggers OVER HEAT (0 Heat reset)!"
            }
        },
        starmapNodes: {
            grazer: { title: 'GRAZER', desc: 'Unlock Graze System' },
            speed: { title: 'SPEED', desc: 'Increase Movement Speed' },
            heatDecay: { title: 'HEAT DECAY', desc: 'Slower Heat Decay' },
            grazeRange: { title: 'GRAZE RANGE', desc: 'Increase Graze Radius' },
            passive: { title: 'PASSIVE', desc: 'Passive Score Generation' },
            grazeScore: { title: 'GRAZE SCORE', desc: 'Increase Score from Grazing' },
            scoreRate: { title: 'SCORE RATE', desc: 'Increase Passive Score Rate' },
            grazeHeat: { title: 'GRAZE HEAT', desc: 'Increase Heat from Grazing' },
            heatMaintain: { title: 'HEAT MAINTAIN', desc: 'Extend Heat Duration' },
            size: { title: 'SIZE DOWN', desc: 'Reduce Hitbox Size' },
            heatCapacity: { title: 'HEAT CAPACITY', desc: 'Increase Max Heat' },
            heatMultiplier: { title: 'HEAT BOOSTER', desc: 'Score Multiplier based on Heat Level' },
            plasmaTransfer: { title: 'ENERGY CONVERSION', desc: 'Plasma turns bullets into Gold Orbs' },
        },
    },
    zh: {
        menu: {
            start: "開始任務",
            settings: "系統設定",
            quit: "離開遊戲",
            upgrade: "強化戰機",
            generate: "生成樂曲"
        },
        hud: {
            survivalTime: "存活時間",
            heat: "HEAT",
            score: "分數"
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
            import: "匯入 MP3",
            back: "返回",
            play: "出擊",
            delete: "刪除",
            noTracks: "未發現樂曲",
            confirmDelete: "確認刪除?"
        },
        settings: {
            title: "系統設定",
            language: "語言設定",
            displayConfig: "顯示設定",
            audioConfig: "音效設定",
            fullscreen: "全螢幕模式",
            enabled: "開啟",
            disabled: "關閉",
            masterVolume: "主音量",
            resolution: "解析度",
            back: "返回",
            confirm: "確認",
            achievements: "成就列表",
            controls: "按鍵配置",
            resetData: "重置存檔",
            resetTitle: "危險：清除資料？",
            resetMessage: "您確定要重置所有進度嗎？\n\n這將刪除：\n• 最高分數\n• 已解鎖技能\n• 音樂資料\n\n此操作無法復原。",
            resetConfirmBtn: "清除資料"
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
        starmap: {
            Grazer: { title: "GRAZER", desc: "解鎖擦彈系統" },
            speed_1: { title: "推進器 I", desc: "移動速度 +10%" },
            heat_1: { title: "冷卻系統 I", desc: "熱能衰退 +10%" },
            graze_1: { title: "傳感器 I", desc: "擦彈範圍 +15%" },
            heat_unlock: { title: "HEAT", desc: "解鎖熱能系統" },
            heat_capacity_1: { title: "散熱器擴充 I", desc: "熱能上限 +100%" },
            heat_capacity_2: { title: "散熱器擴充 II", desc: "熱能上限 +100%" },
            heat_capacity_3: { title: "散熱器擴充 III", desc: "熱能上限 +100%" },
            overload_unlock: { title: "過載系統", desc: "解鎖過載領域 (900-1000%)" },
            heat_multiplier_1: { title: "積分增幅", desc: "倍率成長幅度 +10%" }
        },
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
                scoringTitle: "得分機制",
                scoringDesc: "存活以持續獲得分數。\n擦彈 (Graze) 可獲得分數與熱能。\n高熱能 (HEAT) = 更高的分數倍率！",
                engage: "系統啟動"
            },
            systems: {
                heatTitle: "系統解鎖：熱能 (HEAT)",
                heatDesc: "熱能代表機體的動能！\n透過擦彈累積熱能。\n高熱能將大幅提升分數倍率。\n熱能會隨時間衰退—保持擦彈以維持熱度！",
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
                overloadDesc: '熱能槽最後階段 (901-1000%) 已解鎖！\n區域顏色：暗紅。\n熱能獲取：+50%。\n分數倍率：+100%。\n警告：達到 1000% 將觸發過熱 (熱能歸零)！'
            }
        },
    },
    ja: {
        menu: {
            start: "ミッション開始",
            settings: "システム設定",
            quit: "終了",
            upgrade: "機体強化",
            generate: "楽曲生成"
        },
        hud: {
            survivalTime: "生存時間",
            heat: "HEAT",
            score: "スコア"
        },
        gameOver: {
            title: "任務失敗",
            survivalTime: "生存時間",
            finalScore: "最終スコア",
            restart: "システム再起動",
            exit: "セッション終了"
        },
        musicSelect: {
            title: "楽曲選択",
            import: "MP3インポート",
            back: "戻る",
            play: "出撃",
            delete: "削除",
            noTracks: "楽曲が見つかりません",
            confirmDelete: "削除しますか？"
        },
        settings: {
            title: "システム設定",
            language: "言語設定",
            displayConfig: "画面設定",
            audioConfig: "オーディオ設定",
            fullscreen: "フルスクリーン",
            enabled: "有効",
            disabled: "無効",
            masterVolume: "主音量",
            resolution: "解像度",
            back: "戻る",
            confirm: "確認",
            achievements: "実績一覧",
            controls: "操作設定",
            resetData: "データリセット",
            resetTitle: "警告：データ消去",
            resetMessage: "すべての進捗をリセットしますか？\n\n以下が削除されます：\n• ハイスコア\n• 解放済みスキル\n• 楽曲データ\n\nこの操作は取り消せません。",
            resetConfirmBtn: "データ消去"
        },
        achievementsMenu: {
            title: "実績一覧",
            unlocked: "解除済み",
            close: "閉じる"
        },
        achievementData: {
            ACH_FIRST_DEATH: { title: "よい旅を！", description: "初めてゲームオーバーになる。" }
        },
        generate: {
            title: "ニューラル作曲",
            promptPlaceholder: "プロンプトを入力 (例: 高速テクノ)...",
            generateBtn: "生成開始",
            generating: "処理中...",
            back: "中止"
        },
        starmap: {
            Grazer: { title: "グレイザー", desc: "かするシステム解除" },
            speed_1: { title: "スラスター I", desc: "移動速度 +10%" },
            heat_1: { title: "冷却装置 I", desc: "熱減衰 +10%" },
            graze_1: { title: "センサー I", desc: "かすり範囲 +15%" },
            heat_unlock: { title: "ヒート", desc: "ヒートシステム解除" },
            heat_capacity_1: { title: "ヒートシンク I", desc: "最大ヒート +100%" },
            heat_capacity_2: { title: "ヒートシンク II", desc: "最大ヒート +100%" },
            heat_capacity_3: { title: "ヒートシンク III", desc: "最大ヒート +100%" },
            overload_unlock: { title: "オーバーロード", desc: "過負荷領域 (900-1000%) 解放" },
            heat_multiplier_1: { title: "スコアブースト", desc: "倍率上昇率 +10%" }
        },
        tutorial: {
            alert: "システム警告",
            tag: "新機能",
            graze: "グレイズ (GRAZE)",
            online: " システム起動。",
            desc1: "敵弾にかすることエネルギーを吸収します。",
            desc2_pre: "グレイズで ",
            desc2_heat: "ヒート",
            desc2_mid: " と ",
            desc2_score: "スコア",
            desc2_post: " が上昇します。",
            desc3: "ハイリスク・ハイリターン。",
            acknowledge: "了解",
            intro: {
                title: "システム初期化",
                movementTitle: "移動操作",
                movementDesc: "W A S D または矢印キーで操作します。\n弾幕を回避してください。当たり判定は機体中央の青いコアのみです。",
                scoringTitle: "スコアシステム",
                scoringDesc: "生存するだけでスコアが入ります。\nグレイズ（かすり）でスコアと熱（ヒート）を獲得。\n高ヒート状態 = スコア倍率アップ！",
                engage: "システム起動"
            },
            systems: {
                heatTitle: "システム解除：ヒート",
                heatDesc: "ヒートは機体の運動エネルギーです！\n弾にかすってヒートを溜めろ。\nヒートが高いほどスコア倍率が上昇します。\nヒートは時間とともに減少します。攻め続けろ！",
                freezeTitle: "システム解除：フリーズ",
                freezeDesc: "[L] キーで時間凍結を発動。\n弾と自機の速度を劇的に遅くします。\n効果は3秒間。\n不可避な弾幕を切り抜ける切り札です！",
                gearTitle: "システム解除：マニュアルギア",
                gearDesc: "[マウスホイール] または [ ] / [ [] でギアチェンジ。\n低速ギア：精密操作（遅）。\n高速ギア：高速移動（速）。\n状況に応じてギアを使い分けろ！",
                flashTitle: "システム解除：フラッシュ",
                flashDesc: "[K] キーでテレポート。\nヒート30%消費。\n縮小して前方にワープし、弾幕をすり抜けます。\n着地地点の弾は消去されます！",
                plasmaTitle: 'PLASMA (F)',
                plasmaDesc: '消費熱で弾幕を消去',
                plasmaTransferTitle: 'エネルギー変換',
                plasmaTransferDesc: 'Plasmaは弾丸を金のオーブに変える',
                overloadTitle: 'システム解除：オーバーロード',
                overloadDesc: '最終ヒート段階 (901-1000%) が開放されました！\nゾーン色：ダークレッド。\nヒート取得：+50%。\nスコア倍率：+100%。\n警告：1000%に達するとオーバーヒート (0にリセット) します！'
            }
        }
    }
};

interface LanguageState {
    currentLanguage: Language;
    t: Translations;
    setLanguage: (lang: Language) => void;
}

// Facade Hook: Wraps GameSaveStore for language logic
import { useGameSaveStore } from './GameSaveStore';

export const useLanguageStore = (): LanguageState => {
    const currentLanguage = useGameSaveStore(state => state.settings.language);
    const setSettings = useGameSaveStore(state => state.setSettings);

    // Derived state
    const t = translations[currentLanguage];

    const setLanguage = (lang: Language) => {
        setSettings({ language: lang });
    };

    return { currentLanguage, t, setLanguage };
};

export const languages: { code: Language; label: string }[] = [
    { code: 'en', label: 'ENGLISH' },
    { code: 'zh', label: '繁體中文' },
    { code: 'ja', label: '日本語' }
];
