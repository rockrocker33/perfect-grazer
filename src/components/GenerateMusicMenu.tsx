import React, { useState } from 'react';
import { X, Music, Download, Loader2, ArrowLeft } from 'lucide-react';
import { musicManager } from '../game/audio/MusicManager';
import { useMenuNavigation } from '../hooks/useMenuNavigation';

interface GenerateMusicMenuProps {
    onClose: () => void;
}

export const GenerateMusicMenu: React.FC<GenerateMusicMenuProps> = ({ onClose }) => {
    const [isGenerating, setIsGenerating] = useState(false);

    const handleGenerateMusic = async () => {
        musicManager.playUIClick();
        setIsGenerating(true);

        try {
            console.log("Starting Offline Render...");
            const toneBuffer = await musicManager.generateOfflineAudio(60); // 60 seconds
            const buffer = toneBuffer.get();
            if (!buffer) throw new Error("Failed to retrieve AudioBuffer.");

            const wavBlob = await musicManager.bufferToWav(buffer);

            // Trigger Download
            const url = URL.createObjectURL(wavBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'perfect_grazer_bgm_60s.wav';
            a.click();
            URL.revokeObjectURL(url);

            alert(`Generation Complete! \nFile downloaded as 'perfect_grazer_bgm_60s.wav'.\nPlease move this file to the /music folder manually.`);

        } catch (e: any) {
            console.error(e);
            alert(`Generation Failed!\nError: ${e.message || e}`);
        } finally {
            setIsGenerating(false);
        }
    };

    // Keyboard Nav
    // 0: Return
    // 1: Generate Button
    const { selectedIndex, setSelectedIndex } = useMenuNavigation({
        itemsLength: 2,
        onConfirm: (index) => {
            if (index === 0) onClose();
            if (index === 1) handleGenerateMusic();
        },
        onCancel: onClose,
        initialIndex: -1
    });

    const getHighlightClass = (index: number) => {
        return selectedIndex === index ? "ring-2 ring-white scale-105" : "";
    };

    return (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/95 backdrop-blur">
            <div className="w-full max-w-2xl bg-gray-900 border-2 border-cyan-500 rounded-xl p-8 shadow-[0_0_50px_rgba(6,182,212,0.4)] relative">

                {/* Return Button */}
                <button
                    onClick={() => { musicManager.playUIClick(); onClose(); }}
                    onMouseEnter={() => setSelectedIndex(0)}
                    className={`absolute top-4 left-4 p-2 flex items-center gap-2 text-cyan-500 hover:text-white transition-colors border border-cyan-500/30 rounded ${getHighlightClass(0)}`}
                >
                    <ArrowLeft size={20} />
                    <span className="font-mono text-sm">[ RETURN ]</span>
                </button>

                <div className="flex flex-col items-center text-center space-y-8 mt-4">
                    <Music size={64} className="text-cyan-400 animate-pulse" />

                    <h2 className="text-4xl font-black italic text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-magenta-500 tracking-tighter">
                        PROCEDURAL AUDIO FORGE
                    </h2>

                    <p className="text-gray-400 max-w-md leading-relaxed">
                        Initialize the Neural Audio Engine to synthesize a unique high-fidelity audio track.
                        The generated artifact can be loaded into the Vinyl System.
                    </p>

                    <div className="w-full h-px bg-gradient-to-r from-transparent via-cyan-900 to-transparent" />

                    <div className="w-full max-w-sm">
                        <button
                            onClick={handleGenerateMusic}
                            onMouseEnter={() => setSelectedIndex(1)}
                            disabled={isGenerating}
                            className={`w-full py-6 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg shadow-[0_0_20px_rgba(6,182,212,0.4)] flex items-center justify-center gap-3 transition-all hover:scale-105 disabled:opacity-50 disabled:grayscale ${getHighlightClass(1)}`}
                        >
                            {isGenerating ? (
                                <>
                                    <Loader2 size={24} className="animate-spin" />
                                    <span>SYNTHESIZING...</span>
                                </>
                            ) : (
                                <>
                                    <Download size={24} />
                                    <span>INITIATE GENERATION SEQUENCE (60s)</span>
                                </>
                            )}
                        </button>
                        <div className="mt-4 text-xs font-mono text-cyan-800">
                            OUTPUT FORMAT: WAV // 44.1kHz // STEREO
                            <br />
                            [ARROWS/WASD] NAVIGATE // [J] CONFIRM
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
