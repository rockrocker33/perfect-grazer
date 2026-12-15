/**
 * SteamBridge — Lightweight desktop / Steamworks integration bridge.
 * When running inside an Electron + Steamworks wrapper (via preload.cjs),
 * forwards achievement unlocks and window actions to the native layer.
 * In standard browser mode, safely no-ops without throwing.
 */

interface NativeDesktopAPI {
    isDesktop?: boolean;
    unlockAchievement?: (achievementId: string) => void;
    quitApp?: () => void;
    setFullscreen?: (enabled: boolean) => void;
}

declare global {
    interface Window {
        steamAPI?: NativeDesktopAPI;
    }
}

export const SteamBridge = {
    isDesktop(): boolean {
        return typeof window !== 'undefined' && Boolean(window.steamAPI?.isDesktop);
    },

    unlockAchievement(id: string): void {
        try {
            window.steamAPI?.unlockAchievement?.(id);
        } catch (err) {
            console.warn('[SteamBridge] Failed to sync achievement:', id, err);
        }
    },

    quitApp(): boolean {
        try {
            if (window.steamAPI?.quitApp) {
                window.steamAPI.quitApp();
                return true;
            }
        } catch (err) {
            console.warn('[SteamBridge] Failed to quit desktop app:', err);
        }
        return false;
    },

    setFullscreen(enabled: boolean): boolean {
        try {
            if (window.steamAPI?.setFullscreen) {
                window.steamAPI.setFullscreen(enabled);
                return true;
            }
        } catch (err) {
            console.warn('[SteamBridge] Failed to toggle desktop fullscreen:', err);
        }
        return false;
    },
};
