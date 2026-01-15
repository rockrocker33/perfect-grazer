import React from 'react';
import { AlertTriangle } from 'lucide-react';
import clsx from 'clsx';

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
                        className="flex-1 py-2 border border-gray-600 rounded text-gray-400 hover:bg-gray-800 font-bold transition-colors"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        onClick={onConfirm}
                        className={clsx(
                            "flex-1 py-2 text-white rounded font-bold shadow-lg transition-colors",
                            isDanger
                                ? "bg-red-600 hover:bg-red-500"
                                : "bg-yellow-600 hover:bg-yellow-500"
                        )}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
};
