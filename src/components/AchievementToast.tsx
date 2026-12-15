import React, { useState, useEffect, useRef } from 'react';
import { Trophy } from 'lucide-react';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { musicManager } from '../game/audio/MusicManager';

export const AchievementToast: React.FC = () => {
    const { t } = useLanguageStore();
    const [queue, setQueue] = useState<string[]>([]);
    const [currentId, setCurrentId] = useState<string | null>(null);
    const [isVisible, setIsVisible] = useState(false);
    const processingRef = useRef(false);

    // Listener
    useEffect(() => {
        const handleUnlock = (e: CustomEvent) => {
            const id = e.detail.id;
            setQueue(prev => [...prev, id]);
        };

        window.addEventListener('achievement-unlocked', handleUnlock as EventListener);
        return () => window.removeEventListener('achievement-unlocked', handleUnlock as EventListener);
    }, []);

    // Processor
    useEffect(() => {
        if (processingRef.current || queue.length === 0 || currentId) return;

        const processNext = async () => {
            processingRef.current = true;
            const nextId = queue[0];
            
            // Remove from queue immediately to prevent double processing
            setQueue(prev => prev.slice(1));
            setCurrentId(nextId);
            setIsVisible(true);
            
            // Play Achievement Unlock Chime
            musicManager.playBeatFlashSuccess();

            // Wait Display Time (3s)
            await new Promise(r => setTimeout(r, 3000));
            
            // Hide
            setIsVisible(false);
            
            // Wait Animation Out (500ms)
            await new Promise(r => setTimeout(r, 500));
            
            setCurrentId(null);
            processingRef.current = false;
        };

        processNext();
    }, [queue, currentId]);

    if (!currentId) return null;

    const info = t.achievementData[currentId];
    if (!info) return null; // Should not happen

    return (
        <div 
            className={`fixed top-4 right-4 z-[100] transition-all duration-500 transform ${
                isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
            }`}
        >
            <div className="bg-gray-900/95 border-l-4 border-yellow-500 rounded shadow-[0_0_20px_rgba(234,179,8,0.3)] p-4 flex items-center gap-4 max-w-sm backdrop-blur">
                <div className="bg-yellow-500/20 p-2 rounded-full text-yellow-500 shrink-0">
                    <Trophy size={24} />
                </div>
                <div>
                    <h4 className="text-yellow-500 text-xs font-bold tracking-widest uppercase mb-1">
                        {t.achievementsMenu.unlocked}
                    </h4>
                    <h3 className="text-white font-bold text-sm leading-tight">
                        {info.title}
                    </h3>
                    {/* Optional: Show Desc? Usually just title is enough for toast to not block view */}
                    {/* <p className="text-gray-400 text-xs mt-1">{info.description}</p> */}
                </div>
            </div>
        </div>
    );
};
