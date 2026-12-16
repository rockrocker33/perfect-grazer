import React, { useEffect } from 'react';
import { X, Gamepad2, Keyboard, Zap } from 'lucide-react';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { musicManager } from '../game/audio/MusicManager';
import { gamepadManager } from '../game/managers/GamepadManager';

interface ControlsMenuProps {
    onClose: () => void;
}

export const ControlsMenu: React.FC<ControlsMenuProps> = ({ onClose }) => {
    const { t } = useLanguageStore();
    const c = t.controlsMenu;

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
        const unsubPad = gamepadManager.subscribeMenu((frame) => {
            if (frame.actions.includes('cancel') || frame.actions.includes('confirm')) {
                handleClose();
            }
        });
        return () => {
            window.removeEventListener('keydown', onKeyDown, true);
            unsubPad();
        };
    }, []);

    return (
        <div className="absolute inset-0 z-[70] flex items-center justify-center bg-black/90 backdrop-blur-sm">
            <div className="w-full max-w-3xl bg-gray-900 border-2 border-cyan-500 rounded-xl shadow-[0_0_50px_rgba(6,182,212,0.2)] flex flex-col max-h-[85vh]">

                {/* Header */}
                <div className="p-6 border-b border-cyan-900/50 flex justify-between items-center bg-gray-900 rounded-t-xl">
                    <h2 className="text-2xl font-black italic text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 tracking-tighter flex items-center gap-3">
                        <Gamepad2 className="text-cyan-500" />
                        {c.title}
                    </h2>
                    <button onClick={handleClose} className="text-gray-400 hover:text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-8 overflow-y-auto custom-scrollbar space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                        {/* Combat Skills & Gears Column */}
                        <div className="space-y-5">
                            <h3 className="text-lg font-bold text-gray-100 flex items-center gap-2 border-b border-gray-700 pb-2">
                                <Zap className="text-yellow-400" size={20} /> {c.combat}
                            </h3>

                            <div className="space-y-3">
                                <ControlRow action={c.plasma} input="LMB  /  J" accent="yellow" />
                                <ControlRow action={c.flash} input="SPACE  /  K" accent="cyan" />
                                <ControlRow action={c.freeze} input="RMB  /  L" accent="sky" />
                                <ControlRow action={c.overloadBuster} input="LMB+RMB  /  I" accent="red" />
                                <div className="h-px bg-gray-800 my-3" />
                                <ControlRow action={c.gearDown} input="WHEEL ↓  /  [" />
                                <ControlRow action={c.gearUp} input="WHEEL ↑  /  ]" />
                            </div>
                        </div>

                        {/* Movement, Menu & Gamepad Column */}
                        <div className="space-y-5">
                            <h3 className="text-lg font-bold text-gray-100 flex items-center gap-2 border-b border-gray-700 pb-2">
                                <Keyboard className="text-cyan-400" size={20} /> {c.keyboard}
                            </h3>

                            <div className="space-y-3">
                                <ControlRow action={c.move} input="W A S D / ARROWS" />
                                <ControlRow action={c.pause} input="ESC / SHIFT" />
                                <ControlRow action={c.confirm} input="ENTER / SPACE / J" accent="cyan" />
                                <ControlRow action={c.cancel} input="ESC / K" />
                            </div>

                            <h3 className="text-lg font-bold text-gray-100 flex items-center gap-2 border-b border-gray-700 pb-2 pt-2">
                                <Gamepad2 className="text-purple-400" size={20} /> {c.gamepad}
                            </h3>

                            <div className="space-y-3">
                                <ControlRow action={c.gamepadMove} input="L-STICK / D-PAD" />
                                <ControlRow action={c.plasma} input="□ / X" accent="yellow" />
                                <ControlRow action={c.flash} input="× / A / R2" accent="cyan" />
                                <ControlRow action={c.freeze} input="△ / Y / L2" accent="sky" />
                                <ControlRow action={c.overloadBuster} input="○ / B / L2+R2" accent="red" />
                                <ControlRow action={c.gamepadGear} input="L1 / R1" />
                                <ControlRow action={c.pause} input="OPTIONS / START" />
                            </div>
                        </div>

                    </div>

                    <div className="pt-4 border-t border-gray-800 text-center text-gray-500 text-sm font-mono">
                        {c.autoHint}
                    </div>
                </div>

                {/* Footer */}
                <div className="p-5 border-t border-cyan-900/50 bg-gray-900 rounded-b-xl flex justify-center">
                    <button
                        onClick={handleClose}
                        className="px-12 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded font-bold tracking-wider shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all"
                    >
                        {c.close}
                    </button>
                </div>
            </div>
        </div>
    );
};

type Accent = 'default' | 'cyan' | 'yellow' | 'sky' | 'red';

const ACCENT_CLASSES: Record<Accent, string> = {
    default: 'bg-gray-800 border-gray-700 text-gray-300',
    cyan: 'bg-cyan-900/35 border-cyan-500/60 text-cyan-200',
    yellow: 'bg-yellow-900/35 border-yellow-500/60 text-yellow-200',
    sky: 'bg-sky-900/35 border-sky-500/60 text-sky-200',
    red: 'bg-red-900/40 border-red-500/70 text-red-200',
};

const ControlRow = ({ action, input, accent = 'default' }: { action: string; input: string; accent?: Accent }) => (
    <div className="flex justify-between items-center gap-3 group">
        <span className="text-gray-300 font-bold text-sm tracking-wide group-hover:text-cyan-300 transition-colors">{action}</span>
        <span className={`font-mono text-xs font-bold px-2.5 py-1 rounded border whitespace-nowrap ${ACCENT_CLASSES[accent]}`}>
            {input}
        </span>
    </div>
);
