import React, { useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { StarMap } from './components/StarMap';
import { LevelEditorScreen } from './components/level-editor/LevelEditorScreen';

import { MainMenu } from './components/MainMenu';
import { MusicSelectMenu } from './components/MusicSelectMenu';
import { SettingsMenu } from './components/SettingsMenu';
import { GenerateMusicMenu } from './components/GenerateMusicMenu';
import { AudioBorder } from './components/AudioBorder';
import { useGameSaveStore } from './game/managers/GameSaveStore';
import { useLanguageStore } from './game/managers/LanguageManager';
import { useGameStore } from './game/managers/HeatManager';
import { musicManager } from './game/audio/MusicManager';
import { AchievementToast } from './components/AchievementToast';
import { ConfirmationModal } from './components/common/ConfirmationModal';
import './App.css';

console.log("App Module Loaded");

type ViewState = 'MENU' | 'GAME' | 'UPGRADE' | 'SETTINGS' | 'GENERATE' | 'MUSIC_SELECT' | 'LEVEL_EDITOR';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  constructor(props: any) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error: any) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center w-full h-screen bg-black text-red-500 p-10 font-mono z-50 absolute">
          <h1 className="text-4xl mb-4">SYSTEM FAILURE</h1>
          <p className="mb-4">CRITICAL ERROR DETECTED</p>
          <pre className="bg-gray-900 p-4 rounded mb-8 border border-red-900 max-w-2xl overflow-auto text-xs">
            {this.state.error?.toString()}
          </pre>
          <button
            onClick={() => {
              if (confirm("WIPE SAVE DATA?")) { localStorage.clear(); window.location.reload(); }
            }}
            className="px-6 py-3 border border-red-500 hover:bg-red-900 uppercase"
          >
            EMERGENCY RESET
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  console.log("App Component Rendering...");
  const [view, setView] = useState<ViewState>('MENU');
  const [isLoading, setIsLoading] = useState(true); // Pre-initialization State
  const [showQuitModal, setShowQuitModal] = useState(false);
  const [returnToSettlement, setReturnToSettlement] = useState(false); // Navigation State

  // Audio sync with heat
  const heat = useGameStore(state => state.heat);
  const settings = useGameSaveStore(state => state.settings);

  // Apply Saved Settings on Mount
  React.useEffect(() => {
    console.log("Applying Saved Settings...");
    musicManager.setMasterVolume(settings.masterVolume / 100);
    musicManager.setBGMVolume(settings.bgmVolume / 100);
    musicManager.setSFXVolume(settings.sfxVolume / 100);
    // Fullscreen cannot be forced automatically due to browser policy
  }, []); // Run once

  React.useEffect(() => {
    try {
      console.log("Syncing Heat to MusicManager...");
      musicManager.setIntensity(heat);
    } catch (e) {
      console.error("MusicManager Sync Failed:", e);
    }
  }, [heat]);

  // Init Store
  React.useEffect(() => {
    useGameSaveStore.getState().syncWithDefinitions();
  }, []);

  // Global Event Listener for Game Over -> Menu
  React.useEffect(() => {
    const onReturn = () => setView('MENU');
    window.addEventListener('game:return-menu', onReturn);
    return () => window.removeEventListener('game:return-menu', onReturn);
  }, []);

  // Navigation Handlers
  const handleStartGame = () => {
    setReturnToSettlement(false); // Reset
    setView('MUSIC_SELECT');
  };

  const handleUpgradeFromMenu = () => {
    setReturnToSettlement(false);
    setView('UPGRADE');
  };

  const handleUpgradeFromGame = () => {
    setReturnToSettlement(true);
    setView('UPGRADE');
  };

  const handleCloseUpgrade = () => {
    if (returnToSettlement) {
      setView('GAME'); // Will use 'initialMode' prop to restore
    } else {
      setView('MENU');
    }
  };

  const handleSettings = () => {
    // alert("SYSTEM SETTINGS: ACCESS DENIED (Not Implemented Yet)"); // OLD
    setView('SETTINGS');
  };
  const handleQuit = () => {
    setShowQuitModal(true);
    musicManager.playUIClick();
  };

  const confirmQuit = () => {
    musicManager.playUIClick(); // Or a specific Quit Sound
    // Attempt close, or reset
    try {
      window.close();
    } catch (e) { console.log("Window close failed", e); }
    window.location.reload();
  };

  const handleBackToMenu = () => setView('MENU');

  const handleLevelEditor = () => {
    setView('LEVEL_EDITOR');
  };

  const { t } = useLanguageStore();

  return (
    <ErrorBoundary>
      <div className="relative w-full h-screen bg-black overflow-hidden select-none">
        <AchievementToast />

        {/* LOADING SCREEN (Splash) */}
        {isLoading && (
          <div className="absolute inset-0 z-[100] bg-black flex flex-col items-center justify-center font-mono text-white">
            <div className="w-16 h-16 border-4 border-t-cyan-500 border-r-transparent border-b-cyan-500 border-l-transparent rounded-full animate-spin mb-4" />
            <div className="text-xl tracking-widest animate-pulse">SYSTEM INITIALIZING...</div>
            <div className="text-xs text-gray-500 mt-2">Loading Assets & Engine</div>
          </div>
        )}

        {/* PERSISTENT GAME CANVAS (Hidden when not in GAME view) */}
        {/* We keep it mounted to avoid initialization stutter */}
        <div className={view === 'GAME' ? "absolute inset-0 z-0" : "fixed inset-0 -z-50 opacity-0 pointer-events-none"}>
          <GameCanvas
            onReturnToMenu={handleBackToMenu}
            onUpgrade={handleUpgradeFromGame}
            initialMode={returnToSettlement ? 'SETTLEMENT' : 'PLAY'}
            isVisible={view === 'GAME'}
            onEngineReady={() => {
              // Buffer for visual smoothness (500ms)
              setTimeout(() => setIsLoading(false), 500);
            }}
          />
          {view === 'GAME' && <AudioBorder />}
        </div>

        {/* MENU VIEW */}
        {!isLoading && view === 'MENU' && (
          <>
            {/* Background Atmosphere (Optional: could run a dummy game instance behind it, or just static) */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-gray-900 via-black to-black z-0" />

            <MainMenu
              onStart={handleStartGame}
              onLevelEditor={handleLevelEditor}
              onOpenStarMap={handleUpgradeFromMenu}
              onSettings={handleSettings}
              onQuit={handleQuit}
            />
          </>
        )}

        {/* MUSIC SELECTION VIEW */}
        {view === 'MUSIC_SELECT' && (
          <MusicSelectMenu onStart={() => setView('GAME')} onClose={() => setView('MENU')} />
        )}

        {/* SETTINGS VIEW */}
        {view === 'SETTINGS' && (
          <SettingsMenu onClose={handleBackToMenu} />
        )}

        {/* GENERATE MUSIC VIEW */}
        {view === 'GENERATE' && (
          <GenerateMusicMenu onClose={handleBackToMenu} />
        )}

        {/* GAME VIEW PLACEHOLDER (Logic moved to Persistent Canvas above) */}
        {/* AudioBorder is handled in the persistent block if view === 'GAME' */}

        {/* LEVEL EDITOR VIEW */}
        {view === 'LEVEL_EDITOR' && (
          <LevelEditorScreen onClose={handleBackToMenu} />
        )}

        {/* UPGRADE VIEW (StarMap) */}
        {view === 'UPGRADE' && (
          <StarMap onClose={handleCloseUpgrade} />
        )}

      </div>

      <ConfirmationModal
        isOpen={showQuitModal}
        title={t.menu.exitTitle}
        message={t.menu.exitMessage}
        confirmLabel={t.menu.exitConfirm}
        cancelLabel={t.menu.cancel}
        isDanger={true}
        onCancel={() => {
          musicManager.playUIClick();
          setShowQuitModal(false);
        }}
        onConfirm={confirmQuit}
      />
    </ErrorBoundary>
  );
}

export default App;
