import React from 'react';
import { X, Gamepad2, Keyboard } from 'lucide-react';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { musicManager } from '../game/audio/MusicManager';

interface ControlsMenuProps {
    onClose: () => void;
}

export const ControlsMenu: React.FC<ControlsMenuProps> = ({ onClose }) => {
    const { t } = useLanguageStore();

    const handleClose = () => {
        musicManager.playUIClick();
        onClose();
    };

    return (
        <div className="absolute inset-0 z-[70] flex items-center justify-center bg-black/90 backdrop-blur-sm">
            <div className="w-full max-w-2xl bg-gray-900 border-2 border-cyan-500 rounded-xl shadow-[0_0_50px_rgba(6,182,212,0.2)] flex flex-col max-h-[80vh]">

                {/* Header */}
                <div className="p-6 border-b border-cyan-900/50 flex justify-between items-center bg-gray-900 rounded-t-xl">
                    <h2 className="text-2xl font-black italic text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 tracking-tighter flex items-center gap-3">
                        <Gamepad2 className="text-cyan-500" />
                        CONTROLS CONFIGURATION
                    </h2>
                    <button onClick={handleClose} className="text-gray-400 hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-8 overflow-y-auto custom-scrollbar">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                        {/* Keyboard Column */}
                        <div className="space-y-6">
                            <h3 className="text-xl font-bold text-gray-100 flex items-center gap-2 border-b border-gray-700 pb-2">
                                <Keyboard className="text-cyan-400" /> KEYBOARD
                            </h3>

                            <div className="space-y-4">
                                <ControlRow action="MOVE UP" input="W / UP ARROW" />
                                <ControlRow action="MOVE DOWN" input="S / DOWN ARROW" />
                                <ControlRow action="MOVE LEFT" input="A / LEFT ARROW" />
                                <ControlRow action="MOVE RIGHT" input="D / RIGHT ARROW" />
                                <div className="h-px bg-gray-800 my-4" />
                                <ControlRow action="CONFIRM" input="J / ENTER / SPACE" highlight />
                                <ControlRow action="CANCEL / BACK" input="K / ESC" />
                            </div>
                        </div>

                        {/* Gamepad Column */}
                        <div className="space-y-6">
                            <h3 className="text-xl font-bold text-gray-100 flex items-center gap-2 border-b border-gray-700 pb-2">
                                <Gamepad2 className="text-purple-400" /> GAMEPAD
                            </h3>

                            <div className="space-y-4">
                                <ControlRow action="MOVE" input="LEFT STICK" />
                                <ControlRow action="PRECISE MOVE" input="D-PAD" />
                                <div className="h-px bg-gray-800 my-4" />
                                <ControlRow action="CONFIRM" input="A / CROSS" highlight />
                                <ControlRow action="CANCEL" input="B / CIRCLE" />
                            </div>
                        </div>

                    </div>

                    <div className="mt-8 pt-6 border-t border-gray-800 text-center text-gray-500 text-sm font-mono">
                        * Controller support is automatic. Connect a gamepad to play.
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-cyan-900/50 bg-gray-900 rounded-b-xl flex justify-center">
                    <button
                        onClick={handleClose}
                        className="px-12 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded font-bold tracking-wider shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all"
                    >
                        CLOSE
                    </button>
                </div>
            </div>
        </div>
    );
};

const ControlRow = ({ action, input, highlight = false }: { action: string, input: string, highlight?: boolean }) => (
    <div className="flex justify-between items-center group">
        <span className="text-gray-400 font-bold text-sm tracking-wider group-hover:text-cyan-300 transition-colors">{action}</span>
        <span className={`font-mono text-sm px-3 py-1 rounded border ${highlight ? 'bg-cyan-900/30 border-cyan-500/50 text-cyan-200' : 'bg-gray-800 border-gray-700 text-gray-300'}`}>
            {input}
        </span>
    </div>
);
