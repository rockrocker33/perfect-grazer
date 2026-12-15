const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('steamAPI', {
  isDesktop: true,
  unlockAchievement: (achievementId) => {
    if (typeof achievementId === 'string') {
      ipcRenderer.send('steam:unlock-achievement', achievementId);
    }
  },
  quitApp: () => {
    ipcRenderer.send('app:quit');
  },
  setFullscreen: (enabled) => {
    ipcRenderer.send('app:set-fullscreen', Boolean(enabled));
  },
});
