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
    private _dyingSource: AudioBufferSourceNode | null = null;
    private _deathFadeTimeout: number | null = null;
    private _grazeBurstTimestamps: number[] = [];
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
    private _lastMeteorLaunchMs = 0;
    private _meteorImpactNoteIdx = 0;
    private _lastCoinSfx = 0;
    private _nextMeteorLaunchTime = 0;
    private _meteorChainIndex = 0;
    private _meteorNoiseBuffer: AudioBuffer | null = null;
    private _overloadDriveCurve: Float32Array<ArrayBuffer> | null = null;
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

        if (this._deathFadeTimeout !== null) {
            window.clearTimeout(this._deathFadeTimeout);
            this._deathFadeTimeout = null;
        }
        if (this._dyingSource) {
            const dying = this._dyingSource;
            this._dyingSource = null;
            try { dying.stop(); dying.disconnect(); } catch (e) { }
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

    /**
     * Smoothly dips BGM volume & slight vinyl pitch-down on player death before entering Settlement,
     * avoiding an abrupt hard-cut while immediately silencing combat SFX.
     */
    public fadeOutOnDeath(fadeSec: number = 0.36) {
        const wasLoading = this._isLoadingFile;
        this._loadGenerationId++;
        this._isPlaying = false;
        this._isLoadingFile = false;
        this._pendingResumeAfterLoad = false;
        this._trackEndedNaturally = false;
        if (wasLoading) {
            window.dispatchEvent(new CustomEvent('game:music-loaded'));
        }

        // Immediately silence looping/staggered combat SFX
        this.stopCombatSfx();

        try {
            Tone.Transport.stop();
            Tone.Transport.cancel();
        } catch { /* ignore */ }
        if (this.player) {
            try { this.player.stop(); } catch { /* ignore */ }
        }

        // Clean any previous dying source first
        if (this._deathFadeTimeout !== null) {
            window.clearTimeout(this._deathFadeTimeout);
            this._deathFadeTimeout = null;
        }
        if (this._dyingSource) {
            const prevDying = this._dyingSource;
            this._dyingSource = null;
            try { prevDying.stop(); prevDying.disconnect(); } catch { /* ignore */ }
        }

        const ctx = Tone.context.rawContext as AudioContext | undefined;
        const now = ctx ? ctx.currentTime : 0;

        if (this.activeSource && ctx) {
            const oldSrc = this.activeSource;
            this.activeSource = null;
            oldSrc.onended = null;
            this._dyingSource = oldSrc;

            try {
                // Gentle vinyl slowdown dip (1.0 -> 0.76) + smooth exponential fade-out
                oldSrc.playbackRate.cancelScheduledValues(now);
                oldSrc.playbackRate.setValueAtTime(oldSrc.playbackRate.value || 1.0, now);
                oldSrc.playbackRate.exponentialRampToValueAtTime(0.76, now + fadeSec);
            } catch { /* ignore */ }

            if (this.nativeBgmGain) {
                try {
                    const currentGain = Math.max(0.001, this.nativeBgmGain.gain.value || this._masterVolLinear * this._bgmVolLinear);
                    this.nativeBgmGain.gain.cancelScheduledValues(now);
                    this.nativeBgmGain.gain.setValueAtTime(currentGain, now);
                    this.nativeBgmGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
                } catch { /* ignore */ }
            }

            this._deathFadeTimeout = window.setTimeout(() => {
                this._deathFadeTimeout = null;
                if (this._dyingSource === oldSrc) {
                    this._dyingSource = null;
                }
                try { oldSrc.stop(); oldSrc.disconnect(); } catch { /* ignore */ }
            }, Math.round(fadeSec * 1000) + 45);
        } else if (this.activeSource) {
            const oldSrc = this.activeSource;
            this.activeSource = null;
            oldSrc.onended = null;
            try { oldSrc.stop(); oldSrc.disconnect(); } catch { /* ignore */ }
        }

        // Tactile low-impact power-down thump so death closure feels crisp
        if (ctx && Tone.context.state === 'running') {
            try {
                const out = this.getNativeSfxGain(ctx);
                const thump = ctx.createOscillator();
                const tGain = ctx.createGain();
                thump.type = 'sine';
                thump.frequency.setValueAtTime(140, now);
                thump.frequency.exponentialRampToValueAtTime(36, now + 0.24);
                tGain.gain.setValueAtTime(0.0001, now);
                tGain.gain.linearRampToValueAtTime(0.46, now + 0.006);
                tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
                thump.connect(tGain);
                tGain.connect(out);
                thump.start(now);
                thump.stop(now + 0.30);
            } catch { /* ignore */ }
        }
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
        this._meteorImpactNoteIdx = 0;
        this._lastMeteorLaunchMs = 0;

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

            // Dynamic density ducking: smoothly attenuate volume during dense bullet-stream rapid grazing
            this._grazeBurstTimestamps.push(nowMs);
            while (this._grazeBurstTimestamps.length > 0 && nowMs - this._grazeBurstTimestamps[0] > 220) {
                this._grazeBurstTimestamps.shift();
            }
            const rapidCount = this._grazeBurstTimestamps.length;
            const densityDuck = Math.max(0.44, 1 - Math.max(0, rapidCount - 1) * 0.13);

            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime;

            // Bright neon pentatonic climb (E6 -> B7) as consecutive grazes chain
            const pentatonicHz = [
                1318.51, 1479.98, 1661.22, 1975.53, 2217.46, 2637.02,
                2959.96, 3322.44, 3951.07, 4434.92, 5274.04, 5919.91
            ];
            const baseFreq = pentatonicHz[this._grazeComboStep] * (0.992 + Math.random() * 0.016);

            // 1. Crisp shortened 31ms electrostatic spark burst (zero mud during high-speed chains)
            const noiseBuf = this.getMeteorNoiseBuffer(ctx);
            const noise = ctx.createBufferSource();
            noise.buffer = noiseBuf;
            const hp = ctx.createBiquadFilter();
            hp.type = 'bandpass';
            hp.frequency.setValueAtTime(4500 + this._grazeComboStep * 200, now);
            hp.Q.setValueAtTime(1.15, now);
            const nGain = ctx.createGain();
            nGain.gain.setValueAtTime(0.0001, now);
            nGain.gain.linearRampToValueAtTime(0.86 * densityDuck, now + 0.002);
            nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
            noise.connect(hp);
            hp.connect(nGain);
            nGain.connect(out);
            noise.start(now, Math.random() * 0.4, 0.04);

            // 2. Clean rising crystalline spark ping (shortened to 48ms for razor-crisp tactile snap)
            const osc = ctx.createOscillator();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(baseFreq, now);
            osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.12, now + 0.036);
            const oGain = ctx.createGain();
            oGain.gain.setValueAtTime(0.0001, now);
            oGain.gain.linearRampToValueAtTime(0.78 * densityDuck, now + 0.002);
            oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
            osc.connect(oGain);
            oGain.connect(out);
            osc.start(now);
            osc.stop(now + 0.054);

            // 2b. Crisp 16ms fifth-harmonic attack tick for unmistakable tactile graze snap
            const snap = ctx.createOscillator();
            snap.type = 'sine';
            snap.frequency.setValueAtTime(Math.min(8500, baseFreq * 1.5), now);
            const sGain = ctx.createGain();
            sGain.gain.setValueAtTime(0.0001, now);
            sGain.gain.linearRampToValueAtTime(0.42 * densityDuck, now + 0.0015);
            sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.017);
            snap.connect(sGain);
            sGain.connect(out);
            snap.start(now);
            snap.stop(now + 0.022);

            // 3. High-heat upper harmonic sparkle when intensity >= 500
            if (this.currentIntensity >= 500) {
                const harm = ctx.createOscillator();
                harm.type = 'sine';
                harm.frequency.setValueAtTime(Math.min(9200, baseFreq * 2), now);
                const hGain = ctx.createGain();
                hGain.gain.setValueAtTime(0.0001, now);
                hGain.gain.linearRampToValueAtTime(0.32 * densityDuck, now + 0.002);
                hGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.052);
                harm.connect(hGain);
                hGain.connect(out);
                harm.start(now);
                harm.stop(now + 0.058);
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

    private getOverloadDriveCurve(): Float32Array<ArrayBuffer> {
        if (this._overloadDriveCurve) return this._overloadDriveCurve;
        const samples = 1024;
        const curve = new Float32Array(new ArrayBuffer(samples * 4));
        const drive = 3.2;
        const norm = Math.tanh(drive);
        for (let i = 0; i < samples; i++) {
            const x = (i * 2) / (samples - 1) - 1;
            curve[i] = Math.tanh(x * drive) / norm;
        }
        this._overloadDriveCurve = curve;
        return curve;
    }

    /**
     * Counter Meteor Launch SFX — Low-Fatigue Silky Glass Pluck (Proposal A v2):
     * Tuned for late-game nonstop Flash Combo chaining: strict 105ms cooldown, max 3 voices,
     * automatic density volume ducking, and warm 1650Hz low-passed pentatonic sine plucks
     * that stay pleasant underneath the BGM without ear fatigue.
     */
    public playMeteorLaunchSound(count: number = 1) {
        if (Tone.context.state !== 'running') return;
        const wallNow = Date.now();
        // Strict cooldown (~9.5 ticks/sec max) so continuous late-game Flash chains never spam audio
        if (wallNow - this._lastMeteorLaunchMs < 105) return;
        this._lastMeteorLaunchMs = wallNow;

        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;

        try {
            const out = this.getNativeSfxGain(ctx);
            const shots = count <= 2 ? 1 : 2;
            const interval = 0.048;
            const voiceDuration = 0.068;
            const baseNow = ctx.currentTime;

            if (baseNow > this._nextMeteorLaunchTime + 0.36) {
                this._meteorChainIndex = 0;
            }
            if (this._nextMeteorLaunchTime > baseNow + 0.11) {
                this._nextMeteorLaunchTime = baseNow + 0.004;
            }

            // Hard-cap active launch voices to 3 + density ducking for zero late-game fatigue
            this._activeNativeCombatVoices = this._activeNativeCombatVoices.filter(v => v.endTime > baseNow);
            const activeLaunches = this._activeNativeCombatVoices.filter(v => v.kind === 'launch');
            while (activeLaunches.length >= 3) {
                const oldest = activeLaunches.shift();
                if (!oldest) break;
                try {
                    oldest.gain.gain.cancelScheduledValues(baseNow);
                    oldest.gain.gain.setValueAtTime(Math.max(0.0001, oldest.gain.gain.value), baseNow);
                    oldest.gain.gain.linearRampToValueAtTime(0.0001, baseNow + 0.015);
                    for (const node of oldest.nodes) {
                        try { node.stop(baseNow + 0.02); } catch { /* already stopped */ }
                    }
                } catch { /* ignore */ }
                this._activeNativeCombatVoices = this._activeNativeCombatVoices.filter(v => v !== oldest);
            }

            const duck = Math.max(0.45, 1 - activeLaunches.length * 0.18);
            // Warm mid-high pentatonic scale (C5, D5, E5, G5, A5, C6) — zero shrill frequencies
            const starScale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

            for (let i = 0; i < shots; i++) {
                const startTime = Math.max(baseNow + 0.003, this._nextMeteorLaunchTime);
                this._nextMeteorLaunchTime = startTime + interval;

                const noteFreq = starScale[this._meteorChainIndex % starScale.length];
                this._meteorChainIndex = (this._meteorChainIndex + 1) % starScale.length;

                const voiceGain = ctx.createGain();
                voiceGain.gain.setValueAtTime(0.0001, startTime);
                voiceGain.gain.linearRampToValueAtTime(0.135 * duck, startTime + 0.005);
                voiceGain.gain.exponentialRampToValueAtTime(0.0001, startTime + voiceDuration);
                voiceGain.connect(out);

                const lp = ctx.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.setValueAtTime(1650, startTime);
                lp.connect(voiceGain);

                const dartOsc = ctx.createOscillator();
                dartOsc.type = 'sine';
                dartOsc.frequency.setValueAtTime(noteFreq, startTime);
                dartOsc.frequency.exponentialRampToValueAtTime(noteFreq * 1.12, startTime + 0.045);
                dartOsc.connect(lp);

                const stopTime = startTime + voiceDuration + 0.015;
                dartOsc.start(startTime);
                dartOsc.stop(stopTime);

                dartOsc.onended = () => {
                    try {
                        voiceGain.disconnect();
                        lp.disconnect();
                    } catch { /* already disconnected */ }
                };

                const voiceStopNodes: AudioScheduledSourceNode[] = [dartOsc];
                this._lastMeteorVoice = {
                    voiceGain,
                    startTime,
                    endTime: stopTime,
                    stopNodes: voiceStopNodes
                };
                this._activeNativeCombatVoices.push({ kind: 'launch', gain: voiceGain, nodes: voiceStopNodes, endTime: stopTime });
            }
        } catch {
            // Ignore audio scheduling errors during dense salvos
        }
    }

    /**
     * Counter Meteor Impact SFX — Soft Tactile Crystal-Wood Tap (Proposal A v2):
     * Strict 95ms cooldown, max 3 voices, auto-ducked warm tactile tap + whisper-soft pentatonic glint
     * so rapid late-game barrages feel rhythmic and satisfying without overpowering the BGM.
     */
    public playMeteorImpactSound() {
        if (Tone.context.state !== 'running') return;
        const wallNow = Date.now();
        if (wallNow - this._lastMeteorImpactSfx < 95) return;
        const elapsedSinceLast = wallNow - this._lastMeteorImpactSfx;
        this._lastMeteorImpactSfx = wallNow;

        if (elapsedSinceLast > 460) {
            this._meteorImpactNoteIdx = 0;
        }

        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;

        try {
            const now = ctx.currentTime + 0.002;
            const out = this.getNativeSfxGain(ctx);

            // Hard-cap active impact voices to 3 + auto-duck gain during continuous barrages
            this._activeNativeCombatVoices = this._activeNativeCombatVoices.filter(v => v.endTime > now);
            const activeImpacts = this._activeNativeCombatVoices.filter(v => v.kind === 'impact');
            while (activeImpacts.length >= 3) {
                const oldest = activeImpacts.shift();
                if (!oldest) break;
                try {
                    oldest.gain.gain.cancelScheduledValues(now);
                    oldest.gain.gain.setValueAtTime(Math.max(0.0001, oldest.gain.gain.value), now);
                    oldest.gain.gain.linearRampToValueAtTime(0.0001, now + 0.015);
                    for (const node of oldest.nodes) {
                        try { node.stop(now + 0.02); } catch { /* already stopped */ }
                    }
                } catch { /* ignore */ }
                this._activeNativeCombatVoices = this._activeNativeCombatVoices.filter(v => v !== oldest);
            }

            const duck = Math.max(0.42, 1 - activeImpacts.length * 0.18);
            const chimeScale = [659.25, 783.99, 880.0, 987.77, 1174.66];
            const baseFreq = chimeScale[this._meteorImpactNoteIdx % chimeScale.length];
            this._meteorImpactNoteIdx = (this._meteorImpactNoteIdx + 1) % chimeScale.length;

            const impactGain = ctx.createGain();
            impactGain.gain.setValueAtTime(0.145 * duck, now);
            impactGain.connect(out);

            // Layer 1: Soft Warm Tactile Woodblock/Crystal Tap (420Hz -> 190Hz, 45ms decay)
            const tapOsc = ctx.createOscillator();
            const tapLp = ctx.createBiquadFilter();
            const tapGain = ctx.createGain();
            tapOsc.type = 'triangle';
            tapOsc.frequency.setValueAtTime(420, now);
            tapOsc.frequency.exponentialRampToValueAtTime(190, now + 0.034);
            tapLp.type = 'lowpass';
            tapLp.frequency.setValueAtTime(1400, now);
            tapGain.gain.setValueAtTime(0.0001, now);
            tapGain.gain.linearRampToValueAtTime(0.76, now + 0.003);
            tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
            tapOsc.connect(tapLp);
            tapLp.connect(tapGain);
            tapGain.connect(impactGain);

            // Layer 2: Whisper-Soft Pentatonic Glass Sheen (gentle feedback, zero high-frequency piercing)
            const chimeOsc = ctx.createOscillator();
            const chimeGain = ctx.createGain();
            chimeOsc.type = 'sine';
            chimeOsc.frequency.setValueAtTime(baseFreq, now);
            chimeGain.gain.setValueAtTime(0.0001, now);
            chimeGain.gain.linearRampToValueAtTime(0.22, now + 0.004);
            chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
            chimeOsc.connect(chimeGain);
            chimeGain.connect(impactGain);

            const stopTime = now + 0.09;
            tapOsc.start(now);
            tapOsc.stop(now + 0.055);
            chimeOsc.start(now);
            chimeOsc.stop(stopTime);

            this._activeNativeCombatVoices.push({
                kind: 'impact',
                gain: impactGain,
                nodes: [tapOsc, chimeOsc],
                endTime: stopTime
            });

            chimeOsc.onended = () => {
                try {
                    impactGain.disconnect();
                    tapLp.disconnect();
                    tapGain.disconnect();
                    chimeGain.disconnect();
                } catch { /* already disconnected */ }
            };
        } catch {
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

    /** Celebratory first-ever Graze highlight SFX: crystalline golden fanfare arpeggio + sub shimmer */
    public playFirstGrazeHighlightSound() {
        if (Tone.context.state !== 'running') return;
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;
        try {
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime + 0.002;
            const notes = [
                { freq: 880.0, offset: 0, amp: 0.20, dur: 0.22 },
                { freq: 1174.66, offset: 0.035, amp: 0.22, dur: 0.24 },
                { freq: 1318.51, offset: 0.070, amp: 0.24, dur: 0.28 },
                { freq: 1760.0, offset: 0.105, amp: 0.28, dur: 0.42 },
            ];
            notes.forEach((n) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(n.freq, now + n.offset);
                gain.gain.setValueAtTime(0.0001, now + n.offset);
                gain.gain.linearRampToValueAtTime(n.amp, now + n.offset + 0.006);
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

            // 4. Optical Targeting Laser-Sight Snap at 0.54s + Staggered Bullet-Absorption Energy Ticks (0.56s -> 1.08s)
            const sightT = now + 0.54;
            const sightOsc = ctx.createOscillator();
            const sightOsc2 = ctx.createOscillator();
            const sightGain = ctx.createGain();
            sightOsc.type = 'sine';
            sightOsc2.type = 'triangle';
            sightOsc.frequency.setValueAtTime(1975.53, sightT);
            sightOsc.frequency.exponentialRampToValueAtTime(3951.07, sightT + 0.085);
            sightOsc2.frequency.setValueAtTime(2959.96, sightT);
            sightOsc2.frequency.exponentialRampToValueAtTime(4434.92, sightT + 0.085);
            sightGain.gain.setValueAtTime(0.0001, sightT);
            sightGain.gain.linearRampToValueAtTime(0.16, sightT + 0.004);
            sightGain.gain.exponentialRampToValueAtTime(0.0001, sightT + 0.14);
            sightOsc.connect(sightGain);
            sightOsc2.connect(sightGain);
            sightGain.connect(master);
            sightOsc.start(sightT); sightOsc.stop(sightT + 0.16);
            sightOsc2.start(sightT); sightOsc2.stop(sightT + 0.16);

            const tickOffsets = [0.58, 0.68, 0.77, 0.86, 0.94, 1.01, 1.07];
            tickOffsets.forEach((off, i) => {
                const t0 = now + off;
                const pOsc = ctx.createOscillator();
                const pGain = ctx.createGain();
                pOsc.type = 'sine';
                const f = 780 + i * 250;
                pOsc.frequency.setValueAtTime(f, t0);
                pOsc.frequency.exponentialRampToValueAtTime(f * 1.48, t0 + 0.052);
                pGain.gain.setValueAtTime(0.0001, t0);
                pGain.gain.linearRampToValueAtTime(0.105 + i * 0.012, t0 + 0.004);
                pGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.062);
                pOsc.connect(pGain);
                pGain.connect(master);
                pOsc.start(t0);
                pOsc.stop(t0 + 0.072);
            });

            // 5. Crisp Precision Orbital Lock-On Dual Ping at 1.12s (right before vacuum snap -> Orbital Buster!)
            const pingT = now + 1.12;
            const ping = ctx.createOscillator();
            const pingHi = ctx.createOscillator();
            const pingGain = ctx.createGain();
            ping.type = 'sine';
            pingHi.type = 'sine';
            ping.frequency.setValueAtTime(2637.02, pingT);
            ping.frequency.exponentialRampToValueAtTime(3520, pingT + 0.048);
            pingHi.frequency.setValueAtTime(3951.07, pingT);
            pingHi.frequency.exponentialRampToValueAtTime(5274.04, pingT + 0.048);
            pingGain.gain.setValueAtTime(0.0001, pingT);
            pingGain.gain.linearRampToValueAtTime(0.24, pingT + 0.003);
            pingGain.gain.exponentialRampToValueAtTime(0.0001, pingT + 0.095);
            ping.connect(pingGain);
            pingHi.connect(pingGain);
            pingGain.connect(master);
            ping.start(pingT); ping.stop(pingT + 0.11);
            pingHi.start(pingT); pingHi.stop(pingT + 0.11);

            ping.onended = () => {
                try { master.disconnect(); } catch { /* ignore */ }
            };
        } catch (e) {
            console.error("Audio Error (Overload Charge):", e);
        }
    }

    /**
     * Enhanced Red-Gold Overload Buster Main Cannon SFX (3.0s Relentless High-Pressure Beam):
     * 1. Cataclysmic Sub-Cannon Ignition Detonation + Brass Power-Chord Blast
     * 2. Locked Tectonic Sub-Bass (55Hz -> 59Hz) held at FULL power until cutoff
     * 3. Saturated Power-Chord Hyper-Saw Core (Root + Detuned + Power Fifth + Octave through WaveShaper)
     *    whose filter & pressure SURGE upward instead of weakening!
     * 4. Escalating High-Impact Railgun Accelerator Pulses
     * 5. Crisp High-Voltage Magnetic Cutoff Snap at end (zero weak limp fade-out!)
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
            const holdEnd = now + dur - 0.13; // Full power right up to the final crisp cutoff snap!
            const cutEnd = now + dur + 0.04;

            const master = ctx.createGain();
            master.gain.setValueAtTime(0.95, now);
            master.connect(out);
            const stopNodes: AudioScheduledSourceNode[] = [];

            // 1. Cataclysmic Ignition Detonation (0 -> 0.50s: chest-thumping drop + sharp kinetic punch + shock noise)
            const boom = ctx.createOscillator();
            const boomGain = ctx.createGain();
            boom.type = 'sine';
            boom.frequency.setValueAtTime(195, now);
            boom.frequency.exponentialRampToValueAtTime(46, now + 0.24);
            boom.frequency.linearRampToValueAtTime(42, now + 0.52);
            boomGain.gain.setValueAtTime(0.0001, now);
            boomGain.gain.linearRampToValueAtTime(0.84, now + 0.006);
            boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
            boom.connect(boomGain);
            boomGain.connect(master);
            boom.start(now); boom.stop(now + 0.60);
            stopNodes.push(boom);

            // Sharp high-impact cannon crack transient
            const punch = ctx.createOscillator();
            const punchGain = ctx.createGain();
            punch.type = 'triangle';
            punch.frequency.setValueAtTime(640, now);
            punch.frequency.exponentialRampToValueAtTime(92, now + 0.065);
            punchGain.gain.setValueAtTime(0.0001, now);
            punchGain.gain.linearRampToValueAtTime(0.50, now + 0.003);
            punchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
            punch.connect(punchGain);
            punchGain.connect(master);
            punch.start(now); punch.stop(now + 0.10);
            stopNodes.push(punch);

            // Wide ignition shockwave blast noise
            const burstSrc = ctx.createBufferSource();
            burstSrc.buffer = noiseBuf;
            const burstFilter = ctx.createBiquadFilter();
            burstFilter.type = 'bandpass';
            burstFilter.frequency.setValueAtTime(4200, now);
            burstFilter.frequency.exponentialRampToValueAtTime(1150, now + 0.36);
            burstFilter.Q.setValueAtTime(0.65, now);
            const burstGain = ctx.createGain();
            burstGain.gain.setValueAtTime(0.0001, now);
            burstGain.gain.linearRampToValueAtTime(0.56, now + 0.004);
            burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.40);
            burstSrc.connect(burstFilter);
            burstFilter.connect(burstGain);
            burstGain.connect(master);
            burstSrc.start(now); burstSrc.stop(now + 0.44);
            stopNodes.push(burstSrc);

            // 2. Locked Tectonic Sub-Bass Foundation (Clean pure sine, NEVER weakens — slightly surges!)
            const subOsc = ctx.createOscillator();
            const subGain = ctx.createGain();
            subOsc.type = 'sine';
            subOsc.frequency.setValueAtTime(55, now);
            subOsc.frequency.linearRampToValueAtTime(58.5, holdEnd);
            subOsc.frequency.exponentialRampToValueAtTime(36, cutEnd);
            subGain.gain.setValueAtTime(0.0001, now);
            subGain.gain.linearRampToValueAtTime(0.46, now + 0.03);
            subGain.gain.linearRampToValueAtTime(0.54, holdEnd); // Builds pressure!
            subGain.gain.exponentialRampToValueAtTime(0.0001, cutEnd);
            subOsc.connect(subGain);
            subGain.connect(master);
            subOsc.start(now); subOsc.stop(cutEnd + 0.04);
            stopNodes.push(subOsc);

            // 3. Saturated Power-Chord Hyper-Saw Plasma Core (Root + Detuned + Power Fifth + Octave)
            const driveShaper = ctx.createWaveShaper();
            driveShaper.curve = this.getOverloadDriveCurve();
            driveShaper.oversample = '2x';

            const beamPreGain = ctx.createGain();
            beamPreGain.gain.setValueAtTime(0.85, now);

            const beamFilter = ctx.createBiquadFilter();
            beamFilter.type = 'lowpass';
            beamFilter.Q.setValueAtTime(2.1, now);
            // Filter STAYS WIDE OPEN and SURGES UPWARD toward climax instead of closing down!
            beamFilter.frequency.setValueAtTime(2500, now);
            beamFilter.frequency.linearRampToValueAtTime(2900, now + dur * 0.55);
            beamFilter.frequency.linearRampToValueAtTime(3800, holdEnd);
            beamFilter.frequency.exponentialRampToValueAtTime(420, cutEnd);

            // Energetic high-current plasma turbine flutter LFO on filter
            const turbLfo = ctx.createOscillator();
            const turbLfoGain = ctx.createGain();
            turbLfo.type = 'sine';
            turbLfo.frequency.setValueAtTime(14, now);
            turbLfo.frequency.linearRampToValueAtTime(24, holdEnd);
            turbLfoGain.gain.setValueAtTime(260, now);
            turbLfoGain.gain.linearRampToValueAtTime(420, holdEnd);
            turbLfo.connect(turbLfoGain);
            turbLfoGain.connect(beamFilter.frequency);

            const beamOutGain = ctx.createGain();
            beamOutGain.gain.setValueAtTime(0.0001, now);
            beamOutGain.gain.linearRampToValueAtTime(0.44, now + 0.022);
            beamOutGain.gain.setValueAtTime(0.45, now + dur * 0.55);
            beamOutGain.gain.linearRampToValueAtTime(0.54, holdEnd); // Surges louder to peak before cutoff!
            beamOutGain.gain.exponentialRampToValueAtTime(0.0001, cutEnd);

            // Power-chord oscillator stack (A1 + detuned A1 + E2 fifth + A2 octave) rising gently in tension
            const chordSpecs: Array<{ type: OscillatorType; f0: number; fPeak: number; fEnd: number; g: number }> = [
                { type: 'sawtooth', f0: 55.0,  fPeak: 58.5,  fEnd: 40.0,  g: 0.42 },
                { type: 'sawtooth', f0: 55.7,  fPeak: 59.4,  fEnd: 40.5,  g: 0.40 },
                { type: 'sawtooth', f0: 82.4,  fPeak: 87.8,  fEnd: 60.0,  g: 0.34 }, // Power Fifth = colossal authority
                { type: 'sawtooth', f0: 110.0, fPeak: 117.2, fEnd: 80.0,  g: 0.28 }, // Upper octave bite
            ];

            let mainTrackerOsc: OscillatorNode | null = null;
            for (const spec of chordSpecs) {
                const osc = ctx.createOscillator();
                const og = ctx.createGain();
                osc.type = spec.type;
                osc.frequency.setValueAtTime(spec.f0, now);
                osc.frequency.linearRampToValueAtTime(spec.fPeak, holdEnd);
                osc.frequency.exponentialRampToValueAtTime(spec.fEnd, cutEnd);
                og.gain.setValueAtTime(spec.g, now);
                osc.connect(og);
                og.connect(beamPreGain);
                osc.start(now);
                osc.stop(cutEnd + 0.04);
                stopNodes.push(osc);
                if (!mainTrackerOsc) mainTrackerOsc = osc;
            }

            beamPreGain.connect(driveShaper);
            driveShaper.connect(beamFilter);
            beamFilter.connect(beamOutGain);
            beamOutGain.connect(master);

            turbLfo.start(now);
            turbLfo.stop(cutEnd + 0.04);
            stopNodes.push(turbLfo);

            // 4. High-Pressure Molten Plasma Roar Bed (Rises in intensity instead of fading!)
            const hissSrc = ctx.createBufferSource();
            hissSrc.buffer = noiseBuf;
            hissSrc.loop = true;
            const hissFilter = ctx.createBiquadFilter();
            hissFilter.type = 'bandpass';
            hissFilter.frequency.setValueAtTime(1400, now);
            hissFilter.frequency.linearRampToValueAtTime(2600, holdEnd);
            hissFilter.Q.setValueAtTime(0.85, now);
            const hissGain = ctx.createGain();
            hissGain.gain.setValueAtTime(0.0001, now);
            hissGain.gain.linearRampToValueAtTime(0.24, now + 0.035);
            hissGain.gain.linearRampToValueAtTime(0.32, holdEnd);
            hissGain.gain.exponentialRampToValueAtTime(0.0001, cutEnd);
            hissSrc.connect(hissFilter);
            hissFilter.connect(hissGain);
            hissGain.connect(master);
            hissSrc.start(now);
            hissSrc.stop(cutEnd + 0.04);
            stopNodes.push(hissSrc);

            // 5. 1.5x Faster High-Velocity Streaming Light & Railgun Pulses (synced to Proposal A v6 1.5x stream speed!)
            for (let i = 0; i < 9; i++) {
                const tRing = now + 0.18 + i * 0.285;
                if (tRing >= holdEnd - 0.12) break;
                const intensity = 1 + i * 0.065;

                // Sleek forward plasma stream whip
                const rOsc = ctx.createOscillator();
                const rFilter = ctx.createBiquadFilter();
                const rGain = ctx.createGain();
                rOsc.type = 'sawtooth';
                rOsc.frequency.setValueAtTime(210 * intensity, tRing);
                rOsc.frequency.exponentialRampToValueAtTime(920 * intensity, tRing + 0.125);
                rFilter.type = 'bandpass';
                rFilter.frequency.setValueAtTime(1150 * intensity, tRing);
                rFilter.frequency.exponentialRampToValueAtTime(3400, tRing + 0.125);
                rFilter.Q.setValueAtTime(2.0, tRing);
                rGain.gain.setValueAtTime(0.0001, tRing);
                rGain.gain.linearRampToValueAtTime(0.15 + i * 0.011, tRing + 0.018);
                rGain.gain.exponentialRampToValueAtTime(0.0001, tRing + 0.165);
                rOsc.connect(rFilter);
                rFilter.connect(rGain);
                rGain.connect(master);
                rOsc.start(tRing);
                rOsc.stop(tRing + 0.185);
                stopNodes.push(rOsc);

                // Tight kinetic recoil sub-thump on every stream surge
                const pSub = ctx.createOscillator();
                const pSubGain = ctx.createGain();
                pSub.type = 'sine';
                pSub.frequency.setValueAtTime(142, tRing);
                pSub.frequency.exponentialRampToValueAtTime(54, tRing + 0.075);
                pSubGain.gain.setValueAtTime(0.0001, tRing);
                pSubGain.gain.linearRampToValueAtTime(0.24, tRing + 0.005);
                pSubGain.gain.exponentialRampToValueAtTime(0.0001, tRing + 0.095);
                pSub.connect(pSubGain);
                pSubGain.connect(master);
                pSub.start(tRing);
                pSub.stop(tRing + 0.11);
                stopNodes.push(pSub);
            }

            // 6. Crisp High-Voltage Magnetic Cutoff Snap (replaces weak fade-out with decisive power clamp!)
            const snapOsc = ctx.createOscillator();
            const snapGain = ctx.createGain();
            snapOsc.type = 'sawtooth';
            snapOsc.frequency.setValueAtTime(920, holdEnd);
            snapOsc.frequency.exponentialRampToValueAtTime(88, cutEnd);
            const snapFilter = ctx.createBiquadFilter();
            snapFilter.type = 'lowpass';
            snapFilter.frequency.setValueAtTime(3200, holdEnd);
            snapFilter.frequency.exponentialRampToValueAtTime(280, cutEnd);
            snapGain.gain.setValueAtTime(0.0001, holdEnd);
            snapGain.gain.linearRampToValueAtTime(0.32, holdEnd + 0.012);
            snapGain.gain.exponentialRampToValueAtTime(0.0001, cutEnd + 0.02);
            snapOsc.connect(snapFilter);
            snapFilter.connect(snapGain);
            snapGain.connect(master);
            snapOsc.start(holdEnd);
            snapOsc.stop(cutEnd + 0.04);
            stopNodes.push(snapOsc);

            // Final pressure recoil thump on beam shutoff
            const recoilOsc = ctx.createOscillator();
            const recoilGain = ctx.createGain();
            recoilOsc.type = 'sine';
            recoilOsc.frequency.setValueAtTime(115, holdEnd + 0.02);
            recoilOsc.frequency.exponentialRampToValueAtTime(38, cutEnd + 0.09);
            recoilGain.gain.setValueAtTime(0.0001, holdEnd + 0.02);
            recoilGain.gain.linearRampToValueAtTime(0.36, holdEnd + 0.032);
            recoilGain.gain.exponentialRampToValueAtTime(0.0001, cutEnd + 0.11);
            recoilOsc.connect(recoilGain);
            recoilGain.connect(master);
            recoilOsc.start(holdEnd + 0.02);
            recoilOsc.stop(cutEnd + 0.13);
            stopNodes.push(recoilOsc);

            this._activeOverloadBeam = { master, stopNodes };
            recoilOsc.onended = () => {
                if (this._activeOverloadBeam?.master === master) {
                    this._activeOverloadBeam = null;
                }
                try {
                    master.disconnect();
                    driveShaper.disconnect();
                    beamPreGain.disconnect();
                    beamFilter.disconnect();
                    beamOutGain.disconnect();
                    subGain.disconnect();
                    hissFilter.disconnect();
                    hissGain.disconnect();
                } catch { /* ignore */ }
            };
        } catch (e) {
            console.error("Audio Error (Overload Laser Beam):", e);
        }
    }

    /**
     * Proposal A v6 Overload Buster Finishing Kill Exclusive SFX (Synced to 1.00s Frozen Negative-Color Hitstop!):
     * - 0.00s..0.55s: Anime time-stop bass-vacuum collapse + taut negative-color sub-pressure hold + slowly rising crystalline tension
     * - 0.55s / 0.74s / 0.91s: 3 crisp escalating frame-cut snaps (Black Ink -> White-Gold Inverse -> Negative Rebound)
     * - 1.00s: Colossal Cross-Starburst Supernova Breakthrough Detonation + radiant celestial chord!
     */
    public playOverloadImpactFrameSound(freezeSec: number = 1.0) {
        const ctx = Tone.context.rawContext as AudioContext;
        if (!ctx) return;
        try {
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime + 0.002;
            const noiseBuf = this.getMeteorNoiseBuffer(ctx);
            const impactDur = Math.max(0.42, freezeSec); // Synced to 1000ms spawnOverloadImpactFrame!

            const master = ctx.createGain();
            master.gain.setValueAtTime(0.96, now);
            master.connect(out);

            // 1. 0..1.00s Time-Stop Bass Vacuum Collapse + Taut Negative-Color Sub-Pressure Hold
            const vac = ctx.createOscillator();
            const vacGain = ctx.createGain();
            vac.type = 'sine';
            vac.frequency.setValueAtTime(118, now);
            vac.frequency.exponentialRampToValueAtTime(28, now + 0.18);
            vac.frequency.linearRampToValueAtTime(34, now + impactDur * 0.55);
            vac.frequency.linearRampToValueAtTime(54, now + impactDur - 0.025);
            vacGain.gain.setValueAtTime(0.0001, now);
            vacGain.gain.linearRampToValueAtTime(0.62, now + 0.012);
            vacGain.gain.linearRampToValueAtTime(0.36, now + impactDur * 0.50);
            vacGain.gain.linearRampToValueAtTime(0.52, now + impactDur - 0.03);
            vacGain.gain.exponentialRampToValueAtTime(0.0001, now + impactDur);
            vac.connect(vacGain);
            vacGain.connect(master);
            vac.start(now); vac.stop(now + impactDur + 0.02);

            // Instant time-stop vacuum suck-in transient (gives the exact "ZA WARUDO / anime freeze" breath stop!)
            const stopWhip = ctx.createBufferSource();
            stopWhip.buffer = noiseBuf;
            const stopBp = ctx.createBiquadFilter();
            stopBp.type = 'bandpass';
            stopBp.frequency.setValueAtTime(2800, now);
            stopBp.frequency.exponentialRampToValueAtTime(220, now + 0.16);
            stopBp.Q.setValueAtTime(1.8, now);
            const stopWhipGain = ctx.createGain();
            stopWhipGain.gain.setValueAtTime(0.0001, now);
            stopWhipGain.gain.linearRampToValueAtTime(0.38, now + 0.006);
            stopWhipGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
            stopWhip.connect(stopBp);
            stopBp.connect(stopWhipGain);
            stopWhipGain.connect(master);
            stopWhip.start(now, 0, 0.21);

            // Slowly Rising Razor-Thin Crystalline Tension Shimmer across the full 1.00s freeze
            const glint = ctx.createOscillator();
            const glint2 = ctx.createOscillator();
            const glintGain = ctx.createGain();
            glint.type = 'sine';
            glint2.type = 'triangle';
            glint.frequency.setValueAtTime(1318.51, now);
            glint.frequency.exponentialRampToValueAtTime(2217.46, now + impactDur * 0.55);
            glint.frequency.exponentialRampToValueAtTime(4698.64, now + impactDur);
            glint2.frequency.setValueAtTime(1975.53, now);
            glint2.frequency.exponentialRampToValueAtTime(3135.96, now + impactDur * 0.55);
            glint2.frequency.exponentialRampToValueAtTime(5587.65, now + impactDur);
            glintGain.gain.setValueAtTime(0.0001, now);
            glintGain.gain.linearRampToValueAtTime(0.11, now + 0.08);
            glintGain.gain.linearRampToValueAtTime(0.18, now + impactDur * 0.55);
            glintGain.gain.linearRampToValueAtTime(0.30, now + impactDur - 0.015);
            glintGain.gain.exponentialRampToValueAtTime(0.0001, now + impactDur + 0.04);
            glint.connect(glintGain);
            glint2.connect(glintGain);
            glintGain.connect(master);
            glint.start(now); glint.stop(now + impactDur + 0.05);
            glint2.start(now); glint2.stop(now + impactDur + 0.05);

            // 3 Escalating Frame-Cut Impact Snaps synced to exact visual cuts (550ms Black Ink, 740ms White Inverse, 910ms Negative Rebound!)
            const flipSpecs = [
                { frac: 0.55, f0: 148, f1: 38, g: 0.44, chime: 0 },
                { frac: 0.74, f0: 215, f1: 46, g: 0.52, chime: 2637 },
                { frac: 0.91, f0: 320, f1: 58, g: 0.56, chime: 3520 }
            ];
            flipSpecs.forEach((spec) => {
                const tf = now + impactDur * spec.frac;
                const fOsc = ctx.createOscillator();
                const fGain = ctx.createGain();
                fOsc.type = 'triangle';
                fOsc.frequency.setValueAtTime(spec.f0, tf);
                fOsc.frequency.exponentialRampToValueAtTime(spec.f1, tf + 0.075);
                fGain.gain.setValueAtTime(0.0001, tf);
                fGain.gain.linearRampToValueAtTime(spec.g, tf + 0.004);
                fGain.gain.exponentialRampToValueAtTime(0.0001, tf + 0.09);
                fOsc.connect(fGain);
                fGain.connect(master);
                fOsc.start(tf); fOsc.stop(tf + 0.10);

                if (spec.chime > 0) {
                    const chOsc = ctx.createOscillator();
                    const chGain = ctx.createGain();
                    chOsc.type = 'sine';
                    chOsc.frequency.setValueAtTime(spec.chime, tf);
                    chOsc.frequency.exponentialRampToValueAtTime(spec.chime * 1.18, tf + 0.06);
                    chGain.gain.setValueAtTime(0.0001, tf);
                    chGain.gain.linearRampToValueAtTime(0.14, tf + 0.003);
                    chGain.gain.exponentialRampToValueAtTime(0.0001, tf + 0.075);
                    chOsc.connect(chGain);
                    chGain.connect(master);
                    chOsc.start(tf); chOsc.stop(tf + 0.085);
                }
            });

            // 2. 1.00s COLOSSAL Cross-Starburst Supernova Breakthrough Detonation!
            const tBoom = now + impactDur;
            const drive = ctx.createWaveShaper();
            drive.curve = this.getOverloadDriveCurve();
            drive.oversample = '2x';

            const starBoom = ctx.createOscillator();
            const starBoomGain = ctx.createGain();
            starBoom.type = 'sawtooth';
            const starLp = ctx.createBiquadFilter();
            starLp.type = 'lowpass';
            starLp.frequency.setValueAtTime(2800, tBoom);
            starLp.frequency.exponentialRampToValueAtTime(125, tBoom + 0.92);
            starBoom.frequency.setValueAtTime(175, tBoom);
            starBoom.frequency.exponentialRampToValueAtTime(24, tBoom + 0.85);
            starBoomGain.gain.setValueAtTime(0.0001, tBoom);
            starBoomGain.gain.linearRampToValueAtTime(0.72, tBoom + 0.005);
            starBoomGain.gain.exponentialRampToValueAtTime(0.0001, tBoom + 0.98);
            starBoom.connect(drive);
            drive.connect(starLp);
            starLp.connect(starBoomGain);
            starBoomGain.connect(master);
            starBoom.start(tBoom); starBoom.stop(tBoom + 1.04);

            // Radiant Cross-Starburst Celestial Golden Chord Shimmer (A5 + E6 + A6 + C#7 + E7)
            const starNotes = [880, 1318.51, 1760, 2217.46, 2637.02];
            starNotes.forEach((freq, i) => {
                const sOsc = ctx.createOscillator();
                const sGain = ctx.createGain();
                sOsc.type = 'sine';
                sOsc.frequency.setValueAtTime(freq, tBoom);
                sOsc.frequency.exponentialRampToValueAtTime(freq * 1.014, tBoom + 0.85);
                sGain.gain.setValueAtTime(0.0001, tBoom);
                sGain.gain.linearRampToValueAtTime(0.155 - i * 0.022, tBoom + 0.012);
                sGain.gain.exponentialRampToValueAtTime(0.0001, tBoom + 0.96);
                sOsc.connect(sGain);
                sGain.connect(master);
                sOsc.start(tBoom);
                sOsc.stop(tBoom + 1.02);
            });

            // Razor starburst sky-pierce air rip
            const ripSrc = ctx.createBufferSource();
            ripSrc.buffer = noiseBuf;
            const ripBp = ctx.createBiquadFilter();
            ripBp.type = 'bandpass';
            ripBp.frequency.setValueAtTime(5600, tBoom);
            ripBp.frequency.exponentialRampToValueAtTime(280, tBoom + 0.86);
            ripBp.Q.setValueAtTime(0.8, tBoom);
            const ripGain = ctx.createGain();
            ripGain.gain.setValueAtTime(0.0001, tBoom);
            ripGain.gain.linearRampToValueAtTime(0.62, tBoom + 0.005);
            ripGain.gain.exponentialRampToValueAtTime(0.0001, tBoom + 0.90);
            ripSrc.connect(ripBp);
            ripBp.connect(ripGain);
            ripGain.connect(master);
            ripSrc.start(tBoom, 0, 0.94);

            starBoom.onended = () => {
                try {
                    master.disconnect();
                    drive.disconnect();
                    starLp.disconnect();
                } catch { /* ignore */ }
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

            // 1. Theme-Tuned Sub-Bass Impact Drop + Warm Low-End Chest Thump
            const sub = ctx.createOscillator();
            const subGain = ctx.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(theme === 'OVERLOAD' ? 128 : theme === 'IAI' ? 138 : 116, now);
            sub.frequency.exponentialRampToValueAtTime(theme === 'OVERLOAD' ? 25 : 30, now + (theme === 'OVERLOAD' ? 0.78 : 0.60));
            subGain.gain.setValueAtTime(0.0001, now);
            subGain.gain.linearRampToValueAtTime(theme === 'OVERLOAD' ? 0.92 : 0.84, now + 0.008);
            subGain.gain.exponentialRampToValueAtTime(0.0001, now + (theme === 'OVERLOAD' ? 1.85 : 1.56));
            sub.connect(subGain);
            subGain.connect(master);
            sub.start(now);
            sub.stop(now + 1.90);

            // Low-passed chest-thump body reinforcing vinyl shatter weight
            const boom = ctx.createOscillator();
            const boomFilter = ctx.createBiquadFilter();
            const boomGain = ctx.createGain();
            boom.type = 'triangle';
            boom.frequency.setValueAtTime(76, now);
            boom.frequency.exponentialRampToValueAtTime(28, now + 0.34);
            boomFilter.type = 'lowpass';
            boomFilter.frequency.setValueAtTime(165, now);
            boomGain.gain.setValueAtTime(0.0001, now);
            boomGain.gain.linearRampToValueAtTime(theme === 'OVERLOAD' ? 0.62 : 0.54, now + 0.006);
            boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
            boom.connect(boomFilter);
            boomFilter.connect(boomGain);
            boomGain.connect(master);
            boom.start(now);
            boom.stop(now + 0.50);

            // Mid-bass punch transient + crisp vinyl needle snap
            const punch = ctx.createOscillator();
            const punchGain = ctx.createGain();
            punch.type = 'triangle';
            punch.frequency.setValueAtTime(theme === 'IAI' ? 320 : 250, now);
            punch.frequency.exponentialRampToValueAtTime(48, now + 0.18);
            punchGain.gain.setValueAtTime(0.0001, now);
            punchGain.gain.linearRampToValueAtTime(0.50, now + 0.004);
            punchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
            punch.connect(punchGain);
            punchGain.connect(master);
            punch.start(now);
            punch.stop(now + 0.28);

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

            // 4. OVERLOAD: Celestial Floating Light-Orb Supernova Cascade; STANDARD/IAI: Musical Note Cascade + Victory Chord
            const chordNotes = theme === 'OVERLOAD'
                ? [261.63, 523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98] // Grand Cmaj9 + G6 heroic blaze
                : theme === 'IAI'
                    ? [659.25, 987.77, 1318.51, 1567.98, 1975.53, 2637.02]   // Crystalline high Em9 wind-chime
                    : [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];    // Radiant Cyber Cmaj9 sparkle

            let lastNode: OscillatorNode | null = null;
            chordNotes.forEach((freq, idx) => {
                const tStart = now + 0.16 + idx * 0.055;
                const cOsc = ctx.createOscillator();
                const cGain = ctx.createGain();
                cOsc.type = idx % 2 === 0 ? 'sine' : 'triangle';
                cOsc.frequency.setValueAtTime(freq, tStart);
                cGain.gain.setValueAtTime(0.0001, tStart);
                cGain.gain.linearRampToValueAtTime(theme === 'OVERLOAD' ? 0.115 : 0.105, tStart + 0.025);
                cGain.gain.exponentialRampToValueAtTime(0.0001, tStart + 1.65);
                cOsc.connect(cGain);
                cGain.connect(master);
                cOsc.start(tStart);
                cOsc.stop(tStart + 1.72);
                lastNode = cOsc;
            });

            // OVERLOAD Exclusive Shimmering Light-Orb Bokeh Sparkle Cascade (matches 34 twinkling floating orbs!)
            if (theme === 'OVERLOAD') {
                const orbSparkleFreqs = [1567.98, 1975.53, 2093.0, 2349.32, 2637.02, 3135.96, 3520.0, 3951.07, 4186.01, 3135.96, 2637.02, 4698.64];
                orbSparkleFreqs.forEach((freq, i) => {
                    const tOrb = now + 0.18 + Math.pow(i / orbSparkleFreqs.length, 1.15) * 1.12;
                    const oOsc = ctx.createOscillator();
                    const oGain = ctx.createGain();
                    oOsc.type = 'sine';
                    oOsc.frequency.setValueAtTime(freq, tOrb);
                    oOsc.frequency.exponentialRampToValueAtTime(freq * 1.008, tOrb + 0.42);
                    oGain.gain.setValueAtTime(0.0001, tOrb);
                    oGain.gain.linearRampToValueAtTime(0.062 * (1 - i * 0.035), tOrb + 0.014);
                    oGain.gain.exponentialRampToValueAtTime(0.0001, tOrb + 0.48);
                    oOsc.connect(oGain);
                    oGain.connect(master);
                    oOsc.start(tOrb);
                    oOsc.stop(tOrb + 0.52);
                    lastNode = oOsc;
                });
            }

            if (lastNode) {
                (lastNode as OscillatorNode).onended = () => {
                    try { master.disconnect(); } catch { /* ignore */ }
                };
            }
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
        // Warm shimmering crystalline harmonic tail so StarMap upgrades feel resonant and rewarding
        const ctx = Tone.context.rawContext as AudioContext | undefined;
        if (!ctx || Tone.context.state !== 'running') return;
        try {
            const out = this.getNativeSfxGain(ctx);
            const now = ctx.currentTime + 0.005;
            const chord = [523.25, 783.99, 1046.50, 1318.51]; // C5 - G5 - C6 - E6 radiant shimmer
            chord.forEach((freq, idx) => {
                const t0 = now + idx * 0.032;
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
                osc.frequency.setValueAtTime(freq, t0);
                osc.frequency.exponentialRampToValueAtTime(freq * 1.004, t0 + 0.85);
                const peak = idx === 0 ? 0.14 : idx === 3 ? 0.11 : 0.125;
                g.gain.setValueAtTime(0.0001, t0);
                g.gain.linearRampToValueAtTime(peak, t0 + 0.018);
                g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.92);
                osc.connect(g);
                g.connect(out);
                osc.start(t0);
                osc.stop(t0 + 0.96);
            });
        } catch { /* ignore */ }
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

            // Stage 20 ("20. The End of the world.mp3") has a 25s ultra-quiet (-34dB) ambient intro;
            // jump straight to 26s for Music Select preview so the main theme is immediately audible!
            const previewStartSec = /20\.\s*The End of the world/i.test(fileUrl) ? 26 : 0;
            if (previewStartSec > 0) {
                const seekToDrop = () => {
                    if (token !== this._previewToken || this._previewAudio !== audio) return;
                    try {
                        if (audio.duration && audio.duration > previewStartSec + 5) {
                            audio.currentTime = previewStartSec;
                        }
                    } catch { /* ignore seek error */ }
                };
                if (audio.readyState >= 1) {
                    seekToDrop();
                } else {
                    audio.addEventListener('loadedmetadata', seekToDrop, { once: true });
                }
            }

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

        // Notify UI immediately BEFORE async resume/fetch so SYSTEM READY never races a large uncached MP3 (e.g. 15MB Stage 20)
        const needsUncachedFetch = typeof urlOrBuffer === 'string' && !this.audioBufferCache.has(urlOrBuffer);
        if (needsUncachedFetch) {
            window.dispatchEvent(new CustomEvent('game:music-loading'));
        }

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
