import React, { useState, Suspense } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { StarMap } from './components/StarMap';

import { MainMenu } from './components/MainMenu';
import { MusicSelectMenu } from './components/MusicSelectMenu';
import { SettingsMenu } from './components/SettingsMenu';
import { useGameSaveStore } from './game/managers/GameSaveStore';
import { useLanguageStore } from './game/managers/LanguageManager';
import { useGameStore } from './game/managers/HeatManager';
import { musicManager } from './game/audio/MusicManager';
import { gamepadManager } from './game/managers/GamepadManager';
import BulletManager from './game/managers/BulletManager';
import { SteamBridge } from './game/managers/SteamBridge';
import { onboardingTelemetry } from './game/managers/OnboardingTelemetry';
import { AchievementToast } from './components/AchievementToast';
import { ConfirmationModal } from './components/common/ConfirmationModal';
import './App.css';

// Lazy-load secondary editor/composer screens for faster startup
const LevelEditorScreen = React.lazy(() =>
  import('./components/level-editor/LevelEditorScreen').then(m => ({ default: m.LevelEditorScreen }))
);
const GenerateMusicMenu = React.lazy(() =>
  import('./components/GenerateMusicMenu').then(m => ({ default: m.GenerateMusicMenu }))
);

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
  const [bootPhase, setBootPhase] = useState<'WAITING' | 'CRT_ON' | 'REVEALING' | 'DONE'>('WAITING');
  const [showQuitModal, setShowQuitModal] = useState(false);
  const [returnToSettlement, setReturnToSettlement] = useState(false); // Navigation State
  const [starMapReturnView, setStarMapReturnView] = useState<'MENU' | 'MUSIC_SELECT' | 'GAME'>('MENU');
  const [musicSelectInitialTrackId, setMusicSelectInitialTrackId] = useState<string | null>(null);
  const [musicSelectMode, setMusicSelectMode] = useState<'NORMAL' | 'TOKKUN99'>('NORMAL');

  // Audio sync with heat
  const heat = useGameStore(state => state.heat);
  const settings = useGameSaveStore(state => state.settings);

  // Apply Saved Settings on Mount
  React.useEffect(() => {
    console.log("Applying Saved Settings...");
    musicManager.setMasterVolume(settings.masterVolume / 100);
    musicManager.setBGMVolume(settings.bgmVolume / 100);
    musicManager.setSFXVolume(settings.sfxVolume / 100);
    BulletManager.VisualStyle = settings.bulletStyle || 'neon_energy';
    BulletManager.GlowIntensity = settings.bulletGlowIntensity ?? 70;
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

  // Init Store & Onboarding Telemetry immediately on boot
  React.useEffect(() => {
    useGameSaveStore.getState().syncWithDefinitions();
    onboardingTelemetry.initSession();
  }, []);

  // Boot Splash: Press Any Key -> Unlock Audio + Retro CRT Power-On Animation
  React.useEffect(() => {
    if (isLoading || bootPhase !== 'WAITING') return;

    let triggered = false;
    const triggerBoot = async (e?: Event) => {
      if (triggered) return;
      triggered = true;
      if (e && e.type === 'keydown') {
        e.preventDefault();
      }
      setBootPhase('CRT_ON');
      try {
        await musicManager.ensureReady();
        musicManager.playCrtPowerOn();
      } catch (err) {
        console.warn("Boot audio unlock failed:", err);
      }

      // Mount MainMenu right as the brief horizontal flash dissolves
      window.setTimeout(() => {
        setBootPhase('REVEALING');
      }, 170);

      // Clean up overlay after reveal completes
      window.setTimeout(() => {
        setBootPhase('DONE');
      }, 1100);
    };

    window.addEventListener('keydown', triggerBoot);
    window.addEventListener('pointerdown', triggerBoot);
    const unsubPad = gamepadManager.subscribeMenu((frame) => {
      if (frame.actions.length > 0) triggerBoot();
    });
    return () => {
      window.removeEventListener('keydown', triggerBoot);
      window.removeEventListener('pointerdown', triggerBoot);
      unsubPad();
    };
  }, [isLoading, bootPhase]);

  // Global Event Listener for Game Over -> Menu
  React.useEffect(() => {
    const onReturn = () => setView('MENU');
    window.addEventListener('game:return-menu', onReturn);
    return () => window.removeEventListener('game:return-menu', onReturn);
  }, []);

  // Navigation Handlers
  const handleStartGame = (mode: 'NORMAL' | 'TOKKUN99' = 'NORMAL') => {
    setReturnToSettlement(false); // Reset
    setMusicSelectInitialTrackId(null);
    setMusicSelectMode(mode);
    useGameStore.getState().setGameMode(mode);
    setView('MUSIC_SELECT');
  };

  const handleUpgradeFromMusicSelect = () => {
    setReturnToSettlement(false);
    setStarMapReturnView('MUSIC_SELECT');
    setView('UPGRADE');
  };

  const handleUpgradeFromGame = () => {
    setReturnToSettlement(true);
    setStarMapReturnView('GAME');
    setView('UPGRADE');
  };

  const handleCloseUpgrade = () => {
    if (returnToSettlement || starMapReturnView === 'GAME') {
      setView('GAME'); // Will use 'initialMode' prop to restore
    } else if (starMapReturnView === 'MUSIC_SELECT') {
      setView('MUSIC_SELECT');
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
    musicManager.playUIClick();
    if (SteamBridge.quitApp()) return;
    try {
      window.close();
    } catch (e) { console.log("Window close failed", e); }
    window.location.reload();
  };

  const handleBackToMenu = () => setView('MENU');

  const handleSelectTrackFromGame = () => {
    setReturnToSettlement(false);
    setMusicSelectInitialTrackId(null);
    const activeMode = useGameStore.getState().gameMode;
    setMusicSelectMode(activeMode === 'TOKKUN99' ? 'TOKKUN99' : 'NORMAL');
    setView('MUSIC_SELECT');
  };

  const handleRevealStage20 = () => {
    setReturnToSettlement(false);
    setMusicSelectInitialTrackId('20_ The End of the world_mp3');
    setMusicSelectMode('NORMAL');
    useGameStore.getState().setGameMode('NORMAL');
    setView('MUSIC_SELECT');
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
            onSelectTrack={handleSelectTrackFromGame}
            onUpgrade={handleUpgradeFromGame}
            initialMode={returnToSettlement ? 'SETTLEMENT' : 'PLAY'}
            isVisible={view === 'GAME'}
            onEngineReady={() => {
              // Buffer for visual smoothness (500ms)
              setTimeout(() => setIsLoading(false), 500);
            }}
          />
        </div>

        {/* MENU VIEW (Mounted only once CRT begins revealing so AudioContext is already unlocked) */}
        {!isLoading && view === 'MENU' && (bootPhase === 'REVEALING' || bootPhase === 'DONE') && (
          <div className={bootPhase === 'REVEALING' ? 'absolute inset-0 crt-menu-reveal' : 'absolute inset-0'}>
            {/* Background Atmosphere */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-gray-900 via-black to-black z-0" />

            <MainMenu
              onStart={handleStartGame}
              onSettings={handleSettings}
              onQuit={handleQuit}
            />
          </div>
        )}

        {/* PRE-BOOT BLACK SCREEN & RETRO CRT POWER-ON FLASH OVERLAY */}
        {!isLoading && bootPhase !== 'DONE' && (
          <div
            className={`fixed inset-0 z-[110] flex items-center justify-center overflow-hidden ${
              bootPhase === 'WAITING' ? 'bg-black cursor-pointer' : 'pointer-events-none'
            } ${bootPhase === 'CRT_ON' ? 'bg-black' : ''}`}
          >
            {bootPhase === 'WAITING' && (
              <div className="font-mono text-sm md:text-base tracking-[0.45em] text-white/80 uppercase animate-pulse select-none">
                PRESS ANY KEY
              </div>
            )}

            {(bootPhase === 'CRT_ON' || bootPhase === 'REVEALING') && (
              <>
                {/* Center Phosphor Flash Flare (Soft Radial Blur, no hard circle edge) */}
                <div className="crt-center-dot absolute w-36 h-16 rounded-full blur-md bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,1)_0%,rgba(255,255,255,0.7)_25%,rgba(34,211,238,0.35)_55%,rgba(34,211,238,0)_80%)]" />
                {/* Horizontal White CRT Beam -> Expands Vertically */}
                <div className="crt-line-flash w-full h-[3px] bg-white shadow-[0_0_18px_4px_rgba(255,255,255,0.95),0_0_45px_10px_rgba(34,211,238,0.65)]" />
                {/* Subtle CRT Scanlines during tube warm-up */}
                <div className="absolute inset-0 opacity-20 bg-[linear-gradient(transparent_50%,rgba(255,255,255,0.18)_50%)] bg-[length:100%_4px]" />
              </>
            )}
          </div>
        )}

        {/* MUSIC SELECTION VIEW */}
        {view === 'MUSIC_SELECT' && (
          <MusicSelectMenu
            menuMode={musicSelectMode}
            initialTrackId={musicSelectInitialTrackId}
            onStart={() => {
              setMusicSelectInitialTrackId(null);
              setView('GAME');
            }}
            onClose={() => {
              setMusicSelectInitialTrackId(null);
              useGameStore.getState().setGameMode('NORMAL');
              setView('MENU');
            }}
            onOpenStarMap={musicSelectMode === 'TOKKUN99' ? undefined : handleUpgradeFromMusicSelect}
          />
        )}

        {/* SETTINGS VIEW */}
        {view === 'SETTINGS' && (
          <SettingsMenu onClose={handleBackToMenu} />
        )}

        {/* GENERATE MUSIC VIEW */}
        {view === 'GENERATE' && (
          <Suspense fallback={null}>
            <GenerateMusicMenu onClose={handleBackToMenu} />
          </Suspense>
        )}

        {/* GAME VIEW PLACEHOLDER (Logic moved to Persistent Canvas above) */}
        {/* AudioBorder is handled in the persistent block if view === 'GAME' */}

        {/* LEVEL EDITOR VIEW */}
        {view === 'LEVEL_EDITOR' && (
          <Suspense fallback={null}>
            <LevelEditorScreen onClose={handleBackToMenu} />
          </Suspense>
        )}

        {/* UPGRADE VIEW (StarMap) */}
        {view === 'UPGRADE' && (
          <StarMap
            onClose={handleCloseUpgrade}
            onRevealStage20={handleRevealStage20}
          />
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
