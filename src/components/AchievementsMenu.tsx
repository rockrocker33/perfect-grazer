import React, { useEffect } from 'react';
import { X, Trophy, Lock } from 'lucide-react';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { musicManager } from '../game/audio/MusicManager';
import { ACHIEVEMENTS } from '../game/managers/AchievementManager';
import { useGameSaveStore } from '../game/managers/GameSaveStore';

interface AchievementsMenuProps {
    onClose: () => void;
}

export const AchievementsMenu: React.FC<AchievementsMenuProps> = ({ onClose }) => {
    const { t } = useLanguageStore();
    const { achievements } = useGameSaveStore();

    const handleClose = () => {
        musicManager.playUIClick();
        onClose();
    };

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                handleClose();
            }
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, []);

    const unlockedCount = ACHIEVEMENTS.filter(a => achievements.includes(a.id)).length;

    return (
        <div className="absolute inset-0 z-[70] flex items-center justify-center bg-black/90 backdrop-blur-sm">
            <div className="w-full max-w-4xl bg-gray-900 border-2 border-yellow-500 rounded-xl shadow-[0_0_50px_rgba(234,179,8,0.2)] flex flex-col max-h-[85vh]">

                {/* Header */}
                <div className="p-6 border-b border-yellow-900/50 flex justify-between items-center bg-gray-900 rounded-t-xl">
                    <div className="flex items-center gap-4">
                        <h2 className="text-2xl font-black italic text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500 tracking-tighter flex items-center gap-3">
                            <Trophy className="text-yellow-500" />
                            {t.achievementsMenu.title}
                        </h2>
                        <span className="px-2.5 py-0.5 rounded bg-yellow-950/70 border border-yellow-500/40 text-yellow-300 font-mono text-sm font-bold">
                            {unlockedCount} / {ACHIEVEMENTS.length}
                        </span>
                    </div>
                    <button onClick={handleClose} className="text-gray-400 hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-8 overflow-y-auto custom-scrollbar bg-black/80">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {ACHIEVEMENTS.map((ach) => {
                            const isUnlocked = achievements.includes(ach.id);
                            const info = t.achievementData[ach.id] || ach;
                            const isMasked = Boolean(ach.hidden && !isUnlocked);
                            return (
                                <div
                                    key={ach.id}
                                    className={`relative p-4 rounded-lg border-2 transition-all group ${isUnlocked
                                        ? 'bg-gray-800/80 border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                                        : 'bg-gray-900 border-gray-800 grayscale opacity-80'
                                        }`}
                                >
                                    <div className="flex items-start gap-4">
                                        {/* Icon Box */}
                                        <div className={`w-12 h-12 shrink-0 rounded flex items-center justify-center ${isUnlocked ? 'bg-cyan-500/20 text-cyan-400' : 'bg-gray-800 text-gray-600'
                                            }`}>
                                            {isUnlocked ? <Trophy size={24} /> : <Lock size={24} />}
                                        </div>

                                        {/* Text Info */}
                                        <div>
                                            <h3 className={`font-bold font-mono text-base leading-tight ${isUnlocked ? 'text-white' : 'text-gray-500'
                                                }`}>
                                                {isMasked ? t.achievementsMenu.hiddenTitle : info.title}
                                            </h3>
                                            <p className="text-xs text-gray-400 mt-2 font-mono leading-relaxed">
                                                {isMasked ? t.achievementsMenu.hiddenDesc : info.description}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Unlocked Status Label */}
                                    {isUnlocked && (
                                        <div className="absolute top-2 right-2">
                                            <span className="text-[10px] font-bold text-cyan-500 border border-cyan-500/30 px-1 rounded bg-cyan-950/50">
                                                {t.achievementsMenu.unlocked}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-yellow-900/50 bg-gray-900 rounded-b-xl flex justify-center">
                    <button
                        onClick={handleClose}
                        className="px-12 py-3 bg-yellow-600 hover:bg-yellow-500 text-white rounded font-bold tracking-wider shadow-[0_0_20px_rgba(234,179,8,0.4)] transition-all"
                    >
                        {t.achievementsMenu.close}
                    </button>
                </div>
            </div>
        </div>
    );
};
