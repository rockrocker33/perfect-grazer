extends Node
## Procedural combat/UI SFX (Phaser MusicManager Tone.js stand-in).
## Generates short PCM clips at boot and plays them on the SFX bus.

const SAMPLE_RATE := 22050
const POOL_SIZE := 12

var play_counts: Dictionary = {}
var _streams: Dictionary = {} # id -> AudioStreamWAV
var _pool: Array[AudioStreamPlayer] = []
var _pool_i := 0
var _last_graze_ms := 0
var _last_ui_hover_ms := 0


func _ready() -> void:
	_build_library()
	for _i in POOL_SIZE:
		var p := AudioStreamPlayer.new()
		p.bus = "SFX"
		add_child(p)
		_pool.append(p)


func get_play_count(id: StringName) -> int:
	return int(play_counts.get(id, 0))


func reset_counts() -> void:
	play_counts.clear()


func play(id: StringName, pitch_scale: float = 1.0, volume_db: float = 0.0) -> void:
	var stream: AudioStreamWAV = _streams.get(id) as AudioStreamWAV
	if stream == null:
		return
	play_counts[id] = int(play_counts.get(id, 0)) + 1
	if _pool.is_empty():
		return
	var p: AudioStreamPlayer = _pool[_pool_i]
	_pool_i = (_pool_i + 1) % _pool.size()
	p.stop()
	p.stream = stream
	p.pitch_scale = clampf(pitch_scale, 0.5, 2.0)
	p.volume_db = volume_db
	p.play()


func play_graze() -> void:
	var now := Time.get_ticks_msec()
	if now - _last_graze_ms < 40:
		return
	_last_graze_ms = now
	play(&"graze", randf_range(0.92, 1.08), -4.0)


func play_plasma() -> void:
	play(&"plasma", 1.0, -2.0)


func play_flash() -> void:
	play(&"flash", 1.0, -3.0)


func play_freeze_start() -> void:
	play(&"freeze_start", 1.0, -6.0)


func play_freeze_shatter() -> void:
	play(&"freeze_shatter", 1.0, -4.0)


func play_ui_click() -> void:
	play(&"ui_click", 1.0, -8.0)


func play_ui_hover() -> void:
	var now := Time.get_ticks_msec()
	if now - _last_ui_hover_ms < 50:
		return
	_last_ui_hover_ms = now
	play(&"ui_hover", 1.0, -12.0)


func play_coin() -> void:
	play(&"coin", 1.0, -6.0)


func play_gem() -> void:
	play(&"gem", 1.0, -5.0)


func play_gear_up() -> void:
	play(&"gear_up", 1.0, -8.0)


func play_gear_down() -> void:
	play(&"gear_down", 1.0, -8.0)


func play_death() -> void:
	play(&"death", 1.0, -2.0)


func play_buster() -> void:
	play(&"buster", 0.9, 0.0)


func play_unlock() -> void:
	play(&"unlock", 1.0, -5.0)


func play_ui_tick() -> void:
	play(&"ui_tick", 1.0, -14.0)


func play_phase_chime() -> void:
	play(&"phase_chime", 1.0, -8.0)


func _build_library() -> void:
	_streams[&"graze"] = _noise_burst(0.09, 0.55, 2800.0, true)
	_streams[&"plasma"] = _mix([
		_tone(55.0, 0.28, 0.9, 0.002, 0.22, &"sine"),
		_noise_burst(0.16, 0.45, 2500.0, true),
		_tone(180.0, 0.12, 0.35, 0.001, 0.08, &"square"),
	])
	_streams[&"flash"] = _mix([
		_sweep(900.0, 180.0, 0.18, 0.55, &"saw"),
		_noise_burst(0.08, 0.25, 4000.0, true),
	])
	_streams[&"freeze_start"] = _mix([
		_noise_burst(0.55, 0.35, 1800.0, false),
		_sweep(1200.0, 220.0, 0.45, 0.25, &"sine"),
	])
	_streams[&"freeze_shatter"] = _mix([
		_tone(1046.0, 0.05, 0.4, 0.001, 0.04, &"triangle"),
		_tone(1318.0, 0.05, 0.35, 0.001, 0.04, &"triangle"),
		_tone(1568.0, 0.06, 0.3, 0.001, 0.05, &"triangle"),
		_noise_burst(0.08, 0.3, 5000.0, true),
	])
	_streams[&"ui_click"] = _mix([
		_tone(523.0, 0.05, 0.35, 0.001, 0.04, &"triangle"),
		_tone(698.0, 0.05, 0.28, 0.001, 0.04, &"triangle"),
	])
	_streams[&"ui_hover"] = _tone(1046.0, 0.03, 0.22, 0.001, 0.025, &"sine")
	_streams[&"coin"] = _mix([
		_tone(987.0, 0.04, 0.4, 0.001, 0.03, &"triangle"),
		_tone(1318.0, 0.05, 0.35, 0.001, 0.04, &"triangle"),
	])
	_streams[&"gem"] = _mix([
		_tone(1318.0, 0.04, 0.4, 0.001, 0.03, &"sine"),
		_tone(1760.0, 0.06, 0.32, 0.001, 0.05, &"sine"),
	])
	_streams[&"gear_up"] = _mix([
		_noise_burst(0.05, 0.3, 4200.0, true),
		_tone(880.0, 0.04, 0.25, 0.001, 0.03, &"square"),
	])
	_streams[&"gear_down"] = _mix([
		_noise_burst(0.06, 0.28, 1800.0, false),
		_tone(220.0, 0.06, 0.35, 0.001, 0.05, &"sine"),
	])
	_streams[&"death"] = _mix([
		_noise_burst(0.35, 0.7, 900.0, false),
		_sweep(400.0, 60.0, 0.4, 0.55, &"saw"),
	])
	_streams[&"buster"] = _mix([
		_tone(40.0, 0.5, 0.95, 0.001, 0.4, &"sine"),
		_noise_burst(0.35, 0.55, 1200.0, false),
		_tone(90.0, 0.25, 0.4, 0.001, 0.2, &"square"),
	])
	_streams[&"unlock"] = _mix([
		_tone(659.0, 0.08, 0.35, 0.001, 0.06, &"triangle"),
		_tone(880.0, 0.1, 0.3, 0.001, 0.08, &"triangle"),
		_tone(1174.0, 0.12, 0.28, 0.001, 0.1, &"triangle"),
	])
	_streams[&"ui_tick"] = _tone(1400.0, 0.018, 0.18, 0.001, 0.015, &"square")
	_streams[&"phase_chime"] = _mix([
		_tone(880.0, 0.06, 0.3, 0.001, 0.05, &"sine"),
		_tone(1320.0, 0.08, 0.22, 0.001, 0.06, &"sine"),
	])


