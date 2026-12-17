import * as Tone from 'tone';

// --- TYPES ---
// (No longer needed) 


// --- INSTRUMENTS & ROUTING ---
// --- INSTRUMENTS & ROUTING ---
const createInstruments = (sfxOutput: Tone.ToneAudioNode) => {
    // SFX (Riser, etc.) - Kept from V3
    const riser = new Tone.MonoSynth({
        oscillator: { type: "sine" },
        envelope: { attack: 2, decay: 0, sustain: 1, release: 2 },
        filter: { Q: 0, type: "lowpass", rolloff: -12 }, // Flat filter, no resonance
        filterEnvelope: {
            attack: 2, decay: 0, sustain: 1, release: 2,
            baseFrequency: 200, octaves: 4
        }
    }).connect(sfxOutput);
    riser.volume.value = -15;

    // --- REUSE V3 SFX FOR COMPATIBILITY ---
    const revSynth = new Tone.FMSynth({
        harmonicity: 2, modulationIndex: 10,
        oscillator: { type: "sawtooth" },
        envelope: { attack: 0.01, decay: 0.5, sustain: 0, release: 0.2 },
        modulation: { type: "sine" },
        modulationEnvelope: { attack: 0.1, decay: 0.2, sustain: 0, release: 0.1 }
    }).connect(sfxOutput);
    revSynth.volume.value = -5;

    // LAYER 1: Base Trigger (Immediate) — Boosted to cut clearly through BGM
    const grazeBase = new Tone.NoiseSynth({
        noise: { type: "pink" },
        envelope: { attack: 0.001, decay: 0.1, sustain: 0 }
    });
    const grazeBaseFilter = new Tone.Filter(3000, "highpass").connect(sfxOutput);
    grazeBase.connect(grazeBaseFilter);
    grazeBase.volume.value = 12; // Boosted (+6dB)

    // LAYER 2: Crisp & Long (+0.1s)
    const grazeCrisp = new Tone.NoiseSynth({
        noise: { type: "white" }, // White noise is crispest
        envelope: { attack: 0.02, decay: 0.2, sustain: 0 } // Longer tail
    });
    const grazeCrispFilter = new Tone.Filter(5000, "highpass").connect(sfxOutput);
    grazeCrisp.connect(grazeCrispFilter);
    grazeCrisp.volume.value = 15; // Boosted (+5dB)

    // LAYER 3: Low & Thick (+0.2s) - Soft Deep Rumble
    const grazeHeavy = new Tone.NoiseSynth({
        noise: { type: "brown" },
        envelope: { attack: 0.08, decay: 0.45, sustain: 0 }
    });
    const heavyFilter = new Tone.Filter(800, "lowpass").connect(sfxOutput);
    grazeHeavy.connect(heavyFilter);
    grazeHeavy.volume.value = 13; // Boosted (+5dB)

    // LAYER 4: Crystalline Arcade Graze Spark Ping (cuts sharply through dense BGM)
    const grazePing = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "triangle" },
        envelope: { attack: 0.001, decay: 0.055, sustain: 0, release: 0.03 }
    }).connect(sfxOutput);
    grazePing.volume.value = 2;

    const uiHover = new Tone.FMSynth({
        harmonicity: 8,
        modulationIndex: 30,
        oscillator: { type: "sine" },
        envelope: { attack: 0.001, decay: 0.1, sustain: 0 },
        modulation: { type: "square" },
        modulationEnvelope: { attack: 0.002, decay: 0.2, sustain: 0 }
    }).connect(sfxOutput);
    uiHover.volume.value = 6; // MAX BOOST for Ticks (was 2)

    const uiConfirm = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "triangle" }, // Soft/Round
        envelope: { attack: 0.005, decay: 0.1, sustain: 0, release: 0.1 } // Plucky
    }).connect(sfxOutput);
    uiConfirm.volume.value = -10; // Reverted

    const uiSwipe = new Tone.Synth({
        oscillator: { type: "triangle" },
        envelope: { attack: 0.005, decay: 0.1, sustain: 0, release: 0.1 }
    }).connect(sfxOutput);
    uiSwipe.volume.value = -5; // Reverted

    const uiSparks = new Tone.NoiseSynth({
        noise: { type: "white" },
        envelope: { attack: 0.005, decay: 0.05, sustain: 0 }
    });
    const sparkFilter = new Tone.Filter(3000, "highpass").connect(sfxOutput);
    const sparkDist = new Tone.Distortion(0.2).connect(sparkFilter);
    uiSparks.connect(sparkDist);
    uiSparks.volume.value = -12;

    const zap = new Tone.FMSynth({
        harmonicity: 3.5, // Dissonant metallic ring
        modulationIndex: 50, // Heavy modulation
        oscillator: { type: "sawtooth" }, // Cutting carrier
        envelope: { attack: 0.001, decay: 0.4, sustain: 0.1, release: 0.2 },
        modulation: { type: "square" }, // Gritty modulator
        modulationEnvelope: { attack: 0.001, decay: 0.3, sustain: 0 }
    });
    const zapDist = new Tone.Distortion(0.4).connect(sfxOutput); // Add crunch
    zap.connect(zapDist);
    zap.volume.value = 6; // Boosted +6dB

    const flash = new Tone.FMSynth({
        harmonicity: 8, // Metallic/Aliased
        modulationIndex: 15,
        oscillator: { type: "sine" },
        modulation: { type: "square" },
        envelope: { attack: 0.001, decay: 0.5, sustain: 0.1, release: 0.5 }
    });
    const flashDist = new Tone.Distortion(0.25).connect(sfxOutput);
    const flashFilter = new Tone.Filter(100, "lowpass").connect(flashDist);
    flash.connect(flashFilter);
    flash.volume.value = 0;

    const freezeSynth = new Tone.NoiseSynth({
        noise: { type: "pink" },
        envelope: { attack: 0.5, decay: 0.2, sustain: 1, release: 1.5 }
    }).connect(sfxOutput);

    const freezeFilter = new Tone.Filter(2000, "lowpass").connect(sfxOutput);
    freezeSynth.disconnect();
    freezeSynth.connect(freezeFilter);
    freezeSynth.volume.value = 0; // Balanced volume for background wind

    const shatterSynth = new Tone.PolySynth(Tone.MetalSynth, {
        envelope: { attack: 0.001, decay: 0.1, release: 0.6 }, // 0.6s Release for "shimmer"
        harmonicity: 5.1,
        modulationIndex: 40,
        resonance: 3000,
        octaves: 1.5
    }).connect(sfxOutput);
    shatterSynth.volume.value = 5;

    const gearSynth = new Tone.FMSynth({
        harmonicity: 3,
        modulationIndex: 10,
        detune: 0,
        oscillator: { type: "sine" },
        envelope: { attack: 0.01, decay: 0.2, sustain: 0.0, release: 0.2 },
        modulation: { type: "square" },
        modulationEnvelope: { attack: 0.01, decay: 0.2, sustain: 0, release: 0.2 }
    }).connect(sfxOutput);
    gearSynth.volume.value = 2; // Loud to cut through mix

    // New Persistent Insts
    const coinSynth = new Tone.Synth({
        oscillator: { type: "triangle" },
        envelope: { attack: 0.005, decay: 0.1, sustain: 0, release: 0.1 }
    }).connect(sfxOutput);
    coinSynth.volume.value = -8;

    const beatFlashMetal = new Tone.MetalSynth({
        envelope: { attack: 0.001, decay: 0.3, release: 1.2 },
        harmonicity: 12,
        modulationIndex: 20,
        resonance: 6000,
        octaves: 1.0
    }).connect(sfxOutput);
    beatFlashMetal.volume.value = -5;

    const beatFlashSine = new Tone.Synth({
        oscillator: { type: "sine" },
        envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.5 }
    }).connect(sfxOutput);
    beatFlashSine.volume.value = -5;

    // Counter Meteor Launch (Starlight whoosh + upward crystalline chirp)
    const meteorLaunch = new Tone.FMSynth({
        harmonicity: 4,
        modulationIndex: 18,
        oscillator: { type: "sawtooth" },
        modulation: { type: "sine" },
        envelope: { attack: 0.003, decay: 0.26, sustain: 0.05, release: 0.14 },
        modulationEnvelope: { attack: 0.003, decay: 0.18, sustain: 0, release: 0.1 }
    }).connect(sfxOutput);
    meteorLaunch.volume.value = 10; // Boosted (+7dB) to cut cleanly through FLASH & BGM

    // Counter Meteor Impact (Sparkling pentatonic chime + punchy strike)
    const meteorChime = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "triangle" },
        envelope: { attack: 0.002, decay: 0.22, sustain: 0, release: 0.16 }
    }).connect(sfxOutput);
    meteorChime.volume.value = 8; // Boosted (+7dB)

    const meteorPunch = new Tone.MembraneSynth({
        pitchDecay: 0.03,
        octaves: 3,
        oscillator: { type: "sine" },
        envelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.08 }
    }).connect(sfxOutput);
    meteorPunch.volume.value = 9; // Boosted (+7dB)


    return {
        riser, revSynth, grazeBase, grazeCrisp, grazeHeavy, grazePing, uiHover, uiConfirm, uiSwipe, uiSparks, zap, flash, flashFilter, freezeSynth, freezeFilter, shatterSynth, gearSynth,
        coinSynth, beatFlashMetal, beatFlashSine, meteorLaunch, meteorChime, meteorPunch
    };
};
// END OF ROUTING

type Instruments = ReturnType<typeof createInstruments>;

type AudioEventListener = (type: 'KICK' | 'HAT' | 'PAD' | 'VOCAL' | 'FALLBACK' | 'BEAT', intensity: number) => void;

class MusicManager {
    private isInitialized = false;
    private listeners: AudioEventListener[] = [];
    private bpmCache = new WeakMap<AudioBuffer, number>(); // Cache to prevent freeze on Restart
    private audioBufferCache = new Map<string, AudioBuffer>(); // Cache to prevent fetching and decoding the same song

    // Nodes
    private masterVolume: Tone.Volume | null = null;
    private bgmVolume: Tone.Volume | null = null;
    private sfxVolume: Tone.Volume | null = null;
    private nativeBgmGain: GainNode | null = null;
    private nativeSfxGain: GainNode | null = null;
    private _masterVolLinear = 0.5;
    private _bgmVolLinear = 0.5;
    private _sfxVolLinear = 0.5;

    // Track Select Background Preview (lightweight streaming HTMLAudio, completely isolated from combat audio)
    private _previewAudio: HTMLAudioElement | null = null;
    private _previewFadeRaf: number | null = null;
    private _previewVolumeScale = 0.5;
    private _previewToken = 0;
    private _previewUrl: string | null = null;

    private instruments: Instruments | null = null;
    private player: Tone.Player | null = null;
    private activeSource: AudioBufferSourceNode | null = null; // Native Source
    private analyser: Tone.Analyser | null = null;
    private nativeAnalyser: AnalyserNode | null = null; // Native Analyser
    private loop: any = null;



    // Analysis State
    private isPlayingFile = false;
    private _isPlaying = false; // Flag to prevent zombie restarts
    private _isLoadingFile = false; // Prevents resume() race while fetch/decode is in-flight
    private _pendingResumeAfterLoad = false; // Auto-starts playback as soon as in-flight load finishes
    private lastBuffer: AudioBuffer | null = null; // Store for restart
    private _loopPlayback = true; // Disabled in Challenge Mode so full track plays once cleanly
    private _trackEndedNaturally = false;

    public isLoadingAudio(): boolean {
        return this._isLoadingFile;
    }

    public setLoopPlayback(loop: boolean) {
        this._loopPlayback = loop;
        this._trackEndedNaturally = false;
        if (this.activeSource) {
            try { this.activeSource.loop = loop; } catch { /* ignore */ }
        }
    }

    public hasTrackEndedNaturally(): boolean {
        return this._trackEndedNaturally;
    }

    public resetTrackEndedFlag() {
        this._trackEndedNaturally = false;
    }

    public getTrackDurationSec(): number {
        return this.lastBuffer && Number.isFinite(this.lastBuffer.duration) ? this.lastBuffer.duration : 0;
    }

    // Beat Quantization Clock
    private _beatOffsetSec = 0;
    private _playbackStartCtxTime = 0;
    private _lastHalfBeatIndex = -1;
    private _lastMeteorImpactSfx = 0;
    private _lastCoinSfx = 0;
    private _nextMeteorLaunchTime = 0;
    private _meteorChainIndex = 0;
    private _meteorNoiseBuffer: AudioBuffer | null = null;
    private _lastMeteorVoice: {
        voiceGain: GainNode;
        startTime: number;
        endTime: number;
        stopNodes: AudioScheduledSourceNode[];
    } | null = null;
    private _activeNativeCombatVoices: Array<{
        kind: 'launch' | 'impact';
        gain: GainNode;
        nodes: AudioScheduledSourceNode[];
        endTime: number;
    }> = [];
    private _activeOverloadBeam: {
        master: GainNode;
        stopNodes: AudioScheduledSourceNode[];
    } | null = null;
    private _activeFreezeVoice: {
        master: GainNode;
        stopNodes: AudioScheduledSourceNode[];
    } | null = null;
    private _lastFreezeStartMs = 0;
    private _lastFreezeShatterMs = 0;

    // Fallback Logic
    private lastEventTime = 0;
    private lastFallbackTime = 0;

    // V2/V3 State (REMOVED)
    // V2/V3 State (REMOVED)


    // Meta Data
    private _currentTrackId: string = 'procedural';
    private _loadGenerationId: number = 0; // To track race conditions
    private _pendingTrackId: string | null = null;
    private _pendingFile: string | null = null;
    private _pendingBpm: number | null = null;


    private _lastAnalysisTime = 0; // Rate limit tracker

    constructor() { }

    public getCurrentTrackId() { return this._currentTrackId; }
    public setCurrentTrackId(id: string) { this._currentTrackId = id; }
    public hasPendingTrack(): boolean { return !!this._pendingTrackId; }
    public setBeatOffset(sec: number) { this._beatOffsetSec = sec || 0; }
    public getSongTime(): number {
        if (!this._isPlaying || !this.isPlayingFile) return 0;
        const ctx = Tone.context.rawContext as AudioContext;
        return Math.max(0, ctx.currentTime - this._playbackStartCtxTime);
    }

    public getCurrentTime() {
        return Tone.Transport.seconds;
    }

    public getContextState(): AudioContextState {
        return Tone.context.state;
    }

    public async resumeContext() {
        if (Tone.context.state !== 'running') {
            await Tone.start();
        }
    }

    async init() {
        if (this.isInitialized) return;

        // Setup Nodes (apply persisted/default volumes immediately on init)
        console.log("Setting up Audio Nodes...");
        this.masterVolume = new Tone.Volume(this.linearToDb(this._masterVolLinear)).toDestination();
        this.bgmVolume = new Tone.Volume(this.linearToDb(this._bgmVolLinear)).connect(this.masterVolume);
        this.sfxVolume = new Tone.Volume(this.linearToDb(this._sfxVolLinear)).connect(this.masterVolume);

        // Analysis
        this.analyser = new Tone.Analyser('fft', 32);
        this.bgmVolume.connect(this.analyser);

        // Instruments
        this.instruments = createInstruments(this.sfxVolume);

        console.log("Starting Tone Context...");
        try {
            await Tone.start();
        } catch (e) {
            console.warn("Tone.start() failed (likely no user gesture yet):", e);
        }

        // Force resume if suspended 
        if (Tone.context.state !== 'running') {
            console.log("Context suspended, forcing resume...");
            // await Tone.context.resume(); // Revert to no-await to prevent blockage?
        }

        console.log(`SFX Engine Initialized. State: ${Tone.context.state}`);

        this.isInitialized = true;
    }

