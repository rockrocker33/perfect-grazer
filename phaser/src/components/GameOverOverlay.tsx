import React, { useState, useEffect } from 'react';
import { RotateCcw, LogOut, Triangle } from 'lucide-react';
import { useGameSaveStore } from '../game/managers/GameSaveStore';
import { musicManager } from '../game/audio/MusicManager';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { StatsHelper } from '../game/data/StatsHelper';

export const GameOverOverlay: React.FC = () => {
    const { t } = useLanguageStore();
    const saveScore = useGameSaveStore(state => state.saveScore);
    const addResources = useGameSaveStore(state => state.addResources);
    const [visible, setVisible] = useState(false);
    const [survivalTime, setSurvivalTime] = useState<number>(0);
    const [score, setScore] = useState<number>(0);
    const [earnedResources, setEarnedResources] = useState<number>(0);

    // ... (effects)

    useEffect(() => {
        const handleGameOver = (e: CustomEvent) => {
            const sTime = e.detail?.survivalTime || 0;
            const finalScore = e.detail?.score || 0;
            setSurvivalTime(sTime);
            setScore(finalScore);
            setVisible(true);

            // CALCULATE RESOURCES
            const threshold = StatsHelper.getDataThreshold();
            const efficiency = StatsHelper.getDataEfficiency();

            // Base Drops (Blue)
            const baseDrops = Math.floor(finalScore / threshold) + 1;
            let earnedBlue = baseDrops;

            // Efficiency Check (Probability for double drops)
            // For each drop, check if we get an extra one
            for (let i = 0; i < baseDrops; i++) {
                if (Math.random() < efficiency) {
                    earnedBlue++;
                }
            }

            setEarnedResources(earnedBlue);

            // SAVE SCORE & RESOURCES
            const trackId = musicManager.getCurrentTrackId() || 'procedural';
            saveScore(trackId, finalScore, sTime);

            if (earnedBlue > 0) addResources('blue', earnedBlue);

            // Advanced Converters
            if (StatsHelper.isYellowConverterUnlocked()) {
                // Logic: High score = chance for Yellow? 
                // Placeholder: 1 Yellow per 5000 score
                const yellow = Math.floor(finalScore / 5000);
                if (yellow > 0) addResources('yellow', yellow);
            }

            if (StatsHelper.isRedConverterUnlocked()) {
                // Placeholder: 1 Red per 10000 score
                const red = Math.floor(finalScore / 10000);
                if (red > 0) addResources('red', red);
            }
        };

        const handleGameStart = () => {
            setVisible(false);
        };

        const handleReturnMenu = () => {
            setVisible(false);
        };

        window.addEventListener('game:over', handleGameOver as EventListener);
        window.addEventListener('game:start', handleGameStart);
        window.addEventListener('game:return-menu', handleReturnMenu);

        return () => {
            window.removeEventListener('game:over', handleGameOver as EventListener);
            window.removeEventListener('game:start', handleGameStart);
            window.removeEventListener('game:return-menu', handleReturnMenu);
        };
    }, []);

    // Format time
    const mins = Math.floor(survivalTime / 60000);
    const secs = Math.floor((survivalTime % 60000) / 1000);
    const ms = Math.floor((survivalTime % 1000) / 10);

    const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;

    if (!visible) return null;

    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
            {/* Cyberpunk Frame */}
            <div className="relative p-12 bg-gray-900/90 border-4 border-cyan-500 rounded-lg shadow-[0_0_50px_rgba(6,182,212,0.5)] flex flex-col items-center gap-8 max-w-2xl w-full">

                {/* Glitch Tech Corners - REMOVED */}

                {/* Title */}
                <h1 className="cyber-title text-8xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-magenta-500 via-white to-cyan-500 animate-pulse">
                    {t.gameOver.title}
                </h1>

                {/* Scanned Data */}
                <div className="flex flex-col gap-2 w-full">
                    <div className="font-mono text-cyan-400 text-xl tracking-widest border-b border-cyan-500/50 pb-2 w-full text-center">
                        {t.gameOver.survivalTime}: <span className="text-white font-bold">{timeStr}</span>
                    </div>
                    <div className="font-mono text-magenta-500 text-2xl tracking-widest pb-2 w-full text-center font-black drop-shadow-[0_0_10px_rgba(235,10,250,0.8)]">
                        {t.gameOver.finalScore}: <span className="text-white">{score.toLocaleString()}</span>
                    </div>

                    {/* Resources Earned */}
                    {earnedResources > 0 && (
                        <div className="flex items-center justify-center gap-2 mt-2 animate-bounce">
                            <span className="text-blue-400 font-mono text-lg">+{earnedResources}</span>
                            <Triangle className="text-blue-500 fill-blue-500 drop-shadow-[0_0_8px_rgba(59,130,246,0.8)]" size={24} />
                        </div>
                    )}
                </div>

                {/* Instructions */}
                <div className="flex flex-col gap-4 w-full mt-4">
                    {/* Restart */}
                    <div
                        onClick={() => window.dispatchEvent(new CustomEvent('game:trigger-restart'))}
                        className="flex items-center justify-between p-4 bg-white/5 rounded border border-white/10 group hover:border-cyan-400 hover:bg-cyan-900/20 transition-all cursor-pointer"
                    >
                        <div className="flex items-center gap-4">
                            <div className="p-2 bg-gray-800 rounded text-cyan-400 font-mono font-bold text-xl border border-gray-600">R</div>
                            <span className="text-lg text-gray-300 font-mono group-hover:text-white">{t.gameOver.restart}</span>
                        </div>
                        <RotateCcw className="text-gray-500 group-hover:text-cyan-400 animate-spin-slow" />
                    </div>

                    {/* Exit */}
                    <div
                        onClick={() => window.dispatchEvent(new CustomEvent('game:trigger-exit'))}
                        className="flex items-center justify-between p-4 bg-white/5 rounded border border-white/10 group hover:border-red-400 hover:bg-red-900/20 transition-all cursor-pointer"
                    >
                        <div className="flex items-center gap-4">
                            <div className="p-2 bg-gray-800 rounded text-red-500 font-mono font-bold text-xl border border-gray-600">E</div>
                            <span className="text-lg text-gray-300 font-mono group-hover:text-white">{t.gameOver.exit}</span>
                        </div>
                        <LogOut className="text-gray-500 group-hover:text-red-500" />
                    </div>
                </div>

                {/* Scanline Decoration */}
                <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-50 bg-[length:100%_2px,3px_100%] opacity-20" />
            </div>
        </div>
    );
};
