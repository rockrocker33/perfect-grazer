extends Node
## Music playback + spectrum-driven beat events.

signal audio_event(event_type: StringName, intensity: float)
signal track_started(track_id: String)
signal track_stopped

const TRACKS := [
	{"id": "neon_space", "title": "01. NEON SPACE", "path": "res://assets/music/01.Neon Space.mp3", "bpm": 128},
	{"id": "across_city", "title": "02. ACROSS THE CITY", "path": "res://assets/music/02.Across the city.mp3", "bpm": 120},
	{"id": "tokkun99", "title": "03. TOKKUN99", "path": "res://assets/music/03.Tokkun99.mp3", "bpm": 140},
]

var player: AudioStreamPlayer
var current_track_id: String = ""
var bpm: float = 120.0
var is_playing: bool = false

var _spectrum: AudioEffectSpectrumAnalyzerInstance
var _last_kick := 0.0
var _last_hat := 0.0
var _last_pad := 0.0
var _last_vocal := 0.0
var _last_any := 0.0
var _last_fallback := 0.0
var _beat_accum := 0.0
var _energy_smooth := 0.0


func _ready() -> void:
	player = AudioStreamPlayer.new()
	player.bus = "Music"
	add_child(player)
	var music_idx := AudioServer.get_bus_index("Music")
	if music_idx >= 0 and AudioServer.get_bus_effect_count(music_idx) > 0:
		_spectrum = AudioServer.get_bus_effect_instance(music_idx, 0) as AudioEffectSpectrumAnalyzerInstance


func get_tracks() -> Array:
	return TRACKS


func get_track(track_id: String) -> Dictionary:
	for t in TRACKS:
		if str(t.get("id", "")) == track_id:
			return t
	return {}


func find_next_track(track_id: String = "") -> Dictionary:
	## Phaser GameCanvas: title prefix "01." → "02." …
	var cur_id := track_id if track_id != "" else current_track_id
	var cur := get_track(cur_id)
	if cur.is_empty():
		return {}
	var title := str(cur.get("title", ""))
	var dot := title.find(".")
	if dot <= 0:
		return {}
	var num_str := title.substr(0, dot)
	if not num_str.is_valid_int():
		return {}
	var next_prefix := "%02d." % (int(num_str) + 1)
	for t in TRACKS:
		if str(t.get("title", "")).begins_with(next_prefix):
			return t
	return {}


func play_track(track_id: String) -> void:
	var track: Dictionary = {}
	for t in TRACKS:
		if t.id == track_id:
			track = t
			break
	if track.is_empty():
		track = TRACKS[0]
	current_track_id = track.id
	bpm = float(track.get("bpm", 120))
	var stream := load(track.path) as AudioStream
	if stream == null:
		push_warning("Missing track: %s" % track.path)
		return
	if stream is AudioStreamMP3:
		(stream as AudioStreamMP3).loop = true
	player.stream = stream
	player.play()
	is_playing = true
	_last_any = Time.get_ticks_msec() / 1000.0
	GameState.set_track(current_track_id, str(track.title))
	track_started.emit(current_track_id)


func stop() -> void:
	player.stop()
	is_playing = false
	track_stopped.emit()


func pause_music(paused: bool) -> void:
	player.stream_paused = paused


func _process(delta: float) -> void:
	if not is_playing or player.stream_paused:
		return
	_analyze_spectrum()
	_beat_accum += delta
	var beat_sec := 60.0 / maxf(bpm, 1.0)
	if _beat_accum >= beat_sec:
		_beat_accum -= beat_sec
		audio_event.emit(&"BEAT", 0.6)


func _analyze_spectrum() -> void:
	if _spectrum == null:
		return
	var now := Time.get_ticks_msec() / 1000.0
	var kick_m := _band(20.0, 120.0)
	var pad_m := _band(200.0, 500.0)
	var vocal_m := _band(700.0, 2000.0)
	var hat_m := _band(4000.0, 10000.0)
	_energy_smooth = lerpf(_energy_smooth, kick_m + pad_m * 0.5, 0.2)

	if kick_m > 0.08 and now - _last_kick > 0.28:
		_emit(&"KICK", clampf(kick_m * 4.0, 0.4, 1.5))
		_last_kick = now
	if pad_m > 0.05 and now - _last_pad > 0.22:
		_emit(&"PAD", clampf(pad_m * 5.0, 0.3, 1.2))
		_last_pad = now
	if vocal_m > 0.04 and now - _last_vocal > 0.35:
		_emit(&"VOCAL", clampf(vocal_m * 5.0, 0.3, 1.2))
		_last_vocal = now
	if hat_m > 0.03 and now - _last_hat > 0.12:
		_emit(&"HAT", clampf(hat_m * 6.0, 0.3, 1.0))
		_last_hat = now

	if now - _last_any > 2.0 and now - _last_fallback > 1.0:
		_emit(&"FALLBACK", 1.0)
		_last_fallback = now


func _band(from_hz: float, to_hz: float) -> float:
	var m: Vector2 = _spectrum.get_magnitude_for_frequency_range(from_hz, to_hz)
	return (m.x + m.y) * 0.5


func _emit(kind: StringName, intensity: float) -> void:
	_last_any = Time.get_ticks_msec() / 1000.0
	audio_event.emit(kind, intensity)


func get_energy() -> float:
	return _energy_smooth


func get_bands() -> PackedFloat32Array:
	## Kick / Pad / Vocal / Hat magnitudes for EQ HUD.
	if _spectrum == null:
		return PackedFloat32Array([0.0, 0.0, 0.0, 0.0])
	return PackedFloat32Array([
		_band(20.0, 120.0),
		_band(200.0, 500.0),
		_band(700.0, 2000.0),
		_band(4000.0, 10000.0),
	])
