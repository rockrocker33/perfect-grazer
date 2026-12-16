import { useState, useEffect, useRef } from 'react';
import { musicManager } from '../game/audio/MusicManager';
import { gamepadManager } from '../game/managers/GamepadManager';

// [index]: { key: targetIndex }
type NeighborsMap = Record<number, {
    up?: number | null;
    down?: number | null;
    left?: number | null;
    right?: number | null;
}>;

interface UseMenuNavigationProps {
    itemsLength: number;
    onConfirm: (index: number) => void;
    onCancel: () => void;
    initialIndex?: number;
    axis?: 'both' | 'vertical' | 'horizontal';
    neighbors?: NeighborsMap;
    disabled?: boolean;
}

export const useMenuNavigation = ({ itemsLength, onConfirm, onCancel, initialIndex = -1, axis = 'both', neighbors, disabled = false }: UseMenuNavigationProps) => {
    const [selectedIndex, setSelectedIndex] = useState(initialIndex);
    const isMounted = useRef(false);

    // Audio Effect on Selection Change (Handles both Key and Mouse)
    useEffect(() => {
        if (!isMounted.current) {
            isMounted.current = true;
            return;
        }
        if (selectedIndex !== -1) {
            musicManager.playUIHover();
        }
    }, [selectedIndex]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (disabled) return;

            // Prevent default scrolling for arrows
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
                e.preventDefault();
            }

            const key = e.key.toLowerCase();

            // Check Neighbors Map First
            if (neighbors && selectedIndex !== -1 && neighbors[selectedIndex]) {
                const map = neighbors[selectedIndex];
                let target: number | null | undefined = undefined;

                if (key === 'arrowup' || key === 'w') target = map.up;
                if (key === 'arrowdown' || key === 's') target = map.down;
                if (key === 'arrowleft' || key === 'a') target = map.left;
                if (key === 'arrowright' || key === 'd') target = map.right;

                if (target !== undefined) {
                    if (target !== null) {
                        setSelectedIndex(target);
                    }
                    // If null, consume input (do nothing)
                    return;
                }
                // If undefined, fall through to default axis logic? 
                // Or stop? If we defined neighbors for this node, we likely want full control.
                // But mixing might be useful (e.g. define only Left/Right, let Up/Down be linear).
                // Let's allow fallthrough if undefined.
            }

            let isNext = false;
            let isPrev = false;

            // Determine direction based on axis
            if (axis === 'both' || axis === 'vertical') {
                if (key === 'arrowdown' || key === 's') isNext = true;
                if (key === 'arrowup' || key === 'w') isPrev = true;
            }
            if (axis === 'both' || axis === 'horizontal') {
                if (key === 'arrowright' || key === 'd') isNext = true;
                if (key === 'arrowleft' || key === 'a') isPrev = true;
            }

            if (isNext) {
                setSelectedIndex(prev => {
                    if (prev === -1) return 0;
                    return (prev + 1) % itemsLength;
                });
                return;
            }

            if (isPrev) {
                setSelectedIndex(prev => {
                    if (prev === -1) return 0;
                    return (prev - 1 + itemsLength) % itemsLength;
                });
                return;
            }

            switch (key) {
                // Confirm
                case 'j':
                case 'enter': // Optional: also support Enter
                case ' ': // Optional: also support Space
                    if (selectedIndex !== -1) {
                        onConfirm(selectedIndex);
                    }
                    break;

                // Cancel
                case 'k':
                case 'escape': // Optional: also support ESC
                case 'backspace':
                    // musicManager.playUIClick(); // Cancel sound? (Handled by caller usually?)
                    // Actually caller handles logic, but sound? Caller should handle.
                    onCancel();
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        // Universal Gamepad Navigation (PS5 DualSense, Xbox, Switch Pro, PS4)
        const unsubscribeGamepad = gamepadManager.subscribeMenu((frame) => {
            if (disabled || frame.actions.length === 0) return;

            for (const action of frame.actions) {
                if (action === 'confirm') {
                    if (selectedIndex !== -1) {
                        onConfirm(selectedIndex);
                    } else if (itemsLength > 0) {
                        setSelectedIndex(0);
                    }
                    return;
                }
                if (action === 'cancel') {
                    onCancel();
                    return;
                }

                if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
                    if (neighbors && selectedIndex !== -1 && neighbors[selectedIndex]) {
                        const target = neighbors[selectedIndex][action];
                        if (target !== undefined) {
                            if (target !== null) setSelectedIndex(target);
                            return;
                        }
                    }

                    let isNext = false;
                    let isPrev = false;
                    if (axis === 'both' || axis === 'vertical') {
                        if (action === 'down') isNext = true;
                        if (action === 'up') isPrev = true;
                    }
                    if (axis === 'both' || axis === 'horizontal') {
                        if (action === 'right') isNext = true;
                        if (action === 'left') isPrev = true;
                    }

                    if (isNext) {
                        setSelectedIndex(prev => (prev === -1 ? 0 : (prev + 1) % itemsLength));
                        return;
                    }
                    if (isPrev) {
                        setSelectedIndex(prev => (prev === -1 ? 0 : (prev - 1 + itemsLength) % itemsLength));
                        return;
                    }
                }
            }
        });

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            unsubscribeGamepad();
        };
    }, [itemsLength, onConfirm, onCancel, selectedIndex, axis, neighbors, disabled]);

    return { selectedIndex, setSelectedIndex };
};
