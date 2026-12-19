import React from 'react';
import { useGameStore } from '../game/managers/HeatManager';
import { starMapNodes, starMapEdges, isStage19Cleared, type StarNode } from '../game/data/StarMapData';
import { formatCompactNumber } from '../game/utils/formatNumber';
import { useGameSaveStore } from '../game/managers/GameSaveStore';
import { StatsHelper } from '../game/data/StatsHelper';
import { onboardingTelemetry } from '../game/managers/OnboardingTelemetry';
import { resolveSkillPreviewKind } from './SkillPreviewCanvas';
import { BLUE_TO_YELLOW_RATIO, YELLOW_TO_RED_RATIO, calculateCompression } from '../game/utils/calculateResources';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { musicManager } from '../game/audio/MusicManager';
import { gamepadManager } from '../game/managers/GamepadManager';
import clsx from 'clsx';
import { Lock, Zap, Triangle, Square, Pentagon, AlertTriangle, Flame, Cpu, Activity, Gauge, Sparkles, Hexagon, Snowflake, Bomb, ChevronsUp, Clock, Plus, ChevronsRight } from 'lucide-react';
import { CyberDeckShell } from './CyberDeckShell';

const getNodeCost = (node: StarNode) => {
    // If levelCosts exists, use it for the current cost to UPGRADE
    const levelIndex = node.level || 0;
    if (node.levelCosts && node.levelCosts[levelIndex] !== undefined) {
        return node.levelCosts[levelIndex];
    }

    // Infinite post-game nodes use smooth exponential scaling (x1.18 per level)
    if (node.scalingCost && (node.maxLevel || 1) >= 999) {
        return Math.round(node.cost * Math.pow(1.18, levelIndex));
    }

    if (node.scalingCost) {
        return node.cost * (levelIndex + 1);
    }
    return node.cost;
};

const getNodeIcon = (node: StarNode, isUpgradeable: boolean, canAfford: boolean): { icon: React.ReactNode, modifier?: React.ReactNode, isUnlock?: boolean, isLargeModifier?: boolean } => {
    if (!node.unlocked) {
        return { icon: <Lock size={20} className={canAfford ? "text-yellow-300" : "text-yellow-500/80"} /> };
    }

    const className = isUpgradeable
        ? (canAfford ? "text-yellow-300" : "text-yellow-400/90")
        : "text-cyan-400";
    const size = 24;
    const modSize = 16;
    const modClass = "text-yellow-300 drop-shadow-[0_0_2px_rgba(253,224,71,1)]";

    let icon = <Zap size={size} className={className} />;
    let modifier = null;
    let isUnlock = false;
    let isLargeModifier = false;

    // Determine Modifier based on sub-type keywords
    if (node.type.includes('duration') || node.type.includes('cooldown') || node.type.includes('time')) {
        modifier = <Clock size={modSize} className={modClass} />;
    } else if (node.type.includes('score')) {
        modifier = <Plus size={modSize} className={modClass} />;
    } else if (node.type.includes('radius') || node.type.includes('size') || node.type.includes('multi')) {
        modifier = <ChevronsUp size={18} strokeWidth={3} className={modClass} />;
        isLargeModifier = true;
    }



    // Detect Unlock Status
    if (
        node.type === 'start' ||
        node.type.includes('unlock') ||
        node.id.includes('unlock') ||
        node.id === 'flash_meteor' ||
        node.id === 'time_thunder' ||
        node.id.includes('overload') ||
        node.id === 'Grazer'
    ) {
        isUnlock = true;
    }

    // Specific IDs first
    if (node.id.includes('gear')) icon = <Gauge size={size} className={className} />;
    else if (node.id.includes('freeze') || node.id === 'unlock_ice_fire') icon = <Snowflake size={size} className={className} />;
    else if (node.id === 'time_thunder') icon = <Zap size={size} className={className} />;
    else if (['thunderstorm_unlock', 'thunder_chance_1', 'thunder_count_1'].includes(node.id)) {
        icon = (
            <div className="relative flex items-center justify-center w-full h-full">
                <Zap size={size} className={clsx(className, "absolute -translate-x-1.5 opacity-60 scale-90")} />
                <Zap size={size} className={clsx(className, "absolute translate-x-1.5 opacity-60 scale-90")} />
                <Zap size={size} className={clsx(className, "absolute z-10")} />
            </div>
        );
    }
    else if (node.id.includes('overload')) icon = <AlertTriangle size={size} className={className} />;
    else if (node.id === 'Grazer') icon = <Sparkles size={size} className={className} />;
    else if (node.id === 'burst_unlock') icon = <Bomb size={size} className={className} />;
    else if (node.id === 'flash_unlock' || node.id === 'flash_meteor' || node.id === 'unlock_beat_flash') icon = <ChevronsRight size={size} className={className} />;
    else if (node.id === 'heat_unlock') icon = <Flame size={size} className={className} />;
    else if (node.id === 'flash_meteor') icon = <ChevronsRight size={size} className={className} />;

    // fallback mapping based on type substring
    else if (node.type.includes('heat')) icon = <Flame size={size} className={className} />;
    else if (node.type.includes('graze')) icon = <Sparkles size={size} className={className} />;
    else if (node.type.includes('plasma')) icon = <Bomb size={size} className={className} />;
    else if (node.type.includes('flash')) icon = <ChevronsRight size={size} className={className} />;
    else if (node.type.includes('speed')) icon = <Gauge size={size} className={className} />;
    else if (node.type.includes('size')) icon = <Hexagon size={size} className={className} />;
    else if (node.type.includes('efficiency')) icon = <Activity size={size} className={className} />;
    else if (node.type.includes('score')) icon = <Activity size={size} className={className} />;

    // Very generic fallbacks
    else if (node.type === 'start') icon = <Hexagon size={size} className={className} />;
    else if (node.type === 'passive_mechanic') icon = <Cpu size={size} className={className} />;

    return { icon, modifier, isUnlock, isLargeModifier };
};

