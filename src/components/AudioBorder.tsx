import React, { useEffect, useState, useRef } from 'react';
import clsx from 'clsx';
import { useGameStore } from '../game/managers/HeatManager';
import { musicManager } from '../game/audio/MusicManager';

export const AudioBorder: React.FC = () => {
    const heat = useGameStore(state => state.heat);
    const [pulse, setPulse] = useState(false);
    const timeoutRef = useRef<number | null>(null);
    const beatCounter = useRef(0);

    // Subscribe to Audio Events
    useEffect(() => {
        const handleEvent = (type: string, intensity: number) => {
            if (type === 'BEAT') {
                const bpm = musicManager.getBPM();

                // Frequency Halving for high BPM (>100)
                if (bpm > 100) {
                    beatCounter.current++;
                    if (beatCounter.current % 2 !== 0) return; // Skip odd beats
                }

                // Trigger visual pulse
                setPulse(true);
                if (timeoutRef.current) {
                    clearTimeout(timeoutRef.current);
                }
                // Short pulse duration
                timeoutRef.current = window.setTimeout(() => setPulse(false), 100);
            }
        };

        musicManager.onAudioEvent(handleEvent);

        // Cleanup isn't strictly possible with current simple array in MusicManager 
        // unless we add off method, but for a global singleton in this scope it's "okay".
        // In a strict app we'd add removeListener.
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, []);

    // Determine visual state based on heat (0-1000+)
    // Stages: Low (0-300), Med (300-700), High (700+)
    let borderClass = '';
    let shadowClass = '';

    if (heat < 300) {
        // Low: Yellow Theme (Softer)
        // Reduced brightness for visual comfort (Photosensitivity safety)
        borderClass = pulse ? 'border-yellow-200/40' : 'border-yellow-600/20';
        shadowClass = pulse
            ? 'shadow-[inset_0_0_20px_rgba(253,224,71,0.2)]'
            : 'shadow-none';
    } else if (heat < 700) {
        // Med: Orange Theme
        borderClass = pulse ? 'border-orange-300/40' : 'border-orange-500/20';
        shadowClass = pulse
            ? 'shadow-[inset_0_0_40px_rgba(249,115,22,0.3)]'
            : 'shadow-[inset_0_0_10px_rgba(249,115,22,0.1)]';
    } else {
        // High: Red/Crimson Theme
        borderClass = pulse ? 'border-red-400/50' : 'border-red-600/30';
        shadowClass = pulse
            ? 'shadow-[inset_0_0_60px_rgba(239,68,68,0.4)]'
            : 'shadow-[inset_0_0_30px_rgba(220,38,38,0.2)]';
    }

    // Dynamic width based on pulse (Thumping effect)
    const borderWidth = pulse ? 'border-2' : 'border';

    return (
        <div
            className={clsx(
                "pointer-events-none absolute inset-0 z-[100] transition-all duration-75 ease-out",
                borderClass,
                borderWidth,
                shadowClass,
                // Removed aggressive flicker/glitch for accessibility
                heat > 850 && "opacity-80"
            )}
        />
    );
};
