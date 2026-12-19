import React, { useState, useEffect, useRef } from 'react';
import { Trophy } from 'lucide-react';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { musicManager } from '../game/audio/MusicManager';

const SLIDE_IN_MS = 650;
const HOLD_MS = 5200;
const SLIDE_OUT_MS = 650;
const QUEUE_GAP_MS = 250;

export const AchievementToast: React.FC = () => {
    const { t } = useLanguageStore();
    const [queue, setQueue] = useState<string[]>([]);
    const [currentId, setCurrentId] = useState<string | null>(null);
    const [phase, setPhase] = useState<'ENTER' | 'SHOW' | 'EXIT'>('ENTER');
    const processingRef = useRef(false);
    const mountedRef = useRef(true);

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
        };
    }, []);

    // Listener
    useEffect(() => {
        const handleUnlock = (e: CustomEvent) => {
            const id = e.detail?.id;
            if (!id) return;
            setQueue(prev => [...prev, id]);
        };

        window.addEventListener('achievement-unlocked', handleUnlock as EventListener);
        return () => window.removeEventListener('achievement-unlocked', handleUnlock as EventListener);
    }, []);

    // Processor: Smooth slide-in from right edge -> generous hold -> smooth slide-back into edge
    useEffect(() => {
        if (processingRef.current || queue.length === 0 || currentId) return;

        const wait = (ms: number) => new Promise<void>(r => window.setTimeout(r, ms));
        const nextFrame = () => new Promise<void>(r => requestAnimationFrame(() => r()));

        const processNext = async () => {
            processingRef.current = true;
            const nextId = queue[0];

            // Pop from queue & mount off-screen on right edge
            setQueue(prev => prev.slice(1));
            setPhase('ENTER');
            setCurrentId(nextId);

            // Wait two animation frames so browser commits off-screen initial transform before sliding in
            await nextFrame();
            await nextFrame();
            if (!mountedRef.current) return;

            setPhase('SHOW');
            musicManager.playBeatFlashSuccess();

            // Hold long enough to comfortably read during intense combat
            await wait(SLIDE_IN_MS + HOLD_MS);
            if (!mountedRef.current) return;

            // Glide back into the right edge
            setPhase('EXIT');
            await wait(SLIDE_OUT_MS + QUEUE_GAP_MS);
            if (!mountedRef.current) return;

            processingRef.current = false;
            setCurrentId(null);
        };

        processNext();
    }, [queue, currentId]);

    if (!currentId) return null;

    const info = t.achievementData[currentId];
    if (!info) return null;

    const isShown = phase === 'SHOW';
    // Keep Omniscient Researcher (ACH_ALL_STARMAP) at bottom-right so it never obscures the Stage 20 decryption title
    const isBottomRight = currentId === 'ACH_ALL_STARMAP';

    return (
        <div
            className={
                isBottomRight
                    ? "fixed bottom-12 right-0 z-[120] pointer-events-none select-none overflow-hidden pr-3 py-1"
                    : "fixed bottom-12 left-0 z-[120] pointer-events-none select-none overflow-hidden pl-3 py-1"
            }
            aria-live="polite"
        >
            <div
                style={{
                    transitionProperty: 'transform, opacity',
                    transitionDuration: `${isShown ? SLIDE_IN_MS : SLIDE_OUT_MS}ms`,
                    transitionTimingFunction: isShown
                        ? 'cubic-bezier(0.16, 1, 0.3, 1)'
                        : 'cubic-bezier(0.4, 0, 1, 1)',
                    transform: isShown ? 'translateX(0)' : (isBottomRight ? 'translateX(115%)' : 'translateX(-115%)'),
                    opacity: isShown ? 1 : 0,
                }}
                className={
                    isBottomRight
                        ? "relative overflow-hidden bg-gray-950/95 border border-yellow-400/55 border-l-4 border-l-yellow-400 rounded-l-xl rounded-r-md shadow-[0_0_28px_rgba(234,179,8,0.35),0_8px_24px_rgba(0,0,0,0.75)] px-4 py-3.5 flex items-center gap-3.5 w-[330px] max-w-[90vw] backdrop-blur-md"
                        : "relative overflow-hidden bg-gray-950/95 border border-yellow-400/55 border-r-4 border-r-yellow-400 rounded-r-xl rounded-l-md shadow-[0_0_28px_rgba(234,179,8,0.35),0_8px_24px_rgba(0,0,0,0.75)] px-4 py-3.5 flex items-center gap-3.5 w-[330px] max-w-[90vw] backdrop-blur-md"
                }
            >
                <div className="bg-yellow-500/20 border border-yellow-400/40 p-2.5 rounded-full text-yellow-400 shrink-0 shadow-[0_0_12px_rgba(250,204,21,0.35)]">
                    <Trophy size={22} />
                </div>
                <div className="min-w-0 flex-1">
                    <h4 className="text-yellow-400 text-[10px] font-mono font-black tracking-[0.2em] uppercase mb-0.5">
                        {t.achievementsMenu.unlocked}
                    </h4>
                    <h3 className="text-white font-black text-sm leading-snug truncate">
                        {info.title}
                    </h3>
                    {info.description && (
                        <p className="text-slate-300/85 text-xs leading-snug mt-0.5 line-clamp-2">
                            {info.description}
                        </p>
                    )}
                </div>

                {/* Subtle bottom hold-duration progress bar */}
                <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-yellow-950/70">
                    <div
                        className="h-full bg-gradient-to-r from-yellow-400 via-amber-300 to-cyan-300 origin-left"
                        style={{
                            transitionProperty: 'transform',
                            transitionDuration: isShown ? `${HOLD_MS}ms` : '0ms',
                            transitionDelay: isShown ? `${SLIDE_IN_MS}ms` : '0ms',
                            transitionTimingFunction: 'linear',
                            transform: isShown ? 'scaleX(0)' : 'scaleX(1)',
                        }}
                    />
                </div>
            </div>
        </div>
    );
};