func _tone(freq: float, dur: float, amp: float, attack: float, decay: float, wave: StringName) -> AudioStreamWAV:
	var n := maxi(1, int(dur * SAMPLE_RATE))
	var data := PackedByteArray()
	data.resize(n * 2)
	for i in n:
		var t := float(i) / float(SAMPLE_RATE)
		var env := _adsr(t, attack, decay, dur, amp)
		var phase := TAU * freq * t
		var s := 0.0
		match wave:
			&"square":
				s = 1.0 if sin(phase) >= 0.0 else -1.0
			&"saw":
				s = fposmod(freq * t, 1.0) * 2.0 - 1.0
			&"triangle":
				s = 1.0 - absf(fposmod(freq * t, 1.0) * 4.0 - 2.0)
			_:
				s = sin(phase)
		_write_s16(data, i, s * env)
	return _wav_from(data)


func _sweep(f0: float, f1: float, dur: float, amp: float, wave: StringName) -> AudioStreamWAV:
	var n := maxi(1, int(dur * SAMPLE_RATE))
	var data := PackedByteArray()
	data.resize(n * 2)
	var phase := 0.0
	for i in n:
		var u := float(i) / float(maxi(1, n - 1))
		var freq := lerpf(f0, f1, u)
		var env := amp * (1.0 - u) * (1.0 - u)
		phase += TAU * freq / float(SAMPLE_RATE)
		var s := 0.0
		match wave:
			&"saw":
				s = fposmod(phase / TAU, 1.0) * 2.0 - 1.0
			_:
				s = sin(phase)
		_write_s16(data, i, s * env)
	return _wav_from(data)


func _noise_burst(dur: float, amp: float, cutoff_hint: float, bright: bool) -> AudioStreamWAV:
	var n := maxi(1, int(dur * SAMPLE_RATE))
	var data := PackedByteArray()
	data.resize(n * 2)
	var prev := 0.0
	var alpha := clampf(cutoff_hint / 8000.0, 0.05, 0.95)
	if not bright:
		alpha = 1.0 - alpha
	for i in n:
		var t := float(i) / float(SAMPLE_RATE)
		var env := amp * exp(-t * (8.0 if bright else 4.0))
		var raw := randf_range(-1.0, 1.0)
		prev = prev + alpha * (raw - prev)
		_write_s16(data, i, prev * env)
	return _wav_from(data)


func _mix(parts: Array) -> AudioStreamWAV:
	var max_n := 0
	var pcm: Array[PackedByteArray] = []
	for p in parts:
		var w := p as AudioStreamWAV
		if w == null:
			continue
		pcm.append(w.data)
		max_n = maxi(max_n, w.data.size() / 2)
	var out := PackedByteArray()
	out.resize(max_n * 2)
	for i in max_n:
		var acc := 0.0
		for buf in pcm:
			if i * 2 + 1 >= buf.size():
				continue
			acc += float(buf.decode_s16(i * 2)) / 32767.0
		acc = clampf(acc, -1.0, 1.0)
		_write_s16(out, i, acc)
	return _wav_from(out)


func _adsr(t: float, attack: float, decay: float, dur: float, amp: float) -> float:
	if t < attack:
		return amp * (t / maxf(0.0001, attack))
	if t > dur:
		return 0.0
	var u := (t - attack) / maxf(0.0001, decay)
	return amp * exp(-u * 3.5)


func _write_s16(data: PackedByteArray, i: int, sample: float) -> void:
	var v := int(clampf(sample, -1.0, 1.0) * 32767.0)
	data.encode_s16(i * 2, v)


func _wav_from(data: PackedByteArray) -> AudioStreamWAV:
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = SAMPLE_RATE
	stream.stereo = false
	stream.data = data
	return stream
