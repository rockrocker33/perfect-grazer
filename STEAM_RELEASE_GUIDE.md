# Perfect Grazer — Steam 打包上架預備指南

本專案已完成 Steam 桌面端（Electron + Steamworks）的基礎打包架構與 20 個成就對接。

## 已準備好的項目
1. **Vite 相對路徑與拆包**（`vite.config.ts`）：已設 `base: './'` 確保 `file://` 本機載入不破圖，並將 `phaser`、`tone`、`react-vendor` 獨立拆包。
2. **Electron 桌面殼層**（`electron/main.cjs`、`electron/preload.cjs`）：
   - 自動支援 Steam Overlay（安裝 `steamworks.js` 後自動啟用）、關閉背景節流、允許即時音效啟動。
   - 主選單「離開遊戲」與系統設定「全螢幕」皆透過 `SteamBridge`（`src/game/managers/SteamBridge.ts`）原生對接桌面視窗。
3. **打包設定檔**（`electron-builder.json`）與開發用 AppID 佔位檔（`steam/steam_appid.txt`，預設 `480`）。

## 上架前打包步驟
1. 安裝桌面打包依賴（僅需執行一次）：
   ```bash
   npm install -D electron electron-builder
   npm install steamworks.js
   ```
2. 將 `steam/steam_appid.txt` 與 `electron/main.cjs` 中的 `480` 替換為您的正式 **Steam AppID**。
3. 執行打包指令產出 `release/win-unpacked`（可直接用 SteamPipe 上傳的資料夾）：
   ```bash
   npm run build:steam
   ```
4. 在 Steamworks 後台「統計與成就 (Stats & Achievements)」建立以下 **20 個成就 API 名稱**（與遊戲內完全一致）：
   - `ACH_FIRST_DEATH` — 一路順風！
   - `ACH_FIRST_CLEAR` — 初出茅廬
   - `ACH_GRAZE_50` — 刀尖漫舞
   - `ACH_GRAZE_200` — 彈幕美容師
   - `ACH_HEAT_500` — 引擎發燙！
   - `ACH_OVERLOAD_ZONE` — 玩火自焚的邊緣
   - `ACH_FIRST_FLASH` — 瞬間移動的快感
   - `ACH_BEAT_FLASH_3` — 踩在節拍上的幽靈
   - `ACH_METEOR_BARRAGE` — 流星許願機
   - `ACH_FIRST_PLASMA` — 淨化全場！
   - `ACH_FIRST_FREEZE` — 時間暫停！
   - `ACH_GEAR_SHIFTER` — 秋名山駕駛員
   - `ACH_MEGA_LASER` — 軌道砲發射！
   - `ACH_FIRST_TEN_NODES` — 科技樹萌芽
   - `ACH_YELLOW_AGE` — 黃金時代
   - `ACH_RED_AGE` — 赤色警戒
   - `ACH_HALF_STARMAP` — 神經網路擴張中
   - `ACH_STAGE_10_CLEAR` — 半程制霸
   - `ACH_ALL_STARMAP` — 全知研究員
   - `ACH_STAGE_20_CLEAR` — 世界盡頭的見證者（設為 **Hidden / 隱藏成就**）
