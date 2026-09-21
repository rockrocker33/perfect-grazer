extends Node
## Procedural combat/UI SFX (Phaser MusicManager Tone.js stand-in).
## Multi-layer PCM clips baked at boot; played on the SFX bus.

const SAMPLE_RATE := 22050
const POOL_SIZE := 14

var play_counts: Dictionary = {}
var _streams: Dictionary = {} # id -> AudioStreamWAV
var _pool: Array[AudioStreamPlayer] = []
var _pool_i := 0
var _last_graze_ms := 0
var _last_ui_hover_ms := 0
var _last_tick_ms := 0
var _tick_step := 0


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
	_tick_step = 0


func has_stream(id: StringName) -> bool:
	return _streams.has(id)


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
	p.pitch_scale = clampf(pitch_scale, 0.45, 2.2)
	p.volume_db = volume_db
	p.play()


func play_graze() -> void:
	var now := Time.get_ticks_msec()
	if now - _last_graze_ms < 40:
		return
	_last_graze_ms = now
	play(&"graze", randf_range(0.94, 1.08), -3.0)


func play_plasma() -> void:
	play(&"plasma", 1.0, -1.5)


func play_flash() -> void:
	play(&"flash", 1.0, -2.5)


func play_time_glitch() -> void:
	## Phaser playTimeGlitchSound — clear cinematic time freeze.
	play(&"time_glitch", 1.0, -2.0)


func play_freeze_start() -> void:
	play(&"freeze_start", 1.0, -5.0)


func play_freeze_shatter() -> void:
	play(&"freeze_shatter", 1.0, -3.5)


func play_massive_shatter() -> void:
	## Phaser playMassiveShatterSound — boss clear explosion.
	play(&"massive_shatter", 1.0, -1.0)


func play_ui_click() -> void:
	play(&"ui_click", 1.0, -8.0)


func play_ui_hover() -> void:
	var now := Time.get_ticks_msec()
	if now - _last_ui_hover_ms < 50:
		return
	_last_ui_hover_ms = now
	play(&"ui_hover", 1.0, -11.0)


func play_ui_swipe() -> void:
	play(&"ui_swipe", 1.0, -10.0)


func play_menu_select() -> void:
	## Phaser playMenuSelect — brighter hover blip used on settlement phase edges.
	play(&"menu_select", 1.0, -9.0)


func play_power_up() -> void:
	## Phaser playPowerUp — rising FM-ish sting when resource phase completes.
	play(&"power_up", 1.0, -6.0)


func play_heat_level_up() -> void:
	## Phaser playHeatLevelUp — FM C4 sting when heat crosses a 100-pt segment.
	play(&"heat_level_up", 1.0, -5.0)


func play_electric_spark() -> void:
	## Phaser playElectricSpark — NoiseSynth + Distortion, 16n/32n random.
	var long_burst := randf() > 0.5
	var id: StringName = &"electric_spark_long" if long_burst else &"electric_spark"
	var pitch := 1.0 if long_burst else 1.28
	# Phaser uiSparks.volume = -12 but Distortion(0.2) lifts presence; sit louder.
	play(id, pitch, -7.0)


func play_coin() -> void:
	play(&"coin", 1.0, -6.0)


func play_gem() -> void:
	play(&"gem", 1.0, -5.0)


func play_gear_up() -> void:
	play(&"gear_up", 1.0, -7.0)


func play_gear_down() -> void:
	play(&"gear_down", 1.0, -7.0)


func play_death() -> void:
	play(&"death", 1.0, -1.5)


func play_buster() -> void:
	play(&"buster", 0.92, 0.0)


func play_unlock() -> void:
	play(&"unlock", 1.0, -5.0)


func play_ui_tick() -> void:
	## Phaser playUiTick — short C7 blip; walk pitch slightly while cascading.
	var now := Time.get_ticks_msec()
	if now - _last_tick_ms < 35:
		return
	_last_tick_ms = now
	var pitch := 1.0 + float(_tick_step % 5) * 0.035
	_tick_step += 1
	play(&"ui_tick", pitch, -13.0)


func play_phase_chime() -> void:
	play(&"phase_chime", 1.0, -7.0)