export const StarMap: React.FC<{ onClose: () => void; onRevealStage20?: () => void }> = ({ onClose, onRevealStage20 }) => {
    const { score, setScore } = useGameStore();
    const { starmap, resources, scores, updateStarmapNodes, addResources, convertResources } = useGameSaveStore(); // Destructure addResources & convertResources
    const { t, currentLanguage } = useLanguageStore();
    const stage19Cleared = React.useMemo(() => isStage19Cleared(scores), [scores]);
    const isLockedByStage19 = (node: StarNode) => node.id === 'unlock_stage_20' && !stage19Cleared;

    // Container measurement for screen-space un-scaled floating node popover
    const mapContainerRef = React.useRef<HTMLDivElement>(null);
    const [containerSize, setContainerSize] = React.useState({ w: 960, h: 640 });

    React.useEffect(() => {
        const el = mapContainerRef.current;
        if (!el) return;
        const update = () => setContainerSize({ w: el.clientWidth || 960, h: el.clientHeight || 640 });
        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    // State
    const [localNodes, setLocalNodes] = React.useState<StarNode[]>(starMapNodes);
    const [localEdges, setLocalEdges] = React.useState(starMapEdges);
    const isEditing = false;
    const [upgradeCycleIdx, setUpgradeCycleIdx] = React.useState(0);
    const [dragNodeId, setDragNodeId] = React.useState<string | null>(null);
    const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null);
    const [hoveredNodeId, setHoveredNodeId] = React.useState<string | null>(null);
    // Broadcast live 60fps skill preview to right-side MascotStage when hovering or selecting key skill nodes
    React.useEffect(() => {
        const targetId = hoveredNodeId || selectedNodeId;
        const kind = resolveSkillPreviewKind(targetId);
        if (!targetId || !kind) {
            window.dispatchEvent(new CustomEvent('starmap:skill-preview', { detail: null }));
            return;
        }
        const targetNode = localNodes.find(n => n.id === targetId);
        if (!targetNode) {
            window.dispatchEvent(new CustomEvent('starmap:skill-preview', { detail: null }));
            return;
        }
        const entry = (t.starmapNodes as Record<string, { title?: string; desc?: string } | undefined>)?.[targetNode.id];
        window.dispatchEvent(new CustomEvent('starmap:skill-preview', {
            detail: {
                kind,
                title: entry?.title || targetNode.label,
                subtitle: (entry?.desc || targetNode.description).split('\n')[0],
                unlocked: Boolean(targetNode.unlocked),
            }
        }));
    }, [hoveredNodeId, selectedNodeId, localNodes, t]);
    React.useEffect(() => {
        return () => {
            window.dispatchEvent(new CustomEvent('starmap:skill-preview', { detail: null }));
        };
    }, []);
    const [confirmNode, setConfirmNode] = React.useState<StarNode | null>(null);
    const [editingNode, setEditingNode] = React.useState<StarNode | null>(null);
    const [editingLevel, setEditingLevel] = React.useState<number>(0);
    const [zoom, setZoom] = React.useState(1.0);
    type TutorialModalData = {
        title: string;
        desc: string;
        anchor?: 'center' | 'compression';
        accent?: 'cyan' | 'yellow' | 'red';
        next?: TutorialModalData;
    };
    const [tutorialInfo, setTutorialInfo] = React.useState<TutorialModalData | null>(null);
    // Research Breakthrough before->after comparison toast (non-blocking top-center banner)
    const [breakthroughToast, setBreakthroughToast] = React.useState<{
        title: string;
        levelText: string;
        statLine: string;
        deltaBadge?: string;
        extraNote?: string;
    } | null>(null);
    const breakthroughTimerRef = React.useRef<number | null>(null);
    React.useEffect(() => {
        return () => {
            if (breakthroughTimerRef.current !== null) {
                window.clearTimeout(breakthroughTimerRef.current);
            }
        };
    }, []);
    // Secret File (Stage 20) Cinematic Transformation State:
    // Node cracks -> shatters into shards + miniature spinning vinyl -> grows to full MusicSelect disc -> transitions to MusicSelect on Stage 20
    const [secretReveal, setSecretReveal] = React.useState<{
        phase: 'CRACKING' | 'SHATTERED' | 'GROWING' | 'HANDOFF';
        originX: number;
        originY: number;
    } | null>(null);
    const secretRevealTimersRef = React.useRef<number[]>([]);
    React.useEffect(() => {
        return () => {
            secretRevealTimersRef.current.forEach(id => window.clearTimeout(id));
            secretRevealTimersRef.current = [];
        };
    }, []);
    const dismissTutorialInfo = React.useCallback(() => {
        setTutorialInfo((prev) => {
            if (prev?.next) {
                musicManager.playUISwipe();
                return prev.next;
            }
            return null;
        });
    }, []);

    // Modal Navigation State
    const [modalSelection, setModalSelection] = React.useState<'CANCEL' | 'CONFIRM'>('CONFIRM');

    // Viewport State (for smooth panning)
    const [viewportPos, setViewportPos] = React.useState({ x: 0, y: 0 });

    // Map Dragging State
    const [isDraggingMap, setIsDraggingMap] = React.useState(false);
    const [dragStartPos, setDragStartPos] = React.useState({ x: 0, y: 0 });
    const [initialViewportPos, setInitialViewportPos] = React.useState({ x: 0, y: 0 });

    // Focus Camera on a Node
    const focusOnNode = (nodeId: string) => {
        const node = localNodes.find(n => n.id === nodeId);
        if (node) {
            setViewportPos({ x: node.x, y: node.y });
            setSelectedNodeId(nodeId);
        }
    };

    // Load saved nodes on mount & Auto-Focus
    React.useEffect(() => {
        const savedNodes = starmap.nodes;
        if (savedNodes && savedNodes.length > 0) {
            const mergedNodes = starMapNodes.map(sysNode => {
                const saved = savedNodes.find(n => n.id === sysNode.id);
                if (saved) {
                    return { ...sysNode, unlocked: saved.unlocked, level: saved.level, visited: (saved as any).visited };
                }
                return sysNode;
            });
            setLocalNodes(mergedNodes);

            // AUTO-FOCUS LOGIC
            const lastUnlocked = starmap.lastUnlockedNodeId;
            if (lastUnlocked) {
                // Focus on last unlocked skill
                const target = mergedNodes.find(n => n.id === lastUnlocked);
                if (target) {
                    setViewportPos({ x: target.x, y: target.y });
                    setSelectedNodeId(target.id);
                } else {
                    // Fallback 
                    focusOnNode('Grazer');
                }
            } else {
                // Default Focus
                focusOnNode('Grazer');
            }

        } else {
            updateStarmapNodes(starMapNodes);
            focusOnNode('Grazer');
        }
    }, [isEditing]); // Depend on isEditing to reload if needed? Or just once.

    // FIRST VISIT STARMAP TUTORIAL (data_extractor & Grazer start unlocked -> guide player to their first paid upgrade!)
    React.useEffect(() => {
        const { tutorials, markTutorialSeen } = useGameSaveStore.getState();

        const firstUpgradeNode = localNodes.find(n => n.id === 'score_rate_1');
        if (!tutorials.starMapGuideSeen && firstUpgradeNode && !firstUpgradeNode.unlocked) {
            setTutorialInfo({
                title: t.tutorial.systems.starMapIntroTitle,
                desc: t.tutorial.systems.starMapIntroDesc
            });
            markTutorialSeen('starMapGuideSeen');
            markTutorialSeen('dataIntroSeen');
            focusOnNode('score_rate_1');
        }
    }, [localNodes]);

    // Keyboard Navigation Logic
    const handleNavigation = (direction: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT') => {
        if (!selectedNodeId) {
            focusOnNode('Grazer');
            return;
        }

        const current = localNodes.find(n => n.id === selectedNodeId);
        if (!current) return;

        // Find nearest visible neighbor in cone
        let bestCandidate: StarNode | null = null;
        let minDist = Infinity;

        localNodes.forEach(other => {
            if (other.id === current.id) return;
            if (!isNodeVisible(other)) return;

            const dx = other.x - current.x;
            const dy = other.y - current.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Cone Checking
            let angle = Math.atan2(dy, dx) * (180 / Math.PI); // -180 to 180
            // Normalize angle to 0-360 for easier checks? Or keep logic simple.

            let result = false;

            if (direction === 'RIGHT') {
                // Angle between -45 and 45? (0 is Right)
                result = Math.abs(angle) < 45;
            } else if (direction === 'LEFT') {
                // Angle > 135 or < -135 (180 is Left)
                result = Math.abs(angle) > 135;
            } else if (direction === 'DOWN') {
                // Angle between 45 and 135 (90 is Down)
                result = angle > 45 && angle < 135;
            } else if (direction === 'UP') {
                // Angle between -135 and -45 (-90 is Up)
                result = angle > -135 && angle < -45;
            }

            if (result && dist < minDist) {
                minDist = dist;
                bestCandidate = other;
            }
        });

        if (bestCandidate) {
            focusOnNode((bestCandidate as StarNode).id);
            musicManager.playUIHover();
        }
    };

    // Visibility Logic - Edge Based (Fog of War)
    const isNodeVisible = (node: StarNode) => {
        if (isEditing) return true;
        if (node.unlocked || node.type === 'start') return true;

        // Find parents from EDGES
        const parentIds = localEdges.filter(e => e.to === node.id).map(e => e.from);

        // If no parents (Root/Isolated), it's visible if it has no explicit prerequisites (or just visible by default)
        // Usually, if it's connected, it has parents.
        if (parentIds.length === 0) return true;

        // Visible only if ALL parents are UNLOCKED
        return parentIds.every(pid => {
            const parent = localNodes.find(n => n.id === pid);
            return parent && parent.unlocked;
        });
    };

    // Zoom Handling
    const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.1, 2.0));
    const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.1, 0.5));

    // Design Mode State
    const [designCursor, setDesignCursor] = React.useState({ x: 0, y: 0 });

    React.useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // GLOBAL ESCAPE & CONFIRM HANDLER (Priority Order)
            if (secretReveal) return; // Lock keyboard while Secret File transformation cinematic plays
            if (e.key === 'Escape' || e.key === 'k') {
                if (tutorialInfo) {
                    dismissTutorialInfo();
                    return;
                }
                if (editingNode) {
                    setEditingNode(null);
                    return;
                }
                if (confirmNode) {
                    setConfirmNode(null);
                    return;
                }
                // If in Design Mode, dragging? Cancel drag
                if (isEditing && dragNodeId) {
                    setDragNodeId(null);
                    return;
                }

                // If no modals, Close Star Map
                onClose();
                return;
            }

            // Tutorial / Description Window Confirm (J / Space / Enter)
            if (tutorialInfo) {
                if (['KeyJ', 'Space', 'Enter', 'NumpadEnter'].includes(e.code) || e.key.toLowerCase() === 'j') {
                    musicManager.playUIClick();
                    dismissTutorialInfo();
                }
                return; // Block other inputs
            }

            // If other modals are open, block other inputs
            if (editingNode) return;

            // MODAL NAVIGATION INTERCEPTION (Confirm Upgrade)
            if (confirmNode) {
                if (['ArrowLeft', 'a', 'ArrowRight', 'd'].includes(e.key)) {
                    setModalSelection(prev => prev === 'CONFIRM' ? 'CANCEL' : 'CONFIRM');
                    musicManager.playUIHover();
                }
                if (e.key === 'Enter' || e.key === 'j') {
                    musicManager.playUIClick();
                    if (modalSelection === 'CONFIRM') handleUpgradeConfirm();
                    else setConfirmNode(null);
                }
                return; // Stop processing
            }

            // --- DESIGN MODE INPUT ---
            if (isEditing) {
                const moveSpeed = e.shiftKey ? 50 : 25; // Shift for faster movement
                let dx = 0;
                let dy = 0;

                const k = e.key.toLowerCase();
                const c = e.code;
                if (['w', 'arrowup'].includes(k) || ['KeyW', 'ArrowUp'].includes(c)) dy = -moveSpeed;
                if (['s', 'arrowdown'].includes(k) || ['KeyS', 'ArrowDown'].includes(c)) dy = moveSpeed;
                if (['a', 'arrowleft'].includes(k) || ['KeyA', 'ArrowLeft'].includes(c)) dx = -moveSpeed;
                if (['d', 'arrowright'].includes(k) || ['KeyD', 'ArrowRight'].includes(c)) dx = moveSpeed;

                if (dx !== 0 || dy !== 0) {
                    const newX = designCursor.x + dx;
                    const newY = designCursor.y + dy;
                    setDesignCursor({ x: newX, y: newY });
                    setViewportPos({ x: newX, y: newY }); // Follow cursor

                    // If dragging, move node
                    if (dragNodeId) {
                        setLocalNodes(prev => prev.map(n =>
                            n.id === dragNodeId ? { ...n, x: newX, y: newY } : n
                        ));
                    }
                    return;
                }

                // Pick / Drop with Enter
                if (e.key === 'Enter') {
                    if (dragNodeId) {
                        // Drop
                        setDragNodeId(null);
                        musicManager.playUIClick();
                    } else {
                        // Pick nearest node within range
                        const hitRange = 40;
                        const target = localNodes.find(n =>
                            Math.abs(n.x - designCursor.x) < hitRange &&
                            Math.abs(n.y - designCursor.y) < hitRange
                        );
                        if (target) {
                            setDragNodeId(target.id);
                            // Snap cursor to node center
                            setDesignCursor({ x: target.x, y: target.y });
                            musicManager.playUIHover();
                        }
                    }
                    return;
                }

                // Allow Zoom in Edit Mode too
                if (e.key === 'r' || e.key === 'R') handleZoomIn();
                if (e.key === 'e' || e.key === 'E') handleZoomOut();

                return; // Consume other inputs in Edit Mode
            }
            // --- END DESIGN MODE INPUT ---

            if (e.key === 'r' || e.key === 'R') handleZoomIn();
            if (e.key === 'e' || e.key === 'E') handleZoomOut();

            // CHEAT KEY (T) - Developer testing
            if (e.key === 't' || e.key === 'T') {
                addResources('blue', 1000);
                addResources('yellow', 1000);
                addResources('red', 1000);
                console.log("[StarMap Cheat] Added 1000 of all resources.");
                musicManager.playCoinSound();
                return;
            }

            const k = e.key.toLowerCase();
            const c = e.code;
            if (['w', 'arrowup'].includes(k) || ['KeyW', 'ArrowUp'].includes(c)) handleNavigation('UP');
            if (['s', 'arrowdown'].includes(k) || ['KeyS', 'ArrowDown'].includes(c)) handleNavigation('DOWN');
            if (['a', 'arrowleft'].includes(k) || ['KeyA', 'ArrowLeft'].includes(c)) handleNavigation('LEFT');
            if (['d', 'arrowright'].includes(k) || ['KeyD', 'ArrowRight'].includes(c)) handleNavigation('RIGHT');

            // Confirm with J or Enter (Play Mode)
            if ((e.key === 'j' || e.key === 'Enter') && selectedNodeId) {
                const node = localNodes.find(n => n.id === selectedNodeId);
                if (node) {
                    const mockEvent = { stopPropagation: () => { } } as React.MouseEvent;
                    handleNodeClick(mockEvent, node);
                    musicManager.playUIClick();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);

        // Universal Gamepad Support in StarMap (D-pad/Stick navigate, L1/R1 zoom, × confirm, ○ back)
        const unsubscribeGamepad = gamepadManager.subscribeMenu((frame) => {
            if (secretReveal) return;
            for (const action of frame.actions) {
                if (action === 'cancel') {
                    if (tutorialInfo) {
                        dismissTutorialInfo();
                        return;
                    }
                    if (confirmNode) {
                        setConfirmNode(null);
                        return;
                    }
                    musicManager.playUIClick();
                    onClose();
                    return;
                }

                if (tutorialInfo) {
                    if (action === 'confirm') {
                        musicManager.playUIClick();
                        dismissTutorialInfo();
                    }
                    return;
                }

                if (confirmNode) {
                    if (action === 'left' || action === 'right') {
                        setModalSelection(prev => prev === 'CONFIRM' ? 'CANCEL' : 'CONFIRM');
                        musicManager.playUIHover();
                    } else if (action === 'confirm') {
                        musicManager.playUIClick();
                        if (modalSelection === 'CONFIRM') handleUpgradeConfirm();
                        else setConfirmNode(null);
                    }
                    return;
                }

                if (action === 'l1') { handleZoomOut(); continue; }
                if (action === 'r1') { handleZoomIn(); continue; }
                if (action === 'up') { handleNavigation('UP'); continue; }
                if (action === 'down') { handleNavigation('DOWN'); continue; }
                if (action === 'left') { handleNavigation('LEFT'); continue; }
                if (action === 'right') { handleNavigation('RIGHT'); continue; }

                if (action === 'confirm' && selectedNodeId) {
                    const node = localNodes.find(n => n.id === selectedNodeId);
                    if (node) {
                        const mockEvent = { stopPropagation: () => { } } as React.MouseEvent;
                        handleNodeClick(mockEvent, node);
                        musicManager.playUIClick();
                    }
                }
            }
        });

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            unsubscribeGamepad();
        };
    }, [localNodes, selectedNodeId, confirmNode, editingNode, tutorialInfo, secretReveal, modalSelection, onClose, isEditing, designCursor, dragNodeId]);

    // Drag & Drop Logic
    const handleMouseDown = (e: React.MouseEvent, id: string) => {
        if (!isEditing) return;
        e.stopPropagation();
        e.preventDefault(); // Prevent native drag/select
        setDragNodeId(id);
        // Do NOT select on mouse down, allow Click to handle selection/linking
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isEditing || !dragNodeId) return;

        const rect = e.currentTarget.getBoundingClientRect();
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rawX = (e.clientX - rect.left - centerX) / zoom;
        const rawY = (e.clientY - rect.top - centerY) / zoom;

        const snappedX = Math.round(rawX / 50) * 50;
        const snappedY = Math.round(rawY / 50) * 50;

        setLocalNodes(prev => prev.map(n =>
            n.id === dragNodeId ? { ...n, x: snappedX, y: snappedY } : n
        ));
    };

    const handleMouseUp = () => {
        setDragNodeId(null);
    };

    // Container event handlers for Map Dragging and Node Dragging
    const handleContainerMouseDown = (e: React.MouseEvent) => {
        setIsDraggingMap(true);
        setDragStartPos({ x: e.clientX, y: e.clientY });
        setInitialViewportPos({ x: viewportPos.x, y: viewportPos.y });
    };

    const handleContainerMouseMove = (e: React.MouseEvent) => {
        if (isDraggingMap) {
            const dx = (e.clientX - dragStartPos.x) / zoom;
            const dy = (e.clientY - dragStartPos.y) / zoom;
            setViewportPos({
                x: initialViewportPos.x - dx,
                y: initialViewportPos.y - dy
            });
            return;
        }

        // Pass to existing node dragging logic if not dragging map
        handleMouseMove(e);
    };

    const handleContainerMouseUp = () => {
        setIsDraggingMap(false);
        handleMouseUp();
    };

    // Node Interaction
    const handleNodeClick = (e: React.MouseEvent, node: StarNode) => {
        e.stopPropagation();

        if (isEditing) {
            // SINGLE CLICK: Select for linking
            if (!selectedNodeId || selectedNodeId === node.id) {
                setSelectedNodeId(node.id);
            } else {
                const existingEdgeIndex = localEdges.findIndex(edge =>
                    (edge.from === selectedNodeId && edge.to === node.id) ||
                    (edge.from === node.id && edge.to === selectedNodeId)
                );
                if (existingEdgeIndex >= 0) {
                    setLocalEdges(prev => prev.filter((_, i) => i !== existingEdgeIndex));
                } else {
                    setLocalEdges(prev => [...prev, { from: selectedNodeId, to: node.id }]);
                }
            }
        } else {
            if (!isNodeVisible(node)) return;

            // Connection Check (Redundant if Visibility ensures Parents Unlocked, but kept for safety)
            const isConnectable = localEdges.some(edge =>
                (edge.to === node.id && localNodes.find(n => n.id === edge.from)?.unlocked) ||
                (edge.from === node.id && localNodes.find(n => n.id === edge.to)?.unlocked)
            );
            if (!isConnectable && node.type !== 'start') return;

            const currentLevel = node.level || 0;
            const maxLevel = node.maxLevel || 1;
            const currency = node.currencyType || 'score';
            const cost = getNodeCost(node);

            const canAfford = currency === 'blue'
                ? (resources?.blue || 0) >= cost
                : currency === 'yellow'
                    ? (resources?.yellow || 0) >= cost
                    : currency === 'red'
                        ? (resources?.red || 0) >= cost
                        : score >= cost;

            if (currentLevel < maxLevel && canAfford && !isLockedByStage19(node)) {
                // Open Confirmation Dialog
                setModalSelection('CONFIRM'); // Reset Selection
                setConfirmNode(node);
            }
        }
    };

    const handleNodeDoubleClick = (e: React.MouseEvent, node: StarNode) => {
        if (!isEditing) return;
        e.stopPropagation();
        setEditingNode({ ...node }); // Copy to avoid mutation issues during edit
        setEditingLevel(0); // Reset to Level 1 Edit
    };

    const handleSaveEdit = () => {
        if (!editingNode) return;
        setLocalNodes(prev => prev.map(n => n.id === editingNode.id ? editingNode : n));
        setEditingNode(null);
    };

    const handleUpgradeConfirm = () => {
        if (!confirmNode) return;

        const node = confirmNode;
        const currentLevel = node.level || 0;
        const currency = node.currencyType || 'score';
        const cost = getNodeCost(node);

        // Double check affordability
        const canAfford = currency === 'blue'
            ? (resources?.blue || 0) >= cost
            : currency === 'yellow'
                ? (resources?.yellow || 0) >= cost
                : currency === 'red'
                    ? (resources?.red || 0) >= cost
                    : score >= cost;

        if (canAfford && !isLockedByStage19(node)) {
            const captureStats = () => ({
                survivalRate: StatsHelper.getSurvivalScoreRate(),
                grazeScore: StatsHelper.getGrazeScoreReward(),
                grazeRadius: StatsHelper.getGrazeRadius(),
                grazeHeat: StatsHelper.getGrazeHeatReward(),
                maxHeat: StatsHelper.getMaxHeat(),
                heatMultGain: StatsHelper.getHeatLevelMultiplierGain(),
                heatDecay: StatsHelper.getHeatDecayRate(),
                heatMaintain: StatsHelper.getHeatMaintainDuration(),
                hitboxSize: StatsHelper.getPlayerHitboxSize(),
                blueRate: StatsHelper.getDataConversionRate(),
                yellowRate: StatsHelper.getYellowConversionRate(),
                redRate: StatsHelper.getRedConversionRate(),
                plasmaRadius: StatsHelper.getPlasmaRadius(),
                plasmaCost: StatsHelper.getPlasmaHeatCost(),
                plasmaDuration: StatsHelper.getPlasmaDuration(),
                plasmaOrbScore: StatsHelper.getPlasmaOrbScore(),
                plasmaDup1: StatsHelper.getPlasmaDuplicateChance(),
                plasmaDup2: StatsHelper.getPlasmaDuplicate2Chance(),
                plasmaGem: StatsHelper.getPlasmaGemChance(),
                flashCost: StatsHelper.getFlashCost(),
                flashDuration: StatsHelper.getFlashDuration(),
                flashWindow: StatsHelper.getBeatFlashWindow(),
                flashScoreBonus: StatsHelper.getBeatFlashScoreBonusPerStack(),
                flashMeteorMult: StatsHelper.getFlashMeteorMultiplier(),
                freezeSlow: StatsHelper.getFreezeSlowFactor(),
                freezeDuration: StatsHelper.getFreezeDuration(),
                freezeCost: StatsHelper.getFreezeHeatCost(),
                freezeCooldown: StatsHelper.getFreezeCooldown(),
                thunderChance: StatsHelper.getTimeThunderChance(),
                thunderMult: StatsHelper.getTimeThunderMultiplier(),
                stormChance: StatsHelper.getThunderstormChance(),
                stormCount: StatsHelper.getThunderstormCount(),
                overloadBonus: StatsHelper.getOverloadScoreBonus(),
                energyRecovery: StatsHelper.getEnergyRecoveryRate(),
            });
            const beforeStats = captureStats();

            if (currency === 'blue') addResources('blue', -cost);
            else if (currency === 'yellow') addResources('yellow', -cost);
            else if (currency === 'red') addResources('red', -cost);
            else setScore(score - cost);

            const newLevel = currentLevel + 1;
            const newNodes = localNodes.map(n =>
                n.id === node.id ? { ...n, unlocked: true, level: newLevel } : n
            );
            setLocalNodes(newNodes);
            updateStarmapNodes(newNodes, node.id);

            // Compute exact Before -> After Research Breakthrough comparison
            const afterStats = captureStats();
            const localizedEntry = (t.starmapNodes as Record<string, { title?: string; desc?: string } | undefined>)?.[node.id];
            const nodeTitle = localizedEntry?.title || node.label;
            const isZh = currentLanguage === 'zh';
            const isZhCn = currentLanguage === 'zh-CN';
            const isJa = currentLanguage === 'ja';
            const unlockedBadgeText = isZh ? '已解鎖' : isZhCn ? '已解锁' : isJa ? '解放' : 'UNLOCKED';
            const fmtPct = (b: number, a: number) => {
                if (b <= 0) return unlockedBadgeText;
                const pct = Math.round(((a - b) / b) * 100);
                return pct >= 0 ? `+${pct}%` : `${pct}%`;
            };

            let statLine = localizedEntry?.desc || node.description;
            let deltaBadge: string | undefined = newLevel === 1 && (node.maxLevel || 1) === 1 ? unlockedBadgeText : `Lv.${newLevel}`;
            let extraNote: string | undefined;

            if (afterStats.survivalRate !== beforeStats.survivalRate) {
                const label = isZh ? '每秒生存得分' : isZhCn ? '每秒生存得分' : isJa ? '毎秒生存スコア' : 'Survival Score/s';
                statLine = `${label} ${beforeStats.survivalRate.toLocaleString()} → ${afterStats.survivalRate.toLocaleString()}`;
                deltaBadge = fmtPct(beforeStats.survivalRate, afterStats.survivalRate);
                const extra20s = (afterStats.survivalRate - beforeStats.survivalRate) * 20;
                extraNote = isZh
                    ? `預估存活 20 秒可額外獲得 +${extra20s.toLocaleString()} 分`
                    : isZhCn
                        ? `预估存活 20 秒可额外获得 +${extra20s.toLocaleString()} 分`
                        : isJa
                            ? `20秒生存で +${extra20s.toLocaleString()} スコア増`
                            : `Est. +${extra20s.toLocaleString()} bonus score per 20s`;
            } else if (afterStats.grazeScore !== beforeStats.grazeScore) {
                const label = isZh ? '基礎擦彈得分' : isZhCn ? '基础擦弹得分' : isJa ? '基本かすりスコア' : 'Base Graze Score';
                statLine = `${label} ${beforeStats.grazeScore.toLocaleString()} → ${afterStats.grazeScore.toLocaleString()}`;
                deltaBadge = fmtPct(beforeStats.grazeScore, afterStats.grazeScore);
            } else if (afterStats.grazeRadius !== beforeStats.grazeRadius) {
                const label = isZh ? '擦彈範圍半徑' : isZhCn ? '擦弹范围半径' : isJa ? 'かすり範囲' : 'Graze Radius';
                statLine = `${label} ${beforeStats.grazeRadius}px → ${afterStats.grazeRadius}px`;
                deltaBadge = fmtPct(beforeStats.grazeRadius, afterStats.grazeRadius);
            } else if (afterStats.grazeHeat !== beforeStats.grazeHeat) {
                const label = isZh ? '單次擦彈熱能' : isZhCn ? '单次擦弹热能' : isJa ? 'かすり熱量' : 'Graze Heat';
                statLine = `${label} +${beforeStats.grazeHeat.toFixed(1)} → +${afterStats.grazeHeat.toFixed(1)}`;
                deltaBadge = fmtPct(beforeStats.grazeHeat, afterStats.grazeHeat);
            } else if (afterStats.maxHeat !== beforeStats.maxHeat) {
                const label = isZh ? '熱能上限' : isZhCn ? '热能上限' : isJa ? '最大ヒート' : 'Max Heat';
                statLine = `${label} ${beforeStats.maxHeat}% → ${afterStats.maxHeat}%`;
                deltaBadge = beforeStats.maxHeat === 0 ? unlockedBadgeText : `+${afterStats.maxHeat - beforeStats.maxHeat}%`;
            } else if (afterStats.heatMultGain !== beforeStats.heatMultGain) {
                const label = isZh ? '每格熱能倍率' : isZhCn ? '每格热能倍率' : isJa ? 'ヒート倍率/段' : 'Heat Mult/Bar';
                statLine = `${label} +${beforeStats.heatMultGain.toFixed(2)}× → +${afterStats.heatMultGain.toFixed(2)}×`;
                deltaBadge = fmtPct(beforeStats.heatMultGain, afterStats.heatMultGain);
            } else if (afterStats.blueRate !== beforeStats.blueRate) {
                const label = isZh ? '藍色轉換比率' : isZhCn ? '蓝色转换比率' : isJa ? '青変換レート' : 'Blue Rate';
                statLine = `${label} ${beforeStats.blueRate}:1 → ${afterStats.blueRate}:1`;
                deltaBadge = fmtPct(beforeStats.blueRate, afterStats.blueRate);
            } else if (afterStats.yellowRate !== beforeStats.yellowRate) {
                const label = isZh ? '黃色轉換比率' : isZhCn ? '黄色转换比率' : isJa ? '黄変換レート' : 'Yellow Rate';
                statLine = `${label} ${beforeStats.yellowRate.toLocaleString()}:1 → ${afterStats.yellowRate.toLocaleString()}:1`;
                deltaBadge = fmtPct(beforeStats.yellowRate, afterStats.yellowRate);
            } else if (afterStats.redRate !== beforeStats.redRate) {
                const label = isZh ? '紅色轉換比率' : isZhCn ? '红色转换比率' : isJa ? '赤変換レート' : 'Red Rate';
                statLine = `${label} ${beforeStats.redRate.toLocaleString()}:1 → ${afterStats.redRate.toLocaleString()}:1`;
                deltaBadge = fmtPct(beforeStats.redRate, afterStats.redRate);
            } else if (afterStats.plasmaRadius !== beforeStats.plasmaRadius) {
                const label = isZh ? '電漿消除半徑' : isZhCn ? '电浆消除半径' : isJa ? 'プラズマ範囲' : 'Plasma Radius';
                statLine = `${label} ${beforeStats.plasmaRadius}px → ${afterStats.plasmaRadius}px`;
                deltaBadge = fmtPct(beforeStats.plasmaRadius, afterStats.plasmaRadius);
            } else if (afterStats.flashCost !== beforeStats.flashCost) {
                const label = isZh ? '閃現耗熱' : isZhCn ? '闪现耗热' : isJa ? 'フラッシュ消費' : 'Flash Heat Cost';
                statLine = `${label} ${beforeStats.flashCost}% → ${afterStats.flashCost}%`;
                deltaBadge = fmtPct(beforeStats.flashCost, afterStats.flashCost);
            } else if (afterStats.flashMeteorMult !== beforeStats.flashMeteorMult) {
                const label = isZh ? '反擊流星倍率' : isZhCn ? '反击流星倍率' : isJa ? '反撃流星倍率' : 'Meteor Mult';
                statLine = `${label} ${beforeStats.flashMeteorMult.toFixed(1)}× → ${afterStats.flashMeteorMult.toFixed(1)}×`;
                deltaBadge = fmtPct(beforeStats.flashMeteorMult, afterStats.flashMeteorMult);
            } else if (afterStats.thunderChance !== beforeStats.thunderChance) {
                const label = isZh ? '時間雷鳴機率' : isZhCn ? '时间雷鸣几率' : isJa ? 'タイムサンダー率' : 'Thunder Chance';
                statLine = `${label} ${Math.round(beforeStats.thunderChance * 100)}% → ${Math.round(afterStats.thunderChance * 100)}%`;
                deltaBadge = `+${Math.round((afterStats.thunderChance - beforeStats.thunderChance) * 100)}%`;
            } else if (afterStats.thunderMult !== beforeStats.thunderMult) {
                const label = isZh ? '時間雷鳴倍率' : isZhCn ? '时间雷鸣倍率' : isJa ? 'タイムサンダー倍率' : 'Thunder Mult';
                statLine = `${label} ${beforeStats.thunderMult.toFixed(1)}× → ${afterStats.thunderMult.toFixed(1)}×`;
                deltaBadge = fmtPct(beforeStats.thunderMult, afterStats.thunderMult);
            } else if (afterStats.hitboxSize !== beforeStats.hitboxSize) {
                const label = isZh ? '核心判定大小' : isZhCn ? '核心判定大小' : isJa ? 'コア判定サイズ' : 'Core Hitbox';
                statLine = `${label} ${beforeStats.hitboxSize.toFixed(1)}px → ${afterStats.hitboxSize.toFixed(1)}px`;
                deltaBadge = fmtPct(beforeStats.hitboxSize, afterStats.hitboxSize);
            }

            setBreakthroughToast({
                title: nodeTitle,
                levelText: (node.maxLevel || 1) > 1 ? `Lv.${currentLevel} → Lv.${newLevel}` : unlockedBadgeText,
                statLine,
                deltaBadge,
                extraNote,
            });
            if (breakthroughTimerRef.current !== null) window.clearTimeout(breakthroughTimerRef.current);
            breakthroughTimerRef.current = window.setTimeout(() => setBreakthroughToast(null), 3800);

            useGameSaveStore.getState().pushRecentUpgrade({
                nodeId: node.id,
                title: nodeTitle,
                statLine,
                deltaBadge,
            });

            // Onboarding Telemetry Milestones
            onboardingTelemetry.recordMilestone('firstUpgrade');
            if (node.id === 'heat_unlock') onboardingTelemetry.recordMilestone('firstHeatUnlock');
            if (node.id === 'flash_unlock' || node.id === 'burst_unlock' || node.id === 'freeze_unlock') {
                onboardingTelemetry.recordMilestone('firstActiveSkill');
            }

            // ACHIEVEMENT TRIGGERS (StarMap milestones)
            const unlockAch = useGameSaveStore.getState().unlockAchievement;
            if (node.id === 'data_extractor_yellow') unlockAch('ACH_YELLOW_AGE');
            if (node.id === 'data_extractor_red') unlockAch('ACH_RED_AGE');
            const finiteNodes = newNodes.filter(n => (n.maxLevel || 1) < 100);
            const unlockedFinite = finiteNodes.filter(n => n.unlocked).length;
            if (unlockedFinite >= 10) unlockAch('ACH_FIRST_TEN_NODES');
            if (unlockedFinite >= Math.floor(finiteNodes.length / 2)) unlockAch('ACH_HALF_STARMAP');
            if (unlockedFinite >= finiteNodes.length) unlockAch('ACH_ALL_STARMAP');

            // Trigger Lab-Coat Eureka lightbulb animation + "Ding!" SFX on the Mascot Stage!
            window.dispatchEvent(new CustomEvent('mascot:eureka'));

            // TUTORIAL TRIGGER
            if (node.id === 'Grazer') {
                setTutorialInfo({
                    title: `${t.tutorial.graze}`,
                    desc: `${t.tutorial.desc1}\n${t.tutorial.desc2_pre}${t.tutorial.desc2_heat}${t.tutorial.desc2_mid}${t.tutorial.desc2_score}${t.tutorial.desc2_post}`
                });
            } else if (node.id === 'burst_unlock') {
                setTutorialInfo({
                    title: t.tutorial.systems.plasmaTitle,
                    desc: t.tutorial.systems.plasmaDesc
                });
            } else if (node.id === 'plasma_unlock_transfer') {
                setTutorialInfo({
                    title: t.tutorial.systems.plasmaTransferTitle,
                    desc: t.tutorial.systems.plasmaTransferDesc
                });
            } else if (node.id === 'flash_unlock') {
                setTutorialInfo({
                    title: t.tutorial.systems.flashTitle,
                    desc: t.tutorial.systems.flashDesc
                });
            } else if (node.id === 'flash_meteor') {
                setTutorialInfo({
                    title: t.tutorial.systems.flashMeteorTitle,
                    desc: t.tutorial.systems.flashMeteorDesc
                });
            } else if (node.id === 'heat_unlock') {
                setTutorialInfo({
                    title: t.tutorial.systems.heatTitle,
                    desc: t.tutorial.systems.heatDesc
                });
            } else if (node.id === 'freeze_unlock') {
                setTutorialInfo({
                    title: t.tutorial.systems.freezeTitle,
                    desc: t.tutorial.systems.freezeDesc
                });
            } else if (node.id === 'unlock_gear') {
                setTutorialInfo({
                    title: t.tutorial.systems.gearTitle,
                    desc: t.tutorial.systems.gearDesc
                });
            } else if (node.id === 'overload_unlock') {
                setTutorialInfo({
                    title: t.tutorial.systems.overloadTitle,
                    desc: t.tutorial.systems.overloadDesc
                });
            } else if (node.id === 'overload_buster') {
                setTutorialInfo({
                    title: t.tutorial.systems.overloadBusterTitle,
                    desc: t.tutorial.systems.overloadBusterDesc
                });
            } else if (node.id === 'unlock_beat_flash') {
                setTutorialInfo({
                    title: t.tutorial.systems.beatFlashTitle,
                    desc: t.tutorial.systems.beatFlashDesc
                });
            } else if (node.id === 'unlock_ice_fire') {
                setTutorialInfo({
                    title: t.tutorial.systems.iceFireTitle,
                    desc: t.tutorial.systems.iceFireDesc
                });
            } else if (node.id === 'synchro_converter') {
                setTutorialInfo({
                    title: t.tutorial.systems.synchroConverterTitle,
                    desc: t.tutorial.systems.synchroConverterDesc
                });
            } else if (node.id === 'data_extractor_yellow') {
                const yellowCompressGuide: TutorialModalData = {
                    anchor: 'compression',
                    accent: 'yellow',
                    title: currentLanguage === 'zh'
                        ? '數據壓縮合成已解鎖！'
                        : currentLanguage === 'zh-CN'
                            ? '数据压缩合成已解锁！'
                            : currentLanguage === 'ja'
                                ? 'データ圧縮合成が解放！'
                                : 'DATA COMPRESSION ONLINE!',
                    desc: currentLanguage === 'zh'
                        ? `過剩的藍色數據現在可以直接在右側【數據壓縮合成】區向上壓縮！\n\n• 壓縮比率：${BLUE_TO_YELLOW_RATIO} 藍色 △ → 1 黃色 ◇\n• 點擊 [50%] 或 [+N (MAX)] 即可一鍵轉換，\n  讓你把溢出的藍色資源全部化為黃色強化動力！`
                        : currentLanguage === 'zh-CN'
                            ? `过剩的蓝色数据现在可以直接在右侧【数据压缩合成】区向上压缩！\n\n• 压缩比率：${BLUE_TO_YELLOW_RATIO} 蓝色 △ → 1 黄色 ◇\n• 点击 [50%] 或 [+N (MAX)] 即可一键转换，\n  把溢出的蓝色资源全部化为黄色强化动力！`
                            : currentLanguage === 'ja'
                                ? `余った青データは右側の【データ圧縮合成】パネルから上位変換できます！\n\n• 変換レート：青 △ ${BLUE_TO_YELLOW_RATIO} → 黄 ◇ 1\n• [50%] または [+N (MAX)] ボタンで一括変換し、\n  余剰リソースを効率よく強化に活かしましょう！`
                                : `Excess Blue Data can now be compressed upward using the [DATA COMPRESSION] panel on the right!\n\n• Ratio: ${BLUE_TO_YELLOW_RATIO} Blue △ → 1 Yellow ◇\n• Click [50%] or [+N (MAX)] to convert surplus Blue into Yellow in one click!`,
                };
                setTutorialInfo({
                    title: t.tutorial.systems.dataExtractorYellowTitle,
                    desc: t.tutorial.systems.dataExtractorYellowDesc,
                    next: yellowCompressGuide,
                });
            } else if (node.id === 'data_extractor_red') {
                const redCompressGuide: TutorialModalData = {
                    anchor: 'compression',
                    accent: 'red',
                    title: currentLanguage === 'zh'
                        ? '高階壓縮合成已解鎖！'
                        : currentLanguage === 'zh-CN'
                            ? '高阶压缩合成已解锁！'
                            : currentLanguage === 'ja'
                                ? '上位データ圧縮が解放！'
                                : 'RED COMPRESSION ONLINE!',
                    desc: currentLanguage === 'zh'
                        ? `右側【數據壓縮合成】已新增黃轉紅通道！\n\n• 壓縮比率：${YELLOW_TO_RED_RATIO} 黃色 ◇ → 1 紅色 ⬠\n• 即使還在第 13 關以前，也能把多餘的黃色（或藍→黃→紅）數據\n  直接壓縮成紅色數據，加速推進終盤強化！`
                        : currentLanguage === 'zh-CN'
                            ? `右侧【数据压缩合成】已新增黄转红通道！\n\n• 压缩比率：${YELLOW_TO_RED_RATIO} 黄色 ◇ → 1 红色 ⬠\n• 即使还在第 13 关以前，也能把多余的黄色（或蓝→黄→红）数据\n  直接压缩成红色数据，加速推进终盘强化！`
                            : currentLanguage === 'ja'
                                ? `右側の【データ圧縮合成】に黄→赤ルートが追加されました！\n\n• 変換レート：黄 ◇ ${YELLOW_TO_RED_RATIO} → 赤 ⬠ 1\n• 余った黄色データをワンクリックで赤色データへ圧縮し、\n  終盤の強化を加速できます！`
                                : `Yellow → Red compression is now active in the [DATA COMPRESSION] panel on the right!\n\n• Ratio: ${YELLOW_TO_RED_RATIO} Yellow ◇ → 1 Red ⬠\n• Compress surplus Yellow into Red anytime with [50%] or [+N (MAX)]!`,
                };
                setTutorialInfo({
                    title: t.tutorial.systems.dataExtractorRedTitle,
                    desc: t.tutorial.systems.dataExtractorRedDesc,
                    next: redCompressGuide,
                });
            } else if (node.id === 'time_thunder') {
                setTutorialInfo({
                    title: t.tutorial.systems.timeThunderTitle,
                    desc: t.tutorial.systems.timeThunderDesc
                });
            } else if (node.id === 'thunderstorm_unlock') {
                setTutorialInfo({
                    title: t.tutorial.systems.thunderstormTitle,
                    desc: t.tutorial.systems.thunderstormDesc
                });
            } else if (node.id === 'unlock_stage_20') {
                useGameSaveStore.getState().unlockTrack('20_ The End of the world_mp3');

                // Compute exact screen coordinates of the unlocked Secret File node inside the CRT viewport
                const originX = Math.max(60, Math.min(containerSize.w - 60, containerSize.w / 2 + (node.x - viewportPos.x) * zoom));
                const originY = Math.max(60, Math.min(containerSize.h - 60, containerSize.h / 2 + (node.y - viewportPos.y) * zoom));

                // Clear any previous timers & launch 3-stage cinematic transformation
                secretRevealTimersRef.current.forEach(id => window.clearTimeout(id));
                secretRevealTimersRef.current = [];

                musicManager.playTimeGlitchSound();
                setSecretReveal({ phase: 'CRACKING', originX, originY });

                const t1 = window.setTimeout(() => {
                    musicManager.playMassiveShatterSound();
                    setSecretReveal({ phase: 'SHATTERED', originX, originY });
                }, 680);

                const t2 = window.setTimeout(() => {
                    setSecretReveal({ phase: 'GROWING', originX, originY });
                }, 940);

                const t3 = window.setTimeout(() => {
                    setSecretReveal({ phase: 'HANDOFF', originX, originY });
                }, 2620);

                const t4 = window.setTimeout(() => {
                    setSecretReveal(null);
                    if (onRevealStage20) {
                        onRevealStage20();
                    } else {
                        onClose();
                    }
                }, 2960);

                secretRevealTimersRef.current = [t1, t2, t3, t4];
            }
        }
        setConfirmNode(null);
    };

    const handleBackgroundClick = () => {
        if (isEditing) setSelectedNodeId(null);
    };

    // getPrereqText removed

    const upgradeableVisible = localNodes.filter(n => {
        if (!isNodeVisible(n)) return false;
        const maxLv = n.maxLevel || 1;
        return (n.level || 0) < maxLv;
    });
    const affordableVisible = upgradeableVisible.filter(n => {
        if (isLockedByStage19(n)) return false;
        const cost = getNodeCost(n);
        const avail = n.currencyType === 'blue' ? (resources?.blue || 0)
            : n.currencyType === 'yellow' ? (resources?.yellow || 0)
                : n.currencyType === 'red' ? (resources?.red || 0)
                    : score;
        return avail >= cost;
    });
    const locateTargets = affordableVisible;
    const unlockedCount = localNodes.filter(n => n.unlocked).length;

    // Data Compression availability & previews (Blue -> Yellow, Yellow -> Red)
    const isYellowExtractorUnlocked = localNodes.some(n => n.id === 'data_extractor_yellow' && n.unlocked);
    const isRedExtractorUnlocked = localNodes.some(n => n.id === 'data_extractor_red' && n.unlocked);
    const blueAvail = resources?.blue || 0;
    const yellowAvail = resources?.yellow || 0;
    const blueHalf = calculateCompression(blueAvail, BLUE_TO_YELLOW_RATIO, 0.5);
    const blueMax = calculateCompression(blueAvail, BLUE_TO_YELLOW_RATIO, 1);
    const yellowHalf = calculateCompression(yellowAvail, YELLOW_TO_RED_RATIO, 0.5);
    const yellowMax = calculateCompression(yellowAvail, YELLOW_TO_RED_RATIO, 1);

    const compressionTitle = currentLanguage === 'zh'
        ? '數據壓縮合成'
        : currentLanguage === 'zh-CN'
            ? '数据压缩合成'
            : currentLanguage === 'ja'
                ? 'データ圧縮合成'
                : 'DATA COMPRESSION';

    const handleCompress = (from: 'blue' | 'yellow', to: 'yellow' | 'red', plan: { inputCost: number; outputGain: number }) => {
        if (plan.outputGain <= 0) return;
        const ok = convertResources(from, to, plan.inputCost, plan.outputGain);
        if (ok) {
            musicManager.playPowerUp();
        }
    };

    const starMapSidePanel = (
        <div className="flex flex-col gap-2.5 font-mono">
            {/* Card 1: Resources & Network Progress */}
            <div className="rounded-xl bg-[#0b101b]/95 border border-cyan-500/40 p-3 shadow-[0_0_16px_rgba(34,211,238,0.12)]">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold tracking-[0.2em] text-cyan-400 uppercase">DATA RESOURCES</span>
                    <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                        {unlockedCount} / {localNodes.length}
                    </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                    {/* Blue Data */}
                    <div className="rounded-lg bg-blue-950/45 border border-blue-500/35 px-2 py-2 flex flex-col items-center justify-center min-w-0">
                        <div className="flex items-center gap-1.5">
                            <Triangle className="text-blue-400 fill-blue-500 drop-shadow-[0_0_6px_rgba(59,130,246,0.8)] shrink-0" size={14} />
                            <span className="text-[10px] text-blue-300/80 font-bold">BLUE</span>
                        </div>
                        <span className="text-sm xl:text-base font-black text-blue-300 tabular-nums mt-0.5 truncate max-w-full" title={blueAvail.toLocaleString()}>
                            {formatCompactNumber(blueAvail)}
                        </span>
                    </div>

                    {/* Yellow Data */}
                    <div className={clsx(
                        "rounded-lg px-2 py-2 flex flex-col items-center justify-center border min-w-0",
                        yellowAvail > 0
                            ? "bg-yellow-950/40 border-yellow-500/35"
                            : "bg-slate-900/50 border-slate-800 opacity-50"
                    )}>
                        <div className="flex items-center gap-1.5">
                            <Square className="text-yellow-400 fill-yellow-500 drop-shadow-[0_0_6px_rgba(234,179,8,0.8)] shrink-0" size={13} />
                            <span className="text-[10px] text-yellow-300/80 font-bold">YLW</span>
                        </div>
                        <span className="text-sm xl:text-base font-black text-yellow-300 tabular-nums mt-0.5 truncate max-w-full" title={yellowAvail.toLocaleString()}>
                            {formatCompactNumber(yellowAvail)}
                        </span>
                    </div>

                    {/* Red Data */}
                    <div className={clsx(
                        "rounded-lg px-2 py-2 flex flex-col items-center justify-center border min-w-0",
                        (resources?.red || 0) > 0
                            ? "bg-red-950/40 border-red-500/35"
                            : "bg-slate-900/50 border-slate-800 opacity-50"
                    )}>
                        <div className="flex items-center gap-1.5">
                            <Pentagon className="text-red-400 fill-red-500 drop-shadow-[0_0_6px_rgba(239,68,68,0.8)] shrink-0" size={14} />
                            <span className="text-[10px] text-red-300/80 font-bold">RED</span>
                        </div>
                        <span className="text-sm xl:text-base font-black text-red-300 tabular-nums mt-0.5 truncate max-w-full" title={(resources?.red || 0).toLocaleString()}>
                            {formatCompactNumber(resources?.red || 0)}
                        </span>
                    </div>
                </div>

                {/* Data Compression Controls (Blue -> Yellow, Yellow -> Red) */}
                {(isYellowExtractorUnlocked || isRedExtractorUnlocked) && (
                    <div className={clsx(
                        "mt-2.5 pt-2.5 border-t flex flex-col gap-1.5 transition-all duration-300",
                        tutorialInfo?.anchor === 'compression'
                            ? (tutorialInfo.accent === 'red'
                                ? "border-red-400/70 rounded-lg p-2 -mx-1 bg-red-950/35 ring-2 ring-red-400 shadow-[0_0_24px_rgba(248,113,113,0.65)] animate-pulse"
                                : "border-yellow-400/70 rounded-lg p-2 -mx-1 bg-yellow-950/35 ring-2 ring-yellow-300 shadow-[0_0_24px_rgba(250,204,21,0.65)] animate-pulse")
                            : "border-cyan-500/20"
                    )}>
                        <div className="flex items-center justify-between text-[10px] tracking-wider text-slate-400">
                            <span className="font-bold text-cyan-300/85">{compressionTitle}</span>
                            <span className="text-slate-500">50% / MAX</span>
                        </div>

                        {isYellowExtractorUnlocked && (
                            <div className="flex items-center justify-between gap-1.5 rounded-lg bg-black/45 border border-yellow-500/25 px-2 py-1.5">
                                <div className="flex items-center gap-1 text-[10px] font-bold text-slate-300 shrink-0">
                                    <span className="text-blue-300">{BLUE_TO_YELLOW_RATIO}</span>
                                    <Triangle size={9} className="text-blue-400 fill-blue-500" />
                                    <span className="text-slate-500">→</span>
                                    <span className="text-yellow-300">1</span>
                                    <Square size={9} className="text-yellow-400 fill-yellow-500" />
                                </div>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        disabled={blueHalf.outputGain <= 0}
                                        onClick={() => handleCompress('blue', 'yellow', blueHalf)}
                                        onMouseEnter={() => blueHalf.outputGain > 0 && musicManager.playUIHover()}
                                        title={`-${blueHalf.inputCost.toLocaleString()} BLUE → +${blueHalf.outputGain.toLocaleString()} YLW`}
                                        className={clsx(
                                            "px-1.5 py-0.5 rounded text-[10px] font-bold border transition-all tabular-nums",
                                            blueHalf.outputGain > 0
                                                ? "bg-yellow-500/15 border-yellow-400/50 text-yellow-200 hover:bg-yellow-500/30 cursor-pointer"
                                                : "bg-slate-900/60 border-slate-800 text-slate-600 cursor-not-allowed"
                                        )}
                                    >
                                        50%
                                    </button>
                                    <button
                                        type="button"
                                        disabled={blueMax.outputGain <= 0}
                                        onClick={() => handleCompress('blue', 'yellow', blueMax)}
                                        onMouseEnter={() => blueMax.outputGain > 0 && musicManager.playUIHover()}
                                        title={`-${blueMax.inputCost.toLocaleString()} BLUE → +${blueMax.outputGain.toLocaleString()} YLW`}
                                        className={clsx(
                                            "px-2 py-0.5 rounded text-[10px] font-black border transition-all tabular-nums",
                                            blueMax.outputGain > 0
                                                ? "bg-yellow-500/25 border-yellow-400/75 text-yellow-100 hover:bg-yellow-500/45 shadow-[0_0_8px_rgba(250,204,21,0.25)] cursor-pointer"
                                                : "bg-slate-900/60 border-slate-800 text-slate-600 cursor-not-allowed"
                                        )}
                                    >
                                        {blueMax.outputGain > 0 ? `+${blueMax.outputGain.toLocaleString()}` : 'MAX'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {isRedExtractorUnlocked && (
                            <div className="flex items-center justify-between gap-1.5 rounded-lg bg-black/45 border border-red-500/25 px-2 py-1.5">
                                <div className="flex items-center gap-1 text-[10px] font-bold text-slate-300 shrink-0">
                                    <span className="text-yellow-300">{YELLOW_TO_RED_RATIO}</span>
                                    <Square size={9} className="text-yellow-400 fill-yellow-500" />
                                    <span className="text-slate-500">→</span>
                                    <span className="text-red-300">1</span>
                                    <Pentagon size={10} className="text-red-400 fill-red-500" />
                                </div>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        disabled={yellowHalf.outputGain <= 0}
                                        onClick={() => handleCompress('yellow', 'red', yellowHalf)}
                                        onMouseEnter={() => yellowHalf.outputGain > 0 && musicManager.playUIHover()}
                                        title={`-${yellowHalf.inputCost.toLocaleString()} YLW → +${yellowHalf.outputGain.toLocaleString()} RED`}
                                        className={clsx(
                                            "px-1.5 py-0.5 rounded text-[10px] font-bold border transition-all tabular-nums",
                                            yellowHalf.outputGain > 0
                                                ? "bg-red-500/15 border-red-400/50 text-red-200 hover:bg-red-500/30 cursor-pointer"
                                                : "bg-slate-900/60 border-slate-800 text-slate-600 cursor-not-allowed"
                                        )}
                                    >
                                        50%
                                    </button>
                                    <button
                                        type="button"
                                        disabled={yellowMax.outputGain <= 0}
                                        onClick={() => handleCompress('yellow', 'red', yellowMax)}
                                        onMouseEnter={() => yellowMax.outputGain > 0 && musicManager.playUIHover()}
                                        title={`-${yellowMax.inputCost.toLocaleString()} YLW → +${yellowMax.outputGain.toLocaleString()} RED`}
                                        className={clsx(
                                            "px-2 py-0.5 rounded text-[10px] font-black border transition-all tabular-nums",
                                            yellowMax.outputGain > 0
                                                ? "bg-red-500/25 border-red-400/75 text-red-100 hover:bg-red-500/45 shadow-[0_0_8px_rgba(239,68,68,0.25)] cursor-pointer"
                                                : "bg-slate-900/60 border-slate-800 text-slate-600 cursor-not-allowed"
                                        )}
                                    >
                                        {yellowMax.outputGain > 0 ? `+${yellowMax.outputGain.toLocaleString()}` : 'MAX'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Card 2: Quick Navigation & Zoom Shortcuts */}
            <div className="rounded-xl bg-[#0b101b]/95 border border-yellow-500/35 p-3 shadow-[0_0_16px_rgba(250,204,21,0.08)] flex flex-col gap-2">
                <button
                    type="button"
                    disabled={locateTargets.length === 0}
                    onClick={() => {
                        if (locateTargets.length === 0) return;
                        musicManager.playUIClick();
                        const target = locateTargets[upgradeCycleIdx % locateTargets.length];
                        setUpgradeCycleIdx((upgradeCycleIdx + 1) % locateTargets.length);
                        focusOnNode(target.id);
                    }}
                    onMouseEnter={() => locateTargets.length > 0 && musicManager.playUIHover()}
                    className={clsx(
                        "w-full py-2.5 px-3 rounded-lg font-bold font-mono text-xs border transition-all flex items-center justify-center gap-2",
                        locateTargets.length > 0
                            ? "bg-yellow-500/20 border-yellow-400 text-yellow-200 hover:bg-yellow-500/35 shadow-[0_0_14px_rgba(250,204,21,0.3)] cursor-pointer"
                            : "bg-slate-900/60 border-slate-800 text-slate-500 cursor-not-allowed"
                    )}
                >
                    <Sparkles size={14} />
                    {t.starmapUI?.locateUpgradeable || 'LOCATE UPGRADE'} ({locateTargets.length})
                </button>

                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={() => {
                            musicManager.playUIClick();
                            focusOnNode('data_extractor');
                        }}
                        onMouseEnter={() => musicManager.playUIHover()}
                        className="py-2 px-3 rounded-lg font-bold font-mono text-xs border bg-slate-800/80 border-cyan-600/50 text-cyan-300 hover:bg-slate-700 transition-all"
                    >
                        {t.starmapUI?.resetOrigin || 'ORIGIN'}
                    </button>

                    <div className="flex items-center justify-between rounded-lg bg-slate-900/80 border border-slate-700 px-1.5 py-1">
                        <button
                            onClick={() => { musicManager.playUIClick(); handleZoomOut(); }}
                            onMouseEnter={() => musicManager.playUIHover()}
                            title="Zoom Out [E]"
                            className="w-7 h-7 rounded bg-slate-800 border border-slate-600 flex items-center justify-center hover:bg-slate-700 font-bold text-sm"
                        >-</button>
                        <span className="text-[11px] font-bold text-slate-300 tabular-nums">
                            {Math.round(zoom * 100)}%
                        </span>
                        <button
                            onClick={() => { musicManager.playUIClick(); handleZoomIn(); }}
                            onMouseEnter={() => musicManager.playUIHover()}
                            title="Zoom In [R]"
                            className="w-7 h-7 rounded bg-slate-800 border border-slate-600 flex items-center justify-center hover:bg-slate-700 font-bold text-sm"
                        >+</button>
                    </div>
                </div>

                <button
                    onClick={() => { musicManager.playUIClick(); onClose(); }}
                    onMouseEnter={() => musicManager.playUIHover()}
                    className="w-full py-2 px-4 bg-red-600/85 hover:bg-red-500 border border-red-400/60 rounded-lg text-white font-bold text-xs tracking-widest transition-all"
                >
                    [ ESC ] CLOSE LINK
                </button>
            </div>
        </div>
    );

    return (
        <CyberDeckShell
            mode="STARMAP"
            modeLabel="NEURAL STARMAP"
            statusHint="[DRAG / WASD] PAN   |   [WHEEL / E / R] ZOOM   |   [CLICK / ENTER] UPGRADE   |   [ESC] BACK"
            subtleScanlines={true}
            sidePanel={starMapSidePanel}
        >
            <div
                ref={mapContainerRef}
                className="relative w-full h-full bg-gray-950/90 text-white overflow-hidden select-none"
                onMouseDown={handleContainerMouseDown}
                onMouseMove={handleContainerMouseMove}
                onMouseUp={handleContainerMouseUp}
                onMouseLeave={handleContainerMouseUp}
                onClick={handleBackgroundClick}
            >
                {/* Research Breakthrough Before->After Comparison Toast */}
                {breakthroughToast && (
                    <div
                        onClick={(e) => { e.stopPropagation(); setBreakthroughToast(null); }}
                        className="absolute top-4 left-1/2 -translate-x-1/2 z-[160] max-w-md w-[90%] rounded-xl border border-amber-400/65 bg-slate-950/92 px-5 py-3 shadow-[0_0_32px_rgba(251,191,36,0.32)] backdrop-blur-md cursor-pointer animate-in fade-in slide-in-from-top-3 duration-200"
                    >
                        <div className="flex items-center justify-between gap-3 mb-1">
                            <span className="text-xs font-mono font-black tracking-widest text-amber-300 flex items-center gap-1.5">
                                <Zap size={14} className="fill-amber-300" />
                                {currentLanguage === 'zh' ? '研究突破！' : currentLanguage === 'zh-CN' ? '研究突破！' : currentLanguage === 'ja' ? '研究ブレイクスルー！' : 'RESEARCH BREAKTHROUGH!'}
                            </span>
                            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-400/40">
                                {breakthroughToast.levelText}
                            </span>
                        </div>
                        <div className="text-sm font-bold text-white mb-1">{breakthroughToast.title}</div>
                        <div className="flex items-center justify-between gap-3 text-xs font-mono">
                            <span className="text-cyan-200">{breakthroughToast.statLine}</span>
                            {breakthroughToast.deltaBadge && (
                                <span className="shrink-0 px-2 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 font-black">
                                    {breakthroughToast.deltaBadge}
                                </span>
                            )}
                        </div>
                        {breakthroughToast.extraNote && (
                            <div className="mt-1 text-[11px] font-mono text-amber-200/85">
                                ✦ {breakthroughToast.extraNote}
                            </div>
                        )}
                    </div>
                )}
                {/* Top-Left Subtle Watermark Title */}
                <div className="pointer-events-none absolute top-4 left-5 z-20">
                    <h2 className="text-2xl font-black tracking-widest text-cyan-400/90 font-mono drop-shadow-[0_0_10px_rgba(34,211,238,0.4)]">
                        NEURAL NETWORK
                    </h2>
                    <div className="text-xs font-mono text-slate-300 tracking-widest mt-0.5">
                        {currentLanguage === 'zh'
                            ? '黃色＝可升級  •  青色＝已滿級'
                            : currentLanguage === 'zh-CN'
                                ? '黄色＝可升级  •  青色＝已满级'
                                : currentLanguage === 'ja'
                                    ? '黄＝強化可能  •  水色＝最大'
                                    : 'YELLOW = UPGRADEABLE  •  CYAN = MAXED'}
                    </div>
                </div>
                {/* Camera Container */}
                <div
                    className="absolute inset-0 transition-transform duration-500 ease-out origin-center"
                    style={{
                        // Center of container is (Width/2, Height/2) -> ~ (450, 300)
                        // Moving camera to (x,y) means shifting content by (-x, -y)
                        // But (0,0) of node is center of star map.
                        // So we translate Center + (-x * zoom) + (-y * zoom) ?
                        // Transform origin is center. So standard scale scales from center.
                        // We just need to translate by -viewportPos.
                        transform: `scale(${zoom}) translate(${-viewportPos.x}px, ${-viewportPos.y}px)`
                    }}
                >
                    {isEditing && (
                        <div className="absolute inset-[-200%] w-[500%] h-[500%] pointer-events-none opacity-20"
                            style={{
                                backgroundImage: 'linear-gradient(#444 1px, transparent 1px), linear-gradient(90deg, #444 1px, transparent 1px)',
                                backgroundSize: '50px 50px',
                                backgroundPosition: 'center center'
                            }}
                        />
                    )}

                    {/* Origin Marker */}
                    <div className="absolute top-1/2 left-1/2 w-2 h-2 bg-white/20 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none" />

                    <div className="absolute top-1/2 left-1/2 w-0 h-0">
                        <svg className="overflow-visible absolute top-0 left-0">
                            <defs>
                                <marker id="arrow" markerWidth="12" markerHeight="12" refX="35" refY="6" orient="auto" markerUnits="userSpaceOnUse">
                                    <path d="M0,0 L0,12 L12,6 z" fill="#fbbf24" />
                                </marker>
                            </defs>
                            {localEdges.map((edge, idx) => {
                                const from = localNodes.find(n => n.id === edge.from);
                                const to = localNodes.find(n => n.id === edge.to);
                                if (!from || !to) return null;

                                const isVisible = isNodeVisible(from) && isNodeVisible(to);
                                if (!isVisible) return null;

                                const isUnlocked = !isEditing && (from.unlocked && to.unlocked);
                                const midX = (from.x + to.x) / 2;

                                const isNextFrontier = from.unlocked && !to.unlocked;
                                const edgePath = `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`;

                                return (
                                    <g key={`${edge.from}-${edge.to}-${idx}`}>
                                        <path
                                            d={edgePath}
                                            fill="none"
                                            stroke={isUnlocked ? '#00ffff' : (isNextFrontier ? '#eab308' : '#334155')}
                                            strokeWidth={isUnlocked ? 2.5 : (isNextFrontier ? 2.2 : 2)}
                                            strokeOpacity={isUnlocked ? 0.9 : (isNextFrontier ? 0.75 : 0.5)}
                                            className="transition-colors duration-300"
                                        />
                                    </g>
                                );
                            })}
                        </svg>

                        {localNodes.map(node => {
                            if (!isNodeVisible(node)) return null;

                            const isFocused = !isEditing && selectedNodeId === node.id; // New focus state for play mode
                            const currentLevel = node.level || 0;
                            const maxLevel = node.maxLevel || 1;
                            const isMaxed = currentLevel >= maxLevel;
                            const isUpgradeable = !isMaxed;
                            const nodeCost = getNodeCost(node);
                            const availRes = node.currencyType === 'blue' ? (resources?.blue || 0)
                                : node.currencyType === 'yellow' ? (resources?.yellow || 0)
                                    : node.currencyType === 'red' ? (resources?.red || 0)
                                        : score;
                            const canAffordNode = isUpgradeable && !isLockedByStage19(node) && availRes >= nodeCost;

                            return (
                                <div
                                    key={node.id}
                                    className="absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group"
                                    style={{
                                        left: node.x,
                                        top: node.y,
                                        zIndex: hoveredNodeId === node.id || selectedNodeId === node.id ? 100 : 10
                                    }}
                                    onMouseEnter={() => {
                                        if (!isEditing) {
                                            setHoveredNodeId(node.id);
                                            musicManager.playUIHover();
                                        }
                                    }}
                                    onMouseLeave={() => setHoveredNodeId(null)}
                                >
                                    {/* SELECTION RING (Play Mode) */}
                                    {isFocused && (
                                        <>
                                            {/* Pulsing Inner Glow */}
                                            <div className="absolute inset-[-10px] bg-yellow-400/20 rounded-full animate-pulse pointer-events-none" />
                                        </>
                                    )}

                                    {isEditing && (
                                        <div className="absolute -top-8 px-2 py-1 bg-black/80 border border-yellow-500 text-[10px] text-yellow-300 font-mono rounded whitespace-nowrap z-50 pointer-events-none">
                                            {node.id}
                                        </div>
                                    )}

                                    {!isEditing && maxLevel > 1 && maxLevel < 100 && (
                                        <div className={clsx("absolute flex flex-col items-center gap-1", maxLevel > 5 ? "-bottom-7" : "-bottom-6")}>
                                            {/* ROW 1 */}
                                            <div className="flex gap-1">
                                                {Array.from({ length: Math.min(maxLevel, 5) }).map((_, i) => (
                                                    <div key={i} className={clsx(
                                                        "w-2 h-2 rounded-full border-2 border-black box-border", // Box-border ensures size includes border
                                                        i < currentLevel ? "bg-yellow-400" : "bg-gray-800"
                                                    )} />
                                                ))}
                                            </div>
                                            {/* ROW 2 (If needed) */}
                                            {maxLevel > 5 && (
                                                <div className="flex gap-1">
                                                    {Array.from({ length: maxLevel - 5 }).map((_, i) => {
                                                        const realIndex = i + 5;
                                                        return (
                                                            <div key={realIndex} className={clsx(
                                                                "w-2 h-2 rounded-full border-2 border-black box-border",
                                                                realIndex < currentLevel ? "bg-yellow-400" : "bg-gray-800"
                                                            )} />
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    <button
                                        onMouseDown={(e) => handleMouseDown(e, node.id)}
                                        onClick={(e) => { musicManager.playUIClick(); handleNodeClick(e, node); }}
                                        onDoubleClick={(e) => handleNodeDoubleClick(e, node)}
                                        className={clsx(
                                            "w-16 h-16 rounded-full border-2 flex items-center justify-center transition-all duration-200 relative",
                                            isMaxed
                                                ? "bg-cyan-900/75 border-cyan-400"
                                                : canAffordNode
                                                    ? "bg-yellow-500/25 border-yellow-400 shadow-[0_0_18px_rgba(250,204,21,0.55)] animate-pulse-slow"
                                                    : "bg-yellow-950/45 border-yellow-700/60 opacity-70 hover:opacity-100 hover:border-yellow-400",
                                            // Highlight border if selected in play mode
                                            isFocused ? "ring-2 ring-yellow-300 shadow-[0_0_20px_rgba(250,204,21,0.65)]" : ""
                                        )}
                                    >
                                        {/* Dynamic Icon Generation */}
                                        {(() => {
                                            const { icon, modifier, isUnlock, isLargeModifier } = getNodeIcon(node, isUpgradeable, canAffordNode);
                                            return (
                                                <>
                                                    {/* Double Circle Effect for Unlocks */}
                                                    {isUnlock && (
                                                        <div className={clsx(
                                                            "absolute inset-[-8px] rounded-full border-[3px] pointer-events-none",
                                                            isMaxed
                                                                ? "border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.6),inset_0_0_10px_rgba(34,211,238,0.4)]"
                                                                : canAffordNode
                                                                    ? "border-yellow-400 shadow-[0_0_18px_rgba(250,204,21,0.7),inset_0_0_10px_rgba(250,204,21,0.45)]"
                                                                    : "border-yellow-700/50"
                                                        )} />
                                                    )}
                                                    {icon}
                                                    {modifier && (
                                                        <div className={clsx(
                                                            "absolute bg-black/80 rounded-full p-0 border border-yellow-500/80 z-10 shadow-[0_0_5px_rgba(0,0,0,1)] flex items-center justify-center",
                                                            isLargeModifier ? "top-0.5 right-0.5 w-[18px] h-[18px]" : "top-[3px] right-[3px] w-4 h-4"
                                                        )}>
                                                            {modifier}
                                                        </div>
                                                    )}
                                                </>
                                            );
                                        })()}
                                    </button>

                                    {/* Readable Name Pill Under Major Unlock / Recommended Nodes */}
                                    {!isEditing && (() => {
                                        const isRecommendedStarter = !isMaxed && (
                                            node.id === 'data_extractor' ||
                                            node.id === 'Grazer' ||
                                            node.id === 'heat_unlock' ||
                                            node.id === 'score_rate_1' ||
                                            node.id === 'graze_score_1' ||
                                            node.id === 'burst_unlock'
                                        );
                                        const isMajorNode =
                                            node.type === 'start' ||
                                            node.type.includes('unlock') ||
                                            node.id.includes('unlock') ||
                                            node.id === 'Grazer' ||
                                            node.id === 'flash_meteor' ||
                                            node.id === 'time_thunder' ||
                                            node.id === 'overload_buster' ||
                                            node.id === 'data_extractor' ||
                                            node.id === 'data_extractor_yellow' ||
                                            node.id === 'data_extractor_red' ||
                                            node.id === 'synchro_converter';

                                        if (!isMajorNode && !isRecommendedStarter) return null;

                                        const rawTitle = t.starmapNodes[node.id]?.title || node.label;
                                        const shortTitle = rawTitle.split(/[（(]/)[0].trim();
                                        const labelOffset = maxLevel > 1 && maxLevel < 100
                                            ? (maxLevel > 5 ? '-bottom-12' : '-bottom-11')
                                            : '-bottom-7';

                                        return (
                                            <div className={clsx(
                                                "absolute pointer-events-none whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wide border shadow-md",
                                                labelOffset,
                                                isRecommendedStarter
                                                    ? "bg-yellow-500/95 text-black border-yellow-200 shadow-[0_0_10px_rgba(250,204,21,0.6)]"
                                                    : isMaxed
                                                        ? "bg-slate-950/92 text-cyan-200 border-cyan-400/65"
                                                        : "bg-slate-950/92 text-yellow-100 border-yellow-400/65"
                                            )}>
                                                {isRecommendedStarter ? `★ ${shortTitle}` : shortTitle}
                                            </div>
                                        );
                                    })()}
                                </div>
                            );
                        })}

                        {/* DESIGN MODE CURSOR - Moved Inside Centered Container */}
                        {isEditing && (
                            <div
                                className="absolute pointer-events-none z-[200] transition-all duration-75"
                                style={{
                                    left: designCursor.x,
                                    top: designCursor.y,
                                    // Center the cursor div itself so its children are relative to center
                                }}
                            >
                                {/* Crosshair Components - Centered manually via flex or absolute positioning */}
                                <div className="absolute top-1/2 left-1/2 w-[2px] h-10 bg-green-400 -translate-x-1/2 -translate-y-1/2 shadow-[0_0_10px_#4ade80]" />
                                <div className="absolute top-1/2 left-1/2 w-10 h-[2px] bg-green-400 -translate-x-1/2 -translate-y-1/2 shadow-[0_0_10px_#4ade80]" />
                                <div className="absolute top-1/2 left-1/2 w-16 h-16 border border-green-400/50 rounded-full -translate-x-1/2 -translate-y-1/2 border-dashed animate-spin-slow" />

                                {/* Dragging Indicator */}
                                {dragNodeId && (
                                    <div className="absolute top-6 left-6 text-green-300 text-[10px] font-mono bg-black/90 px-2 py-1 border border-green-500 rounded whitespace-nowrap z-[201]">
                                        MOVING: {dragNodeId}<br />
                                        POS: {designCursor.x}, {designCursor.y}<br />
                                        [ENTER] DROP
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* UN-SCALED SCREEN-SPACE FLOATING NODE INFO POPOVER */}
                {!isEditing && !confirmNode && !tutorialInfo && (() => {
                    const activeId = hoveredNodeId || selectedNodeId;
                    if (!activeId) return null;
                    const activeNode = localNodes.find(n => n.id === activeId);
                    if (!activeNode || !isNodeVisible(activeNode)) return null;

                    const currentLevel = activeNode.level || 0;
                    const maxLevel = activeNode.maxLevel || 1;
                    const isMaxed = currentLevel >= maxLevel;
                    const nextCost = getNodeCost(activeNode);
                    const available = activeNode.currencyType === 'blue'
                        ? (resources?.blue || 0)
                        : activeNode.currencyType === 'yellow'
                            ? (resources?.yellow || 0)
                            : activeNode.currencyType === 'red'
                                ? (resources?.red || 0)
                                : score;
                    const affordable = available >= nextCost;
                    const isRecommended = !isMaxed && (
                        activeNode.id === 'data_extractor' ||
                        activeNode.id === 'Grazer' ||
                        activeNode.id === 'heat_unlock' ||
                        activeNode.id === 'score_rate_1' ||
                        activeNode.id === 'burst_unlock'
                    );

                    // Compute node screen coordinates inside mapContainerRef (un-scaled!)
                    const screenX = containerSize.w / 2 + (activeNode.x - viewportPos.x) * zoom;
                    const screenY = containerSize.h / 2 + (activeNode.y - viewportPos.y) * zoom;

                    const cardW = 304;
                    const estCardH = 178;
                    const nodeOffset = Math.max(44, 38 * zoom + 16);

                    // Prefer LEFT side of node so the right-hand tech-tree expansion is NEVER blocked!
                    // Only flip to the right when near the far-left edge of the viewport.
                    let left = screenX - nodeOffset - cardW;
                    if (left < 14) {
                        left = screenX + nodeOffset;
                    }
                    left = Math.max(12, Math.min(containerSize.w - cardW - 12, left));

                    // Vertically centered beside node; clamp within viewport
                    let top = screenY - estCardH / 2;
                    top = Math.max(14, Math.min(containerSize.h - estCardH - 14, top));

                    const stage19Blocked = isLockedByStage19(activeNode);
                    const recLabel = currentLanguage === 'zh' ? '★ 新手推薦' : currentLanguage === 'zh-CN' ? '★ 新手推荐' : currentLanguage === 'ja' ? '★ おすすめ' : '★ RECOMMENDED';
                    const maxedLabel = currentLanguage === 'zh' ? '已滿級 MAXED' : currentLanguage === 'zh-CN' ? '已满级 MAXED' : currentLanguage === 'ja' ? 'MAX 到達' : 'MAXED';
                    const clickHint = isMaxed
                        ? ''
                        : stage19Blocked
                            ? (currentLanguage === 'zh' ? '🔒 需先通關第 19 關才可解鎖' : currentLanguage === 'zh-CN' ? '🔒 需先通关第 19 关才可解锁' : currentLanguage === 'ja' ? '🔒 ステージ19クリアで解放可能' : '🔒 Clear Stage 19 first to unlock')
                            : affordable
                                ? (currentLanguage === 'zh' ? '點擊 / Enter / × 升級' : currentLanguage === 'zh-CN' ? '点击 / Enter / × 升级' : currentLanguage === 'ja' ? 'クリック / Enter / × で強化' : 'Click / Enter / × to Upgrade')
                                : (currentLanguage === 'zh' ? '資源不足' : currentLanguage === 'zh-CN' ? '资源不足' : currentLanguage === 'ja' ? 'リソース不足' : 'Not Enough Data');

                    return (
                        <div
                            className={clsx(
                                "absolute z-40 w-[304px] pointer-events-none rounded-xl p-4 backdrop-blur-md border-2 transition-[left,top] duration-150 ease-out",
                                isMaxed
                                    ? "bg-slate-950/95 border-cyan-400/75 shadow-[0_8px_32px_rgba(0,0,0,0.85),0_0_20px_rgba(34,211,238,0.22)]"
                                    : affordable
                                        ? "bg-slate-950/95 border-yellow-400/90 shadow-[0_8px_32px_rgba(0,0,0,0.85),0_0_24px_rgba(250,204,21,0.3)]"
                                        : "bg-slate-950/95 border-slate-600/80 shadow-[0_8px_32px_rgba(0,0,0,0.85)]"
                            )}
                            style={{ left, top }}
                        >
                            {/* Header + Recommended Badge */}
                            <div className="flex items-start justify-between gap-2 mb-2">
                                <div className="font-black text-cyan-300 text-base leading-snug tracking-wide">
                                    {t.starmapNodes[activeNode.id]?.title || activeNode.label}
                                </div>
                                {isRecommended && (
                                    <span className="shrink-0 px-2 py-0.5 rounded bg-yellow-400 text-black text-[11px] font-black tracking-wide">
                                        {recLabel}
                                    </span>
                                )}
                            </div>

                            {/* Crisp Readable Description */}
                            <div className="text-slate-100 text-sm leading-relaxed whitespace-pre-line mb-3">
                                {t.starmapNodes[activeNode.id]?.desc || activeNode.description}
                            </div>

                            {/* Cost & Level Footer */}
                            <div className="flex items-center justify-between border-t border-slate-700/80 pt-2.5 text-sm font-mono">
                                <div className={clsx(
                                    "font-bold flex items-center gap-1.5",
                                    isMaxed ? "text-emerald-400" : (affordable ? "text-yellow-300" : "text-rose-400")
                                )}>
                                    {isMaxed ? maxedLabel : (
                                        <>
                                            <span title={nextCost.toLocaleString()}>{formatCompactNumber(nextCost)}</span>
                                            {activeNode.currencyType === 'blue' ? <Triangle size={13} className="fill-blue-400 text-blue-400" /> :
                                                activeNode.currencyType === 'yellow' ? <Square size={13} className="fill-yellow-400 text-yellow-400" /> :
                                                    activeNode.currencyType === 'red' ? <Pentagon size={13} className="fill-red-400 text-red-400" /> :
                                                        <span className="text-xs text-slate-300">DATA</span>}
                                        </>
                                    )}
                                </div>
                                <div className="text-slate-300 font-bold">
                                    Lv {currentLevel}/{maxLevel >= 999 ? '∞' : maxLevel}
                                </div>
                            </div>

                            {clickHint && (
                                <div className={clsx(
                                    "mt-2 text-xs font-bold tracking-wider text-center py-1 rounded",
                                    !stage19Blocked && affordable ? "bg-yellow-500/20 text-yellow-300 border border-yellow-400/40" : "bg-rose-950/50 text-rose-300 border border-rose-500/30"
                                )}>
                                    {clickHint}
                                </div>
                            )}
                        </div>
                    );
                })()}

                {/* CONFIRMATION MODAL */}
            {confirmNode && (() => {
                const isZh = currentLanguage === 'zh';
                const isZhCn = currentLanguage === 'zh-CN';
                const isJa = currentLanguage === 'ja';
                const nodeTitle = t.starmapNodes[confirmNode.id]?.title || confirmNode.label;
                const currencyLabel = confirmNode.currencyType === 'blue'
                    ? (isZh ? '藍色數據' : isZhCn ? '蓝色数据' : isJa ? '青データ' : 'BLUE DATA')
                    : confirmNode.currencyType === 'yellow'
                        ? (isZh ? '黃色數據' : isZhCn ? '黄色数据' : isJa ? '黄データ' : 'YELLOW DATA')
                        : confirmNode.currencyType === 'red'
                            ? (isZh ? '紅色數據' : isZhCn ? '红色数据' : isJa ? '赤データ' : 'RED DATA')
                            : (isZh ? '數據' : isZhCn ? '数据' : isJa ? 'データ' : 'DATA');

                return (
                <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
                    <div className="bg-gray-900 border-2 border-yellow-500 rounded-lg p-6 max-w-sm w-full shadow-[0_0_30px_rgba(234,179,8,0.3)]">
                        <div className="flex items-center gap-3 text-yellow-400 mb-4 border-b border-yellow-900/50 pb-2">
                            <AlertTriangle size={24} />
                            <h3 className="text-xl font-bold">
                                {isZh ? '確認升級' : isZhCn ? '确认升级' : isJa ? '強化の確認' : 'CONFIRM UPGRADE'}
                            </h3>
                        </div>

                        <div className="mb-6 space-y-2">
                            <div className="text-gray-200">
                                {isZh ? (
                                    <>確定要升級 <span className="text-cyan-400 font-bold">{nodeTitle}</span> 嗎？</>
                                ) : isZhCn ? (
                                    <>确定要升级 <span className="text-cyan-400 font-bold">{nodeTitle}</span> 吗？</>
                                ) : isJa ? (
                                    <><span className="text-cyan-400 font-bold">{nodeTitle}</span> を強化しますか？</>
                                ) : (
                                    <>Upgrade <span className="text-cyan-400 font-bold">{nodeTitle}</span>?</>
                                )}
                            </div>
                            <div className="text-sm text-gray-400">{t.starmapNodes[confirmNode.id]?.desc || confirmNode.description}</div>

                            <div className="mt-4 bg-black/50 p-3 rounded flex justify-between items-center border border-gray-700">
                                <span className="text-gray-400 text-sm">
                                    {isZh ? `消耗 ${currencyLabel}：` : isZhCn ? `消耗 ${currencyLabel}：` : isJa ? `消費 ${currencyLabel}：` : `COST (${currencyLabel}):`}
                                </span>
                                <div className="flex items-center gap-2">
                                    <span className={clsx("font-bold text-lg font-mono",
                                        confirmNode.currencyType === 'blue' ? "text-blue-400" :
                                            confirmNode.currencyType === 'yellow' ? "text-yellow-400" :
                                                confirmNode.currencyType === 'red' ? "text-red-400" : "text-gray-400")}>
                                        {getNodeCost(confirmNode).toLocaleString()}
                                    </span>
                                    {confirmNode.currencyType === 'blue' ? <Triangle size={16} className="text-blue-500 fill-blue-500" /> :
                                        confirmNode.currencyType === 'yellow' ? <Square size={16} className="text-yellow-500 fill-yellow-500" /> :
                                            confirmNode.currencyType === 'red' ? <Pentagon size={16} className="text-red-500 fill-red-500" /> :
                                                " DATA"}
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setConfirmNode(null)}
                                className={clsx(
                                    "flex-1 py-2 border rounded font-bold transition-all",
                                    modalSelection === 'CANCEL'
                                        ? "border-red-500 text-red-400 bg-red-900/40 shadow-lg scale-105"
                                        : "border-gray-600 text-gray-400 hover:bg-gray-800"
                                )}
                            >
                                {isZh ? '取消' : isZhCn ? '取消' : isJa ? 'キャンセル' : 'CANCEL'}
                            </button>
                            <button
                                onClick={handleUpgradeConfirm}
                                className={clsx(
                                    "flex-1 py-2 rounded font-bold transition-all shadow-lg",
                                    modalSelection === 'CONFIRM'
                                        ? "bg-yellow-500 text-black border-2 border-white scale-105 shadow-yellow-500/50"
                                        : "bg-yellow-600 text-white hover:bg-yellow-500"
                                )}
                            >
                                {isZh ? '確認升級' : isZhCn ? '确认升级' : isJa ? '強化する' : 'CONFIRM'}
                            </button>
                        </div>
                    </div>
                </div>
                );
            })()}

            {/* NODE EDITOR MODAL */}
            {editingNode && (
                <div className="absolute inset-0 z-[80] flex items-center justify-center bg-black/90 backdrop-blur-sm animate-fade-in">
                    <div className="bg-gray-800 border-2 border-green-500 rounded-lg p-6 max-w-sm w-full shadow-2xl">
                        <h3 className="text-xl font-bold text-green-400 mb-4 border-b border-gray-600 pb-2">EDIT NODE: {editingNode.id}</h3>

                        <div className="space-y-4">
                            {/* Level Selector */}
                            {(editingNode.maxLevel > 1 && editingNode.maxLevel < 100) && (
                                <div>
                                    <label className="block text-gray-400 text-xs mb-1">Editing Cost for Level:</label>
                                    <div className="flex gap-1 flex-wrap">
                                        {Array.from({ length: editingNode.maxLevel }).map((_, i) => (
                                            <button
                                                key={i}
                                                onClick={() => setEditingLevel(i)}
                                                className={clsx(
                                                    "w-8 h-8 rounded border text-xs font-bold",
                                                    editingLevel === i
                                                        ? "bg-cyan-600 border-cyan-400 text-white"
                                                        : "bg-gray-700 border-gray-600 text-gray-400 hover:bg-gray-600"
                                                )}
                                            >
                                                Lv{i + 1}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="text-[10px] text-gray-500 mt-1">
                                        Cost to reach Level {editingLevel + 1} from Level {editingLevel}
                                    </div>
                                </div>
                            )}

                            {/* Cost Input */}
                            <div>
                                <label className="block text-gray-400 text-xs mb-1">
                                    Cost Amount (Lv {editingLevel + 1})
                                </label>
                                <input
                                    type="number"
                                    value={
                                        (editingNode.levelCosts && editingNode.levelCosts[editingLevel] !== undefined)
                                            ? editingNode.levelCosts[editingLevel]
                                            : (
                                                // Fallback Display Logic
                                                editingNode.scalingCost
                                                    ? editingNode.cost * (editingLevel + 1)
                                                    : editingNode.cost
                                            )
                                    }
                                    onChange={(e) => {
                                        const newVal = parseInt(e.target.value) || 0;
                                        setEditingNode(prev => {
                                            if (!prev) return null;
                                            const newLevelCosts = [...(prev.levelCosts || [])];
                                            // Handle sparse array if needed
                                            newLevelCosts[editingLevel] = newVal;
                                            return { ...prev, levelCosts: newLevelCosts };
                                        });
                                    }}
                                    className="w-full bg-black border border-gray-600 rounded p-2 text-white font-mono"
                                />
                                <div className="mt-1 flex items-center gap-2">
                                    <button
                                        onClick={() => {
                                            setEditingNode(prev => {
                                                if (!prev) return null;
                                                const newCosts = [...(prev.levelCosts || [])];
                                                delete newCosts[editingLevel]; // Remove override
                                                // Clean undefineds? 
                                                // Actually sparse array is fine or filter undefineds at end?
                                                // For text input, better to keep it undefined.
                                                // But TS strict might complain about sparse array with undefineds.
                                                // Let's set it to undefined explicitly.
                                                return { ...prev, levelCosts: newCosts };
                                            });
                                        }}
                                        className="text-[10px] text-red-400 hover:underline"
                                    >
                                        Reset to Default Logic
                                    </button>
                                </div>
                            </div>

                            {/* Currency Selector */}
                            <div>
                                <label className="block text-gray-400 text-xs mb-1">Currency Type</label>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setEditingNode({ ...editingNode, currencyType: 'blue' })}
                                        className={clsx("flex-1 py-2 rounded border flex items-center justify-center gap-1",
                                            editingNode.currencyType === 'blue' ? "bg-blue-900 border-blue-400 text-white" : "bg-gray-900 border-gray-700 text-gray-500")}
                                    >
                                        <Triangle size={12} className="fill-current" /> Blue
                                    </button>
                                    <button
                                        onClick={() => setEditingNode({ ...editingNode, currencyType: 'yellow' })}
                                        className={clsx("flex-1 py-2 rounded border flex items-center justify-center gap-1",
                                            editingNode.currencyType === 'yellow' ? "bg-yellow-900 border-yellow-400 text-white" : "bg-gray-900 border-gray-700 text-gray-500")}
                                    >
                                        <Square size={12} className="fill-current" /> Ylw
                                    </button>
                                    <button
                                        onClick={() => setEditingNode({ ...editingNode, currencyType: 'red' })}
                                        className={clsx("flex-1 py-2 rounded border flex items-center justify-center gap-1",
                                            editingNode.currencyType === 'red' ? "bg-red-900 border-red-400 text-white" : "bg-gray-900 border-gray-700 text-gray-500")}
                                    >
                                        <Pentagon size={12} className="fill-current" /> Red
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setEditingNode(null)}
                                className="flex-1 py-2 border border-gray-600 rounded text-gray-400 hover:bg-gray-700 font-bold"
                            >
                                CANCEL
                            </button>
                            <button
                                onClick={handleSaveEdit}
                                className="flex-1 py-2 bg-green-600 hover:bg-green-500 text-white rounded font-bold shadow-lg"
                            >
                                APPLY
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* SECRET FILE -> STAGE 20 VINYL TRANSFORMATION CINEMATIC */}
            {secretReveal && (
                <div className="absolute inset-0 z-[95] overflow-hidden pointer-events-auto select-none">
                    <style>{`
                        @keyframes secretNodeShake {
                            0%   { transform: translate(-50%, -50%) translate(-3px, 2px) scale(1.06); }
                            25%  { transform: translate(-50%, -50%) translate(3px, -3px) scale(1.1); }
                            50%  { transform: translate(-50%, -50%) translate(-3px, -2px) scale(1.05); }
                            75%  { transform: translate(-50%, -50%) translate(3px, 3px) scale(1.12); }
                            100% { transform: translate(-50%, -50%) translate(-2px, 1px) scale(1.07); }
                        }
                        @keyframes secretShardFly {
                            0%   { opacity: 1; transform: translate(-50%, -50%) translate(0px, 0px) rotate(0deg) scale(1); }
                            100% { opacity: 0; transform: translate(-50%, -50%) translate(var(--sx), var(--sy)) rotate(var(--sr)) scale(0.35); }
                        }
                        @keyframes secretShockRing {
                            0%   { opacity: 0.95; transform: translate(-50%, -50%) scale(0.25); }
                            100% { opacity: 0; transform: translate(-50%, -50%) scale(4.2); }
                        }
                    `}</style>

                    {/* Darkening dramatic backdrop matching MusicSelectMenu */}
                    <div
                        className={clsx(
                            "absolute inset-0 bg-gradient-to-b from-[#070b14] via-black to-[#070a12] transition-opacity duration-700",
                            secretReveal.phase === 'CRACKING' ? "opacity-80" : "opacity-95"
                        )}
                    />

                    {/* PHASE 1: Cracking & Vibrating Secret File Node at its exact StarMap position */}
                    {secretReveal.phase === 'CRACKING' && (
                        <div
                            className="absolute w-20 h-20 rounded-full bg-red-950/90 border-2 border-red-400 shadow-[0_0_38px_rgba(248,113,113,0.95),0_0_70px_rgba(34,211,238,0.55)] flex items-center justify-center"
                            style={{
                                left: `${secretReveal.originX}px`,
                                top: `${secretReveal.originY}px`,
                                animation: 'secretNodeShake 46ms linear infinite',
                            }}
                        >
                            <Pentagon size={34} className="text-red-300 fill-red-500/40" />
                            {/* Glowing radial fracture cracks across the node shell */}
                            <svg
                                viewBox="0 0 100 100"
                                className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] pointer-events-none"
                                style={{ filter: 'drop-shadow(0 0 6px rgba(255,255,255,1)) drop-shadow(0 0 12px rgba(34,211,238,0.95))' }}
                            >
                                <g fill="none" stroke="#f0f9ff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="50,50 45,32 54,18 46,4" />
                                    <polyline points="50,50 68,42 82,28 96,22" />
                                    <polyline points="50,50 69,58 84,72 95,84" />
                                    <polyline points="50,50 53,70 46,85 52,97" />
                                    <polyline points="50,50 32,64 16,78 5,86" />
                                    <polyline points="50,50 28,44 12,38 3,30" />
                                </g>
                            </svg>
                            <div className="absolute -bottom-8 whitespace-nowrap font-mono text-xs font-black tracking-[0.25em] text-red-300 animate-pulse">
                                §▓Ø#Æ9×¥¡Δ
                            </div>
                        </div>
                    )}

                    {/* PHASE 2+: Shattered Node Shell Shards & Shockwave Burst */}
                    {secretReveal.phase !== 'CRACKING' && (
                        <>
                            <div
                                className="absolute w-36 h-36 rounded-full border-4 border-cyan-300 shadow-[0_0_40px_rgba(34,211,238,0.9)] pointer-events-none"
                                style={{
                                    left: `${secretReveal.originX}px`,
                                    top: `${secretReveal.originY}px`,
                                    animation: 'secretShockRing 780ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                                }}
                            />
                            {Array.from({ length: 12 }).map((_, idx) => {
                                const ang = (idx / 12) * Math.PI * 2 + (idx % 2 === 0 ? 0.12 : -0.1);
                                const dist = 110 + (idx % 3) * 55;
                                const sx = `${Math.round(Math.cos(ang) * dist)}px`;
                                const sy = `${Math.round(Math.sin(ang) * dist)}px`;
                                const sr = `${(idx % 2 === 0 ? 1 : -1) * (180 + idx * 24)}deg`;
                                return (
                                    <div
                                        key={idx}
                                        className={clsx(
                                            "absolute pointer-events-none",
                                            idx % 3 === 0 ? "w-5 h-3 bg-red-400 shadow-[0_0_12px_rgba(248,113,113,0.95)]"
                                                : idx % 3 === 1 ? "w-4 h-3 bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.95)]"
                                                    : "w-4 h-2.5 bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.95)]"
                                        )}
                                        style={{
                                            left: `${secretReveal.originX}px`,
                                            top: `${secretReveal.originY}px`,
                                            clipPath: 'polygon(10% 0%, 100% 25%, 75% 100%, 0% 80%)',
                                            ['--sx' as any]: sx,
                                            ['--sy' as any]: sy,
                                            ['--sr' as any]: sr,
                                            animation: 'secretShardFly 820ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                                        }}
                                    />
                                );
                            })}

                            {/* Emerging Miniature Spinning Stage 20 Vinyl -> Glides to Center & Grows 1:1 to MusicSelect Size */}
                            <div
                                className="absolute flex flex-col items-center justify-center pointer-events-none"
                                style={{
                                    left: secretReveal.phase === 'SHATTERED' ? `${secretReveal.originX}px` : '50%',
                                    top: secretReveal.phase === 'SHATTERED' ? `${secretReveal.originY}px` : '50%',
                                    transform: secretReveal.phase === 'SHATTERED'
                                        ? 'translate(-50%, -50%) scale(0.22)'
                                        : 'translate(-50%, -50%) scale(1)',
                                    transitionProperty: 'left, top, transform',
                                    transitionDuration: '1600ms',
                                    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                                }}
                            >
                                {/* Cosmic Halo behind the growing Stage 20 Vinyl */}
                                <div
                                    className={clsx(
                                        "absolute -inset-8 rounded-full blur-2xl bg-gradient-to-tr from-red-600/45 via-purple-600/35 to-cyan-400/50 transition-opacity duration-1000",
                                        secretReveal.phase === 'SHATTERED' ? "opacity-40" : "opacity-100"
                                    )}
                                />

                                {/* Exact 1:1 Replica of MusicSelectMenu's Stage 20 Vinyl Record */}
                                <div className="relative w-64 h-64 xl:w-72 xl:h-72 rounded-full bg-gray-900 border-8 border-white flex items-center justify-center shadow-[0_0_65px_rgba(34,211,238,0.6),0_0_110px_rgba(239,68,68,0.45)] animate-[spin_4s_linear_infinite]">
                                    {Array.from({ length: 36 }).map((_, gi) => {
                                        const insetPx = 4 + gi * 2.4;
                                        const isLight = gi % 3 === 0;
                                        const isMid = gi % 3 === 1;
                                        const borderColor = isLight ? 'rgba(80,80,80,0.5)' : isMid ? 'rgba(50,50,50,0.4)' : 'rgba(65,65,65,0.35)';
                                        return (
                                            <div
                                                key={gi}
                                                className="absolute rounded-full"
                                                style={{
                                                    inset: `${insetPx}px`,
                                                    border: `0.5px solid ${borderColor}`,
                                                }}
                                            />
                                        );
                                    })}
                                    <div className="absolute w-28 h-28 rounded-full flex items-center justify-center bg-gradient-to-br from-red-600 via-purple-600 to-cyan-400 shadow-inner">
                                        <div className="w-4 h-4 rounded-full bg-black" />
                                    </div>
                                    <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none" />
                                </div>
                            </div>

                            {/* Decrypted Track Banner fading in beneath the full-size vinyl */}
                            <div
                                className={clsx(
                                    "absolute inset-x-0 bottom-10 flex flex-col items-center text-center font-mono transition-all duration-700",
                                    secretReveal.phase === 'GROWING' || secretReveal.phase === 'HANDOFF'
                                        ? "opacity-100 translate-y-0"
                                        : "opacity-0 translate-y-4"
                                )}
                            >
                                <span className="px-3 py-0.5 rounded bg-red-500/20 border border-red-400/60 text-red-300 text-xs font-black tracking-[0.28em] uppercase mb-2">
                                    {currentLanguage === 'zh'
                                        ? '秘密檔案解密完成 // 第 20 關解鎖'
                                        : currentLanguage === 'zh-CN'
                                            ? '秘密档案解密完成 // 第 20 关解锁'
                                            : currentLanguage === 'ja'
                                                ? '極秘ファイル解読完了 // STAGE 20 解放'
                                                : 'ARCHIVE DECRYPTED // STAGE 20 UNLOCKED'}
                                </span>
                                <span className="text-2xl xl:text-3xl font-black italic tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-red-300 via-white to-cyan-300 drop-shadow-[0_0_18px_rgba(34,211,238,0.8)]">
                                    20. The End of the world
                                </span>
                            </div>
                        </>
                    )}

                    {/* PHASE 3: Soft Luminous Handoff Flash into MusicSelectMenu */}
                    <div
                        className={clsx(
                            "absolute inset-0 bg-cyan-100 pointer-events-none transition-opacity duration-300",
                            secretReveal.phase === 'HANDOFF' ? "opacity-75" : "opacity-0"
                        )}
                    />
                </div>
            )}

            {/* TUTORIAL MODAL */}
            {tutorialInfo && (
                tutorialInfo.anchor === 'compression' ? (
                    <div className="absolute inset-0 z-[70] bg-black/70 backdrop-blur-[3px] animate-fade-in">
                        <div
                            className={clsx(
                                "absolute top-14 right-6 max-w-md w-[min(420px,calc(100%-3rem))] bg-gray-900/95 border-2 rounded-xl p-6 text-left shadow-2xl",
                                tutorialInfo.accent === 'red'
                                    ? "border-red-400 shadow-[0_0_45px_rgba(248,113,113,0.45)]"
                                    : "border-yellow-400 shadow-[0_0_45px_rgba(250,204,21,0.45)]"
                            )}
                        >
                            {/* Glowing right-pointing callout arrow pointing straight to the Data Compression buttons */}
                            <div
                                className={clsx(
                                    "absolute top-14 -right-3 w-5 h-5 rotate-45 bg-gray-900 border-t-2 border-r-2",
                                    tutorialInfo.accent === 'red' ? "border-red-400" : "border-yellow-400"
                                )}
                            />

                            <div className="flex items-center justify-between gap-2 mb-3 pb-3 border-b border-gray-700/80">
                                <h2 className={clsx(
                                    "text-2xl font-black font-mono tracking-tight",
                                    tutorialInfo.accent === 'red' ? "text-red-300" : "text-yellow-300"
                                )}>
                                    {tutorialInfo.title}
                                </h2>
                                <span className={clsx(
                                    "text-xs font-mono font-bold px-2 py-0.5 rounded border animate-pulse shrink-0",
                                    tutorialInfo.accent === 'red'
                                        ? "bg-red-500/20 border-red-400/60 text-red-200"
                                        : "bg-yellow-500/20 border-yellow-400/60 text-yellow-200"
                                )}>
                                    →
                                </span>
                            </div>

                            <div className="text-sm sm:text-base text-gray-200 mb-6 whitespace-pre-wrap leading-relaxed">
                                {tutorialInfo.desc}
                            </div>

                            <div className="flex justify-end">
                                <button
                                    onClick={() => {
                                        musicManager.playUIClick();
                                        dismissTutorialInfo();
                                    }}
                                    className={clsx(
                                        "px-6 py-2.5 font-bold rounded-lg shadow-lg text-base text-black transition-all cursor-pointer",
                                        tutorialInfo.accent === 'red'
                                            ? "bg-red-400 hover:bg-red-300"
                                            : "bg-yellow-400 hover:bg-yellow-300"
                                    )}
                                >
                                    {t.tutorial.acknowledge}
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="absolute inset-0 z-[70] flex items-center justify-center bg-black/90 backdrop-blur-md animate-fade-in">
                        <div className="bg-gray-900 border-2 border-cyan-500 rounded-lg p-8 max-w-md w-full shadow-[0_0_50px_rgba(6,182,212,0.4)] text-center">
                            <h2 className="text-3xl font-bold text-cyan-400 mb-6 font-mono border-b border-gray-700 pb-4">{tutorialInfo.title}</h2>

                            <div className="text-lg text-gray-200 mb-8 whitespace-pre-wrap leading-relaxed">
                                {tutorialInfo.desc}
                            </div>

                            <button
                                onClick={() => {
                                    musicManager.playUIClick();
                                    dismissTutorialInfo();
                                }}
                                className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded shadow-lg text-xl cursor-pointer"
                            >
                                {t.tutorial.acknowledge}
                            </button>
                        </div>
                    </div>
                )
            )}
            </div>
        </CyberDeckShell>
    );
};