    public async ensureReady() {
        if (!this.isInitialized) {
            await this.init();
        }
        if (Tone.context.state !== 'running') {
            try {
                await Tone.start();
                if (Tone.context.state !== 'running') {
                    await Tone.context.resume();
                }
            } catch (e) {
                console.warn("Audio Context Resume Failed:", e);
            }
        }
    }



    // --- PROCEDURAL GENERATION (REMOVED) ---
    // User requested removal of procedural engine.
    async startProcedural(startImmediately: boolean = true) {
        console.warn("Procedural Music Engine has been removed.");
    }



    // --- UTILS ---
    public stop() {
        const wasLoading = this._isLoadingFile;
        this._loadGenerationId++; // Invalidate pending starts
        this._isPlaying = false; // CRITICAL: Prevent auto-restart
        this._isLoadingFile = false;
        this._pendingResumeAfterLoad = false;
        this._trackEndedNaturally = false;
        if (wasLoading) {
            window.dispatchEvent(new CustomEvent('game:music-loaded'));
        }

        try {
            Tone.Transport.stop();
            Tone.Transport.cancel();
        } catch { /* ignore Tone scheduling race */ }

        // KILL SWITCH: Silence lingering notes (Bass/Pad tails)
        if (this.instruments) {
            // Iterate over all instruments in the Instruments interface
            for (const key in this.instruments) {
                const instrument = this.instruments[key as keyof Instruments];
                try {
                    if (instrument && 'triggerRelease' in instrument && typeof instrument.triggerRelease === 'function') {
                        // Some synths require arguments, some don't.
                        // Ideally checking for Monophonic vs Polyphonic.
                        // Safe approach: catch error or check length?
                        // For FMSynth/Synth/MonoSynth, triggerRelease takes (time?).
                        // For PolySynth, it's releaseAll().
                        // Let's rely on releaseAll for Poly and triggerRelease for Mono with caution.
                        // Actually, just pass "+0" to triggerRelease if it's a function?
                        // Or better, just skipping triggerRelease generic call to avoid the TS error and runtime usage.
                        // Most importantly, releaseAll() handles PolySynths.
                        // MonoSynths will decay naturally or we can try triggerRelease now.
                        try { (instrument as any).triggerRelease(); } catch (e) { }
                    }
                    if (instrument && 'releaseAll' in instrument && typeof instrument.releaseAll === 'function') {
                        instrument.releaseAll();
                    }
                } catch (e) {
                    // console.error(`Error releasing instrument ${key}:`, e);
                }
            }

            // Specific Filter Cleanup
            if (this.instruments.freezeFilter && this.instruments.freezeFilter.frequency) {
                try {
                    this.instruments.freezeFilter.frequency.cancelScheduledValues(Tone.now());
                } catch (e) { }
            }
        }

        if (this.loop !== null) {
            if (typeof this.loop === 'object' && this.loop.dispose) {
                this.loop.dispose();
            } else {
                Tone.Transport.clear(this.loop);
            }
            this.loop = null;
        }

        if (this.player) this.player.stop();
        if (this.activeSource) {
            const oldSrc = this.activeSource;
            this.activeSource = null;
            oldSrc.onended = null;
            try { oldSrc.stop(); oldSrc.disconnect(); } catch (e) { }
        }
        if (this.nativeAnalyser) {
            try { this.nativeAnalyser.disconnect(); } catch (e) { }
            this.nativeAnalyser = null;
        }

        // Cancel all active/scheduled native combat SFX (e.g. staggered meteor launch queue & metallic impacts)
        this.stopCombatSfx();
    }

    public stopCombatSfx() {
        const ctx = Tone.context.rawContext as AudioContext | undefined;
        const now = ctx ? ctx.currentTime : 0;
        for (const v of this._activeNativeCombatVoices) {
            try {
                v.gain.gain.cancelScheduledValues(now);
                v.gain.gain.setValueAtTime(0.0001, now);
                for (const node of v.nodes) {
                    try { node.stop(now); } catch { /* already stopped */ }
                }
                v.gain.disconnect();
            } catch { /* ignore */ }
        }
        this._activeNativeCombatVoices = [];
        this._lastMeteorVoice = null;
        this._nextMeteorLaunchTime = 0;
        this._meteorChainIndex = 0;

        if (this._activeFreezeVoice) {
            const prev = this._activeFreezeVoice;
            this._activeFreezeVoice = null;
            try {
                prev.master.gain.cancelScheduledValues(now);
                prev.master.gain.setValueAtTime(0.0001, now);
                for (const node of prev.stopNodes) {
                    try { node.stop(now); } catch { /* ignore */ }
                }
                prev.master.disconnect();
            } catch { /* ignore */ }
        }
    }

    public onAudioEvent(callback: AudioEventListener) {
        this.listeners.push(callback);
    }
    public removeAudioListener(callback: AudioEventListener) {
        this.listeners = this.listeners.filter(cb => cb !== callback);
    }
    public removeAllListeners() {
        this.listeners = [];
    }
    public async pause() {
        console.log("MusicManager: Pausing...");
        const wasPlaying = this._isPlaying;
        this._isPlaying = false; // Will block pending starts via the check above
        this._pendingResumeAfterLoad = false;
        // Only suspend global AudioContext when actively pausing gameplay BGM
        // (avoids muting MainMenu UI SFX when MainScene initializes in standby)
        if (wasPlaying && Tone.context.rawContext.state === 'running') {
            await Tone.context.rawContext.suspend();
        }
    }

    public async resume() {
        console.log("MusicManager: Resuming...");
        this._isPlaying = true;

        if (Tone.context.rawContext.state !== 'running') {
            await Tone.context.rawContext.resume();
        }

        // If playFile() is currently fetching/decoding the new stage track, defer start until load finishes!
        if (this._isLoadingFile) {
            console.log("[MusicManager] Audio load in progress — deferring start until decode completes.");
            this._pendingResumeAfterLoad = true;
            return;
        }

        // Safety Net: If a newly selected track is pending, load & play it immediately instead of stale lastBuffer!
        if (this._pendingTrackId) {
            console.log(`[MusicManager] Pending track detected on resume (${this._pendingTrackId}) — loading & playing!`);
            const id = this._pendingTrackId;
            const file = this._pendingFile;
            const bpm = this._pendingBpm;
            this._currentTrackId = id;
            this._pendingTrackId = null;
            this._pendingFile = null;
            this._pendingBpm = null;
            if (file) {
                await this.playFile(file, true, bpm);
                return;
            }
        }

        // File Playback Resume Logic
        if (this.isPlayingFile && this.lastBuffer) {
            if (!this.activeSource) {
                console.log("Resuming File Playback (Recreating Source)...");
                this.playFile(this.lastBuffer, true).catch(console.error);
                return;
            }
        }

        // Restart transport if not running (guarded against Tone.js same-timestamp throw)
        try {
            if (Tone.Transport.state !== 'started') {
                Tone.Transport.start(Tone.now() + 0.01);
            }
        } catch { /* ignore Tone transport race */ }
    }

    private emit(type: 'KICK' | 'HAT' | 'PAD' | 'VOCAL' | 'FALLBACK' | 'BEAT', intensity: number) {
        if (type !== 'FALLBACK' && type !== 'BEAT') {
            this.lastEventTime = Date.now();
        }
        this.listeners.forEach(cb => cb(type, intensity));
    }

    public getBPM() {
        return Tone.Transport.bpm.value;
    }

    // SFX
    public playHeatLevelUp() {
        if (this.instruments && this.instruments.revSynth) {
            try { this.instruments.revSynth.triggerAttackRelease("C4", "2n"); } catch { /* ignore rapid Tone schedule */ }
        }
    }
    private _grazeComboStep = 0;
    private _lastGrazeSoundAt = 0;

    /**
     * Option G1: Crisp 35ms electric arc crackle + pentatonic combo-pitch rising crystal spark.
     * Zero muddy tail overlap even during rapid bullet-stream grazing!
     */
    public playGrazeSound() {
        if (Tone.context.state !== 'running') return;
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;

        try {
            const nowMs = performance.now();
            if (nowMs - this._lastGrazeSoundAt <= 420) {
                this._grazeComboStep = Math.min(11, this._grazeComboStep + 1);
            } else {
                this._grazeComboStep = 0;
            }
            this._lastGrazeSoundAt = nowMs;

            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime;

            // Bright neon pentatonic climb (E6 -> B7) as consecutive grazes chain
            const pentatonicHz = [
                1318.51, 1479.98, 1661.22, 1975.53, 2217.46, 2637.02,
                2959.96, 3322.44, 3951.07, 4434.92, 5274.04, 5919.91
            ];
            const baseFreq = pentatonicHz[this._grazeComboStep] * (0.992 + Math.random() * 0.016);

            // 1. Crisp 38ms electrostatic spark burst (wide bandpass micro noise for clear punch over BGM)
            const noiseBuf = this.getMeteorNoiseBuffer(ctx);
            const noise = ctx.createBufferSource();
            noise.buffer = noiseBuf;
            const hp = ctx.createBiquadFilter();
            hp.type = 'bandpass';
            hp.frequency.setValueAtTime(4400 + this._grazeComboStep * 200, now);
            hp.Q.setValueAtTime(1.1, now);
            const nGain = ctx.createGain();
            nGain.gain.setValueAtTime(0.0001, now);
            nGain.gain.linearRampToValueAtTime(0.95, now + 0.002);
            nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
            noise.connect(hp);
            hp.connect(nGain);
            nGain.connect(out);
            noise.start(now, Math.random() * 0.4, 0.05);

            // 2. Clean rising crystalline spark ping (58ms, cuts cleanly through electronic BGM)
            const osc = ctx.createOscillator();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(baseFreq, now);
            osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.12, now + 0.045);
            const oGain = ctx.createGain();
            oGain.gain.setValueAtTime(0.0001, now);
            oGain.gain.linearRampToValueAtTime(0.85, now + 0.002);
            oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);
            osc.connect(oGain);
            oGain.connect(out);
            osc.start(now);
            osc.stop(now + 0.068);

            // 2b. Crisp 18ms fifth-harmonic attack tick for unmistakable tactile graze snap
            const snap = ctx.createOscillator();
            snap.type = 'sine';
            snap.frequency.setValueAtTime(Math.min(8500, baseFreq * 1.5), now);
            const sGain = ctx.createGain();
            sGain.gain.setValueAtTime(0.0001, now);
            sGain.gain.linearRampToValueAtTime(0.45, now + 0.0015);
            sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
            snap.connect(sGain);
            sGain.connect(out);
            snap.start(now);
            snap.stop(now + 0.026);

