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

    // LAYER 1: Base Trigger (Immediate)
    const grazeBase = new Tone.NoiseSynth({
        noise: { type: "pink" },
        envelope: { attack: 0.001, decay: 0.1, sustain: 0 }
    });
    const grazeBaseFilter = new Tone.Filter(3000, "highpass").connect(sfxOutput);
    grazeBase.connect(grazeBaseFilter);
    grazeBase.volume.value = 6; // MAX BOOST (was 0)

    // LAYER 2: Crisp & Long (+0.1s)
    const grazeCrisp = new Tone.NoiseSynth({
        noise: { type: "white" }, // White noise is crispest
        envelope: { attack: 0.02, decay: 0.2, sustain: 0 } // Longer tail
    });
    const grazeCrispFilter = new Tone.Filter(5000, "highpass").connect(sfxOutput);
    grazeCrisp.connect(grazeCrispFilter);
    grazeCrisp.volume.value = 10; // ULTRA LOUD (was 2)

    // LAYER 3: Low & Thick (+0.2s) - Soft Deep Rumble
    const grazeHeavy = new Tone.NoiseSynth({
        noise: { type: "brown" },
        envelope: { attack: 0.1, decay: 0.5, sustain: 0 } // Slow fade out (Deep Reverb)
    });
    // Lowpass to keep only the deep rumble, remove any fizz
    const heavyFilter = new Tone.Filter(800, "lowpass").connect(sfxOutput);
    grazeHeavy.connect(heavyFilter);
    grazeHeavy.volume.value = 8; // THUNDEROUS (was 4)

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
    const flashDist = new Tone.Chebyshev(50).connect(sfxOutput);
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


    return {
        riser, revSynth, grazeBase, grazeCrisp, grazeHeavy, uiHover, uiConfirm, uiSwipe, uiSparks, zap, flash, flashFilter, freezeSynth, freezeFilter, shatterSynth, gearSynth,
        coinSynth, beatFlashMetal, beatFlashSine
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

    private instruments: Instruments | null = null;
    private player: Tone.Player | null = null;
    private activeSource: AudioBufferSourceNode | null = null; // Native Source
    private analyser: Tone.Analyser | null = null;
    private nativeAnalyser: AnalyserNode | null = null; // Native Analyser
    private loop: any = null;



    // Analysis State
    private isPlayingFile = false;
    private _isPlaying = false; // Flag to prevent zombie restarts
    private lastBuffer: AudioBuffer | null = null; // Store for restart

    // Peak Detection Check
    private lastKickTime = 0;
    private lastPadTime = 0;
    private lastVocalTime = 0;
    private lastHatTime = 0;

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

        // Setup Nodes
        console.log("Setting up Audio Nodes...");
        this.masterVolume = new Tone.Volume(0).toDestination();
        this.bgmVolume = new Tone.Volume(0).connect(this.masterVolume);
        this.sfxVolume = new Tone.Volume(0).connect(this.masterVolume);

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
        this._loadGenerationId++; // Invalidate pending starts
        this._isPlaying = false; // CRITICAL: Prevent auto-restart

        Tone.Transport.stop();
        Tone.Transport.cancel();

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
            try { this.activeSource.stop(); this.activeSource.disconnect(); } catch (e) { }
            this.activeSource = null;
        }
        if (this.nativeAnalyser) {
            try { this.nativeAnalyser.disconnect(); } catch (e) { }
            this.nativeAnalyser = null;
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
        this._isPlaying = false; // Will block pending starts via the check above
        // Force pause immediately
        // Tone.Transport.pause(); 
        // Suspend Context to kill ALL audio (Native + Tone)
        if (Tone.context.rawContext.state === 'running') {
            await Tone.context.rawContext.suspend();
        }
    }

    public async resume() {
        console.log("MusicManager: Resuming...");
        this._isPlaying = true;

        if (Tone.context.rawContext.state !== 'running') {
            await Tone.context.rawContext.resume();
        }

        // File Playback Resume Logic
        if (this.isPlayingFile && this.lastBuffer) {
            // Native Sources must be recreated. safely restart.
            // Check if source is already running? (Hard to know, but if we paused, we likely killed it or suspended context)
            // If activeSource is null, definitely restart.
            if (!this.activeSource) {
                console.log("Resuming File Playback (Recreating Source)...");
                this.playFile(this.lastBuffer, true).catch(console.error);
                return;
            }
        }

        // Restart transport if not running
        if (Tone.Transport.state !== 'started') {
            // Revert to immediate start to fix "Noise/Glitches" reported by user
            // The +0.5 delay seemed to cause scheduling misalignment/artifacts
            Tone.Transport.start();
        }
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
            this.instruments.revSynth.triggerAttackRelease("C4", "2n");
        }
    }
    public playGrazeSound() {
        if (this.instruments) {
            try {
                const now = Tone.now();

                // 1. Immediate (T=0)
                if (this.instruments.grazeBase) {
                    this.instruments.grazeBase.triggerAttackRelease("16n", now);
                }
                // 2. Crisp & Long (T+0.1)
                if (this.instruments.grazeCrisp) {
                    this.instruments.grazeCrisp.triggerAttackRelease("8n", now + 0.1);
                }
                // 3. Low & Thick (T+0.2)
                if (this.instruments.grazeHeavy) {
                    this.instruments.grazeHeavy.triggerAttackRelease("8n", now + 0.2);
                }
            } catch (e) {
                // Ignore audio errors
            }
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
            this.instruments.uiConfirm.triggerAttackRelease(["C5", "F5"], "16n");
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

    public playFreezeStart() {
        if (!this.instruments || !this.instruments.freezeSynth || !this.instruments.freezeFilter) return;

        try {
            const now = Tone.now();

            // 1. Filter Sweep (Safe Scheduling)
            const filter = this.instruments.freezeFilter;
            // Cancel automation to be safe
            filter.frequency.cancelScheduledValues(now);
            // Set immediate start value
            filter.frequency.setValueAtTime(2000, now);
            // Schedule ramp using exponentialRampToValueAtTime (more robust than rampTo)
            filter.frequency.exponentialRampToValueAtTime(200, now + 2);

            // 2. Trigger Noise (Explicit Time)
            // Explicitly pass 'now' to ensure proper scheduling calculation
            this.instruments.freezeSynth.triggerAttackRelease("2s", now);
        } catch (e) {
            console.error("Audio Error (Freeze Start):", e);
        }
    }

    public playFreezeShatter() {
        if (!this.instruments || !this.instruments.shatterSynth) return;

        try {
            const now = Tone.now();
            // Glass Crash: Wide Scattering
            // Glass Crash: Tighter, Higher, Sharper
            // 1. Initial Impact (Sharp Highs) - Cluster
            this.instruments.shatterSynth.triggerAttackRelease(["C6", "E6", "G6"], "32n", now);

            // 2. Scattering Debris (Rapid Fire)
            // Faster timeline (30ms spacing) for "burst" feel
            this.instruments.shatterSynth.triggerAttackRelease("B6", "32n", now + 0.03);
            this.instruments.shatterSynth.triggerAttackRelease("D7", "32n", now + 0.06);
            this.instruments.shatterSynth.triggerAttackRelease("A6", "32n", now + 0.10);

            // 3. Final Sparkle (Tail)
            this.instruments.shatterSynth.triggerAttackRelease(["E7"], "64n", now + 0.15);
        } catch (e) {
            console.error("Audio Error (Freeze Shatter):", e);
        }
    }

    public playTimeGlitchSound() {
        try {
            const now = Tone.now();
            const glitch = new Tone.NoiseSynth({
                noise: { type: 'pink' },
                envelope: { attack: 0.01, decay: 0.3, sustain: 0.1, release: 0.2 }
            }).connect(this.sfxVolume || Tone.Destination);

            const crusher = new Tone.BitCrusher(4).connect(this.sfxVolume || Tone.Destination);
            glitch.disconnect();
            glitch.connect(crusher);

            glitch.triggerAttackRelease("8n", now);

            if (this.instruments && this.instruments.zap) {
                this.instruments.zap.triggerAttackRelease("C6", "32n", now + 0.1);
                this.instruments.zap.triggerAttackRelease("C5", "64n", now + 0.15);
            }

            setTimeout(() => {
                glitch.dispose();
                crusher.dispose();
            }, 1000);
        } catch (e) {
            console.error("Audio Error (Glitch):", e);
        }
    }

    public playMassiveShatterSound() {
        try {
            const now = Tone.now();

            // Create a massive space for the explosion
            const freeverb = new Tone.Freeverb({
                roomSize: 0.85, // Slightly smaller room for shorter tail
                dampening: 3000 // Brighter tail
            }).connect(this.sfxVolume || Tone.Destination);

            // Huge Sub Bass Impact
            const kick = new Tone.MembraneSynth({
                pitchDecay: 0.1,
                octaves: 8,
                oscillator: { type: "square" }, // aggressive
                envelope: { attack: 0.001, decay: 2.0, sustain: 0 } // Shorter decay
            }).connect(freeverb);
            kick.volume.value = 18; // Pushed harder
            kick.triggerAttackRelease("C0", "2n", now);

            // Explosive Boom (Pink Noise + Filter Sweep)
            const lowpass = new Tone.Filter(3500, "lowpass").connect(freeverb);
            const crash = new Tone.NoiseSynth({
                noise: { type: 'pink' },
                envelope: { attack: 0.001, decay: 2.5, sustain: 0 } // Shorter noise tail
            }).connect(lowpass);
            crash.volume.value = 20; // Pushed harder
            crash.triggerAttackRelease("2n", now);

            // Sweep the filter down for a falling explosion sound
            lowpass.frequency.exponentialRampToValueAtTime(80, now + 2.0); // Faster sweep down

            // Metallic Zap/Clang
            const fm = new Tone.FMSynth({
                harmonicity: 3.5,
                modulationIndex: 10,
                oscillator: { type: "sawtooth" },
                modulation: { type: "square" },
                envelope: { attack: 0.01, decay: 1.5, sustain: 0 }
            }).connect(freeverb);
            fm.volume.value = 10; // Sharper and louder
            fm.triggerAttackRelease("C2", "2n", now);

            // Long timeout to allow the reverb tail to finish before disposal
            setTimeout(() => {
                kick.dispose();
                crash.dispose();
                lowpass.dispose();
                fm.dispose();
                freeverb.dispose();
            }, 3500);
        } catch (e) {
            console.error("Audio Error (Massive Shatter):", e);
        }
    }

    public playUISwipe() {
        if (this.instruments && this.instruments.uiSwipe) {
            this.instruments.uiSwipe.triggerAttackRelease("C6", "16n");
        }
    }

    // --- NEW UI SOUNDS ---
    public playMenuSelect() {
        if (this.instruments && this.instruments.uiHover) {
            // Re-pitch for distinct select sound
            this.instruments.uiHover.triggerAttackRelease("G6", "32n");
        }
    }

    public playMenuConfirm() {
        this.playUIClick(); // Alias to existing confirm
    }

    public playUiTick() {
        if (this.instruments && this.instruments.uiHover) {
            // Very short blip
            this.instruments.uiHover.triggerAttackRelease("C7", "64n");
        }
    }

    public playPowerUp() {
        if (this.instruments && this.instruments.revSynth) {
            // Rising tone
            this.instruments.revSynth.triggerAttackRelease("C5", "4n");
            // Add sparkle if avail
            this.playElectricSpark();
        }
    }



    public playBurstSound() {
        if (this.instruments && this.instruments.zap) {
            // Heavy Electrical Impact
            this.instruments.zap.triggerAttackRelease("C3", "8n");
        }
    }

    public playFlashSound() {
        if (this.instruments && this.instruments.flash && this.instruments.flashFilter) {
            const now = Tone.now();

            // FMSynth Warp
            this.instruments.flash.triggerAttackRelease("C2", "8n", now);

            // Pitch Sweep (Upward Zip)
            this.instruments.flash.frequency.setValueAtTime("C2", now);
            this.instruments.flash.frequency.exponentialRampToValueAtTime("C6", now + 0.25);

            // Filter Sweep (Opening the Void)
            this.instruments.flashFilter.frequency.setValueAtTime(100, now);
            this.instruments.flashFilter.frequency.exponentialRampToValueAtTime(20000, now + 0.3);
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
    public setMasterVolume(val: number) { if (this.masterVolume) this.masterVolume.volume.rampTo(this.linearToDb(val), 0.1); }
    public setBGMVolume(val: number) { if (this.bgmVolume) this.bgmVolume.volume.rampTo(this.linearToDb(val), 0.1); }
    public setSFXVolume(val: number) { if (this.sfxVolume) this.sfxVolume.volume.rampTo(this.linearToDb(val), 0.1); }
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
        this._pendingTrackId = id;
        this._pendingFile = file;
        this._pendingBpm = bpm;
    }

    public async startSession() {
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

        // Stop any existing playback (procedural or file)
        this.stop();

        // Ensure Context is Running
        await Tone.context.resume();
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

                    const response = await fetch(urlOrBuffer);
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
            window.dispatchEvent(new CustomEvent('game:music-loaded')); // Dismiss on error too
            alert(`Audio Load Failed! \n${e}`);
            return;
        }

        if (!buffer || buffer.duration === 0) {
            console.error("Buffer is empty or invalid duration!");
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
            try { this.activeSource.stop(); this.activeSource.disconnect(); } catch (e) { }
        }

        // 1. Source
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        // 5. Start Tone.Transport for BEAT events (Visual Sync)
        Tone.Transport.position = 0;

        // Note: Native Source Handling moved to after connections to avoid "start twice" error.

        // 2. Gain (Volume)
        const gainNode = ctx.createGain();
        gainNode.gain.value = 1.0; // Native volume control needs binding to masterVolume? 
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

        if (startImmediately) {
            Tone.Transport.start(); // Ensure Transport syncs
            source.start(0);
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
        if (!this.isPlayingFile) return;

        // Rate Limit Analysis (Max 30fps ~ 33ms) to save CPU
        const currentTime = Date.now();

        if (currentTime - this._lastAnalysisTime < 30) return;
        this._lastAnalysisTime = currentTime;

        let values: Float32Array | null = null;

        // PREFER NATIVE ANALYSER (Reliable for File Playback)
        if (this.nativeAnalyser) {
            const bufferLength = this.nativeAnalyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);
            this.nativeAnalyser.getByteFrequencyData(dataArray);

            // Convert Uint8 (0-255) to dB (-100 to 0 approx) for compatibility with Tone.Analyser logic?
            // Tone.Analyser 'fft' returns Float32Array in dB range (-100 to 0).
            // getByteFrequencyData returns 0-255 linear-ish? 
            // Actually, 0 = -infinity dB, 255 = 0 dB.
            // Let's normalize to matching range or adjust logic.
            // Logic uses thresholds: -30, -40, -45, -50.
            // Map 0-255 to -100 to 0. (val / 255) * 100 - 100.
            // 255 -> 0. 128 -> -50. 0 -> -100.

            // Wait, let's just use getFloatFrequencyData for direct dB values!
            const floatData = new Float32Array(bufferLength);
            this.nativeAnalyser.getFloatFrequencyData(floatData);
            values = floatData;
        }
        // FALLBACK TO TONE ANALYSER (Procedural)
        else if (this.analyser) {
            const val = this.analyser.getValue();
            if (val instanceof Float32Array) values = val;
        }

        if (values) {
            const now = currentTime; // Reuse timestamp

            // 1. KICK (Low Freq: Bins 0-3)
            const lowEnergy = (values[0] + values[1] + values[2]) / 3;

            // DEBUG: Log energy occasionally
            if (now % 1000 < 50) {
                // console.log(`[AudioAnalysis] Low: ${lowEnergy.toFixed(1)}dB | Mid: ${midEnergy?.toFixed(1) || 'N/A'}`);
            }

            if (lowEnergy > -50 && now - this.lastKickTime > 300) {
                this.emit('KICK', 1.0);
                this.lastKickTime = now;
            }

            // 2. PAD (Low-Mid Freq: Bins 8-16 ~350-700Hz) - Long Tones
            let midSum = 0;
            const padStart = 8;
            const padEnd = 16;
            for (let i = padStart; i < padEnd; i++) midSum += values[i];
            const midEnergy = midSum / (padEnd - padStart);

            if (midEnergy > -55 && now - this.lastPadTime > 200) {
                this.emit('PAD', 0.8);
                this.lastPadTime = now;
            }

            // 3. VOCAL (Mid-High Freq: Bins 16-48 ~700Hz-2kHz)
            let vocalSum = 0;
            const vocalBinStart = 16;
            const vocalBinEnd = 48;
            for (let i = vocalBinStart; i < vocalBinEnd; i++) vocalSum += values[i];
            const vocalEnergy = vocalSum / (vocalBinEnd - vocalBinStart);

            if (vocalEnergy > -60 && now - this.lastVocalTime > 400) {
                this.emit('VOCAL', 0.7);
                this.lastVocalTime = now;
            }

            // 4. HAT (High Freq: Bins 50-80 ~2.1k-3.5k)
            let highSum = 0;
            const hatStart = 50;
            const hatEnd = 80;
            for (let i = hatStart; i < hatEnd; i++) highSum += values[i];
            const highEnergy = highSum / (hatEnd - hatStart);
            if (highEnergy > -65 && now - this.lastHatTime > 100) {
                this.emit('HAT', 0.5);
                this.lastHatTime = now;
            }
        }

        // FALLBACK LOGIC (If no events triggered for 2 seconds)
        const now = currentTime; // Reuse timestamp
        if (this.lastEventTime === 0) this.lastEventTime = now;

        if (now - this.lastEventTime > 2000) {
            // Silence detected (or low activity)
            if (now - this.lastFallbackTime > 1000) {
                this.emit('FALLBACK', 1.0);
                this.lastFallbackTime = now;
            }
        }
    }

    // --- CAR GEAR SFX ---
    public playPlasmaSound() {
        if (Tone.context.state !== 'running') return;

        // Big Electric Explosion
        // 1. Heavy Low Thumper
        const kick = new Tone.MembraneSynth({
            pitchDecay: 0.1,
            octaves: 4,
            oscillator: { type: "sine" },
            envelope: { attack: 0.001, decay: 0.4, sustain: 0, release: 1 }
        }).connect(this.sfxVolume || Tone.Destination);

        kick.volume.value = 0; // Loud
        kick.triggerAttackRelease("C1", "8n");

        // 2. Electric Zap (High Noise)
        const zap = new Tone.NoiseSynth({
            noise: { type: 'white' },
            envelope: { attack: 0.001, decay: 0.3, sustain: 0 }
        }).connect(this.sfxVolume || Tone.Destination);

        const zapFilter = new Tone.Filter(3000, "highpass").connect(this.sfxVolume || Tone.Destination);
        zap.disconnect();
        zap.connect(zapFilter);

        zap.volume.value = -2;
        zap.triggerAttackRelease("16n");

        // 3. Crackle Texture (Metal)
        const metal = new Tone.MetalSynth({
            harmonicity: 8,
            modulationIndex: 40,
            resonance: 300,
            octaves: 1.5,
            envelope: { attack: 0.001, decay: 0.2, release: 0.2 }
        }).connect(this.sfxVolume || Tone.Destination);

        metal.volume.value = -5;
        metal.triggerAttackRelease(100, "32n"); // Freq needed for MetalSynth signature
    }

    public playBeatFlashSuccess() {
        if (Tone.context.state !== 'running' || !this.instruments) return;

        // High-pitched "Crystal Chime"
        // MetalSynth is good for this.
        this.instruments.beatFlashMetal.triggerAttackRelease("E6", "32n");

        // Layer with a sine ping for pure tone
        this.instruments.beatFlashSine.triggerAttackRelease("E6", "32n");
    }

    public playCoinSound() {
        if (Tone.context.state !== 'running' || !this.instruments) return;

        // Classic Arcade Coin: High B5 -> E6 Arpeggio or just a double ping
        const coin = new Tone.Synth({
            oscillator: { type: "triangle" },
            envelope: { attack: 0.005, decay: 0.1, sustain: 0, release: 0.1 }
        }).connect(this.sfxVolume || Tone.Destination);

        coin.volume.value = -8;

        const now = Tone.now();
        coin.triggerAttackRelease("B5", "32n", now);
        coin.triggerAttackRelease("E6", "32n", now + 0.05);
    }

    public playGearUp() {
        if (Tone.context.state !== 'running') return;

        // High-pitched Pneumatic "Hiss-Click"
        const noise = new Tone.NoiseSynth({
            noise: { type: 'white' },
            envelope: { attack: 0.005, decay: 0.08, sustain: 0 }
        }).connect(this.sfxVolume || Tone.Destination);

        const filter = new Tone.Filter(4000, "highpass").connect(this.sfxVolume || Tone.Destination);
        noise.disconnect();
        noise.connect(filter);
        noise.triggerAttackRelease("32n");

        // Mechanical Metallic "Clink"
        const metal = new Tone.MetalSynth({
            envelope: { attack: 0.001, decay: 0.05, release: 0.01 },
            harmonicity: 5.1,
            modulationIndex: 32,
            resonance: 4000, // frequency is valid here for Tone.js < 14.8? No, wait.
            // Tone.MetalSynth options: frequency, envelope, harmonicity, modulationIndex, resonance, octaves
            // Actually 'frequency' is often fundamental.
            // Let's remove it from options and set it after if needed, or rely on triggerAttackRelease note.
            octaves: 1.5
        }).connect(this.sfxVolume || Tone.Destination);
        metal.volume.value = -10;
        metal.triggerAttackRelease(200, "32n");
    }

    public playGearDown() {
        if (Tone.context.state !== 'running') return;

        // Heavy Mechanical "Thunk"
        const noise = new Tone.NoiseSynth({
            noise: { type: 'brown' },
            envelope: { attack: 0.01, decay: 0.2, sustain: 0 }
        }).connect(this.sfxVolume || Tone.Destination);

        const filter = new Tone.Filter(600, "lowpass").connect(this.sfxVolume || Tone.Destination);
        noise.disconnect();
        noise.connect(filter);
        noise.triggerAttackRelease("16n");

        // Heavy Kick for weight
        const thud = new Tone.MembraneSynth({
            pitchDecay: 0.05,
            octaves: 4,
            oscillator: { type: "sine" },
            envelope: { attack: 0.001, decay: 0.2, sustain: 0 }
        }).connect(this.sfxVolume || Tone.Destination);
        thud.volume.value = -5;
        thud.triggerAttackRelease("C2", "16n");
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
