import React from 'react';
import { useGameStore } from '../game/managers/HeatManager';
import { starMapNodes, starMapEdges, type StarNode } from '../game/data/StarMapData';
import { useGameSaveStore } from '../game/managers/GameSaveStore';
import { useLanguageStore } from '../game/managers/LanguageManager';
import { musicManager } from '../game/audio/MusicManager';
import clsx from 'clsx';
import { Lock, Zap, Triangle, Square, Pentagon, AlertTriangle } from 'lucide-react'; // Added icons

const getNodeCost = (node: StarNode) => {
    // If levelCosts exists, use it for the current cost to UPGRADE
    // Example: Current Level 0 (Locked) cost to L1 is levelCosts[0] or cost
    // Example: Current Level 1 cost to L2 is levelCosts[1] or cost * 2
    const levelIndex = node.level || 0;
    if (node.levelCosts && node.levelCosts[levelIndex] !== undefined) {
        return node.levelCosts[levelIndex];
    }

    if (node.scalingCost) {
        return node.cost * (levelIndex + 1);
    }
    return node.cost;
};

export const StarMap: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { score, setScore } = useGameStore();
    const { starmap, resources, updateStarmapNodes, addResources } = useGameSaveStore(); // Destructure addResources
    const { t } = useLanguageStore();

    // State
    const [localNodes, setLocalNodes] = React.useState<StarNode[]>(starMapNodes);
    const [localEdges, setLocalEdges] = React.useState(starMapEdges);
    const [isEditing, setIsEditing] = React.useState(false);
    const [dragNodeId, setDragNodeId] = React.useState<string | null>(null);
    const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null);
    const [hoveredNodeId, setHoveredNodeId] = React.useState<string | null>(null);
    const [confirmNode, setConfirmNode] = React.useState<StarNode | null>(null);
    const [editingNode, setEditingNode] = React.useState<StarNode | null>(null);
    const [editingLevel, setEditingLevel] = React.useState<number>(0); // 0-based index for Level 1, 2, 3...
    const [zoom, setZoom] = React.useState(1.0);
    const [tutorialInfo, setTutorialInfo] = React.useState<{ title: string, desc: string } | null>(null);

    // Load saved nodes on mount
    React.useEffect(() => {
        // ... (existing)
        const savedNodes = starmap.nodes;
        if (savedNodes && savedNodes.length > 0) {
            // Merge logic
            // Merge logic: Source of Truth is Code (starMapNodes), State comes from Save
            const mergedNodes = starMapNodes.map(sysNode => {
                const saved = savedNodes.find(n => n.id === sysNode.id);
                if (saved) {
                    return {
                        ...sysNode, // Take Code Properties (Cost, Label, Pos)
                        unlocked: saved.unlocked, // Take Save State
                        level: saved.level,
                        // If save has visited, keep it? Interface doesn't explicitly have it but runtime might
                        visited: (saved as any).visited
                    };
                }
                return sysNode;
            });
            setLocalNodes(mergedNodes);
        } else {
            updateStarmapNodes(starMapNodes);
        }
    }, [isEditing]);

    // Visibility Logic
    const isNodeVisible = (node: StarNode) => {
        if (isEditing) return true;
        if (node.unlocked || node.type === 'start') return true;
        if (!node.prerequisites || node.prerequisites.length === 0) return true;

        return node.prerequisites.every(req => {
            const parent = localNodes.find(n => n.id === req.nodeId);
            return parent && (parent.level || 0) >= req.reqLevel;
        });
    };

    // Zoom Handling
    const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.1, 2.0));
    const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.1, 0.5));

    React.useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'r' || e.key === 'R') handleZoomIn();
            if (e.key === 'e' || e.key === 'E') handleZoomOut();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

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
            // ... (Upgrade Logic) ...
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

            if (currentLevel < maxLevel && canAfford) {
                // Open Confirmation Dialog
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

        if (canAfford) {
            if (currency === 'blue') addResources('blue', -cost);
            else if (currency === 'yellow') addResources('yellow', -cost);
            else if (currency === 'red') addResources('red', -cost);
            else setScore(score - cost);

            const newLevel = currentLevel + 1;
            const newNodes = localNodes.map(n =>
                n.id === node.id ? { ...n, unlocked: true, level: newLevel } : n
            );
            setLocalNodes(newNodes);
            updateStarmapNodes(newNodes);

            // TUTORIAL TRIGGER
            if (node.id === 'Grazer') {
                setTutorialInfo({
                    title: `SYSTEM UNLOCKED: ${t.starmap['Grazer'].title}`,
                    desc: `${t.tutorial.desc1}\n${t.tutorial.desc2_pre}${t.tutorial.desc2_heat}${t.tutorial.desc2_mid}${t.tutorial.desc2_score}${t.tutorial.desc2_post}`
                });
            } else if (node.id === 'burst_unlock') {
                setTutorialInfo({
                    title: t.tutorial.systems.plasmaTitle,
                    desc: t.tutorial.systems.plasmaDesc
                });
            } else if (node.id === 'flash_unlock') {
                setTutorialInfo({
                    title: t.tutorial.systems.flashTitle,
                    desc: t.tutorial.systems.flashDesc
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
            }
        }
        setConfirmNode(null);
    };

    // Export Tool
    const handleExport = () => {
        const data = { nodes: localNodes, edges: localEdges };
        const json = JSON.stringify(data, null, 2);

        // Trigger Download
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'star-map-config.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleBackgroundClick = () => {
        if (isEditing) setSelectedNodeId(null);
    };

    const getPrereqText = (node: StarNode) => {
        if (!node.prerequisites) return null;
        return node.prerequisites.map(req => {
            const parent = localNodes.find(n => n.id === req.nodeId);
            const parentName = parent ? (t.starmap[parent.id]?.title || parent.label) : req.nodeId;
            return `${parentName} (Lv.${req.reqLevel})`;
        }).join(', ');
    };

    return (
        <div className="absolute inset-0 bg-black/95 text-white flex flex-col items-center justify-center p-8 z-50 animate-fade-in relative">

            {/* EDITOR SIDEBAR */}
            {isEditing && selectedNodeId && (
                <div className="absolute right-8 top-24 w-64 bg-gray-900 border border-yellow-500/50 p-4 rounded z-50 shadow-xl">
                    <h3 className="text-yellow-400 font-bold mb-2">INSPECTOR</h3>
                    <div className="text-xs text-gray-400 mb-4">Node: {selectedNodeId}</div>
                    <div className="text-xs">
                        <div>Max Level: {localNodes.find(n => n.id === selectedNodeId)?.maxLevel || 1}</div>
                        <div className="mt-2 text-gray-500">Edit properties in code/JSON</div>
                    </div>
                </div>
            )}

            <div className="flex items-center justify-between w-full max-w-4xl mb-4">
                <div>
                    <h2 className="text-4xl font-bold text-cyan-400 font-mono">NEURAL NETWORK</h2>
                    {/* Available Data Removed */}
                </div>

                <div className="flex gap-4">
                    <button
                        onClick={() => setIsEditing(!isEditing)}
                        className={clsx("px-4 py-2 rounded font-bold border", isEditing ? "bg-yellow-600 border-yellow-400 text-white" : "bg-gray-800 border-gray-600 text-gray-400")}
                    >
                        {isEditing ? "EDITING MODE" : "PLAY MODE"}
                    </button>
                    {isEditing && (
                        <button onClick={handleExport} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded font-bold border border-blue-400">
                            SAVE JSON
                        </button>
                    )}
                </div>
            </div>

            <div
                className={clsx(
                    "relative w-full max-w-4xl h-[600px] border rounded-xl overflow-hidden shadow-2xl user-select-none",
                    isEditing ? "border-yellow-500/50 bg-gray-900" : "border-cyan-900 bg-gray-900/50 shadow-cyan-900/20"
                )}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onClick={handleBackgroundClick}
            >
                <div
                    className="absolute inset-0 transition-transform duration-200 origin-center"
                    style={{ transform: `scale(${zoom})` }}
                >
                    {isEditing && (
                        <div className="absolute inset-[-100%] w-[300%] h-[300%] pointer-events-none opacity-20"
                            style={{
                                backgroundImage: 'linear-gradient(#444 1px, transparent 1px), linear-gradient(90deg, #444 1px, transparent 1px)',
                                backgroundSize: '50px 50px',
                                backgroundPosition: 'center center'
                            }}
                        />
                    )}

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

                                // Logic for Badge
                                const midX = (from.x + to.x) / 2;
                                const midY = (from.y + to.y) / 2;
                                const prereq = to.prerequisites?.find(p => p.nodeId === edge.from);
                                const reqLevel = prereq ? prereq.reqLevel : 0; // Default to 0

                                const handleBadgeClick = (e: React.MouseEvent) => {
                                    if (!isEditing) return;
                                    e.stopPropagation();
                                    // Cycle 0 -> 10 -> 0
                                    const nextLevel = reqLevel >= 10 ? 0 : reqLevel + 1;

                                    setLocalNodes(prev => prev.map(n => {
                                        if (n.id === to.id) {
                                            const existingPrereqs = n.prerequisites || [];
                                            const hasPrereq = existingPrereqs.some(p => p.nodeId === from.id);

                                            let newPrereqs;
                                            if (hasPrereq) {
                                                newPrereqs = existingPrereqs.map(p =>
                                                    p.nodeId === from.id ? { ...p, reqLevel: nextLevel } : p
                                                );
                                            } else {
                                                newPrereqs = [...existingPrereqs, { nodeId: from.id, reqLevel: nextLevel }];
                                            }
                                            return { ...n, prerequisites: newPrereqs };
                                        }
                                        return n;
                                    }));
                                };

                                return (
                                    <g key={`${edge.from}-${edge.to}-${idx}`}>
                                        <line
                                            x1={from.x} y1={from.y}
                                            x2={to.x} y2={to.y}
                                            stroke={isEditing ? '#fbbf24' : (isUnlocked ? '#00ffff' : '#334155')}
                                            strokeWidth={isEditing ? "2" : "2"}
                                            strokeDasharray={isEditing ? "5,5" : "0"}
                                            className="transition-colors duration-300"
                                            markerEnd={isEditing ? "url(#arrow)" : undefined}
                                        />
                                        {isEditing && (
                                            <g
                                                transform={`translate(${midX}, ${midY})`}
                                                onClick={handleBadgeClick}
                                                className="cursor-pointer hover:scale-110 transition-transform"
                                                onMouseDown={(e) => e.stopPropagation()} // Prevent drag
                                            >
                                                <circle r="10" fill="#000" stroke="#fbbf24" strokeWidth="1.5" />
                                                <text
                                                    textAnchor="middle"
                                                    dy=".35em"
                                                    fill="#fbbf24"
                                                    fontSize="10"
                                                    fontWeight="bold"
                                                    pointerEvents="none"
                                                >
                                                    {reqLevel}
                                                </text>
                                            </g>
                                        )}
                                    </g>
                                );
                            })}
                        </svg>

                        {localNodes.map(node => {
                            if (!isNodeVisible(node)) return null;

                            const isSelected = isEditing && selectedNodeId === node.id;
                            const currentLevel = node.level || 0;
                            const maxLevel = node.maxLevel || 1;
                            const isMaxed = currentLevel >= maxLevel;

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
                                    {isEditing && (
                                        <div className="absolute -top-8 px-2 py-1 bg-black/80 border border-yellow-500 text-[10px] text-yellow-300 font-mono rounded whitespace-nowrap z-50 pointer-events-none">
                                            {node.id}
                                        </div>
                                    )}

                                    {!isEditing && maxLevel > 1 && (
                                        <div className="absolute -bottom-6 flex gap-1">
                                            {Array.from({ length: maxLevel }).map((_, i) => (
                                                <div key={i} className={clsx("w-1.5 h-1.5 rounded-full border border-black", i < currentLevel ? "bg-cyan-400" : "bg-gray-700")} />
                                            ))}
                                        </div>
                                    )}

                                    <button
                                        onMouseDown={(e) => handleMouseDown(e, node.id)}
                                        onClick={(e) => { musicManager.playUIClick(); handleNodeClick(e, node); }}
                                        onDoubleClick={(e) => handleNodeDoubleClick(e, node)}
                                        className={clsx(
                                            "w-16 h-16 rounded-full border-2 flex items-center justify-center transition-all duration-200 relative",
                                            isEditing
                                                ? (isSelected ? "bg-yellow-900/80 border-yellow-400 scale-110 z-20" : "bg-gray-800 border-gray-600 hover:border-yellow-600 z-10")
                                                : (node.unlocked
                                                    ? (isMaxed ? "bg-cyan-900/80 border-cyan-400" : "bg-cyan-900/40 border-cyan-400/50 animate-pulse-slow")
                                                    : "bg-gray-800 border-gray-600 opacity-60 hover:opacity-100")
                                        )}
                                    >
                                        {node.unlocked || isEditing ? <Zap size={24} className={isEditing ? "text-yellow-500" : "text-cyan-400"} /> : <Lock size={20} className="text-gray-400" />}
                                    </button>

                                    {!isEditing && (
                                        <div className="absolute top-full mt-2 w-56 bg-black/90 border border-gray-700 p-3 rounded text-xs z-30 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                                            <div className="font-bold text-cyan-300 text-sm mb-1">{t.starmap[node.id]?.title || node.label}</div>
                                            <div className="text-gray-300 italic mb-2">{t.starmap[node.id]?.desc || node.description}</div>

                                            <div className="grid grid-cols-2 gap-2 text-[10px] border-t border-gray-700 pt-2">
                                                <div className={isMaxed ? "text-green-400" : ((node.currencyType === 'blue' ? (resources?.blue || 0) : score) >= node.cost ? "text-yellow-500" : "text-red-500")}>
                                                    {isMaxed ? "MAXED" : (
                                                        <span className="flex items-center gap-1">
                                                            Cost: {node.cost}
                                                            {node.currencyType === 'blue' ? <Triangle size={8} className="fill-blue-500 text-blue-500" /> :
                                                                node.currencyType === 'yellow' ? <Square size={8} className="fill-yellow-500 text-yellow-500" /> :
                                                                    node.currencyType === 'red' ? <Pentagon size={8} className="fill-red-500 text-red-500" /> :
                                                                        " Data"}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-right text-gray-400">
                                                    Lv {currentLevel}/{maxLevel}
                                                </div>
                                            </div>

                                            {node.prerequisites && (
                                                <div className="mt-2 text-[10px] text-red-400 border-t border-gray-700 pt-1">
                                                    Req: {getPrereqText(node)}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="absolute bottom-4 right-4 flex gap-2 items-center">
                    <div className="flex flex-col items-end justify-center mr-2 text-[10px] text-gray-500 font-mono">
                        <div>[R] Zoom +</div>
                        <div>[E] Zoom -</div>
                    </div>
                    <button
                        onClick={() => { musicManager.playUIClick(); handleZoomOut(); }}
                        onMouseEnter={() => musicManager.playUIHover()}
                        className="w-8 h-8 rounded bg-gray-800 border border-gray-600 flex items-center justify-center hover:bg-gray-700 active:bg-gray-600 font-bold"
                    >-</button>
                    <button
                        onClick={() => { musicManager.playUIClick(); handleZoomIn(); }}
                        onMouseEnter={() => musicManager.playUIHover()}
                        className="w-8 h-8 rounded bg-gray-800 border border-gray-600 flex items-center justify-center hover:bg-gray-700 active:bg-gray-600 font-bold"
                    >+</button>
                </div>
            </div>

            <button
                onClick={() => { musicManager.playUIClick(); onClose(); }}
                onMouseEnter={() => musicManager.playUIHover()}
                className="mt-8 px-6 py-2 bg-red-600 hover:bg-red-500 rounded text-white font-bold"
            >
                CLOSE LINK
            </button>

            {/* Resources Panel (Bottom-Right) */}
            <div className="absolute bottom-8 right-8 flex items-center gap-6 p-4 bg-gray-900 border border-cyan-500/50 rounded shadow-[0_0_20px_rgba(6,182,212,0.3)]">
                <span className="text-white font-bold font-mono tracking-widest text-lg">DATA</span>

                {/* Blue Triangle */}
                <div className="flex items-center gap-2">
                    <span className="text-blue-400 font-mono text-xl">{resources?.blue || 0}</span>
                    <Triangle className="text-blue-500 fill-blue-500 drop-shadow-[0_0_5px_rgba(59,130,246,0.8)]" size={20} />
                </div>

                {/* Yellow Square (Hidden if 0, logic per request) */}
                {(resources?.yellow || 0) > 0 && (
                    <div className="flex items-center gap-2 border-l border-gray-700 pl-4">
                        <span className="text-yellow-400 font-mono text-xl">{resources?.yellow || 0}</span>
                        <Square className="text-yellow-500 fill-yellow-500 drop-shadow-[0_0_5px_rgba(234,179,8,0.8)]" size={18} />
                    </div>
                )}

                {/* Red Pentagon (Hidden if 0) */}
                {(resources?.red || 0) > 0 && (
                    <div className="flex items-center gap-2 border-l border-gray-700 pl-4">
                        <span className="text-red-400 font-mono text-xl">{resources?.red || 0}</span>
                        <Pentagon className="text-red-500 fill-red-500 drop-shadow-[0_0_5px_rgba(239,68,68,0.8)]" size={20} />
                    </div>
                )}
            </div>


            {/* CONFIRMATION MODAL */}
            {confirmNode && (
                <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
                    <div className="bg-gray-900 border-2 border-yellow-500 rounded-lg p-6 max-w-sm w-full shadow-[0_0_30px_rgba(234,179,8,0.3)]">
                        <div className="flex items-center gap-3 text-yellow-400 mb-4 border-b border-yellow-900/50 pb-2">
                            <AlertTriangle size={24} />
                            <h3 className="text-xl font-bold">CONFIRM UPGRADE</h3>
                        </div>

                        <div className="mb-6 space-y-2">
                            <div className="text-gray-300">Upgrade <span className="text-cyan-400 font-bold">{t.starmap[confirmNode.id]?.title || confirmNode.label}</span>?</div>
                            <div className="text-sm text-gray-400 italic">{t.starmap[confirmNode.id]?.desc || confirmNode.description}</div>

                            <div className="mt-4 bg-black/50 p-3 rounded flex justify-between items-center border border-gray-700">
                                <span className="text-gray-400 text-sm">COST:</span>
                                <div className="flex items-center gap-2">
                                    <span className={clsx("font-bold text-lg",
                                        confirmNode.currencyType === 'blue' ? "text-blue-400" :
                                            confirmNode.currencyType === 'yellow' ? "text-yellow-400" :
                                                confirmNode.currencyType === 'red' ? "text-red-400" : "text-gray-400")}>
                                        {getNodeCost(confirmNode)}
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
                                className="flex-1 py-2 border border-gray-600 rounded text-gray-400 hover:bg-gray-800 font-bold"
                            >
                                CANCEL
                            </button>
                            <button
                                onClick={handleUpgradeConfirm}
                                className="flex-1 py-2 bg-yellow-600 hover:bg-yellow-500 text-white rounded font-bold shadow-lg"
                            >
                                CONFIRM
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* NODE EDITOR MODAL */}
            {editingNode && (
                <div className="absolute inset-0 z-[80] flex items-center justify-center bg-black/90 backdrop-blur-sm animate-fade-in">
                    <div className="bg-gray-800 border-2 border-green-500 rounded-lg p-6 max-w-sm w-full shadow-2xl">
                        <h3 className="text-xl font-bold text-green-400 mb-4 border-b border-gray-600 pb-2">EDIT NODE: {editingNode.id}</h3>

                        <div className="space-y-4">
                            {/* Level Selector */}
                            {(editingNode.maxLevel > 1) && (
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

            {/* TUTORIAL MODAL */}
            {tutorialInfo && (
                <div className="absolute inset-0 z-[70] flex items-center justify-center bg-black/90 backdrop-blur-md animate-fade-in">
                    <div className="bg-gray-900 border-2 border-cyan-500 rounded-lg p-8 max-w-md w-full shadow-[0_0_50px_rgba(6,182,212,0.4)] text-center">
                        <h2 className="text-3xl font-bold text-cyan-400 mb-6 font-mono border-b border-gray-700 pb-4">{tutorialInfo.title}</h2>

                        <div className="text-lg text-gray-200 mb-8 whitespace-pre-wrap leading-relaxed">
                            {tutorialInfo.desc}
                        </div>

                        <button
                            onClick={() => setTutorialInfo(null)}
                            className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded shadow-lg text-xl"
                        >
                            {t.tutorial.acknowledge}
                        </button>
                    </div>
                </div>
            )}
        </div >
    );
};
