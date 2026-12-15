const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

// Optional Steamworks SDK hook (activates automatically once `steamworks.js` is installed)
let steamClient = null;
try {
  const steamworks = require('steamworks.js');
  // Replace 480 with your real Steam AppID before production release
  const appId = Number(process.env.STEAM_APP_ID || 480);
  steamClient = steamworks.init(appId);
  steamworks.electronEnableSteamOverlay();
  console.log('[Steam] Initialized Steamworks for AppID:', appId);
} catch {
  console.log('[Steam] Running in standalone desktop mode (steamworks.js not installed or Steam not running).');
}

// Required for smooth Web Audio + Phaser WebGL + Steam Overlay on Windows
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 1024,
    minHeight: 600,
    backgroundColor: '#000000',
    autoHideMenuBar: true,
    title: 'Perfect Grazer',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.on('steam:unlock-achievement', (_event, achievementId) => {
  if (!steamClient || typeof achievementId !== 'string') return;
  try {
    steamClient.achievement.activate(achievementId);
    console.log('[Steam] Achievement activated:', achievementId);
  } catch (err) {
    console.warn('[Steam] Achievement activation failed:', achievementId, err);
  }
});

ipcMain.on('app:quit', () => {
  app.quit();
});

ipcMain.on('app:set-fullscreen', (_event, enabled) => {
  if (mainWindow) {
    mainWindow.setFullScreen(Boolean(enabled));
  }
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
