class_name ProceduralMusic
extends RefCounted
## Lightweight offline BGM synthesizer (Phaser MusicManager.generateOfflineAudio stand-in).
## Builds a loopable dance-ish WAV (kick / hat / bass / pad) for the Vinyl import path.


static func generate_wav_bytes(duration_sec: float = 30.0, bpm: float = 120.0, sample_rate: int = 22050) -> PackedByteArray:
	var seconds := clampf(duration_sec, 4.0, 90.0)
	var rate := maxi(8000, sample_rate)
	var n := int(seconds * float(rate))
	var pcm := PackedFloat32Array()
	pcm.resize(n)
	var beat := 60.0 / maxf(60.0, bpm)
	var phase_bass := 0.0
	var phase_pad := 0.0
	var phase_lead := 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = 0xC0FFEE ^ int(bpm * 100.0) ^ int(seconds * 10.0)

	# Minor pentatonic-ish degrees over A2.
	var bass_notes := [110.0, 130.81, 146.83, 164.81, 196.0, 220.0]
	var lead_notes := [440.0, 523.25, 587.33, 659.25, 783.99, 880.0]

	for i in n:
		var t := float(i) / float(rate)
		var beat_i := int(floor(t / beat))
		var beat_pos := fposmod(t, beat) / beat
		var bar := beat_i / 4

		# Kick on 1 and 3.
		var kick := 0.0
		if beat_i % 2 == 0:
			var kt := beat_pos * beat
			var kenv := exp(-kt * 18.0)
			var kfreq := lerpf(140.0, 45.0, clampf(kt * 10.0, 0.0, 1.0))
			kick = sin(TAU * kfreq * kt) * kenv * 0.75

		# Closed hat on off-beats + 16ths sprinkle.
		var hat := 0.0
		if beat_i % 2 == 1 or int(floor(beat_pos * 4.0)) % 2 == 1:
			var henv := exp(-beat_pos * beat * 40.0)
			hat = (rng.randf() * 2.0 - 1.0) * henv * 0.12

		# Bass: step every half-beat.
		var bnote: float = bass_notes[(beat_i / 2) % bass_notes.size()]
		phase_bass += TAU * bnote / float(rate)
		var benv := 0.55 if beat_pos < 0.55 else 0.2
		var bass := sin(phase_bass) * benv * 0.35
		bass += sin(phase_bass * 2.0) * benv * 0.08

		# Soft pad chord drone.
		var pnote: float = bass_notes[bar % bass_notes.size()] * 2.0
		phase_pad += TAU * pnote / float(rate)
		var pad := (sin(phase_pad) + 0.5 * sin(phase_pad * 1.5)) * 0.08

		# Lead blips every other bar.
		var lead := 0.0
		if bar % 2 == 1 and beat_i % 4 == 1:
			var lnote: float = lead_notes[(beat_i / 4) % lead_notes.size()]
			phase_lead += TAU * lnote / float(rate)
			var lenv := exp(-beat_pos * beat * 8.0)
			lead = sin(phase_lead) * lenv * 0.22

		var s := kick + hat + bass + pad + lead
		# Soft clip.
		s = tanhf(s * 1.15)
		pcm[i] = s

	return _pcm_to_wav(pcm, rate)


static func _pcm_to_wav(pcm: PackedFloat32Array, sample_rate: int) -> PackedByteArray:
	var n := pcm.size()
	var data_bytes := n * 2
	var out := PackedByteArray()
	out.resize(44 + data_bytes)
	# RIFF header
	_store_ascii(out, 0, "RIFF")
	_store_u32(out, 4, 36 + data_bytes)
	_store_ascii(out, 8, "WAVE")
	_store_ascii(out, 12, "fmt ")
	_store_u32(out, 16, 16) # PCM chunk size
	_store_u16(out, 20, 1) # audio format PCM
	_store_u16(out, 22, 1) # mono
	_store_u32(out, 24, sample_rate)
	_store_u32(out, 28, sample_rate * 2) # byte rate
	_store_u16(out, 32, 2) # block align
	_store_u16(out, 34, 16) # bits
	_store_ascii(out, 36, "data")
	_store_u32(out, 40, data_bytes)
	for i in n:
		var v := int(clampf(pcm[i], -1.0, 1.0) * 32767.0)
		out.encode_s16(44 + i * 2, v)
	return out


static func _store_ascii(buf: PackedByteArray, at: int, text: String) -> void:
	var bytes := text.to_ascii_buffer()
	for i in bytes.size():
		buf[at + i] = bytes[i]


static func _store_u16(buf: PackedByteArray, at: int, v: int) -> void:
	buf.encode_u16(at, v)


static func _store_u32(buf: PackedByteArray, at: int, v: int) -> void:
	buf.encode_u32(at, v)