            // 3. High-heat upper harmonic sparkle when intensity >= 500
            if (this.currentIntensity >= 500) {
                const harm = ctx.createOscillator();
                harm.type = 'sine';
                harm.frequency.setValueAtTime(Math.min(9200, baseFreq * 2), now);
                const hGain = ctx.createGain();
                hGain.gain.setValueAtTime(0.0001, now);
                hGain.gain.linearRampToValueAtTime(0.38, now + 0.002);
                hGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
                harm.connect(hGain);
                hGain.connect(out);
                harm.start(now);
                harm.stop(now + 0.075);
            }
        } catch {
            // Ignore audio scheduling errors
        }
    }

    private getNativeSfxGain(ctx: AudioContext): GainNode {
        if (!this.nativeSfxGain || this.nativeSfxGain.context !== ctx) {
            this.nativeSfxGain = ctx.createGain();
            this.nativeSfxGain.gain.value = this._masterVolLinear * this._sfxVolLinear;
            this.nativeSfxGain.connect(ctx.destination);
        }
        return this.nativeSfxGain;
    }

    private getMeteorNoiseBuffer(ctx: AudioContext): AudioBuffer {
        if (this._meteorNoiseBuffer && this._meteorNoiseBuffer.sampleRate === ctx.sampleRate) {
            return this._meteorNoiseBuffer;
        }
        const length = Math.floor(ctx.sampleRate * 0.8);
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        this._meteorNoiseBuffer = buffer;
        return buffer;
    }

    private sampleMeteorEnvelope(elapsed: number): number {
        if (elapsed <= 0) return 0.0001;
        if (elapsed < 0.085) return Math.max(0.0001, (elapsed / 0.085) * 0.92);
        if (elapsed < 0.72) {
            const t = (elapsed - 0.085) / (0.72 - 0.085);
            return Math.max(0.0001, 0.92 * Math.pow(0.0001 / 0.92, t));
        }
        return 0.0001;
    }

    public playMeteorLaunchSound(count: number = 1) {
        if (Tone.context.state !== 'running') return;
        const shots = Math.min(Math.max(1, Math.floor(count)), 8);
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;

        try {
            const out = this.getNativeSfxGain(ctx);
            const noiseBuffer = this.getMeteorNoiseBuffer(ctx);
            const interval = 0.1; // 0.1s staggered multi-shot interval
            const attackTime = 0.085; // Strictly < 0.10s so attack ramp completes before next shot fades it out
            const voiceDuration = 0.72; // Long Doppler pass-by meteor tail
            const fadeOutDuration = 0.045; // Smooth fade-out when next shot starts

            // Prevent lookahead drift during rapid repeated Flashes:
            // If previous Flash queued shots far into the future, cap start within 0.25s of now
            // and prune any future-scheduled voices beyond that point so new Flashes sound immediately.
            const baseNow = ctx.currentTime;
            if (this._nextMeteorLaunchTime > baseNow + 0.25) {
                const cutAt = baseNow + 0.08;
                for (const v of this._activeNativeCombatVoices) {
                    if (v.kind === 'launch' && v.endTime > cutAt) {
                        try {
                            v.gain.gain.cancelScheduledValues(cutAt);
                            v.gain.gain.setValueAtTime(0.0001, cutAt);
                        } catch { /* ignore */ }
                    }
                }
                this._nextMeteorLaunchTime = baseNow + 0.01;
                this._lastMeteorVoice = null;
                this._meteorChainIndex = 0;
            }

            // Cap active voice count so rapid repeated Flashes never saturate Web Audio node budget
            this._activeNativeCombatVoices = this._activeNativeCombatVoices.filter(v => v.endTime > baseNow);
            while (this._activeNativeCombatVoices.length > 20) {
                const oldest = this._activeNativeCombatVoices.shift();
                if (oldest) {
                    try {
                        oldest.gain.gain.cancelScheduledValues(baseNow);
                        oldest.gain.gain.setValueAtTime(0.0001, baseNow);
                        for (const node of oldest.nodes) {
                            try { node.stop(baseNow + 0.01); } catch { /* already stopped */ }
                        }
                    } catch { /* ignore */ }
                }
            }

            for (let i = 0; i < shots; i++) {
                const now = ctx.currentTime;
                let startTime: number;
                if (this._nextMeteorLaunchTime > now + 0.005) {
                    startTime = this._nextMeteorLaunchTime;
                    this._meteorChainIndex = Math.min(this._meteorChainIndex + 1, 10);
                } else {
                    startTime = now + 0.005;
                    this._meteorChainIndex = 0;
                }
                this._nextMeteorLaunchTime = startTime + interval;

                // Fade out previous active meteor launch voice cleanly when this new one starts
                // Note: since attackTime (0.085s) < interval (0.10s), prev's attack ramp has already completed!
                const prev = this._lastMeteorVoice;
                if (prev && prev.endTime > startTime) {
                    const prevElapsed = Math.max(0, startTime - prev.startTime);
                    const currentLevel = this.sampleMeteorEnvelope(prevElapsed);
                    try {
                        if (typeof (prev.voiceGain.gain as any).cancelAndHoldAtTime === 'function') {
                            (prev.voiceGain.gain as any).cancelAndHoldAtTime(startTime);
                        } else {
                            prev.voiceGain.gain.cancelScheduledValues(startTime);
                            prev.voiceGain.gain.setValueAtTime(Math.max(0.0001, currentLevel), startTime);
                        }
                        prev.voiceGain.gain.linearRampToValueAtTime(0.0001, startTime + fadeOutDuration);
                        prev.endTime = startTime + fadeOutDuration + 0.01;
                    } catch {
                        // Ignore fade scheduling edge errors
                    }
                }

                // Master gain envelope: smooth Doppler pass-by swell-in -> receding tail
                const peakTime = startTime + attackTime;
                const voiceGain = ctx.createGain();
                voiceGain.gain.setValueAtTime(0.0001, startTime);
                voiceGain.gain.linearRampToValueAtTime(0.92, peakTime);
                voiceGain.gain.exponentialRampToValueAtTime(0.0001, startTime + voiceDuration);
                voiceGain.connect(out);

                const pitchMult = Math.pow(1.035, Math.min(this._meteorChainIndex, 8));

                // Layer 1: Smooth Aerodynamic Wind-Rush Whoosh (Wide Bandpass Doppler Sweep)
                const noiseSrc = ctx.createBufferSource();
                noiseSrc.buffer = noiseBuffer;
                const windFilter = ctx.createBiquadFilter();
                windFilter.type = 'bandpass';
                windFilter.Q.setValueAtTime(1.1, startTime);
                windFilter.frequency.setValueAtTime(520, startTime);
                windFilter.frequency.exponentialRampToValueAtTime(1500, peakTime);
                windFilter.frequency.exponentialRampToValueAtTime(210, startTime + voiceDuration);
                const windGain = ctx.createGain();
                windGain.gain.setValueAtTime(0.7, startTime);
                noiseSrc.connect(windFilter);
                windFilter.connect(windGain);
                windGain.connect(voiceGain);

                // Layer 2: Cyberpunk Hover-Engine / Maglev Turbine Doppler Pass-By
                const engineFilter = ctx.createBiquadFilter();
                engineFilter.type = 'lowpass';
                engineFilter.Q.setValueAtTime(1.4, startTime);
                engineFilter.frequency.setValueAtTime(520, startTime);
                engineFilter.frequency.exponentialRampToValueAtTime(1450, peakTime);
                engineFilter.frequency.exponentialRampToValueAtTime(220, startTime + voiceDuration);

                const engineGain = ctx.createGain();
                engineGain.gain.setValueAtTime(0.46, startTime);

                const engineOsc = ctx.createOscillator();
                engineOsc.type = 'triangle';
                engineOsc.frequency.setValueAtTime(235 * pitchMult, startTime);
                engineOsc.frequency.exponentialRampToValueAtTime(265 * pitchMult, peakTime);
                engineOsc.frequency.exponentialRampToValueAtTime(102 * pitchMult, startTime + voiceDuration);

                const turbineOsc = ctx.createOscillator();
                const turbineGain = ctx.createGain();
                turbineOsc.type = 'sine';
                turbineOsc.frequency.setValueAtTime(470 * pitchMult, startTime);
                turbineOsc.frequency.exponentialRampToValueAtTime(530 * pitchMult, peakTime);
                turbineOsc.frequency.exponentialRampToValueAtTime(204 * pitchMult, startTime + voiceDuration);
                turbineGain.gain.setValueAtTime(0.28, startTime);

                engineOsc.connect(engineFilter);
                turbineOsc.connect(turbineGain);
                turbineGain.connect(engineFilter);
                engineFilter.connect(engineGain);
                engineGain.connect(voiceGain);

                // Layer 3: Air-Pressure Sub-Whoosh (low chest thump as vehicle streaks past)
                const subOsc = ctx.createOscillator();
                const subGain = ctx.createGain();
                subOsc.type = 'sine';
                subOsc.frequency.setValueAtTime(110 * pitchMult, startTime);
                subOsc.frequency.exponentialRampToValueAtTime(132 * pitchMult, peakTime);
                subOsc.frequency.exponentialRampToValueAtTime(50, startTime + voiceDuration);
                subGain.gain.setValueAtTime(0.42, startTime);
                subOsc.connect(subGain);
                subGain.connect(voiceGain);

                const stopTime = startTime + voiceDuration + 0.03;
                noiseSrc.start(startTime);
                engineOsc.start(startTime);
                turbineOsc.start(startTime);
                subOsc.start(startTime);

                noiseSrc.stop(stopTime);
                engineOsc.stop(stopTime);
                turbineOsc.stop(stopTime);
                subOsc.stop(stopTime);

                engineOsc.onended = () => {
                    try {
                        voiceGain.disconnect();
                        windFilter.disconnect();
                        windGain.disconnect();
                        engineFilter.disconnect();
                        engineGain.disconnect();
                        turbineGain.disconnect();
                        subGain.disconnect();
                    } catch { /* already disconnected */ }
                };

                const voiceStopNodes: AudioScheduledSourceNode[] = [noiseSrc, engineOsc, turbineOsc, subOsc];
                this._lastMeteorVoice = {
                    voiceGain,
                    startTime,
                    endTime: stopTime,
                    stopNodes: voiceStopNodes
                };
                this._activeNativeCombatVoices = this._activeNativeCombatVoices.filter(v => v.endTime > ctx.currentTime);
                this._activeNativeCombatVoices.push({ kind: 'launch', gain: voiceGain, nodes: voiceStopNodes, endTime: stopTime });
            }
        } catch (e) {
            // Ignore audio scheduling errors during dense salvos
        }
    }

    public playMeteorImpactSound() {
        if (Tone.context.state !== 'running') return;
        const wallNow = Date.now();
        if (wallNow - this._lastMeteorImpactSfx < 45) return;
        this._lastMeteorImpactSfx = wallNow;

        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;

        try {
            const now = ctx.currentTime + 0.002;
            const out = this.getNativeSfxGain(ctx);
            const noiseBuffer = this.getMeteorNoiseBuffer(ctx);

            // Slight pitch variation per hit so multi-meteor barrages ring like a metallic blade storm
            const pitchJitter = 0.92 + Math.random() * 0.22;

            const impactGain = ctx.createGain();
            impactGain.gain.setValueAtTime(0.82, now);
            impactGain.connect(out);

            // Layer 1: Razor-Sharp High-Voltage Steel Spark Transient ("KSH-" bite)
            const sparkNoise = ctx.createBufferSource();
            sparkNoise.buffer = noiseBuffer;
            const sparkHp = ctx.createBiquadFilter();
            sparkHp.type = 'highpass';
            sparkHp.frequency.setValueAtTime(3400, now);
            const sparkPeak = ctx.createBiquadFilter();
            sparkPeak.type = 'peaking';
            sparkPeak.frequency.setValueAtTime(5200 * pitchJitter, now);
            sparkPeak.Q.setValueAtTime(2.5, now);
            sparkPeak.gain.setValueAtTime(8, now);
            const sparkGain = ctx.createGain();
            sparkGain.gain.setValueAtTime(0.85, now);
            sparkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

            sparkNoise.connect(sparkHp);
            sparkHp.connect(sparkPeak);
            sparkPeak.connect(sparkGain);
            sparkGain.connect(impactGain);

            // Layer 2: Cyberpunk FM Metallic Ring (Sharp tungsten/katana armor clang!)
            const carrierFreq = 760 * pitchJitter;
            const fmCarrier = ctx.createOscillator();
            const fmMod = ctx.createOscillator();
            const fmModDepth = ctx.createGain();
            const fmGain = ctx.createGain();

            fmCarrier.type = 'triangle';
            fmCarrier.frequency.setValueAtTime(carrierFreq * 1.08, now);
            fmCarrier.frequency.exponentialRampToValueAtTime(carrierFreq, now + 0.035);

            // Inharmonic metallic FM ratio (2.756 = bright steel/blade clang)
            fmMod.type = 'sine';
            fmMod.frequency.setValueAtTime(carrierFreq * 2.756, now);

            // High modulation index on impact -> rapidly cleans into ringing steel shimmer
            fmModDepth.gain.setValueAtTime(carrierFreq * 4.2, now);
            fmModDepth.gain.exponentialRampToValueAtTime(carrierFreq * 0.25, now + 0.14);

            fmGain.gain.setValueAtTime(0.56, now);
            fmGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

            fmMod.connect(fmModDepth);
            fmModDepth.connect(fmCarrier.frequency);
            fmCarrier.connect(fmGain);
            fmGain.connect(impactGain);

            // Layer 3: Bright High-Harmonic Metallic Zing Overtones (2.37x & 3.85x)
            const zingOsc = ctx.createOscillator();
            const zingGain = ctx.createGain();
            zingOsc.type = 'sine';
            zingOsc.frequency.setValueAtTime(carrierFreq * 2.37, now);
            zingOsc.frequency.exponentialRampToValueAtTime(carrierFreq * 2.32, now + 0.20);
            zingGain.gain.setValueAtTime(0.32, now);
            zingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
            zingOsc.connect(zingGain);
            zingGain.connect(impactGain);

            // Layer 4: Tight Kinetic Snap Punch (fast 55ms impact snap, zero dull muddiness)
            const snapOsc = ctx.createOscillator();
            const snapGain = ctx.createGain();
            snapOsc.type = 'sine';
            snapOsc.frequency.setValueAtTime(240, now);
            snapOsc.frequency.exponentialRampToValueAtTime(72, now + 0.055);
            snapGain.gain.setValueAtTime(0.45, now);
            snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
            snapOsc.connect(snapGain);
            snapGain.connect(impactGain);

            const stopTime = now + 0.27;
            sparkNoise.start(now);
            sparkNoise.stop(now + 0.05);
            fmCarrier.start(now);
            fmCarrier.stop(stopTime);
            fmMod.start(now);
            fmMod.stop(stopTime);
            zingOsc.start(now);
            zingOsc.stop(now + 0.23);
            snapOsc.start(now);
            snapOsc.stop(now + 0.075);

            this._activeNativeCombatVoices = this._activeNativeCombatVoices.filter(v => v.endTime > ctx.currentTime);
            this._activeNativeCombatVoices.push({
                kind: 'impact',
                gain: impactGain,
                nodes: [sparkNoise, fmCarrier, fmMod, zingOsc, snapOsc],
                endTime: stopTime
            });

            fmCarrier.onended = () => {
                try {
                    impactGain.disconnect();
                    sparkHp.disconnect();
                    sparkPeak.disconnect();
                    sparkGain.disconnect();
                    fmModDepth.disconnect();
                    fmGain.disconnect();
                    zingGain.disconnect();
                    snapGain.disconnect();
                } catch { /* already disconnected */ }
            };
        } catch (e) {
            // Ignore audio scheduling errors during dense salvos
        }
    }

    public playGemSound() {
        if (this.instruments && this.instruments.coinSynth) {
            try {
                // High pitch, rapid arpeggio or double-blip for "Rare" feel
                // Simply higher pitch for now
                // Use explicit time with small random offset to avoid "Strictly greater" error on rapid triggers
                const now = Tone.now() + (Math.random() * 0.01);
                this.instruments.coinSynth.triggerAttackRelease("C7", "32n", now);
                // Add sparkle
                this.playElectricSpark();
            } catch (e) {
                // Prevent crash on audio scheduling errors
            }
        }
    }

    public playUIClick() {
        if (this.instruments && this.instruments.uiConfirm) {
            // Cool Sci-Fi Chord (Confirm) - Sus4 for slick feel
            try { this.instruments.uiConfirm.triggerAttackRelease(["C5", "F5"], "16n"); } catch { /* ignore rapid Tone schedule */ }
        }
    }

    public playUIHover() {
        if (this.instruments && this.instruments.uiHover) {
            // Original Click Sound (FMSynth)
            // Safety Catch for rapid hover events
            try {
                this.instruments.uiHover.triggerAttackRelease("C6", "32n");
            } catch (e) {
                // Ignore scheduling errors for UI sfx
            }
        }
    }

    /** Crisp cyberpunk radar lock-on chirp for Anti-Camp Sniper Laser */
    public playSniperLock() {
        if (Tone.context.state !== 'running') return;
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;
        try {
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime;
            // Two short rising high-tech pings (t=0 and t=0.11s)
            [0, 0.11].forEach((offset, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                const baseFreq = idx === 0 ? 1180 : 1620;
                osc.frequency.setValueAtTime(baseFreq, now + offset);
                osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + offset + 0.07);

                gain.gain.setValueAtTime(0.0001, now + offset);
                gain.gain.linearRampToValueAtTime(0.18, now + offset + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.085);

                osc.connect(gain);
                gain.connect(out);
                osc.start(now + offset);
                osc.stop(now + offset + 0.09);
            });
        } catch {
            // Ignore audio scheduling glitches
        }
    }

    /** Short high-speed railgun laser snap for Anti-Camp Sniper Laser */
    public playSniperFire() {
        if (Tone.context.state !== 'running') return;
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;
        try {
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime;

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(2200, now);
            osc.frequency.exponentialRampToValueAtTime(160, now + 0.17);

            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(1800, now);
            filter.Q.setValueAtTime(1.6, now);

            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(0.28, now + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(out);
            osc.start(now);
            osc.stop(now + 0.2);
        } catch {
            // Ignore audio scheduling glitches
        }
    }

    /** Crisp anime lightbulb "DING!" crystal bell chime for StarMap node unlock */
    public playEurekaDing() {
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;
        try {
            if (ctx.state === 'suspended') {
                ctx.resume().catch(() => {});
            }
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime;

            // Layered crystalline bell harmonics: B6 fundamental + E7 shimmer + B7 sparkle
            const partials = [
                { freq: 1975.53, amp: 0.34, dur: 0.72 },
                { freq: 2637.02, amp: 0.14, dur: 0.48 },
                { freq: 3951.07, amp: 0.12, dur: 0.36 },
            ];

            for (const p of partials) {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(p.freq, now);

                gain.gain.setValueAtTime(0.0001, now);
                gain.gain.linearRampToValueAtTime(p.amp, now + 0.004);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);

                osc.connect(gain);
                gain.connect(out);
                osc.start(now);
                osc.stop(now + p.dur + 0.02);
            }
        } catch {
            // Ignore audio scheduling glitches
        }
    }

    /** Bright golden star-note chime when grazing a Special Bonus Bullet (3x graze score & 3x heat!) */
    public playBonusGrazeChime() {
        if (Tone.context.state !== 'running') return;
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;
        try {
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime;
            // Sparkling ascending two-note arpeggio (E6 -> B6)
            [
                { freq: 1318.51, offset: 0, amp: 0.20, dur: 0.16 },
                { freq: 1975.53, offset: 0.045, amp: 0.24, dur: 0.24 },
            ].forEach((n) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(n.freq, now + n.offset);
                gain.gain.setValueAtTime(0.0001, now + n.offset);
                gain.gain.linearRampToValueAtTime(n.amp, now + n.offset + 0.005);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + n.offset + n.dur);
                osc.connect(gain);
                gain.connect(out);
                osc.start(now + n.offset);
                osc.stop(now + n.offset + n.dur + 0.02);
            });
        } catch {
            // Ignore audio scheduling glitches
        }
    }

    /**
     * Native Web Audio Time-Freeze Start SFX (Voice-Stealing & Spam-Proof):
     * Replaces singleton Tone.NoiseSynth + Tone.Filter automation that choked the audio thread on rapid stacking.
     */
    public playFreezeStart() {
        const perfNow = performance.now();
        // Micro-throttle identical-frame double triggers (never blocks real rapid casts)
        if (perfNow - this._lastFreezeStartMs < 55) return;
        this._lastFreezeStartMs = perfNow;

        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;

        try {
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime + 0.003;
            const noiseBuf = this.getMeteorNoiseBuffer(ctx);

            // Cleanly steal/fade out any previous freeze wind voice so rapid stacking never piles up audio nodes
            if (this._activeFreezeVoice) {
                const prev = this._activeFreezeVoice;
                this._activeFreezeVoice = null;
                try {
                    prev.master.gain.cancelScheduledValues(now);
                    prev.master.gain.setValueAtTime(Math.max(0.0001, prev.master.gain.value), now);
                    prev.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
                    for (const n of prev.stopNodes) {
                        try { n.stop(now + 0.05); } catch { /* ignore */ }
                    }
                } catch { /* ignore */ }
            }

            const master = ctx.createGain();
            master.gain.setValueAtTime(0.72, now);
            master.connect(out);
            const stopNodes: AudioScheduledSourceNode[] = [];

            // 1. Icy Time-Slow Wind Sweep (lowpass 2200Hz -> 220Hz over 1.35s)
            const windSrc = ctx.createBufferSource();
            windSrc.buffer = noiseBuf;
            windSrc.loop = true;
            const windFilter = ctx.createBiquadFilter();
            windFilter.type = 'lowpass';
            windFilter.frequency.setValueAtTime(2200, now);
            windFilter.frequency.exponentialRampToValueAtTime(220, now + 1.35);
            windFilter.Q.setValueAtTime(1.6, now);
            const windGain = ctx.createGain();
            windGain.gain.setValueAtTime(0.0001, now);
            windGain.gain.linearRampToValueAtTime(0.42, now + 0.045);
            windGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
            windSrc.connect(windFilter);
            windFilter.connect(windGain);
            windGain.connect(master);
            windSrc.start(now);
            windSrc.stop(now + 1.50);
            stopNodes.push(windSrc);

            // 2. Time-Dilation Sub Dip (112Hz -> 48Hz)
            const sub = ctx.createOscillator();
            const subGain = ctx.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(112, now);
            sub.frequency.exponentialRampToValueAtTime(48, now + 0.34);
            subGain.gain.setValueAtTime(0.0001, now);
            subGain.gain.linearRampToValueAtTime(0.32, now + 0.01);
            subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
            sub.connect(subGain);
            subGain.connect(master);
            sub.start(now);
            sub.stop(now + 0.45);
            stopNodes.push(sub);

            // 3. Crystalline Ice-Lock Shimmer (1760Hz & 2637Hz)
            [1760, 2637].forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now);
                osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.28);
                g.gain.setValueAtTime(0.0001, now);
                g.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.09, now + 0.006);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
                osc.connect(g);
                g.connect(master);
                osc.start(now);
                osc.stop(now + 0.35);
                stopNodes.push(osc);
            });

            this._activeFreezeVoice = { master, stopNodes };
            windSrc.onended = () => {
                if (this._activeFreezeVoice?.master === master) {
                    this._activeFreezeVoice = null;
                }
                try { master.disconnect(); } catch { /* ignore */ }
            };
        } catch (e) {
            console.error("Audio Error (Freeze Start):", e);
        }
    }

    /**
     * Native Web Audio Ice-Shatter SFX (Zero Tone.MetalSynth CPU spikes):
     */
    public playFreezeShatter() {
        const perfNow = performance.now();
        if (perfNow - this._lastFreezeShatterMs < 60) return;
        this._lastFreezeShatterMs = perfNow;

        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;

        try {
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime + 0.002;
            const noiseBuf = this.getMeteorNoiseBuffer(ctx);

            const master = ctx.createGain();
            master.gain.setValueAtTime(0.75, now);
            master.connect(out);

            // Crisp frost-glass burst noise
            const burst = ctx.createBufferSource();
            burst.buffer = noiseBuf;
            const hp = ctx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.setValueAtTime(3400, now);
            const burstGain = ctx.createGain();
            burstGain.gain.setValueAtTime(0.0001, now);
            burstGain.gain.linearRampToValueAtTime(0.32, now + 0.004);
            burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
            burst.connect(hp);
            hp.connect(burstGain);
            burstGain.connect(master);
            burst.start(now, 0, 0.26);

            // Sparkling staggered ice crystal shards (C6, E6, G6, B6, D7, E7)
            const crystalFreqs = [1046.5, 1318.5, 1568.0, 1975.5, 2349.3, 2637.0];
            crystalFreqs.forEach((freq, idx) => {
                const t0 = now + idx * 0.028;
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
                osc.frequency.setValueAtTime(freq, t0);
                osc.frequency.exponentialRampToValueAtTime(freq * 0.92, t0 + 0.16);
                g.gain.setValueAtTime(0.0001, t0);
                g.gain.linearRampToValueAtTime(0.14, t0 + 0.003);
                g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
                osc.connect(g);
                g.connect(master);
                osc.start(t0);
                osc.stop(t0 + 0.20);
                if (idx === crystalFreqs.length - 1) {
                    osc.onended = () => { try { master.disconnect(); } catch { /* ignore */ } };
                }
            });
        } catch (e) {
            console.error("Audio Error (Freeze Shatter):", e);
        }
    }

    /** Stage 1 Clear Cue: Vinyl Turntable Brake (Tape-Stop) + High-Voltage Charge Rise */
    public playTimeGlitchSound() {
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;
        try {
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime;

            // 1. Vinyl Tape-Stop pitch-down spin brake (0.00s -> 0.34s)
            const brakeOsc = ctx.createOscillator();
            const brakeFilter = ctx.createBiquadFilter();
            const brakeGain = ctx.createGain();
            brakeOsc.type = 'sawtooth';
            brakeOsc.frequency.setValueAtTime(520, now);
            brakeOsc.frequency.exponentialRampToValueAtTime(52, now + 0.34);
            brakeFilter.type = 'lowpass';
            brakeFilter.frequency.setValueAtTime(2400, now);
            brakeFilter.frequency.exponentialRampToValueAtTime(260, now + 0.34);
            brakeGain.gain.setValueAtTime(0.0001, now);
            brakeGain.gain.linearRampToValueAtTime(0.24, now + 0.015);
            brakeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
            brakeOsc.connect(brakeFilter);
            brakeFilter.connect(brakeGain);
            brakeGain.connect(out);
            brakeOsc.start(now);
            brakeOsc.stop(now + 0.38);

            // 2. Crisp needle scratch zip
            const noiseBuf = this.getMeteorNoiseBuffer(ctx);
            const scratch = ctx.createBufferSource();
            scratch.buffer = noiseBuf;
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(3400, now);
            bp.frequency.exponentialRampToValueAtTime(900, now + 0.16);
            bp.Q.setValueAtTime(3.2, now);
            const sGain = ctx.createGain();
            sGain.gain.setValueAtTime(0.0001, now);
            sGain.gain.linearRampToValueAtTime(0.28, now + 0.01);
            sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
            scratch.connect(bp);
            bp.connect(sGain);
            sGain.connect(out);
            scratch.start(now, 0, 0.2);

            // 3. Subtle rising tension shimmer cue
            const rise = ctx.createOscillator();
            const rGain = ctx.createGain();
            rise.type = 'sine';
            rise.frequency.setValueAtTime(440, now + 0.12);
            rise.frequency.exponentialRampToValueAtTime(1760, now + 0.42);
            rGain.gain.setValueAtTime(0.0001, now + 0.12);
            rGain.gain.linearRampToValueAtTime(0.14, now + 0.35);
            rGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
            rise.connect(rGain);
            rGain.connect(out);
            rise.start(now + 0.12);
            rise.stop(now + 0.48);
        } catch (e) {
            console.error("Audio Error (Vinyl Brake):", e);
        }
    }

    /**
     * Stops any sustained Overload Buster beam sound cleanly (e.g., on restart/exit/pierce transition).
     */
    public stopOverloadLaserBeamSound(fadeSec: number = 0.12) {
        const active = this._activeOverloadBeam;
        if (!active) return;
        this._activeOverloadBeam = null;
        try {
            const ctx = Tone.context.rawContext as AudioContext;
            if (!ctx) return;
            const now = ctx.currentTime;
            active.master.gain.cancelScheduledValues(now);
            active.master.gain.setValueAtTime(Math.max(0.0001, active.master.gain.value), now);
            active.master.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
            const stopAt = now + fadeSec + 0.03;
            for (const n of active.stopNodes) {
                try { n.stop(stopAt); } catch { /* ignore */ }
            }
        } catch { /* ignore */ }
    }

    /**
     * Overload Buster Pre-Charge Singularity SFX (~1.18s):
     * Syncs with Crimson-Gold Void Singularity collapse (580ms) + bullet suction into nose (600ms)
     * ending with a sharp vacuum breath + high-voltage lock-on ping right before cannon ignition!
     */
    public playOverloadChargeSound() {
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;
        try {
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime + 0.004;
            const noiseBuf = this.getMeteorNoiseBuffer(ctx);

            const master = ctx.createGain();
            master.gain.setValueAtTime(0.88, now);
            master.connect(out);

            // 1. Reverse Gravity Suction Sweep (void pulling energy inward 0 -> 1.12s)
            const sub = ctx.createOscillator();
            const subGain = ctx.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(42, now);
            sub.frequency.exponentialRampToValueAtTime(128, now + 1.08);
            subGain.gain.setValueAtTime(0.0001, now);
            subGain.gain.linearRampToValueAtTime(0.42, now + 0.25);
            subGain.gain.linearRampToValueAtTime(0.58, now + 1.06);
            subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.14);
            sub.connect(subGain);
            subGain.connect(master);
            sub.start(now);
            sub.stop(now + 1.16);

            // 2. Swirling Singularity Vortex Noise (bandpass sweeping upward as gravity tightens)
            const vortexSrc = ctx.createBufferSource();
            vortexSrc.buffer = noiseBuf;
            vortexSrc.loop = true;
            const vortexFilter = ctx.createBiquadFilter();
            vortexFilter.type = 'bandpass';
            vortexFilter.frequency.setValueAtTime(190, now);
            vortexFilter.frequency.exponentialRampToValueAtTime(2200, now + 1.08);
            vortexFilter.Q.setValueAtTime(2.6, now);
            const vortexGain = ctx.createGain();
            vortexGain.gain.setValueAtTime(0.0001, now);
            vortexGain.gain.linearRampToValueAtTime(0.28, now + 0.28);
            vortexGain.gain.linearRampToValueAtTime(0.45, now + 1.06);
            vortexGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.14);
            vortexSrc.connect(vortexFilter);
            vortexFilter.connect(vortexGain);
            vortexGain.connect(master);
            vortexSrc.start(now);
            vortexSrc.stop(now + 1.16);

            // 3. Rising Harmonic Turbine (dual detuned sawtooth + accelerating FM tremor)
            const chargeOsc = ctx.createOscillator();
            const chargeOsc2 = ctx.createOscillator();
            const chargeFilter = ctx.createBiquadFilter();
            const chargeGain = ctx.createGain();
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();

            chargeOsc.type = 'sawtooth';
            chargeOsc2.type = 'triangle';
            chargeOsc.frequency.setValueAtTime(110, now);
            chargeOsc.frequency.exponentialRampToValueAtTime(520, now + 1.08);
            chargeOsc2.frequency.setValueAtTime(165, now);
            chargeOsc2.frequency.exponentialRampToValueAtTime(780, now + 1.08);

            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(7, now);
            lfo.frequency.exponentialRampToValueAtTime(32, now + 1.08);
            lfoGain.gain.setValueAtTime(18, now);
            lfoGain.gain.linearRampToValueAtTime(65, now + 1.08);
            lfo.connect(lfoGain);
            lfoGain.connect(chargeOsc.frequency);

            chargeFilter.type = 'lowpass';
            chargeFilter.frequency.setValueAtTime(380, now);
            chargeFilter.frequency.exponentialRampToValueAtTime(3600, now + 1.08);
            chargeFilter.Q.setValueAtTime(3.2, now);

            chargeGain.gain.setValueAtTime(0.0001, now);
            chargeGain.gain.linearRampToValueAtTime(0.22, now + 0.35);
            chargeGain.gain.linearRampToValueAtTime(0.36, now + 1.06);
            chargeGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.13);

            chargeOsc.connect(chargeFilter);
            chargeOsc2.connect(chargeFilter);
            chargeFilter.connect(chargeGain);
            chargeGain.connect(master);

            chargeOsc.start(now); chargeOsc.stop(now + 1.15);
            chargeOsc2.start(now); chargeOsc2.stop(now + 1.15);
            lfo.start(now); lfo.stop(now + 1.15);

            // 4. Staggered Bullet-Absorption Energy Ticks (0.56s -> 1.08s)
            const tickOffsets = [0.56, 0.67, 0.77, 0.86, 0.94, 1.01, 1.07];
            tickOffsets.forEach((off, i) => {
                const t0 = now + off;
                const pOsc = ctx.createOscillator();
                const pGain = ctx.createGain();
                pOsc.type = 'sine';
                const f = 740 + i * 240;
                pOsc.frequency.setValueAtTime(f, t0);
                pOsc.frequency.exponentialRampToValueAtTime(f * 1.45, t0 + 0.055);
                pGain.gain.setValueAtTime(0.0001, t0);
                pGain.gain.linearRampToValueAtTime(0.11 + i * 0.012, t0 + 0.004);
                pGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.065);
                pOsc.connect(pGain);
                pGain.connect(master);
                pOsc.start(t0);
                pOsc.stop(t0 + 0.075);
            });

            // 5. Crisp Pre-Fire Lock-On Ping at 1.12s (right before vacuum snap -> Mega Laser!)
            const pingT = now + 1.12;
            const ping = ctx.createOscillator();
            const pingGain = ctx.createGain();
            ping.type = 'sine';
            ping.frequency.setValueAtTime(2637, pingT);
            ping.frequency.exponentialRampToValueAtTime(3520, pingT + 0.05);
            pingGain.gain.setValueAtTime(0.0001, pingT);
            pingGain.gain.linearRampToValueAtTime(0.24, pingT + 0.003);
            pingGain.gain.exponentialRampToValueAtTime(0.0001, pingT + 0.09);
            ping.connect(pingGain);
            pingGain.connect(master);
            ping.start(pingT);
            ping.stop(pingT + 0.11);

            ping.onended = () => {
                try { master.disconnect(); } catch { /* ignore */ }
            };
        } catch (e) {
            console.error("Audio Error (Overload Charge):", e);
        }
    }

    /**
     * Enhanced Red-Gold Overload Buster Main Cannon SFX (3.0s sustained):
     * 1. Massive Sub-Cannon Ignition Drop
     * 2. Sustained Double-Helix Plasma Roar (detuned low saw + FM molten core)
     * 3. 5 Forward-Racing Railgun Accelerator Ring Whooshes
     * 4. High-Voltage Gold-White Crackling Electric Arcs
     */
    public playOverloadLaserBeamSound(durationSec: number = 3.0) {
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;
        try {
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            this.stopOverloadLaserBeamSound(0.04);

            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime + 0.003;
            const noiseBuf = this.getMeteorNoiseBuffer(ctx);
            const dur = Math.max(1.2, durationSec);

            const master = ctx.createGain();
            master.gain.setValueAtTime(0.90, now);
            master.connect(out);
            const stopNodes: AudioScheduledSourceNode[] = [];

            // 1. Massive Sub-Cannon Ignition Boom (0 -> 0.55s)
            const boom = ctx.createOscillator();
            const boomGain = ctx.createGain();
            boom.type = 'sine';
            boom.frequency.setValueAtTime(175, now);
            boom.frequency.exponentialRampToValueAtTime(34, now + 0.45);
            boomGain.gain.setValueAtTime(0.0001, now);
            boomGain.gain.linearRampToValueAtTime(0.82, now + 0.008);
            boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
            boom.connect(boomGain);
            boomGain.connect(master);
            boom.start(now); boom.stop(now + 0.66);
            stopNodes.push(boom);

            // Ignition white-hot plasma burst noise
            const burstSrc = ctx.createBufferSource();
            burstSrc.buffer = noiseBuf;
            const burstFilter = ctx.createBiquadFilter();
            burstFilter.type = 'bandpass';
            burstFilter.frequency.setValueAtTime(3400, now);
            burstFilter.frequency.exponentialRampToValueAtTime(820, now + 0.42);
            burstFilter.Q.setValueAtTime(0.75, now);
            const burstGain = ctx.createGain();
            burstGain.gain.setValueAtTime(0.0001, now);
            burstGain.gain.linearRampToValueAtTime(0.58, now + 0.006);
            burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
            burstSrc.connect(burstFilter);
            burstFilter.connect(burstGain);
            burstGain.connect(master);
            burstSrc.start(now); burstSrc.stop(now + 0.52);
            stopNodes.push(burstSrc);

            // 2. Sustained Double-Helix Plasma Cannon Roar (full 3.0s)
            const beamLow1 = ctx.createOscillator();
            const beamLow2 = ctx.createOscillator();
            const beamMid = ctx.createOscillator();
            const beamFm = ctx.createOscillator();
            const beamFmGain = ctx.createGain();
            const beamFilter = ctx.createBiquadFilter();
            const beamGain = ctx.createGain();

            beamLow1.type = 'sawtooth';
            beamLow2.type = 'sawtooth';
            beamLow1.frequency.setValueAtTime(55, now);
            beamLow1.frequency.linearRampToValueAtTime(62, now + dur * 0.45);
            beamLow1.frequency.exponentialRampToValueAtTime(38, now + dur);

            beamLow2.frequency.setValueAtTime(55.9, now); // Rich beating resonance
            beamLow2.frequency.linearRampToValueAtTime(63.2, now + dur * 0.45);
            beamLow2.frequency.exponentialRampToValueAtTime(38.6, now + dur);

            beamMid.type = 'triangle';
            beamMid.frequency.setValueAtTime(220, now);
            beamMid.frequency.linearRampToValueAtTime(260, now + dur * 0.4);
            beamMid.frequency.exponentialRampToValueAtTime(120, now + dur);

            beamFm.type = 'sine';
            beamFm.frequency.setValueAtTime(110, now);
            beamFmGain.gain.setValueAtTime(95, now);
            beamFmGain.gain.exponentialRampToValueAtTime(12, now + dur);
            beamFm.connect(beamFmGain);
            beamFmGain.connect(beamMid.frequency);

            beamFilter.type = 'lowpass';
            beamFilter.frequency.setValueAtTime(2200, now);
            beamFilter.frequency.linearRampToValueAtTime(1550, now + dur * 0.65);
            beamFilter.frequency.exponentialRampToValueAtTime(280, now + dur);
            beamFilter.Q.setValueAtTime(2.2, now);

            beamGain.gain.setValueAtTime(0.0001, now);
            beamGain.gain.linearRampToValueAtTime(0.36, now + 0.04);
            beamGain.gain.setValueAtTime(0.34, now + dur * 0.72);
            beamGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.05);

            beamLow1.connect(beamFilter);
            beamLow2.connect(beamFilter);
            beamMid.connect(beamFilter);
            beamFilter.connect(beamGain);
            beamGain.connect(master);

            // Continuous filtered plasma hiss bed
            const hissSrc = ctx.createBufferSource();
            hissSrc.buffer = noiseBuf;
            hissSrc.loop = true;
            const hissFilter = ctx.createBiquadFilter();
            hissFilter.type = 'bandpass';
            hissFilter.frequency.setValueAtTime(1450, now);
            hissFilter.frequency.exponentialRampToValueAtTime(480, now + dur);
            hissFilter.Q.setValueAtTime(1.1, now);
            const hissGain = ctx.createGain();
            hissGain.gain.setValueAtTime(0.0001, now);
            hissGain.gain.linearRampToValueAtTime(0.24, now + 0.06);
            hissGain.gain.setValueAtTime(0.20, now + dur * 0.75);
            hissGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.04);
            hissSrc.connect(hissFilter);
            hissFilter.connect(hissGain);
            hissGain.connect(master);

            beamLow1.start(now); beamLow1.stop(now + dur + 0.08);
            beamLow2.start(now); beamLow2.stop(now + dur + 0.08);
            beamMid.start(now); beamMid.stop(now + dur + 0.08);
            beamFm.start(now); beamFm.stop(now + dur + 0.08);
            hissSrc.start(now); hissSrc.stop(now + dur + 0.08);
            stopNodes.push(beamLow1, beamLow2, beamMid, beamFm, hissSrc);

            // 3. 5 Forward-Racing Railgun Accelerator Ring Whooshes (every ~0.46s)
            for (let i = 0; i < 5; i++) {
                const tRing = now + 0.14 + i * 0.46;
                if (tRing >= now + dur - 0.35) break;
                const rOsc = ctx.createOscillator();
                const rGain = ctx.createGain();
                rOsc.type = 'sine';
                rOsc.frequency.setValueAtTime(340, tRing);
                rOsc.frequency.exponentialRampToValueAtTime(1320, tRing + 0.18);
                rOsc.frequency.exponentialRampToValueAtTime(520, tRing + 0.32);
                rGain.gain.setValueAtTime(0.0001, tRing);
                rGain.gain.linearRampToValueAtTime(0.14, tRing + 0.04);
                rGain.gain.exponentialRampToValueAtTime(0.0001, tRing + 0.34);
                rOsc.connect(rGain);
                rGain.connect(master);
                rOsc.start(tRing);
                rOsc.stop(tRing + 0.36);
                stopNodes.push(rOsc);
            }

            // 4. Staggered High-Voltage Electric Arc Crackles along the beam
            for (let c = 0; c < 9; c++) {
                const tArc = now + 0.18 + c * 0.27 + Math.random() * 0.08;
                if (tArc >= now + dur - 0.25) break;
                const arcSrc = ctx.createBufferSource();
                arcSrc.buffer = noiseBuf;
                const arcHp = ctx.createBiquadFilter();
                arcHp.type = 'highpass';
                arcHp.frequency.setValueAtTime(3800 + Math.random() * 1600, tArc);
                const arcGain = ctx.createGain();
                arcGain.gain.setValueAtTime(0.0001, tArc);
                arcGain.gain.linearRampToValueAtTime(0.16, tArc + 0.003);
                arcGain.gain.exponentialRampToValueAtTime(0.0001, tArc + 0.065);
                arcSrc.connect(arcHp);
                arcHp.connect(arcGain);
                arcGain.connect(master);
                arcSrc.start(tArc, Math.random() * 0.4, 0.075);
                stopNodes.push(arcSrc);
            }

            this._activeOverloadBeam = { master, stopNodes };
            beamLow1.onended = () => {
                if (this._activeOverloadBeam?.master === master) {
                    this._activeOverloadBeam = null;
                }
                try { master.disconnect(); } catch { /* ignore */ }
            };
        } catch (e) {
            console.error("Audio Error (Overload Laser Beam):", e);
        }
    }

    /**
     * Overload Buster Finishing Kill Exclusive SFX:
     * 0..115ms Anime Impact Frame vacuum-pressure hitstop + razor harmonic ring,
     * followed at 115ms by a massive Cross-Starburst cannon breakthrough boom!
     */
    public playOverloadImpactFrameSound() {
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;
        try {
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime + 0.002;
            const noiseBuf = this.getMeteorNoiseBuffer(ctx);

            const master = ctx.createGain();
            master.gain.setValueAtTime(0.92, now);
            master.connect(out);

            // 1. 0..115ms Anime Impact Frame: Inverted Bass-Vacuum + Razor High Ring
            const vac = ctx.createOscillator();
            const vacGain = ctx.createGain();
            vac.type = 'sine';
            vac.frequency.setValueAtTime(92, now);
            vac.frequency.exponentialRampToValueAtTime(34, now + 0.11);
            vacGain.gain.setValueAtTime(0.0001, now);
            vacGain.gain.linearRampToValueAtTime(0.55, now + 0.01);
            vacGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.115);
            vac.connect(vacGain);
            vacGain.connect(master);
            vac.start(now); vac.stop(now + 0.12);

            const glint = ctx.createOscillator();
            const glint2 = ctx.createOscillator();
            const glintGain = ctx.createGain();
            glint.type = 'sine';
            glint2.type = 'triangle';
            glint.frequency.setValueAtTime(2200, now);
            glint.frequency.exponentialRampToValueAtTime(4400, now + 0.115);
            glint2.frequency.setValueAtTime(3300, now);
            glint2.frequency.exponentialRampToValueAtTime(5280, now + 0.115);
            glintGain.gain.setValueAtTime(0.0001, now);
            glintGain.gain.linearRampToValueAtTime(0.24, now + 0.012);
            glintGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
            glint.connect(glintGain);
            glint2.connect(glintGain);
            glintGain.connect(master);
            glint.start(now); glint.stop(now + 0.15);
            glint2.start(now); glint2.stop(now + 0.15);

            // 2. 115ms Cross-Starburst Breakthrough Detonation!
            const tBoom = now + 0.115;
            const starBoom = ctx.createOscillator();
            const starBoomGain = ctx.createGain();
            starBoom.type = 'sawtooth';
            const starLp = ctx.createBiquadFilter();
            starLp.type = 'lowpass';
            starLp.frequency.setValueAtTime(1600, tBoom);
            starLp.frequency.exponentialRampToValueAtTime(120, tBoom + 0.55);
            starBoom.frequency.setValueAtTime(140, tBoom);
            starBoom.frequency.exponentialRampToValueAtTime(28, tBoom + 0.50);
            starBoomGain.gain.setValueAtTime(0.0001, tBoom);
            starBoomGain.gain.linearRampToValueAtTime(0.55, tBoom + 0.006);
            starBoomGain.gain.exponentialRampToValueAtTime(0.0001, tBoom + 0.65);
            starBoom.connect(starLp);
            starLp.connect(starBoomGain);
            starBoomGain.connect(master);
            starBoom.start(tBoom); starBoom.stop(tBoom + 0.68);

            // Razor starburst sky-pierce air rip
            const ripSrc = ctx.createBufferSource();
            ripSrc.buffer = noiseBuf;
            const ripBp = ctx.createBiquadFilter();
            ripBp.type = 'bandpass';
            ripBp.frequency.setValueAtTime(4600, tBoom);
            ripBp.frequency.exponentialRampToValueAtTime(340, tBoom + 0.55);
            ripBp.Q.setValueAtTime(0.9, tBoom);
            const ripGain = ctx.createGain();
            ripGain.gain.setValueAtTime(0.0001, tBoom);
            ripGain.gain.linearRampToValueAtTime(0.52, tBoom + 0.005);
            ripGain.gain.exponentialRampToValueAtTime(0.0001, tBoom + 0.60);
            ripSrc.connect(ripBp);
            ripBp.connect(ripGain);
            ripGain.connect(master);
            ripSrc.start(tBoom, 0, 0.65);

            starBoom.onended = () => {
                try { master.disconnect(); } catch { /* ignore */ }
            };
        } catch (e) {
            console.error("Audio Error (Overload Impact Frame):", e);
        }
    }

    /**
     * 30% Rare Iai Slash Wind-Up Metallic Katana Glint ("Shing!")
     */
    public playIaiSlashGlintSound() {
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;
        try {
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime + 0.002;

            const master = ctx.createGain();
            master.gain.setValueAtTime(0.75, now);
            master.connect(out);

            // Inharmonic metallic katana sheen (2637Hz + 3951Hz + 5873Hz)
            const freqs = [2637, 3951, 5873];
            freqs.forEach((f, idx) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = idx === 0 ? 'triangle' : 'sine';
                osc.frequency.setValueAtTime(f, now);
                osc.frequency.exponentialRampToValueAtTime(f * 1.03, now + 0.32);
                g.gain.setValueAtTime(0.0001, now);
                g.gain.linearRampToValueAtTime(idx === 0 ? 0.24 : 0.14, now + 0.004);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36 - idx * 0.05);
                osc.connect(g);
                g.connect(master);
                osc.start(now);
                osc.stop(now + 0.38);
                if (idx === 0) {
                    osc.onended = () => { try { master.disconnect(); } catch { /* ignore */ } };
                }
            });
        } catch (e) {
            console.error("Audio Error (Iai Glint):", e);
        }
    }

    /**
     * 30% Rare Iai Slash Cut + Vinyl Half-Split Shear Slide SFX (~320ms tension before detonation!)
     */
    public playIaiSlashCutSound() {
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;
        try {
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime + 0.002;
            const noiseBuf = this.getMeteorNoiseBuffer(ctx);

            const master = ctx.createGain();
            master.gain.setValueAtTime(0.85, now);
            master.connect(out);

            // 1. Supersonic Razor Blade Slice (high-pass wind rip 5800Hz -> 900Hz)
            const sliceSrc = ctx.createBufferSource();
            sliceSrc.buffer = noiseBuf;
            const sliceFilter = ctx.createBiquadFilter();
            sliceFilter.type = 'bandpass';
            sliceFilter.frequency.setValueAtTime(5800, now);
            sliceFilter.frequency.exponentialRampToValueAtTime(850, now + 0.16);
            sliceFilter.Q.setValueAtTime(1.4, now);
            const sliceGain = ctx.createGain();
            sliceGain.gain.setValueAtTime(0.0001, now);
            sliceGain.gain.linearRampToValueAtTime(0.58, now + 0.004);
            sliceGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
            sliceSrc.connect(sliceFilter);
            sliceFilter.connect(sliceGain);
            sliceGain.connect(master);
            sliceSrc.start(now, 0, 0.20);

            // 2. Vinyl Clean Split Shear & Metallic Blade Resonance (0.04s -> 0.32s tension pause)
            const blade = ctx.createOscillator();
            const bladeGain = ctx.createGain();
            blade.type = 'sine';
            blade.frequency.setValueAtTime(3136, now + 0.02);
            blade.frequency.exponentialRampToValueAtTime(1568, now + 0.30);
            bladeGain.gain.setValueAtTime(0.0001, now + 0.02);
            bladeGain.gain.linearRampToValueAtTime(0.20, now + 0.035);
            bladeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
            blade.connect(bladeGain);
            bladeGain.connect(master);
            blade.start(now + 0.02);
            blade.stop(now + 0.34);

            // Subtle vinyl fracture creak as the two halves slide apart
            const tear = ctx.createOscillator();
            const tearGain = ctx.createGain();
            tear.type = 'sawtooth';
            const tearLp = ctx.createBiquadFilter();
            tearLp.type = 'lowpass';
            tearLp.frequency.setValueAtTime(420, now + 0.06);
            tear.frequency.setValueAtTime(175, now + 0.06);
            tear.frequency.exponentialRampToValueAtTime(72, now + 0.30);
            tearGain.gain.setValueAtTime(0.0001, now + 0.06);
            tearGain.gain.linearRampToValueAtTime(0.18, now + 0.09);
            tearGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.31);
            tear.connect(tearLp);
            tearLp.connect(tearGain);
            tearGain.connect(master);
            tear.start(now + 0.06);
            tear.stop(now + 0.33);

            blade.onended = () => {
                try { master.disconnect(); } catch { /* ignore */ }
            };
        } catch (e) {
            console.error("Audio Error (Iai Slash Cut):", e);
        }
    }

    /**
     * Enhanced 4-Layer Vinyl Boss Shatter SFX (matches irregular shards, ♪/♫ notes, EQ shockwave & slow-mo):
     * 1. Theme-Tuned Sub-Bass Impact Drop (deeper for OVERLOAD, crisp for IAI, balanced for STANDARD)
     * 2. Vinyl Needle Snap + 10 Mixed Big-Chunk & Razor-Splinter Shatter Bursts (slow-mo tail)
     * 3. Purifying Radial EQ Sonic Wave Sweep (matches bullet-to-stardust shockwave)
     * 4. Sparkling Musical Note Cascade Arpeggio (♪ / ♫ / ♬) + Radiant Victory Chord
     */
    public playMassiveShatterSound(theme: 'STANDARD' | 'IAI' | 'OVERLOAD' = 'STANDARD') {
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;
        try {
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime + 0.002;
            const noiseBuf = this.getMeteorNoiseBuffer(ctx);

            const master = ctx.createGain();
            master.gain.setValueAtTime(theme === 'OVERLOAD' ? 0.96 : 0.88, now);
            master.connect(out);

            // 1. Theme-Tuned Sub-Bass Impact Drop
            const sub = ctx.createOscillator();
            const subGain = ctx.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(theme === 'OVERLOAD' ? 132 : theme === 'IAI' ? 142 : 118, now);
            sub.frequency.exponentialRampToValueAtTime(theme === 'OVERLOAD' ? 26 : 32, now + (theme === 'OVERLOAD' ? 0.72 : 0.55));
            subGain.gain.setValueAtTime(0.0001, now);
            subGain.gain.linearRampToValueAtTime(theme === 'OVERLOAD' ? 0.78 : 0.68, now + 0.008);
            subGain.gain.exponentialRampToValueAtTime(0.0001, now + (theme === 'OVERLOAD' ? 1.75 : 1.48));
            sub.connect(subGain);
            subGain.connect(master);
            sub.start(now);
            sub.stop(now + 1.82);

            // Mid-bass punch transient + crisp vinyl needle snap
            const punch = ctx.createOscillator();
            const punchGain = ctx.createGain();
            punch.type = 'triangle';
            punch.frequency.setValueAtTime(theme === 'IAI' ? 320 : 250, now);
            punch.frequency.exponentialRampToValueAtTime(52, now + 0.16);
            punchGain.gain.setValueAtTime(0.0001, now);
            punchGain.gain.linearRampToValueAtTime(0.45, now + 0.004);
            punchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
            punch.connect(punchGain);
            punchGain.connect(master);
            punch.start(now);
            punch.stop(now + 0.26);

            // 2. Vinyl Shatter Crackle + 10 Mixed Big/Splinter Slow-Mo Shard Bursts
            const crackNoise = ctx.createBufferSource();
            crackNoise.buffer = noiseBuf;
            const crackFilter = ctx.createBiquadFilter();
            crackFilter.type = 'bandpass';
            crackFilter.frequency.setValueAtTime(theme === 'IAI' ? 3800 : 2900, now);
            crackFilter.frequency.exponentialRampToValueAtTime(360, now + 0.85);
            crackFilter.Q.setValueAtTime(0.85, now);
            const crackGain = ctx.createGain();
            crackGain.gain.setValueAtTime(0.0001, now);
            crackGain.gain.linearRampToValueAtTime(0.52, now + 0.005);
            crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
            crackNoise.connect(crackFilter);
            crackFilter.connect(crackGain);
            crackGain.connect(master);
            crackNoise.start(now, 0, 0.96);

            const shardFreqs = [1680, 2280, 3120, 4180, 2760, 5120, 3640, 4680, 5820, 6450];
            shardFreqs.forEach((freq, i) => {
                // Non-linear spacing simulates burst -> slow-mo hang-time!
                const t0 = now + 0.012 + Math.pow(i / shardFreqs.length, 1.35) * 0.42 + Math.random() * 0.014;
                const sh = ctx.createOscillator();
                const shGain = ctx.createGain();
                sh.type = i % 3 === 0 ? 'triangle' : 'sine';
                sh.frequency.setValueAtTime(freq, t0);
                sh.frequency.exponentialRampToValueAtTime(freq * 0.72, t0 + 0.16);
                shGain.gain.setValueAtTime(0.0001, t0);
                shGain.gain.linearRampToValueAtTime(i < 3 ? 0.15 : 0.11, t0 + 0.003);
                shGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);
                sh.connect(shGain);
                shGain.connect(master);
                sh.start(t0);
                sh.stop(t0 + 0.21);
            });

            // 3. Purifying Radial EQ Sonic Shockwave Sweep (matches bullet -> stardust wave)
            const waveSrc = ctx.createBufferSource();
            waveSrc.buffer = noiseBuf;
            const waveFilter = ctx.createBiquadFilter();
            waveFilter.type = 'bandpass';
            waveFilter.frequency.setValueAtTime(260, now + 0.06);
            waveFilter.frequency.exponentialRampToValueAtTime(3400, now + 0.72);
            waveFilter.Q.setValueAtTime(2.8, now + 0.06);
            const waveGain = ctx.createGain();
            waveGain.gain.setValueAtTime(0.0001, now + 0.06);
            waveGain.gain.linearRampToValueAtTime(0.24, now + 0.26);
            waveGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
            waveSrc.connect(waveFilter);
            waveFilter.connect(waveGain);
            waveGain.connect(master);
            waveSrc.start(now + 0.06, 0, 0.86);

            // 4. Flying Musical Note Cascade (♪/♫/♬) + Theme-Matched Victory Chord Shimmer
            const chordNotes = theme === 'OVERLOAD'
                ? [261.63, 523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98] // Grand Cmaj9 + G6 heroic blaze
                : theme === 'IAI'
                    ? [659.25, 987.77, 1318.51, 1567.98, 1975.53, 2637.02]   // Crystalline high Em9 wind-chime
                    : [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];    // Radiant Cyber Cmaj9 sparkle

            chordNotes.forEach((freq, idx) => {
                const tStart = now + 0.16 + idx * 0.055;
                const cOsc = ctx.createOscillator();
                const cGain = ctx.createGain();
                cOsc.type = idx % 2 === 0 ? 'sine' : 'triangle';
                cOsc.frequency.setValueAtTime(freq, tStart);
                cGain.gain.setValueAtTime(0.0001, tStart);
                cGain.gain.linearRampToValueAtTime(theme === 'OVERLOAD' ? 0.115 : 0.105, tStart + 0.025);
                cGain.gain.exponentialRampToValueAtTime(0.0001, tStart + 1.55);
                cOsc.connect(cGain);
                cGain.connect(master);
                cOsc.start(tStart);
                cOsc.stop(tStart + 1.62);
                if (idx === chordNotes.length - 1) {
                    cOsc.onended = () => {
                        try { master.disconnect(); } catch { /* ignore */ }
                    };
                }
            });
        } catch (e) {
            console.error("Audio Error (Massive Shatter):", e);
        }
    }

    public playUISwipe() {
        if (this.instruments && this.instruments.uiSwipe) {
            try { this.instruments.uiSwipe.triggerAttackRelease("C6", "16n"); } catch { /* ignore rapid Tone schedule */ }
        }
    }

    // --- NEW UI SOUNDS ---
    public playMenuSelect() {
        if (this.instruments && this.instruments.uiHover) {
            try { this.instruments.uiHover.triggerAttackRelease("G6", "32n"); } catch { /* ignore rapid Tone schedule */ }
        }
    }

    public playMenuConfirm() {
        this.playUIClick(); // Alias to existing confirm
    }

    public playUiTick() {
        if (this.instruments && this.instruments.uiHover) {
            try { this.instruments.uiHover.triggerAttackRelease("C7", "64n"); } catch { /* ignore rapid Tone schedule */ }
        }
    }

    public playPowerUp() {
        if (this.instruments && this.instruments.revSynth) {
            try { this.instruments.revSynth.triggerAttackRelease("C5", "4n"); } catch { /* ignore rapid Tone schedule */ }
            this.playElectricSpark();
        }
    }



    public playBurstSound() {
        if (this.instruments && this.instruments.zap) {
            try { this.instruments.zap.triggerAttackRelease("C3", "8n"); } catch { /* ignore rapid Tone schedule */ }
        }
    }

    public playFlashSound() {
        if (Tone.context.state !== 'running') return;
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;

        try {
            const now = ctx.currentTime + 0.002;
            const out = this.getNativeSfxGain(ctx);
            const noiseBuffer = this.getMeteorNoiseBuffer(ctx);

            const warpGain = ctx.createGain();
            warpGain.gain.setValueAtTime(0.65, now);
            warpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
            warpGain.connect(out);

            // Clean futuristic warp zip (immune to Tone Chebyshev NaN & rapid retrigger locks)
            const osc = ctx.createOscillator();
            const filter = ctx.createBiquadFilter();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(110, now);
            osc.frequency.exponentialRampToValueAtTime(980, now + 0.22);
            filter.type = 'lowpass';
            filter.Q.setValueAtTime(3.0, now);
            filter.frequency.setValueAtTime(240, now);
            filter.frequency.exponentialRampToValueAtTime(6500, now + 0.22);
            osc.connect(filter);
            filter.connect(warpGain);

            // Air-slice transient
            const slice = ctx.createBufferSource();
            slice.buffer = noiseBuffer;
            const sliceBp = ctx.createBiquadFilter();
            sliceBp.type = 'bandpass';
            sliceBp.frequency.setValueAtTime(1800, now);
            sliceBp.frequency.exponentialRampToValueAtTime(4800, now + 0.16);
            sliceBp.Q.setValueAtTime(1.5, now);
            const sliceGain = ctx.createGain();
            sliceGain.gain.setValueAtTime(0.4, now);
            sliceGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
            slice.connect(sliceBp);
            sliceBp.connect(sliceGain);
            sliceGain.connect(warpGain);

            osc.start(now);
            osc.stop(now + 0.28);
            slice.start(now);
            slice.stop(now + 0.2);

            osc.onended = () => {
                try {
                    warpGain.disconnect();
                    filter.disconnect();
                    sliceBp.disconnect();
                    sliceGain.disconnect();
                } catch { /* ignore */ }
            };
        } catch {
            // Suppress audio errors on rapid retrigger
        }
    }

    public async generateOfflineAudio(duration: number): Promise<Tone.ToneAudioBuffer> {
        console.warn("Offline Audio Generation is a placeholder.");
        // Return 1 second silent buffer
        const buffer = Tone.context.createBuffer(2, 44100 * duration, 44100);
        return new Tone.ToneAudioBuffer(buffer);
    }

    public playElectricSpark() {
        // Safety: Don't play if context is suspended (avoids "Start time" errors on load)
        if (Tone.context.state !== 'running') return;

        if (this.instruments && this.instruments.uiSparks) {
            try {
                // Randomize slightly? 
                if (Math.random() > 0.5) {
                    this.instruments.uiSparks.triggerAttackRelease("32n");
                } else {
                    this.instruments.uiSparks.triggerAttackRelease("16n");
                }
            } catch (e) {
                console.warn("Audio Spark Error suppressed:", e);
            }
        }
    }

    public playCrtPowerOn() {
        if (Tone.context.state !== 'running') return;
        try {
            const now = Tone.now();
            const dest = this.sfxVolume || Tone.Destination;

            // 1. Classic CRT degauss thump + tube snap
            const thump = new Tone.MembraneSynth({
                pitchDecay: 0.06,
                octaves: 3,
                oscillator: { type: 'sine' },
                envelope: { attack: 0.002, decay: 0.18, sustain: 0, release: 0.1 }
            }).connect(dest);
            thump.volume.value = -6;
            thump.triggerAttackRelease('C2', '16n', now);

            // 2. Crisp static pop
            const staticNoise = new Tone.NoiseSynth({
                noise: { type: 'white' },
                envelope: { attack: 0.001, decay: 0.09, sustain: 0 }
            });
            const hp = new Tone.Filter(2600, 'highpass').connect(dest);
            staticNoise.connect(hp);
            staticNoise.volume.value = -10;
            staticNoise.triggerAttackRelease('32n', now);

            // 3. Cathode tube high-voltage charge whine sweep
            const tubeOsc = new Tone.Synth({
                oscillator: { type: 'sine' },
                envelope: { attack: 0.04, decay: 0.45, sustain: 0, release: 0.25 }
            }).connect(dest);
            tubeOsc.volume.value = -16;
            tubeOsc.triggerAttackRelease(420, 0.55, now + 0.03);
            tubeOsc.frequency.exponentialRampToValueAtTime(3200, now + 0.42);

            setTimeout(() => {
                thump.dispose();
                staticNoise.dispose();
                hp.dispose();
                tubeOsc.dispose();
            }, 1200);
        } catch (e) {
            console.warn("Audio CRT Power-On Error suppressed:", e);
        }
    }

    public playExplosion() {
        if (!this.instruments) return;

        // reuse kick + noise for explosion
        try {
            const now = Tone.now();
            // Deep thump
            // if (this.instruments.kick) this.instruments.kick.triggerAttackRelease("C1", "8n", now); // kick not defined in instruments
            // Noise crash
            // if (this.instruments.snare) this.instruments.snare.triggerAttackRelease("4n", now, 1.0); // snare not defined in instruments
            // Zap texture
            if (this.instruments.zap) this.instruments.zap.triggerAttackRelease("A0", "4n", now);
        } catch (e) { console.warn("Audio Explosion Error:", e); }
    }
    public setIntensity(val: number) { /* No-op (Intensity removed) */ }
    private syncNativeGains() {
        const ctx = Tone.context.rawContext as AudioContext | undefined;
        const now = ctx ? ctx.currentTime : 0;
        if (this.nativeBgmGain) {
            this.nativeBgmGain.gain.setTargetAtTime(this._masterVolLinear * this._bgmVolLinear, now, 0.03);
        }
        if (this.nativeSfxGain) {
            this.nativeSfxGain.gain.setTargetAtTime(this._masterVolLinear * this._sfxVolLinear, now, 0.03);
        }
        if (this._previewAudio && this._previewFadeRaf === null) {
            this._previewAudio.volume = Math.max(0, Math.min(1, this._masterVolLinear * this._bgmVolLinear * this._previewVolumeScale));
        }
    }

    /**
     * Play a background preview of the currently highlighted track in Music Select
     * at half the user's current BGM volume (volumeScale = 0.5), with smooth fade-in.
     */
    public playTrackPreview(fileUrl: string | null, volumeScale: number = 0.5) {
        if (!fileUrl) {
            this.stopTrackPreview(140);
            return;
        }

        // If the exact same track preview is already active & playing, just ensure scale matches
        if (this._previewAudio && this._previewUrl === fileUrl && !this._previewAudio.paused) {
            this._previewVolumeScale = volumeScale;
            if (this._previewFadeRaf === null) {
                this._previewAudio.volume = Math.max(0, Math.min(1, this._masterVolLinear * this._bgmVolLinear * volumeScale));
            }
            return;
        }

        // Stop any previous preview immediately before starting the new one
        this.stopTrackPreview(0);

        const token = ++this._previewToken;
        this._previewVolumeScale = volumeScale;
        this._previewUrl = fileUrl;

        try {
            const audio = new Audio(fileUrl);
            audio.loop = true;
            audio.preload = 'auto';
            audio.volume = 0;
            this._previewAudio = audio;

            const startFadeIn = () => {
                if (token !== this._previewToken || this._previewAudio !== audio) return;
                const targetVol = () => Math.max(0, Math.min(1, this._masterVolLinear * this._bgmVolLinear * this._previewVolumeScale));
                const fadeMs = 260;
                const startAt = performance.now();

                const step = (nowMs: number) => {
                    if (token !== this._previewToken || this._previewAudio !== audio) {
                        this._previewFadeRaf = null;
                        return;
                    }
                    const t = Math.max(0, Math.min(1, (nowMs - startAt) / fadeMs));
                    audio.volume = Math.max(0, Math.min(1, targetVol() * t));
                    if (t < 1) {
                        this._previewFadeRaf = requestAnimationFrame(step);
                    } else {
                        this._previewFadeRaf = null;
                    }
                };
                this._previewFadeRaf = requestAnimationFrame(step);
            };

            const playPromise = audio.play();
            if (playPromise && typeof playPromise.then === 'function') {
                playPromise.then(startFadeIn).catch(() => {
                    // Browser autoplay policy blocked before user gesture — silently ignore until next interaction
                    if (token === this._previewToken && this._previewAudio === audio) {
                        this._previewUrl = null;
                    }
                });
            } else {
                startFadeIn();
            }
        } catch {
            this._previewUrl = null;
        }
    }

    /**
     * Smoothly adjust the active track preview volume multiplier (e.g. 0.5 normal -> 0.25 when mascot sleeps).
     */
    public setTrackPreviewVolumeScale(volumeScale: number, rampMs: number = 450) {
        this._previewVolumeScale = volumeScale;
        const audio = this._previewAudio;
        if (!audio || audio.paused) return;

        if (this._previewFadeRaf !== null) {
            cancelAnimationFrame(this._previewFadeRaf);
            this._previewFadeRaf = null;
        }

        const startVol = audio.volume;
        const targetVol = () => Math.max(0, Math.min(1, this._masterVolLinear * this._bgmVolLinear * this._previewVolumeScale));

        if (rampMs <= 0) {
            audio.volume = targetVol();
            return;
        }

        const token = this._previewToken;
        const startAt = performance.now();
        const step = (nowMs: number) => {
            if (token !== this._previewToken || this._previewAudio !== audio) {
                this._previewFadeRaf = null;
                return;
            }
            const t = Math.max(0, Math.min(1, (nowMs - startAt) / rampMs));
            const goal = targetVol();
            audio.volume = Math.max(0, Math.min(1, startVol + (goal - startVol) * t));
            if (t < 1) {
                this._previewFadeRaf = requestAnimationFrame(step);
            } else {
                this._previewFadeRaf = null;
            }
        };
        this._previewFadeRaf = requestAnimationFrame(step);
    }

    /**
     * Stop the Music Select background preview cleanly (optional short fade-out).
     */
    public stopTrackPreview(fadeOutMs: number = 160) {
        this._previewToken++;
        this._previewUrl = null;

        if (this._previewFadeRaf !== null) {
            cancelAnimationFrame(this._previewFadeRaf);
            this._previewFadeRaf = null;
        }

        const audio = this._previewAudio;
        this._previewAudio = null;
        if (!audio) return;

        if (fadeOutMs <= 0 || audio.paused || audio.volume <= 0.005) {
            try {
                audio.pause();
                audio.currentTime = 0;
                audio.src = '';
            } catch { /* ignore */ }
            return;
        }

        const startVol = audio.volume;
        const startAt = performance.now();
        const step = (nowMs: number) => {
            const t = Math.max(0, Math.min(1, (nowMs - startAt) / fadeOutMs));
            try {
                audio.volume = Math.max(0, Math.min(1, startVol * (1 - t)));
            } catch { /* ignore */ }
            if (t < 1) {
                requestAnimationFrame(step);
            } else {
                try {
                    audio.pause();
                    audio.currentTime = 0;
                    audio.src = '';
                } catch { /* ignore */ }
            }
        };
        requestAnimationFrame(step);
    }

    public setMasterVolume(val: number) {
        this._masterVolLinear = val;
        if (this.masterVolume) this.masterVolume.volume.rampTo(this.linearToDb(val), 0.1);
        this.syncNativeGains();
    }
    public setBGMVolume(val: number) {
        this._bgmVolLinear = val;
        if (this.bgmVolume) this.bgmVolume.volume.rampTo(this.linearToDb(val), 0.1);
        this.syncNativeGains();
    }
    public setSFXVolume(val: number) {
        this._sfxVolLinear = val;
        if (this.sfxVolume) this.sfxVolume.volume.rampTo(this.linearToDb(val), 0.1);
        this.syncNativeGains();
    }
    private linearToDb(val: number) { return val <= 0.001 ? -Infinity : 20 * Math.log10(val); }

    // Debug
    public async testSound() {
        await Tone.start();
        if (Tone.context.state !== 'running') await Tone.context.resume();

        console.log("PLAYING TEST BEEP");
        const osc = new Tone.Oscillator(440, "sine").toDestination();
        osc.start().stop("+0.5");

        // Also try through our bus
        const osc2 = new Tone.Oscillator(880, "triangle").connect(this.masterVolume!);
        osc2.start("+0.5").stop("+1.0");
    }

    public setPendingTrack(id: string, file: string | null, bpm: number | null = null) {
        if (id !== this._currentTrackId) {
            // Prevent previous track's duration/buffer from leaking into the newly selected track
            this.lastBuffer = null;
        }
        if (bpm && bpm > 0) {
            try { Tone.Transport.bpm.value = bpm; } catch { /* ignore */ }
        }
        this._trackEndedNaturally = false;
        this._pendingTrackId = id;
        this._pendingFile = file;
        this._pendingBpm = bpm;
    }

    public async startSession() {
        // Guarantee track-select preview never overlaps with active combat audio
        this.stopTrackPreview(80);
        if (this._pendingTrackId) {
            console.log(`[MusicManager] Starting Session with Pending Track: ${this._pendingTrackId} (BPM: ${this._pendingBpm || 'Auto'})`);
            this._currentTrackId = this._pendingTrackId;
            const file = this._pendingFile;
            const bpm = this._pendingBpm;

            // Clear pending
            this._pendingTrackId = null;
            this._pendingFile = null;
            this._pendingBpm = null;

            if (this._currentTrackId === 'procedural') {
                await this.startProcedural(false);
            } else if (file) {
                await this.playFile(file, false, bpm);
            }
        } else {
            console.log("[MusicManager] No Pending Track - Restarting Existing Session");
            await this.restart();
        }
    }

    public async restart() {
        if (this.isPlayingFile && this.lastBuffer) {
            console.log("Restarting File Playback (Standby)...");
            await this.playFile(this.lastBuffer, false);
        } else {
            console.log("Restarting Procedural (Standby)...");
            await this.startProcedural(false);
        }
    }

    // File Playback
    async playFile(urlOrBuffer: string | AudioBuffer, startImmediately: boolean = true, providedBpm: number | null = null) {
        if (!this.isInitialized) await this.init();

        // Stop any existing playback (procedural or file) and latch a generation token
        this.stop();
        const myGen = ++this._loadGenerationId;
        this._isLoadingFile = true;

        // Ensure Context is Running
        await Tone.context.resume();
        if (myGen !== this._loadGenerationId) {
            return;
        }
        console.log("AudioContext State:", Tone.context.state);

        let buffer: AudioBuffer | null = null;
        try {
            if (typeof urlOrBuffer === 'string') {
                if (this.audioBufferCache.has(urlOrBuffer)) {
                    console.log(`[MusicManager] Using cached AudioBuffer for: ${urlOrBuffer}`);
                    buffer = this.audioBufferCache.get(urlOrBuffer)!;
                } else {
                    console.log(`Loading source via native Fetch: ${urlOrBuffer}`);
                    // Notify UI to show Loading Screen since it will take time
                    window.dispatchEvent(new CustomEvent('game:music-loading'));

                    const fetchUrl = urlOrBuffer.startsWith('/music/') ? `.${urlOrBuffer}` : urlOrBuffer;
                    const response = await fetch(fetchUrl);
                    if (!response.ok) throw new Error(`Fetch failed: ${response.statusText}`);

                    const arrayBuffer = await response.arrayBuffer();
                    console.log(`Decoding ${arrayBuffer.byteLength} bytes...`);
                    buffer = await Tone.context.decodeAudioData(arrayBuffer);

                    // Store in cache
                    this.audioBufferCache.set(urlOrBuffer, buffer);
                }
            } else {
                buffer = urlOrBuffer;
            }
            // Dismiss Loading Screen
            window.dispatchEvent(new CustomEvent('game:music-loaded'));
        } catch (e) {
            console.error("Buffer load failed:", e);
            if (myGen === this._loadGenerationId) {
                this._isLoadingFile = false;
                this._pendingResumeAfterLoad = false;
            }
            window.dispatchEvent(new CustomEvent('game:music-loaded')); // Dismiss on error too
            alert(`Audio Load Failed! \n${e}`);
            return;
        }

        if (myGen !== this._loadGenerationId) {
            return;
        }

        if (!buffer || buffer.duration === 0) {
            console.error("Buffer is empty or invalid duration!");
            this._isLoadingFile = false;
            this._pendingResumeAfterLoad = false;
            return;
        }

        console.log("Buffer loaded successfully. Duration:", buffer.duration);
        this.lastBuffer = buffer;

        // Play a confirmation blip - REMOVED per user request
        // const blip = new Tone.Oscillator(1200, "sine").connect(this.masterVolume!).start();
        // blip.stop("+0.1");

        // Analyze BPM (Auto-detect or Use Pre-calculated)
        let detectedBPM = 120;
        if (providedBpm) {
            console.log("Using provided BPM from manifest:", providedBpm);
            detectedBPM = providedBpm;
            this.bpmCache.set(buffer, providedBpm); // Seed the cache
        } else {
            console.log("Analyzing BPM from scratch...");
            detectedBPM = this.analyzeBPM(buffer);
            console.log("Detected BPM:", detectedBPM);
        }

        // Synced BPM
        Tone.Transport.bpm.value = detectedBPM || 120;

        // Create Pure Native Audio Graph (No Tone Wrappers)
        const ctx = Tone.context.rawContext as AudioContext; // Force cast to standard AudioContext
        console.log("Creating Native Audio Graph via rawContext...");

        if (this.activeSource) {
            const oldSrc = this.activeSource;
            this.activeSource = null;
            oldSrc.onended = null;
            try { oldSrc.stop(); oldSrc.disconnect(); } catch (e) { }
        }

        // 1. Source
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = this._loopPlayback;

        // 5. Reset Tone.Transport safely (never let Tone throw abort native playback)
        try {
            Tone.Transport.position = 0;
        } catch { /* ignore */ }

        // Note: Native Source Handling moved to after connections to avoid "start twice" error.

        // 2. Gain (Volume — synced with Master * BGM volume settings)
        const gainNode = ctx.createGain();
        gainNode.gain.value = this._masterVolLinear * this._bgmVolLinear;
        this.nativeBgmGain = gainNode;
        // We should connect to masterVolume node if possible, but masterVolume is Tone.Volume.
        // Tone.Volume input is a ToneNode.
        // We can use Tone.connect(nativeNode, Tone.Destination).
        // Let's connect native gain to Tone.Master (Destination).

        // 3. Analyser (Safe Setup)
        try {
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            gainNode.connect(analyser);
            this.nativeAnalyser = analyser;
            console.log("Native Analyser Connected. FFT: 256");
        } catch (err) {
            console.warn("Could not create native analyser:", err);
            this.nativeAnalyser = null;
        }

        // 4. Connections (Source -> Gain -> Dest)
        // Re-route to Tone.Destination to respect Global Mute/Volume?
        // Tone.getDestination() returns the master node.
        // But Tone.context.rawContext.destination is the hardware output.
        // If we bypass Tone, we bypass Master Volume.
        // Let's try connecting to Tone's input if accessible, or just raw destination.
        // User complained about "Silence", so Raw Destination is safest for now.
        source.connect(gainNode);
        gainNode.connect(ctx.destination);

        const shouldStartNow = startImmediately || this._pendingResumeAfterLoad;
        this._isLoadingFile = false;
        this._pendingResumeAfterLoad = false;

        if (shouldStartNow) {
            try {
                if (Tone.Transport.state !== 'started') {
                    Tone.Transport.start(Tone.now() + 0.01);
                }
            } catch { /* ignore Tone scheduling race — NEVER block native BGM start */ }
            this._trackEndedNaturally = false;
            source.onended = () => {
                // Only mark natural end if this source is still the active playing non-looping track
                if (this.activeSource === source && this._isPlaying && !this._loopPlayback) {
                    this._trackEndedNaturally = true;
                }
            };
            source.start(0);
            this._playbackStartCtxTime = ctx.currentTime;
            this._lastHalfBeatIndex = -1;
            // Store for cleanup ONLY if started
            this.activeSource = source;
            this._isPlaying = true;
            this.isPlayingFile = true;
            console.log("Native Source Playing!");

            // Reset Watchdogs
            this.lastEventTime = Date.now();
            this.lastFallbackTime = Date.now();

        } else {
            console.log("File loaded. Waiting for start...");
            this._isPlaying = false;
            this.isPlayingFile = true;
            // IMPORTANT: Do NOT set activeSource if we haven't started. 
            // resume() relies on !activeSource to trigger playback.
            this.activeSource = null;
        }
    }

    private analyzeBPM(buffer: AudioBuffer): number {
        if (this.bpmCache.has(buffer)) {
            console.log("Using Cached BPM:", this.bpmCache.get(buffer));
            return this.bpmCache.get(buffer)!;
        }

        try {
            const data = buffer.getChannelData(0); // Left channel
            const sampleRate = buffer.sampleRate;

            // 1. Simple Low Pass Filter (Moving Average)
            const lowPassData = [];
            let sum = 0;
            const windowSize = 50;
            for (let i = 0; i < data.length; i++) {
                sum += data[i] * data[i]; // Square
                if (i >= windowSize) sum -= data[i - windowSize] * data[i - windowSize];
                lowPassData.push(sum);
            }

            // 2. Find Peaks (Thresholding)
            const peaks = [];
            const threshold = 0.8;
            let lastPeakIndex = 0;
            const minPeakDist = sampleRate * 0.3; // Min 0.3s (200 BPM)

            for (let i = 0; i < lowPassData.length; i++) {
                if (lowPassData[i] > threshold && (i - lastPeakIndex > minPeakDist)) {
                    peaks.push(i);
                    lastPeakIndex = i;
                }
            }

            // 3. Intervals
            const intervals = [];
            for (let i = 1; i < peaks.length; i++) {
                intervals.push(peaks[i] - peaks[i - 1]);
            }

            if (intervals.length < 5) return 120;

            intervals.sort((a, b) => a - b);
            const medianInterval = intervals[Math.floor(intervals.length / 2)];
            if (!medianInterval) return 120;
            const bpm = 60 * sampleRate / medianInterval;
            const finalBpm = Phaser.Math.Clamp(Math.round(bpm), 60, 200);
            this.bpmCache.set(buffer, finalBpm);
            return finalBpm;

        } catch (e) {
            console.warn("BPM Analysis Failed", e);
            return 120;
        }
    }

    // Declare _lastAnalysisTime as a class property, initialized to 0
    // REMOVED DUPLICATE

    public updateAnalysis() {
        if (!this.isPlayingFile || !this._isPlaying) return;

        // Rate Limit Analysis (Max ~60fps ~ 16ms for tight beat sync)
        const currentTime = Date.now();
        if (currentTime - this._lastAnalysisTime < 16) return;
        this._lastAnalysisTime = currentTime;

        // Compute Beat-Quantized Grid from exact AudioContext clock
        const bpm = Math.max(60, this.getBPM() || 128);
        const halfBeatSec = 30 / bpm; // 8th-note grid
        const songSec = this.getSongTime() - this._beatOffsetSec;
        const halfBeatIndex = Math.floor(songSec / halfBeatSec);

        // Only trigger pattern spawns strictly on musical half-beat boundaries
        if (halfBeatIndex <= this._lastHalfBeatIndex) {
            return;
        }
        this._lastHalfBeatIndex = halfBeatIndex;
        const isDownBeat = (halfBeatIndex % 2 === 0);
        const beatNumber = Math.floor(halfBeatIndex / 2);

        if (isDownBeat) {
            this.emit('BEAT', 1.0);
        }

        let values: Float32Array | null = null;

        // PREFER NATIVE ANALYSER (Reliable for File Playback)
        if (this.nativeAnalyser) {
            const bufferLength = this.nativeAnalyser.frequencyBinCount;
            const floatData = new Float32Array(bufferLength);
            this.nativeAnalyser.getFloatFrequencyData(floatData);
            values = floatData;
        }
        // FALLBACK TO TONE ANALYSER
        else if (this.analyser) {
            const val = this.analyser.getValue();
            if (val instanceof Float32Array) values = val;
        }

        const normIntensity = (db: number, floorDb: number) => {
            const clamped = Math.max(0, Math.min(1, (db - floorDb) / 35));
            return 0.6 + clamped * 0.7; // 0.6 .. 1.3
        };

        if (values) {
            let emittedMusicalVoice = false;

            // 1. KICK (Low Freq: Bins 0-3) — Fires on strong full beats
            const lowEnergy = (values[0] + values[1] + values[2]) / 3;
            if (isDownBeat && lowEnergy > -58) {
                this.emit('KICK', normIntensity(lowEnergy, -58));
                emittedMusicalVoice = true;
            }

            // 2. PAD (Low-Mid Freq: Bins 8-16 ~350-700Hz) — Fires on every 2nd beat (half-bar)
            let midSum = 0;
            for (let i = 8; i < 16; i++) midSum += values[i];
            const midEnergy = midSum / 8;
            if (isDownBeat && (beatNumber % 2 === 0) && midEnergy > -62) {
                this.emit('PAD', normIntensity(midEnergy, -62));
                emittedMusicalVoice = true;
            }

            // 3. VOCAL (Mid-High Freq: Bins 16-48 ~700Hz-2kHz) — Fires on beats 2 & 4 (or every 2 beats)
            let vocalSum = 0;
            for (let i = 16; i < 48; i++) vocalSum += values[i];
            const vocalEnergy = vocalSum / 32;
            if (isDownBeat && (beatNumber % 2 === 1) && vocalEnergy > -64) {
                this.emit('VOCAL', normIntensity(vocalEnergy, -64));
                emittedMusicalVoice = true;
            }

            // 4. HAT (High Freq: Bins 50-80 ~2.1k-3.5k) — Fires on off-beats (syncopated 8ths)
            let highSum = 0;
            for (let i = 50; i < 80; i++) highSum += values[i];
            const highEnergy = highSum / 30;
            if (!isDownBeat && highEnergy > -70) {
                this.emit('HAT', normIntensity(highEnergy, -70) * 0.85);
                emittedMusicalVoice = true;
            }

            // Gentle beat pulse during quiet ambient intros so levels with 3s start never stall
            if (!emittedMusicalVoice && isDownBeat && (beatNumber % 2 === 0) && songSec >= 2.8) {
                this.emit('KICK', 0.65);
            }
        }

        // FALLBACK LOGIC (If no events triggered for 2 seconds during quiet intro/breakdown)
        const now = currentTime;
        if (this.lastEventTime === 0) this.lastEventTime = now;

        if (isDownBeat && now - this.lastEventTime > 2000) {
            if (now - this.lastFallbackTime > 900) {
                this.emit('FALLBACK', 1.0);
                this.lastFallbackTime = now;
            }
        }
    }

    // --- PLASMA / COIN / GEAR SFX (Zero-Leak Native Web Audio) ---
    public playPlasmaSound() {
        if (Tone.context.state !== 'running') return;
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;

        try {
            const now = ctx.currentTime + 0.002;
            const out = this.getNativeSfxGain(ctx);
            const noiseBuffer = this.getMeteorNoiseBuffer(ctx);

            const master = ctx.createGain();
            master.gain.setValueAtTime(0.85, now);
            master.connect(out);

            // 1. Heavy Low Sub-Boom
            const kick = ctx.createOscillator();
            const kickGain = ctx.createGain();
            kick.type = 'sine';
            kick.frequency.setValueAtTime(140, now);
            kick.frequency.exponentialRampToValueAtTime(34, now + 0.36);
            kickGain.gain.setValueAtTime(0.85, now);
            kickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
            kick.connect(kickGain);
            kickGain.connect(master);

            // 2. High-Voltage Electric Discharge Burst
            const zapSrc = ctx.createBufferSource();
            zapSrc.buffer = noiseBuffer;
            const zapFilter = ctx.createBiquadFilter();
            zapFilter.type = 'highpass';
            zapFilter.frequency.setValueAtTime(2800, now);
            const zapGain = ctx.createGain();
            zapGain.gain.setValueAtTime(0.55, now);
            zapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
            zapSrc.connect(zapFilter);
            zapFilter.connect(zapGain);
            zapGain.connect(master);

            // 3. Plasma Energy Crackling Ring
            const ring = ctx.createOscillator();
            const ringMod = ctx.createOscillator();
            const ringModDepth = ctx.createGain();
            const ringGain = ctx.createGain();
            ring.type = 'sawtooth';
            ring.frequency.setValueAtTime(320, now);
            ring.frequency.exponentialRampToValueAtTime(95, now + 0.24);
            ringMod.type = 'square';
            ringMod.frequency.setValueAtTime(640, now);
            ringModDepth.gain.setValueAtTime(420, now);
            ringModDepth.gain.exponentialRampToValueAtTime(10, now + 0.22);
            ringGain.gain.setValueAtTime(0.32, now);
            ringGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
            ringMod.connect(ringModDepth);
            ringModDepth.connect(ring.frequency);
            ring.connect(ringGain);
            ringGain.connect(master);

            kick.start(now); kick.stop(now + 0.45);
            zapSrc.start(now); zapSrc.stop(now + 0.30);
            ring.start(now); ring.stop(now + 0.28);
            ringMod.start(now); ringMod.stop(now + 0.28);

            kick.onended = () => {
                try {
                    master.disconnect();
                    kickGain.disconnect();
                    zapFilter.disconnect();
                    zapGain.disconnect();
                    ringModDepth.disconnect();
                    ringGain.disconnect();
                } catch { /* ignore */ }
            };
        } catch {
            // Suppress audio errors
        }
    }

    public playBeatFlashSuccess() {
        if (Tone.context.state !== 'running') return;
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;

        try {
            const now = ctx.currentTime + 0.002;
            const out = this.getNativeSfxGain(ctx);

            // Crisp golden crystal chime (native Web Audio — safe for unlimited rapid chains!)
            const master = ctx.createGain();
            master.gain.setValueAtTime(0.55, now);
            master.connect(out);

            const osc1 = ctx.createOscillator();
            const g1 = ctx.createGain();
            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(1318.5, now); // E6
            g1.gain.setValueAtTime(0.6, now);
            g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
            osc1.connect(g1);
            g1.connect(master);

            const osc2 = ctx.createOscillator();
            const g2 = ctx.createGain();
            osc2.type = 'triangle';
            osc2.frequency.setValueAtTime(1975.5, now); // B6 harmonic shimmer
            g2.gain.setValueAtTime(0.45, now);
            g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
            osc2.connect(g2);
            g2.connect(master);

            osc1.start(now);
            osc1.stop(now + 0.28);
            osc2.start(now);
            osc2.stop(now + 0.20);

            osc1.onended = () => {
                try {
                    master.disconnect();
                    g1.disconnect();
                    g2.disconnect();
                } catch { /* ignore */ }
            };
        } catch {
            // Suppress audio errors on rapid chains
        }
    }

    public playCoinSound() {
        if (Tone.context.state !== 'running') return;
        const wallNow = Date.now();
        if (wallNow - this._lastCoinSfx < 35) return; // Prevent audio flood when 50 Gold Orbs land at once
        this._lastCoinSfx = wallNow;

        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;

        try {
            const now = ctx.currentTime + 0.002;
            const out = this.getNativeSfxGain(ctx);

            // Classic Arcade Coin: crisp B5 -> E6 double ping (auto-disposed)
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(987.77, now);        // B5
            osc.frequency.setValueAtTime(1318.51, now + 0.05); // E6
            gain.gain.setValueAtTime(0.32, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
            osc.connect(gain);
            gain.connect(out);
            osc.start(now);
            osc.stop(now + 0.18);
            osc.onended = () => {
                try { gain.disconnect(); } catch { /* ignore */ }
            };
        } catch {
            // Suppress audio errors
        }
    }

    public playGearUp() {
        if (Tone.context.state !== 'running') return;
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;

        try {
            const now = ctx.currentTime + 0.002;
            const out = this.getNativeSfxGain(ctx);
            const noiseBuffer = this.getMeteorNoiseBuffer(ctx);

            // Pneumatic High-Pass Hiss-Click
            const hiss = ctx.createBufferSource();
            hiss.buffer = noiseBuffer;
            const hp = ctx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.setValueAtTime(4000, now);
            const hissGain = ctx.createGain();
            hissGain.gain.setValueAtTime(0.4, now);
            hissGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
            hiss.connect(hp);
            hp.connect(hissGain);
            hissGain.connect(out);

            // Mechanical Metallic Up-Clink
            const clink = ctx.createOscillator();
            const clinkGain = ctx.createGain();
            clink.type = 'triangle';
            clink.frequency.setValueAtTime(620, now);
            clink.frequency.exponentialRampToValueAtTime(1180, now + 0.055);
            clinkGain.gain.setValueAtTime(0.32, now);
            clinkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
            clink.connect(clinkGain);
            clinkGain.connect(out);

            hiss.start(now); hiss.stop(now + 0.09);
            clink.start(now); clink.stop(now + 0.09);
            clink.onended = () => {
                try { hp.disconnect(); hissGain.disconnect(); clinkGain.disconnect(); } catch { /* ignore */ }
            };
        } catch {
            // Suppress audio errors
        }
    }

    public playGearDown() {
        if (Tone.context.state !== 'running') return;
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;

        try {
            const now = ctx.currentTime + 0.002;
            const out = this.getNativeSfxGain(ctx);
            const noiseBuffer = this.getMeteorNoiseBuffer(ctx);

            // Low-Pass Mechanical Air Thunk
            const air = ctx.createBufferSource();
            air.buffer = noiseBuffer;
            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(650, now);
            const airGain = ctx.createGain();
            airGain.gain.setValueAtTime(0.42, now);
            airGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
            air.connect(lp);
            lp.connect(airGain);
            airGain.connect(out);

            // Heavy Downshift Thud
            const thud = ctx.createOscillator();
            const thudGain = ctx.createGain();
            thud.type = 'sine';
            thud.frequency.setValueAtTime(150, now);
            thud.frequency.exponentialRampToValueAtTime(52, now + 0.14);
            thudGain.gain.setValueAtTime(0.48, now);
            thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
            thud.connect(thudGain);
            thudGain.connect(out);

            air.start(now); air.stop(now + 0.18);
            thud.start(now); thud.stop(now + 0.20);
            thud.onended = () => {
                try { lp.disconnect(); airGain.disconnect(); thudGain.disconnect(); } catch { /* ignore */ }
            };
        } catch {
            // Suppress audio errors
        }
    }

    // Helper for offline (kept for compatibility)
    async bufferToWav(buffer: AudioBuffer): Promise<Blob> {
        return audioBufferToWavBlob(buffer);
    }
}

