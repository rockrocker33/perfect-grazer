import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, LogOut } from 'lucide-react';
import { useLanguageStore } from '../game/managers/LanguageManager';

import { musicManager } from '../game/audio/MusicManager';
import { gamepadManager } from '../game/managers/GamepadManager';
import { ConfirmationModal } from './common/ConfirmationModal';

export const PauseMenu: React.FC = () => {
    const { t } = useLanguageStore();
    const [visible, setVisible] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const openedAtRef = useRef<number>(0);

    // Confirmation State
    const [confirmState, setConfirmState] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        confirmLabel: string;
        isDanger: boolean;
        action: () => void;
    }>({
        isOpen: false,
        title: '',
        message: '',
        confirmLabel: 'CONFIRM',
        isDanger: false,
        action: () => { }
    });

    useEffect(() => {
        const handlePause = () => {
            openedAtRef.current = performance.now();
            setVisible(true);
            setSelectedIndex(0); // Reset selection
            setConfirmState(prev => ({ ...prev, isOpen: false })); // Reset confirm dialog
        };
        const handleResume = () => {
            setVisible(false);
            setConfirmState(prev => ({ ...prev, isOpen: false }));
        };
        const handleGameStart = () => {
            setVisible(false); // Reset on start
            setConfirmState(prev => ({ ...prev, isOpen: false }));
        };

        window.addEventListener('game:pause', handlePause);
        window.addEventListener('game:resume', handleResume);
        window.addEventListener('game:start', handleGameStart);

        return () => {
            window.removeEventListener('game:pause', handlePause);
            window.removeEventListener('game:resume', handleResume);
            window.removeEventListener('game:start', handleGameStart);
        };
    }, []);

    const onResume = () => {
        window.dispatchEvent(new CustomEvent('game:trigger-resume'));
    };

    const onRestart = () => {
        setConfirmState({
            isOpen: true,
            title: t.pause.restartConfirm,
            message: t.pause.restartMessage,
            confirmLabel: t.pause.restart,
            isDanger: true,
            action: () => {
                setVisible(false);
                window.dispatchEvent(new CustomEvent('game:trigger-restart'));
            }
        });
        musicManager.playUIClick();
    };

    const onExit = () => {
        setConfirmState({
            isOpen: true,
            title: t.pause.exitConfirm,
            message: t.pause.exitMessage,
            confirmLabel: t.pause.exit,
            isDanger: true,
            action: () => {
                setVisible(false);
                window.dispatchEvent(new CustomEvent('game:trigger-exit'));
            }
        });
        musicManager.playUIClick();
    };

    // Keyboard Navigation
    useEffect(() => {
        if (!visible) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (confirmState.isOpen) return; // Allow Modal to handle input
            e.stopPropagation(); // Prevent game from handling these

            if (e.code === 'Escape' || e.key === 'Escape') {
                if (performance.now() - openedAtRef.current < 140) return;
                e.preventDefault();
                musicManager.playUIClick();
                onResume();
            } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
                setSelectedIndex(prev => (prev - 1 + 3) % 3);
                musicManager.playUIHover();
            } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
                setSelectedIndex(prev => (prev + 1) % 3);
                musicManager.playUIHover();
            } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'j' || e.key === 'J') {
                musicManager.playUIClick();
                if (selectedIndex === 0) onResume();
                if (selectedIndex === 1) onRestart();
                if (selectedIndex === 2) onExit();
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        const unsubscribeGamepad = gamepadManager.subscribeMenu((frame) => {
            if (confirmState.isOpen) return;
            for (const action of frame.actions) {
                if (action === 'up') {
                    setSelectedIndex(prev => (prev - 1 + 3) % 3);
                    musicManager.playUIHover();
                    return;
                }
                if (action === 'down') {
                    setSelectedIndex(prev => (prev + 1) % 3);
                    musicManager.playUIHover();
                    return;
                }
                if (action === 'confirm') {
                    musicManager.playUIClick();
                    if (selectedIndex === 0) onResume();
                    if (selectedIndex === 1) onRestart();
                    if (selectedIndex === 2) onExit();
                    return;
                }
                if (action === 'cancel' || action === 'pause') {
                    musicManager.playUIClick();
                    onResume();
                    return;
                }
            }
        });

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            unsubscribeGamepad();
        };
    }, [visible, selectedIndex, confirmState.isOpen]);

    if (!visible) return null;

    const getItemClass = (index: number) => {
        const isSelected = selectedIndex === index;
        return `w-full flex items-center justify-between p-4 rounded border transition-all ${isSelected
            ? 'bg-yellow-900/40 border-yellow-400 scale-105 shadow-[0_0_15px_rgba(250,204,21,0.3)]'
            : 'bg-white/5 border-white/10 hover:border-white/30'
            }`;
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 backdrop-blur-sm animate-fade-in">
            <div className="relative p-8 bg-gray-900/95 border-2 border-yellow-500 rounded-lg shadow-[0_0_50px_rgba(234,179,8,0.3)] flex flex-col items-center gap-6 w-80">

                {/* Title */}
                <h1 className="text-4xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">
                    {t.pause.title}
                </h1>

                <div className="w-full flex flex-col gap-3">
                    {/* Resume */}
                    <button
                        onClick={onResume}
                        onMouseEnter={() => { setSelectedIndex(0); musicManager.playUIHover(); }}
                        className={getItemClass(0)}
                    >
                        <span className={`font-mono font-bold ${selectedIndex === 0 ? 'text-white' : 'text-gray-300'}`}>{t.pause.resume}</span>
                        <Play className={selectedIndex === 0 ? 'text-yellow-400 fill-current' : 'text-gray-500'} size={20} />
                    </button>

                    {/* Restart */}
                    <button
                        onClick={onRestart}
                        onMouseEnter={() => { setSelectedIndex(1); musicManager.playUIHover(); }}
                        className={getItemClass(1)}
                    >
                        <span className={`font-mono font-bold ${selectedIndex === 1 ? 'text-white' : 'text-gray-300'}`}>{t.pause.restart}</span>
                        <RotateCcw className={selectedIndex === 1 ? 'text-cyan-400' : 'text-gray-500'} size={20} />
                    </button>

                    {/* Exit */}
                    <button
                        onClick={onExit}
                        onMouseEnter={() => { setSelectedIndex(2); musicManager.playUIHover(); }}
                        className={getItemClass(2)}
                    >
                        <span className={`font-mono font-bold ${selectedIndex === 2 ? 'text-white' : 'text-gray-300'}`}>{t.pause.exit}</span>
                        <LogOut className={selectedIndex === 2 ? 'text-red-500' : 'text-gray-500'} size={20} />
                    </button>
                </div>
            </div>

            <ConfirmationModal
                isOpen={confirmState.isOpen}
                title={confirmState.title}
                message={confirmState.message}
                confirmLabel={confirmState.confirmLabel}
                cancelLabel={t.menu.cancel}
                isDanger={confirmState.isDanger}
                onCancel={() => {
                    setConfirmState(prev => ({ ...prev, isOpen: false }));
                    musicManager.playUIClick();
                }}
                onConfirm={confirmState.action}
            />
        </div>
    );
};
