import React from 'react';
import { AlertTriangle } from 'lucide-react';
import clsx from 'clsx';
import { gamepadManager } from '../../game/managers/GamepadManager';

interface ConfirmationModalProps {
    isOpen: boolean;
    title: string;
    message: string | React.ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    isDanger?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
    isOpen,
    title,
    message,
    confirmLabel = "CONFIRM",
    cancelLabel = "CANCEL",
    isDanger = false,
    onConfirm,
    onCancel
}) => {
    const [selection, setSelection] = React.useState<'CANCEL' | 'CONFIRM'>('CANCEL');

    // Reset selection when opened
    React.useEffect(() => {
        if (isOpen) {
            setSelection('CANCEL');
        }
    }, [isOpen]);

    // Handle Input
    React.useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            e.stopPropagation();

            // Navigation
            if (['ArrowLeft', 'a', 'ArrowRight', 'd'].includes(e.key)) {
                setSelection(prev => prev === 'CANCEL' ? 'CONFIRM' : 'CANCEL');
            }

            // Confirm
            if (['j', 'Enter', ' '].includes(e.key) || ['KeyJ', 'Space', 'Enter', 'NumpadEnter'].includes(e.code)) {
                if (selection === 'CONFIRM') onConfirm();
                else onCancel();
            }

            // Cancel
            if (['Escape', 'x', 'Backspace'].includes(e.key)) {
                onCancel();
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        const unsubscribeGamepad = gamepadManager.subscribeMenu((frame) => {
            for (const action of frame.actions) {
                if (action === 'left' || action === 'right') {
                    setSelection(prev => prev === 'CANCEL' ? 'CONFIRM' : 'CANCEL');
                    return;
                }
                if (action === 'confirm') {
                    if (selection === 'CONFIRM') onConfirm();
                    else onCancel();
                    return;
                }
                if (action === 'cancel') {
                    onCancel();
                    return;
                }
            }
        });

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            unsubscribeGamepad();
        };
    }, [isOpen, selection, onConfirm, onCancel]);

    if (!isOpen) return null;

    return (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className={clsx(
                "bg-gray-900 border-2 rounded-lg p-6 max-w-sm w-full shadow-[0_0_30px_rgba(0,0,0,0.5)]",
                isDanger ? "border-red-500 shadow-red-500/20" : "border-yellow-500 shadow-yellow-500/20"
            )}>
                <div className={clsx(
                    "flex items-center gap-3 mb-4 border-b pb-2",
                    isDanger ? "text-red-400 border-red-900/50" : "text-yellow-400 border-yellow-900/50"
                )}>
                    <AlertTriangle size={24} />
                    <h3 className="text-xl font-bold">{title}</h3>
                </div>

                <div className="mb-8 text-gray-300 whitespace-pre-line leading-relaxed">
                    {message}
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={onCancel}
                        className={clsx(
                            "flex-1 py-2 border rounded font-bold transition-all",
                            selection === 'CANCEL'
                                ? "bg-gray-300 text-black border-gray-300 scale-105 shadow-[0_0_15px_rgba(200,200,200,0.5)]"
                                : "border-gray-600 text-gray-400 hover:bg-gray-800"
                        )}
                    >
                        {cancelLabel}
                    </button>
                    <button
                        onClick={onConfirm}
                        className={clsx(
                            "flex-1 py-2 text-white rounded font-bold shadow-lg transition-all",
                            isDanger
                                ? (selection === 'CONFIRM' ? "bg-red-500 border-2 border-white scale-105" : "bg-red-600 hover:bg-red-500")
                                : (selection === 'CONFIRM' ? "bg-yellow-500 border-2 border-white scale-105" : "bg-yellow-600 hover:bg-yellow-500")
                        )}
                    >
                        {confirmLabel}
                    </button>
                </div>

                <div className="mt-4 text-center text-[10px] text-gray-500 font-mono">
                    [A/D] SELECT  [J] CONFIRM
                </div>
            </div>
        </div>
    );
};
