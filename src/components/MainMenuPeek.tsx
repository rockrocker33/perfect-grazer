import React, { useEffect, useRef, useState } from 'react';

type EdgeSide = 'bottom' | 'top' | 'left' | 'right';
type PeekFrame = 0 | 1 | 2 | 3;

interface PeekStep {
    frame: PeekFrame;
    durationMs: number;
}

const PEEK_SPRITE_URL = './mascot/peek.png';
const FIRST_PEEK_DELAY_MS = 5000;
const SPRITE_SIZE_PX = 216;
const CORNER_SAFE_MARGIN_PX = 165; // Guarantees face & cat-ears never clip against perpendicular edges

function buildPeekSequence(): PeekStep[] {
    const steps: PeekStep[] = [];

    // 0: Initial half-peek
    steps.push({ frame: 0, durationMs: 380 });

    // Random look-around cycles: base 0 -> 1 -> 2 -> 1 -> 0, with random extra look-arounds
    const roll = Math.random();
    const extraPairs = roll < 0.50 ? 0 : roll < 0.85 ? 1 : 2;

    steps.push({ frame: 1, durationMs: 460 + Math.floor(Math.random() * 140) });
    steps.push({ frame: 2, durationMs: 480 + Math.floor(Math.random() * 160) });

    for (let i = 0; i < extraPairs; i++) {
        steps.push({ frame: 1, durationMs: 420 + Math.floor(Math.random() * 140) });
        steps.push({ frame: 2, durationMs: 450 + Math.floor(Math.random() * 160) });
    }

    // Occasional playful Frame 3 wink (~15% chance)
    if (Math.random() < 0.15) {
        steps.push({ frame: 3, durationMs: 640 });
    } else {
        steps.push({ frame: 1, durationMs: 420 });
    }

    // 0: Duck halfway back before sliding out
    steps.push({ frame: 0, durationMs: 300 });

    return steps;
}

function pickRandomEdgeAndPos(prevEdge: EdgeSide | null): { edge: EdgeSide; posPx: number } {
    const allEdges: EdgeSide[] = ['bottom', 'top', 'left', 'right'];
    // Prefer picking a different edge than last time for surprise variety
    const candidates = prevEdge ? allEdges.filter(e => e !== prevEdge) : allEdges;
    const edge = candidates[Math.floor(Math.random() * candidates.length)];

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 720;

    if (edge === 'bottom' || edge === 'top') {
        const minX = Math.min(vw / 2, CORNER_SAFE_MARGIN_PX);
        const maxX = Math.max(vw / 2, vw - CORNER_SAFE_MARGIN_PX);
        const posPx = Math.round(minX + Math.random() * Math.max(0, maxX - minX));
        return { edge, posPx };
    } else {
        const minY = Math.min(vh / 2, CORNER_SAFE_MARGIN_PX);
        const maxY = Math.max(vh / 2, vh - CORNER_SAFE_MARGIN_PX);
        const posPx = Math.round(minY + Math.random() * Math.max(0, maxY - minY));
        return { edge, posPx };
    }
}

export const MainMenuPeek: React.FC = () => {
    const [peek, setPeek] = useState<{
        active: boolean;
        slidIn: boolean;
        edge: EdgeSide;
        posPx: number;
        frame: PeekFrame;
    }>({
        active: false,
        slidIn: false,
        edge: 'bottom',
        posPx: 320,
        frame: 0,
    });

    const timersRef = useRef<number[]>([]);
    const lastEdgeRef = useRef<EdgeSide | null>(null);

    // Preload peek sprite once
    useEffect(() => {
        const img = new Image();
        img.src = PEEK_SPRITE_URL;
    }, []);

    useEffect(() => {
        let unmounted = false;

        const clearAll = () => {
            timersRef.current.forEach(id => window.clearTimeout(id));
            timersRef.current = [];
        };

        const schedule = (fn: () => void, ms: number) => {
            const id = window.setTimeout(() => {
                if (!unmounted) fn();
            }, ms);
            timersRef.current.push(id);
        };

        const launchPeek = () => {
            if (unmounted) return;
            const { edge, posPx } = pickRandomEdgeAndPos(lastEdgeRef.current);
            lastEdgeRef.current = edge;
            const sequence = buildPeekSequence();

            // Mount hidden just behind the edge, then slide out on next tick
            setPeek({
                active: true,
                slidIn: false,
                edge,
                posPx,
                frame: sequence[0].frame,
            });

            schedule(() => {
                setPeek(prev => ({ ...prev, slidIn: true }));
            }, 35);

            // Step through frames sequentially
            let elapsed = 35;
            for (let i = 0; i < sequence.length; i++) {
                const step = sequence[i];
                if (i > 0) {
                    schedule(() => {
                        setPeek(prev => ({ ...prev, frame: step.frame }));
                    }, elapsed);
                }
                elapsed += step.durationMs;
            }

            // Slide smoothly back behind edge
            schedule(() => {
                setPeek(prev => ({ ...prev, slidIn: false }));
            }, elapsed);

            // Unmount after slide-out finishes & schedule next playful peek (4.5s - 7.5s)
            schedule(() => {
                setPeek(prev => ({ ...prev, active: false }));
                const nextWait = 4500 + Math.floor(Math.random() * 3000);
                schedule(launchPeek, nextWait);
            }, elapsed + 300);
        };

        // First peek appears after staying 5 seconds on MainMenu
        schedule(launchPeek, FIRST_PEEK_DELAY_MS);

        return () => {
            unmounted = true;
            clearAll();
        };
    }, []);

    if (!peek.active) return null;

    const bgPos =
        peek.frame === 0 ? '0% 0%' :
        peek.frame === 1 ? '100% 0%' :
        peek.frame === 2 ? '0% 100%' : '100% 100%';

    // Edge wrapper places the flat bottom cut of the sprite flush against the chosen viewport border
    const wrapperStyle: React.CSSProperties =
        peek.edge === 'bottom'
            ? { bottom: 0, left: peek.posPx, width: SPRITE_SIZE_PX, height: SPRITE_SIZE_PX, transform: 'translateX(-50%) rotate(0deg)' }
            : peek.edge === 'top'
                ? { top: 0, left: peek.posPx, width: SPRITE_SIZE_PX, height: SPRITE_SIZE_PX, transform: 'translateX(-50%) rotate(180deg)' }
                : peek.edge === 'left'
                    ? { left: 0, top: peek.posPx, width: SPRITE_SIZE_PX, height: SPRITE_SIZE_PX, transform: 'translateY(-50%) rotate(90deg)' }
                    : { right: 0, top: peek.posPx, width: SPRITE_SIZE_PX, height: SPRITE_SIZE_PX, transform: 'translateY(-50%) rotate(-90deg)' };

    return (
        <div
            className="fixed z-[55] pointer-events-none select-none overflow-hidden"
            style={wrapperStyle}
        >
            <div
                className="w-full h-full drop-shadow-[0_0_16px_rgba(34,211,238,0.35)]"
                style={{
                    backgroundImage: `url(${PEEK_SPRITE_URL})`,
                    backgroundSize: '200% 200%',
                    backgroundPosition: bgPos,
                    backgroundRepeat: 'no-repeat',
                    transform: peek.slidIn ? 'translateY(0%)' : 'translateY(100%)',
                    transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
            />
        </div>
    );
};