func _build_library() -> void:
	# Graze: pink hit → white crisp (+0.1s) → brown rumble (+0.2s), baked.
	_streams[&"graze"] = _mix_at([
		{"stream": _noise_burst(0.10, 0.70, 3200.0, true), "delay": 0.0},
		{"stream": _noise_burst(0.18, 0.55, 5200.0, true), "delay": 0.10},
		{"stream": _noise_burst(0.40, 0.45, 700.0, false), "delay": 0.20},
	])
	# Plasma: membrane kick + highpass zap + metallic crackle.
	_streams[&"plasma"] = _mix_at([
		{"stream": _tone(55.0, 0.32, 0.95, 0.001, 0.28, &"sine"), "delay": 0.0},
		{"stream": _tone(90.0, 0.18, 0.35, 0.001, 0.14, &"sine"), "delay": 0.0},
		{"stream": _noise_burst(0.14, 0.55, 3200.0, true), "delay": 0.01},
		{"stream": _metal_clink(110.0, 0.12, 0.40), "delay": 0.02},
	])
	# Flash: upward zip + opening noise void.
	_streams[&"flash"] = _mix_at([
		{"stream": _sweep(80.0, 1400.0, 0.26, 0.65, &"saw"), "delay": 0.0},
		{"stream": _sweep(200.0, 6000.0, 0.22, 0.30, &"sine"), "delay": 0.02},
		{"stream": _noise_burst(0.12, 0.35, 4500.0, true), "delay": 0.04},
	])
	# Time glitch: pink-noise crush + zap (Phaser clear freeze).
	_streams[&"time_glitch"] = _mix_at([
		{"stream": _noise_burst(0.35, 0.55, 1800.0, false), "delay": 0.0},
		{"stream": _tone(1046.5, 0.04, 0.35, 0.001, 0.03, &"square"), "delay": 0.10},
		{"stream": _tone(523.25, 0.03, 0.28, 0.001, 0.025, &"square"), "delay": 0.15},
		{"stream": _sweep(2400.0, 180.0, 0.22, 0.25, &"saw"), "delay": 0.05},
	])
	# Freeze start: long filtered noise + falling sine.
	_streams[&"freeze_start"] = _mix_at([
		{"stream": _noise_burst(0.70, 0.40, 1600.0, false), "delay": 0.0},
		{"stream": _sweep(1600.0, 180.0, 0.55, 0.30, &"sine"), "delay": 0.05},
	])
	# Freeze shatter: clustered glass hits.
	_streams[&"freeze_shatter"] = _mix_at([
		{"stream": _tone(1046.5, 0.04, 0.42, 0.001, 0.035, &"triangle"), "delay": 0.0},
		{"stream": _tone(1318.5, 0.04, 0.36, 0.001, 0.035, &"triangle"), "delay": 0.0},
		{"stream": _tone(1568.0, 0.04, 0.30, 0.001, 0.035, &"triangle"), "delay": 0.0},
		{"stream": _tone(1975.5, 0.035, 0.28, 0.001, 0.03, &"triangle"), "delay": 0.03},
		{"stream": _tone(2349.0, 0.035, 0.24, 0.001, 0.03, &"triangle"), "delay": 0.06},
		{"stream": _tone(1760.0, 0.04, 0.22, 0.001, 0.035, &"triangle"), "delay": 0.10},
		{"stream": _tone(2637.0, 0.03, 0.20, 0.001, 0.025, &"sine"), "delay": 0.15},
		{"stream": _noise_burst(0.07, 0.25, 6000.0, true), "delay": 0.0},
	])
	# Massive shatter: Phaser MetalSynth C6/E6/G6 cluster + boom (boss clear).
	_streams[&"massive_shatter"] = _mix_at([
		{"stream": _noise_burst(0.35, 0.85, 900.0, false), "delay": 0.0},
		{"stream": _tone(55.0, 0.45, 0.90, 0.001, 0.40, &"sine"), "delay": 0.0},
		{"stream": _tone(1046.5, 0.06, 0.55, 0.001, 0.05, &"triangle"), "delay": 0.0},
		{"stream": _tone(1318.5, 0.06, 0.48, 0.001, 0.05, &"triangle"), "delay": 0.0},
		{"stream": _tone(1568.0, 0.05, 0.42, 0.001, 0.045, &"triangle"), "delay": 0.0},
		{"stream": _tone(1975.5, 0.04, 0.36, 0.001, 0.035, &"triangle"), "delay": 0.03},
		{"stream": _tone(2349.0, 0.04, 0.30, 0.001, 0.035, &"triangle"), "delay": 0.06},
		{"stream": _tone(1760.0, 0.05, 0.28, 0.001, 0.04, &"triangle"), "delay": 0.10},
		{"stream": _tone(2637.0, 0.04, 0.26, 0.001, 0.03, &"sine"), "delay": 0.15},
		{"stream": _noise_burst(0.12, 0.45, 5500.0, true), "delay": 0.02},
		{"stream": _sweep(900.0, 120.0, 0.35, 0.40, &"saw"), "delay": 0.04},
	])
	# UI confirm: soft Sus4 (C5+F5).
	_streams[&"ui_click"] = _mix([
		_tone(523.25, 0.06, 0.32, 0.002, 0.05, &"triangle"),
		_tone(698.46, 0.06, 0.28, 0.002, 0.05, &"triangle"),
	])
	# UI hover: bright FM-ish ping (approx via sine+square mix).
	_streams[&"ui_hover"] = _mix([
		_tone(1046.5, 0.035, 0.22, 0.001, 0.03, &"sine"),
		_tone(2093.0, 0.02, 0.08, 0.001, 0.015, &"square"),
	])
	_streams[&"ui_swipe"] = _tone(1046.5, 0.05, 0.28, 0.002, 0.04, &"triangle")
	_streams[&"menu_select"] = _mix([
		_tone(1568.0, 0.03, 0.28, 0.001, 0.025, &"sine"),
		_tone(3136.0, 0.02, 0.10, 0.001, 0.015, &"square"),
	])
	# Coin: B5 → E6 arcade double ping.
	_streams[&"coin"] = _mix_at([
		{"stream": _tone(987.77, 0.05, 0.42, 0.002, 0.04, &"triangle"), "delay": 0.0},
		{"stream": _tone(1318.5, 0.06, 0.36, 0.002, 0.05, &"triangle"), "delay": 0.05},
	])
	_streams[&"gem"] = _mix_at([
		{"stream": _tone(2093.0, 0.04, 0.38, 0.001, 0.03, &"sine"), "delay": 0.0},
		{"stream": _tone(2637.0, 0.05, 0.30, 0.001, 0.04, &"sine"), "delay": 0.04},
		{"stream": _noise_burst(0.04, 0.18, 7000.0, true), "delay": 0.02},
	])
	_streams[&"gear_up"] = _mix_at([
		{"stream": _noise_burst(0.06, 0.35, 4500.0, true), "delay": 0.0},
		{"stream": _metal_clink(880.0, 0.05, 0.30), "delay": 0.02},
	])
	_streams[&"gear_down"] = _mix_at([
		{"stream": _noise_burst(0.07, 0.30, 1600.0, false), "delay": 0.0},
		{"stream": _tone(196.0, 0.07, 0.38, 0.001, 0.06, &"sine"), "delay": 0.01},
	])
	_streams[&"death"] = _mix([
		_noise_burst(0.40, 0.75, 850.0, false),
		_sweep(420.0, 55.0, 0.45, 0.60, &"saw"),
	])
	_streams[&"buster"] = _mix_at([
		{"stream": _tone(36.0, 0.55, 1.0, 0.001, 0.45, &"sine"), "delay": 0.0},
		{"stream": _noise_burst(0.40, 0.60, 1100.0, false), "delay": 0.0},
		{"stream": _tone(85.0, 0.28, 0.45, 0.001, 0.22, &"square"), "delay": 0.03},
		{"stream": _sweep(200.0, 60.0, 0.35, 0.35, &"saw"), "delay": 0.05},
	])
	_streams[&"unlock"] = _mix_at([
		{"stream": _tone(659.25, 0.08, 0.34, 0.001, 0.06, &"triangle"), "delay": 0.0},
		{"stream": _tone(880.0, 0.10, 0.30, 0.001, 0.08, &"triangle"), "delay": 0.06},
		{"stream": _tone(1174.7, 0.12, 0.26, 0.001, 0.10, &"triangle"), "delay": 0.12},
	])
	# Ui tick: very short bright blip (Phaser C7 / 64n).
	_streams[&"ui_tick"] = _mix([
		_tone(2093.0, 0.016, 0.22, 0.0005, 0.012, &"sine"),
		_tone(4186.0, 0.010, 0.08, 0.0005, 0.008, &"square"),
	])
	_streams[&"phase_chime"] = _mix([
		_tone(880.0, 0.07, 0.30, 0.001, 0.055, &"sine"),
		_tone(1320.0, 0.09, 0.22, 0.001, 0.07, &"sine"),
	])
	# Power-up: rising FM-ish sting + sparkle.
	_streams[&"power_up"] = _mix_at([
		{"stream": _sweep(260.0, 780.0, 0.28, 0.45, &"saw"), "delay": 0.0},
		{"stream": _tone(1046.5, 0.08, 0.28, 0.001, 0.06, &"sine"), "delay": 0.12},
		{"stream": _noise_burst(0.06, 0.22, 5500.0, true), "delay": 0.14},
	])
	# Heat level-up: Phaser revSynth FM C4 ("2n") — saw carrier + sine mod harmonic.
	_streams[&"heat_level_up"] = _mix_at([
		{"stream": _tone(261.63, 0.55, 0.58, 0.01, 0.48, &"saw"), "delay": 0.0},
		{"stream": _tone(523.25, 0.40, 0.32, 0.08, 0.32, &"sine"), "delay": 0.0},
		{"stream": _tone(784.0, 0.22, 0.14, 0.05, 0.18, &"sine"), "delay": 0.04},
	])
	# Electric spark: Phaser uiSparks NoiseSynth (white, short decay, HP ~3k) + Distortion.
	# Short ≈ 32n, long ≈ 16n with a second crackle tick.
	_streams[&"electric_spark"] = _mix([
		_noise_burst(0.07, 0.95, 3200.0, true),
		_tone(4800.0, 0.028, 0.45, 0.001, 0.022, &"square"),
	])
	_streams[&"electric_spark_long"] = _mix_at([
		{"stream": _noise_burst(0.11, 1.0, 2800.0, true), "delay": 0.0},
		{"stream": _tone(3900.0, 0.045, 0.5, 0.001, 0.035, &"square"), "delay": 0.0},
		{"stream": _noise_burst(0.05, 0.7, 5500.0, true), "delay": 0.045},
	])