// Helpers
function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
    const numOfChan = buffer.numberOfChannels;
    const length = buffer.length * numOfChan * 2 + 44;
    const out = new ArrayBuffer(length);
    const view = new DataView(out);
    const channels = [];
    let i;
    let sample;
    let offset = 0;
    let pos = 0;

    setUint32(0x46464952);
    setUint32(length - 8);
    setUint32(0x45564157);
    setUint32(0x20746d66);
    setUint32(16);
    setUint16(1);
    setUint16(numOfChan);
    setUint32(buffer.sampleRate);
    setUint32(buffer.sampleRate * 2 * numOfChan);
    setUint16(numOfChan * 2);
    setUint16(16);
    setUint32(0x61746164);
    setUint32(length - pos - 4);

    for (i = 0; i < buffer.numberOfChannels; i++)
        channels.push(buffer.getChannelData(i));

    while (pos < buffer.length) {
        for (i = 0; i < numOfChan; i++) {
            sample = Math.max(-1, Math.min(1, channels[i][pos]));
            sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0;
            view.setInt16(44 + offset, sample, true);
            offset += 2;
        }
        pos++;
    }

    return new Blob([out], { type: 'audio/wav' });

    function setUint16(data: number) {
        view.setUint16(pos, data, true);
        pos += 2;
    }

    function setUint32(data: number) {
        view.setUint32(pos, data, true);
        pos += 4;
    }
}

export const musicManager = new MusicManager();
