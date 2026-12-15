import { useState, useEffect } from 'react';
import { useLevelConfigStore } from '../../game/managers/LevelConfigStore';

// Placeholder sub-components
const TrackSelector = ({ tracks, selectedId, onSelect }: any) => (
    <div className="w-1/4 h-full border-r border-gray-800 p-4 overflow-y-auto">
        <h2 className="text-xl font-bold mb-4 font-mono text-cyan-400">TRACKS</h2>
        <div className="space-y-2">
            {tracks.map((t: any) => (
                <button
                    key={t.id}
                    onClick={() => onSelect(t.id)}
                    className={`w-full text-left p-3 border ${selectedId === t.id ? 'border-cyan-400 bg-cyan-900/30' : 'border-gray-800 hover:border-gray-600'} transition-all font-mono text-sm`}
                >
                    <div className="font-bold">{t.title}</div>
                    <div className="text-xs text-gray-500">{t.desc}</div>
                </button>
            ))}
        </div>
    </div>
);

const PatternConfigPanel = ({ config, onChange }: any) => {
    const handleToggle = (pid: string, enabled: boolean) => {
        const newSchedule = { ...config.patternSchedule };
        if (enabled) {
            newSchedule[pid] = 0; // Default start at 0s
        } else {
            newSchedule[pid] = -1; // Disabled
        }
        onChange({ ...config, patternSchedule: newSchedule });
    };

    const handleTimeChange = (pid: string, isStart: boolean, value: number | '') => {
        const newSchedule = { ...config.patternSchedule };
        const current = newSchedule[pid];
        let start = 0;
        let end: number | undefined = undefined;

        if (typeof current === 'number') { start = current; }
        else if (typeof current === 'object' && current !== null) {
            start = current.start;
            end = current.end;
        }

        if (isStart) {
            start = typeof value === 'number' ? value : 0;
        } else {
            end = value === '' ? undefined : value;
        }

        if (end === undefined || isNaN(end)) {
            newSchedule[pid] = start; // Store as number for clean JSON
        } else {
            newSchedule[pid] = { start, end };
        }

        onChange({ ...config, patternSchedule: newSchedule });
    };

    // Organized in pairs: Left = Basic, Right = Advanced
    const patternRows = [
        { basic: 'BASIC', adv: 'HOMING', label: "SPREAD / HOMING" },
        { basic: 'RAIN', adv: 'CHAOTIC_RAIN', label: "RAIN" },
        { basic: 'LASER', adv: 'CROSSFIRE', label: "CROSSFIRE" },
        { basic: 'LOCK_ON_LASER', adv: 'MULTI_LASER', label: "BEAM LASERS" },
        { basic: 'MANDALA', adv: 'SPIRAL', label: "FLORAL" },
        { basic: 'SWEEP', adv: 'CROSS_SWEEP', label: "SWEEP" },
        { basic: 'LOTUS', adv: 'DNA', label: "ARTISTIC" },
        { basic: 'PRISM', adv: 'GALAXY', label: "EPIC" },
        { basic: 'WAVE', adv: 'RING', label: "SPECIAL (WAVE/RING)" },
        { basic: 'BOUNCE', adv: 'SNIPER', label: "UNIQUE" },
    ];

    const renderPatternControl = (pid: string | null) => {
        if (!pid) return <div className="flex-1 opacity-0"></div>;

        const sched = config.patternSchedule?.[pid];
        let startTime = -1;
        let stopTime: number | '' = '';
        if (typeof sched === 'number') {
            startTime = sched;
        } else if (typeof sched === 'object' && sched !== null) {
            startTime = sched.start;
            if (sched.end !== undefined) stopTime = sched.end;
        }
        const isEnabled = startTime >= 0;

        return (
            <div className="flex-1 flex items-center justify-between bg-black/50 border border-gray-800 p-3">
                <div className="flex items-center space-x-3">
                    <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={(e) => handleToggle(pid, e.target.checked)}
                        className="w-4 h-4 accent-cyan-500"
                    />
                    <span className="font-mono text-sm">{pid}</span>
                </div>
                {isEnabled && (
                    <div className="flex justify-end items-center space-x-2">
                        <span className="text-xs text-gray-500">START:</span>
                        <input
                            type="number"
                            value={startTime}
                            onChange={(e) => handleTimeChange(pid, true, parseInt(e.target.value) || 0)}
                            className="w-12 bg-gray-900 border border-gray-700 px-1 py-1 text-center text-sm font-mono focus:border-cyan-500 outline-none"
                        />
                        <span className="text-xs text-gray-500">STOP:</span>
                        <input
                            type="number"
                            placeholder="∞"
                            value={stopTime}
                            onChange={(e) => handleTimeChange(pid, false, e.target.value === '' ? '' : parseInt(e.target.value))}
                            className="w-12 bg-gray-900 border border-gray-700 px-1 py-1 text-center text-sm font-mono focus:border-cyan-500 outline-none placeholder-gray-600"
                        />
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="mb-8">
            <h3 className="text-lg font-bold mb-4 text-cyan-400 border-b border-gray-800 pb-2">BULLET PATTERNS</h3>
            <div className="space-y-4">
                {patternRows.map((row, idx) => (
                    <div key={idx} className="space-y-1">
                        <div className="text-xs text-gray-500 font-bold tracking-wider mb-1 px-1">{row.label}</div>
                        <div className="flex gap-4">
                            {renderPatternControl(row.basic)}
                            {renderPatternControl(row.adv)}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const DifficultyCurveEditor = ({ config, onChange }: any) => {
    const stages = config.difficultyStages || [];

    const updateStage = (idx: number, field: string, value: number) => {
        const newStages = [...stages];
        newStages[idx] = { ...newStages[idx], [field]: value };
        // Sort by time
        newStages.sort((a, b) => a.time - b.time);
        onChange({ ...config, difficultyStages: newStages });
    };

    const addStage = () => {
        const lastTime = stages[stages.length - 1]?.time || 0;
        const newStages = [...stages, { time: lastTime + 10, rateCap: 20 }];
        onChange({ ...config, difficultyStages: newStages });
    };

    const removeStage = (idx: number) => {
        const newStages = stages.filter((_: any, i: number) => i !== idx);
        onChange({ ...config, difficultyStages: newStages });
    };

    return (
        <div>
            <h3 className="text-lg font-bold mb-4 text-cyan-400 border-b border-gray-800 pb-2">DIFFICULTY CURVE</h3>
            <div className="space-y-2 mb-4">
                <div className="flex text-xs text-gray-500 px-2">
                    <div className="w-24">TIME (s)</div>
                    <div className="w-24">MAX BULLETS</div>
                    <div>ACTION</div>
                </div>
                {stages.map((stage: any, idx: number) => (
                    <div key={idx} className="flex items-center space-x-4 bg-black/50 border border-gray-800 p-2">
                        <input
                            type="number"
                            value={stage.time}
                            onChange={(e) => updateStage(idx, 'time', parseInt(e.target.value))}
                            className="w-20 bg-gray-900 border border-gray-700 px-2 py-1 font-mono text-sm"
                        />
                        <input
                            type="number"
                            value={stage.rateCap}
                            onChange={(e) => updateStage(idx, 'rateCap', parseInt(e.target.value))}
                            className="w-20 bg-gray-900 border border-gray-700 px-2 py-1 font-mono text-sm"
                        />
                        <button
                            onClick={() => removeStage(idx)}
                            className="text-red-500 hover:text-red-400 text-xs px-2"
                        >
                            DELETE
                        </button>
                    </div>
                ))}
            </div>
            <button
                onClick={addStage}
                className="w-full py-2 border border-gray-700 border-dashed text-gray-500 hover:text-cyan-400 hover:border-cyan-500 hover:bg-cyan-900/10 text-sm font-mono mb-6"
            >
                + ADD STAGE
            </button>

            {/* ENDLESS RAMP CONFIG */}
            <div className="flex items-center justify-between bg-red-900/20 border border-red-900/50 p-4 rounded">
                <div>
                    <div className="text-red-400 font-bold mb-1">DEATH MODE (ENDLESS RAMP)</div>
                    <div className="text-xs text-gray-500">Increases spawn rate by +1/sec after this time.</div>
                </div>
                <div className="flex items-center space-x-2">
                    <span className="text-sm font-mono text-gray-400">START(s):</span>
                    <input
                        type="number"
                        value={config.endlessRampStart || 0}
                        onChange={(e) => onChange({ ...config, endlessRampStart: parseInt(e.target.value) || 0 })}
                        className="w-20 bg-gray-900 border border-red-900/50 px-2 py-1 font-mono text-right text-red-100 focus:border-red-500 outline-none"
                    />
                </div>
                <div className="flex items-center space-x-2">
                    <span className="text-sm font-mono text-gray-400">RATE (+/s):</span>
                    <input
                        type="number"
                        value={config.endlessRampRate || 1}
                        onChange={(e) => onChange({ ...config, endlessRampRate: parseInt(e.target.value) || 1 })}
                        className="w-20 bg-gray-900 border border-red-900/50 px-2 py-1 font-mono text-right text-red-100 focus:border-red-500 outline-none"
                    />
                </div>
            </div>
        </div>
    );
};


export const LevelEditorScreen = ({ onClose }: { onClose: () => void }) => {
    const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
    const [tracks, setTracks] = useState<any[]>([]);

    // Store Actions
    const getConfig = useLevelConfigStore(state => state.getConfig);
    const saveConfig = useLevelConfigStore(state => state.saveConfig);
    const resetConfig = useLevelConfigStore(state => state.resetConfig);

    // Local Editing State
    const [currentConfig, setCurrentConfig] = useState<any>(null);
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

    const handleResourceToggle = (res: 'blue' | 'yellow' | 'red') => {
        if (!currentConfig) return;
        const resources = currentConfig.allowedResources || ['blue', 'yellow', 'red'];
        let newResources;
        if (resources.includes(res)) {
            newResources = resources.filter((r: string) => r !== res);
        } else {
            newResources = [...resources, res];
        }
        handleConfigChange({ ...currentConfig, allowedResources: newResources });
    };

    useEffect(() => {
        // Fetch real tracks from manifest
        const loadTracks = async () => {
            try {
                const res = await fetch('./music_manifest.json');
                const manifest = await res.json();

                // Also add default fallback just in case
                const loadedTracks = manifest.map((t: any) => ({
                    id: t.id,
                    title: t.title || t.id,
                    desc: t.desc || 'System Track'
                }));

                setTracks(loadedTracks);

                if (loadedTracks.length > 0) {
                    handleSelectTrack(loadedTracks[0].id);
                }
            } catch (err) {
                console.error("Failed to load tracks for editor:", err);
            }
        };

        loadTracks();
    }, []);

    const handleSelectTrack = (trackId: string) => {
        if (hasUnsavedChanges) {
            if (!confirm("Discard unsaved changes?")) return;
        }
        setSelectedTrackId(trackId);
        const config = getConfig(trackId);
        setCurrentConfig(JSON.parse(JSON.stringify(config))); // Deep copy
        setHasUnsavedChanges(false);
    };

    const handleConfigChange = (newConfig: any) => {
        setCurrentConfig(newConfig);
        setHasUnsavedChanges(true);
    };

    const handleSave = () => {
        if (selectedTrackId && currentConfig) {
            saveConfig(selectedTrackId, currentConfig);
            setHasUnsavedChanges(false);
            // Force the game to read the newly saved config
            window.dispatchEvent(new CustomEvent('game:trigger-restart'));
            console.log(`[LevelEditor] Saved and dispatched restart for config: ${selectedTrackId}`);
        }
    };

    const handleExport = () => {
        if (!currentConfig) return;
        const json = JSON.stringify(currentConfig, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `level-config-${selectedTrackId}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleReset = () => {
        if (selectedTrackId && confirm("Reset to BUILT-IN DEFAULT settings?")) {
            resetConfig(selectedTrackId);
            // Reload built-in default for this track
            const defaults = getConfig(selectedTrackId);
            setCurrentConfig(JSON.parse(JSON.stringify(defaults)));
            setHasUnsavedChanges(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/95 flex text-white font-sans animate-fade-in">
            {/* LEFT SIDEBAR: TRACK LIST */}
            <TrackSelector
                tracks={tracks}
                selectedId={selectedTrackId}
                onSelect={handleSelectTrack}
            />

            {/* MAIN CONTENT: EDITOR */}
            <div className="flex-1 flex flex-col h-full overflow-hidden">
                {/* HEADER */}
                <div className="h-16 border-b border-gray-800 flex items-center justify-between px-8 bg-gray-900/50">
                    <h1 className="text-2xl font-bold tracking-wider text-white">LEVEL DESIGN // <span className="text-cyan-400">{selectedTrackId}</span></h1>
                    <div className="flex space-x-4">
                        <button
                            onClick={handleReset}
                            className="px-4 py-2 text-red-500 hover:bg-red-900/20 border border-transparent hover:border-red-500/50 transition-colors text-sm"
                        >
                            RESET DEFAULTS
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={!hasUnsavedChanges}
                            className={`px-6 py-2 border ${hasUnsavedChanges ? 'border-cyan-500 bg-cyan-900/30 hover:bg-cyan-500 hover:text-black' : 'border-gray-700 text-gray-500 cursor-not-allowed'} transition-all font-bold tracking-widest`}
                        >
                            SAVE CONFIG
                        </button>
                        <button
                            onClick={handleExport}
                            className="px-6 py-2 border border-blue-500 text-blue-400 hover:bg-blue-500 hover:text-black transition-colors font-bold tracking-widest"
                        >
                            EXPORT JSON
                        </button>
                        <button
                            onClick={onClose}
                            className="px-6 py-2 border border-gray-600 hover:bg-white hover:text-black transition-colors"
                        >
                            EXIT
                        </button>
                    </div>
                </div>

                {/* SCROLLABLE EDITOR AREA */}
                {currentConfig && (
                    <div className="flex-1 overflow-y-auto p-8">
                        <div className="max-w-4xl mx-auto space-y-8">

                            {/* SECTION 0: GLOBAL SETTINGS */}
                            <div className="bg-gray-900/50 border border-gray-800 p-4 mb-8">
                                <h3 className="text-lg font-bold mb-4 text-cyan-400 border-b border-gray-800 pb-2">LEVEL SETTINGS</h3>
                                <div className="flex flex-col gap-4">
                                    <div className="flex items-center space-x-4">
                                        <span className="text-sm font-mono text-gray-400">CLEAR SCORE:</span>
                                        <input
                                            type="number"
                                            value={currentConfig.clearScore || 3000}
                                            onChange={(e) => handleConfigChange({ ...currentConfig, clearScore: parseInt(e.target.value) || 0 })}
                                            className="w-64 bg-black border border-cyan-900/50 px-3 py-2 font-mono text-xl text-cyan-400 focus:border-cyan-400 outline-none"
                                        />
                                        <span className="text-xs text-gray-500 ml-2">Score required to unlock Next Track</span>
                                    </div>
                                    <div className="flex items-center space-x-6">
                                        <span className="text-sm font-mono text-gray-400">ALLOWED DATA:</span>
                                        {['blue', 'yellow', 'red'].map(res => {
                                            const colorRef = res === 'yellow' ? 'text-yellow-400' : res === 'red' ? 'text-red-400' : 'text-cyan-400';
                                            return (
                                                <label key={res} className="flex items-center space-x-2 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={(currentConfig.allowedResources || ['blue', 'yellow', 'red']).includes(res)}
                                                        onChange={() => handleResourceToggle(res as any)}
                                                        className="w-4 h-4 cursor-pointer"
                                                    />
                                                    <span className={`font-mono text-sm uppercase ${colorRef} font-bold`}>{res}</span>
                                                </label>
                                            );
                                        })}
                                        <span className="text-xs text-gray-500 ml-2">Data allowed to drop in this level</span>
                                    </div>
                                </div>
                            </div>

                            {/* SECTION 1: BULLET PATTERNS */}
                            <PatternConfigPanel config={currentConfig} onChange={handleConfigChange} />

                            {/* SECTION 2: DIFFICULTY CURVE */}
                            <DifficultyCurveEditor config={currentConfig} onChange={handleConfigChange} />

                            {/* SECTION 3: STAR THRESHOLDS (Optional, if we want to add it later)  */}
                            {/* For now keeping it simple as per request */}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