func _metal_clink(freq: float, dur: float, amp: float) -> AudioStreamWAV:
	return _mix([
		_tone(freq, dur, amp, 0.001, dur * 0.85, &"square"),
		_tone(freq * 2.7, dur * 0.7, amp * 0.45, 0.001, dur * 0.6, &"triangle"),
		_noise_burst(dur * 0.5, amp * 0.25, 5000.0, true),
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
	var entries: Array = []
	for p in parts:
		entries.append({"stream": p, "delay": 0.0})
	return _mix_at(entries)


func _mix_at(parts: Array) -> AudioStreamWAV:
	## Mix AudioStreamWAV clips with optional start delays (seconds).
	var max_n := 0
	var layers: Array[Dictionary] = []
	for p in parts:
		var w: AudioStreamWAV = p.get("stream") as AudioStreamWAV
		if w == null:
			continue
		var delay_n := int(float(p.get("delay", 0.0)) * SAMPLE_RATE)
		layers.append({"data": w.data, "delay": delay_n})
		max_n = maxi(max_n, delay_n + w.data.size() / 2)
	var out := PackedByteArray()
	out.resize(maxi(1, max_n) * 2)
	for i in max_n:
		var acc := 0.0
		for layer in layers:
			var di: int = i - int(layer.delay)
			if di < 0:
				continue
			var buf: PackedByteArray = layer.data
			if di * 2 + 1 >= buf.size():
				continue
			acc += float(buf.decode_s16(di * 2)) / 32767.0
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
