extends Node
## Music playback + spectrum-driven beat events.
## Built-in tracks + user imports (Phaser MusicSelectMenu / MusicStorageManager).

signal audio_event(event_type: StringName, intensity: float)
signal track_started(track_id: String)
signal track_stopped
signal library_changed
signal music_loading_changed(loading: bool)

const BUILTIN := [
	{"id": "neon_space", "title": "01. NEON SPACE", "path": "res://assets/music/01.Neon Space.mp3", "bpm": 128, "type": "builtin"},
	{"id": "across_city", "title": "02. ACROSS THE CITY", "path": "res://assets/music/02.Across the city.mp3", "bpm": 120, "type": "builtin"},
	{"id": "tokkun99", "title": "03. TOKKUN99", "path": "res://assets/music/03.Tokkun99.mp3", "bpm": 140, "type": "builtin"},
]

const IMPORT_DIR := "user://music"
const LIBRARY_PATH := "user://music/library.json"
const _BpmDetector = preload("res://scripts/audio/bpm_detector.gd")

## Back-compat alias used by older callers.
const TRACKS := BUILTIN

var player: AudioStreamPlayer
var current_track_id: String = ""
var bpm: float = 120.0
var is_playing: bool = false

var _imports: Array = [] # Array[Dictionary]
var _spectrum: AudioEffectSpectrumAnalyzerInstance
var _last_kick := 0.0
var _last_hat := 0.0
var _last_pad := 0.0
var _last_vocal := 0.0
var _last_any := 0.0
var _last_fallback := 0.0
var _beat_accum := 0.0
var _energy_smooth := 0.0
var _stream_cache: Dictionary = {}
var _load_pending_id := ""


func _ready() -> void:
	player = AudioStreamPlayer.new()
	player.bus = "Music"
	add_child(player)
	var music_idx := AudioServer.get_bus_index("Music")
	if music_idx >= 0 and AudioServer.get_bus_effect_count(music_idx) > 0:
		_spectrum = AudioServer.get_bus_effect_instance(music_idx, 0) as AudioEffectSpectrumAnalyzerInstance
	DirAccess.make_dir_recursive_absolute(IMPORT_DIR)
	_load_library()


func get_tracks() -> Array:
	var out: Array = []
	for t in BUILTIN:
		out.append(t)
	for t in _imports:
		out.append(t)
	return out


func get_builtin_tracks() -> Array:
	return BUILTIN.duplicate(true)


func get_imported_tracks() -> Array:
	return _imports.duplicate(true)


func get_track(track_id: String) -> Dictionary:
	for t in get_tracks():
		if str(t.get("id", "")) == track_id:
			return t
	return {}


func find_next_track(track_id: String = "") -> Dictionary:
	## Phaser GameCanvas: title prefix "01." → "02." … (builtin numbered titles only).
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
	for t in BUILTIN:
		if str(t.get("title", "")).begins_with(next_prefix):
			return t
	return {}


func is_imported(track_id: String) -> bool:
	return str(get_track(track_id).get("type", "")) == "import"


func import_file(abs_path: String, title_override: String = "") -> Dictionary:
	## Copy an absolute file into user://music and register it.
	## BPM: WAV/MP3/OGG via BpmDetector (Phaser decodeAudioData + analyzeBPM).
	if abs_path.is_empty() or not FileAccess.file_exists(abs_path):
		return {}
	var ext := abs_path.get_extension().to_lower()
	if ext not in ["wav", "mp3", "ogg"]:
		push_warning("Unsupported music import: %s" % ext)
		return {}
	var base := abs_path.get_file().get_basename()
	var id := "import_%s_%d" % [_slug(base), Time.get_unix_time_from_system()]
	var dest := "%s/%s.%s" % [IMPORT_DIR, id, ext]
	var err := DirAccess.copy_absolute(abs_path, dest)
	if err != OK:
		# Fallback read/write copy.
		var bytes := FileAccess.get_file_as_bytes(abs_path)
		if bytes.is_empty():
			return {}
		var out := FileAccess.open(dest, FileAccess.WRITE)
		if out == null:
			return {}
		out.store_buffer(bytes)
	var bpm_est := _BpmDetector.from_file(dest)
	var entry := {
		"id": id,
		"title": title_override if title_override != "" else base,
		"path": dest,
		"bpm": bpm_est,
		"type": "import",
	}
	_imports.append(entry)
	_save_library()
	library_changed.emit()
	return entry


func import_wav_bytes(wav_bytes: PackedByteArray, title: String, bpm: float = 120.0) -> Dictionary:
	## Register a generated / in-memory WAV into user://music (Phaser forge → Vinyl).
	if wav_bytes.is_empty():
		return {}
	DirAccess.make_dir_recursive_absolute(IMPORT_DIR)
	var slug := _slug(title if title != "" else "forge")
	var id := "forge_%s_%d" % [slug, Time.get_unix_time_from_system()]
	var dest := "%s/%s.wav" % [IMPORT_DIR, id]
	var out := FileAccess.open(dest, FileAccess.WRITE)
	if out == null:
		return {}
	out.store_buffer(wav_bytes)
	out.close()
	var bpm_est := float(bpm)
	if bpm_est <= 1.0:
		bpm_est = _BpmDetector.from_wav_file(dest)
	var entry := {
		"id": id,
		"title": title if title != "" else "FORGE_%d" % Time.get_unix_time_from_system(),
		"path": dest,
		"bpm": bpm_est,
		"type": "import",
	}
	_imports.append(entry)
	_save_library()
	library_changed.emit()
	return entry


func remove_imported(track_id: String) -> bool:
	for i in _imports.size():
		var t: Dictionary = _imports[i]
		if str(t.get("id", "")) != track_id:
			continue
		var path := str(t.get("path", ""))
		if path.begins_with("user://") and FileAccess.file_exists(path):
			DirAccess.remove_absolute(path)
		_imports.remove_at(i)
		_save_library()
		if current_track_id == track_id:
			stop()
		library_changed.emit()
		return true
	return false


func play_track(track_id: String) -> void:
	var track := get_track(track_id)
	if track.is_empty():
		track = BUILTIN[0]
	var path := str(track.get("path", ""))
	if path != "" and _stream_cache.has(path):
		_apply_track_stream(track, _stream_cache[path] as AudioStream)
		return
	if _load_pending_id != "":
		_load_pending_id = str(track.id)
		return
	_load_pending_id = str(track.id)
	music_loading_changed.emit(true)
	call_deferred("_deferred_play_track", track_id)


func _deferred_play_track(track_id: String) -> void:
	var tid := track_id
	if _load_pending_id != "":
		tid = _load_pending_id
	_load_pending_id = ""
	var track := get_track(tid)
	if track.is_empty():
		track = BUILTIN[0]
	current_track_id = str(track.id)
	bpm = float(track.get("bpm", 120))
	var path := str(track.get("path", ""))
	var stream: AudioStream = null
	if path != "" and _stream_cache.has(path):
		stream = _stream_cache[path] as AudioStream
	elif path.begins_with("res://"):
		stream = load(path) as AudioStream
	elif FileAccess.file_exists(path):
		stream = _load_user_stream(path)
	if stream == null:
		music_loading_changed.emit(false)
		push_warning("Missing track: %s" % path)
		return
	if path != "":
		_stream_cache[path] = stream
	_apply_track_stream(track, stream)
	music_loading_changed.emit(false)


func _apply_track_stream(track: Dictionary, stream: AudioStream) -> void:
	if stream is AudioStreamMP3:
		(stream as AudioStreamMP3).loop = true
	elif stream is AudioStreamOggVorbis:
		(stream as AudioStreamOggVorbis).loop = true
	elif stream is AudioStreamWAV:
		(stream as AudioStreamWAV).loop_mode = AudioStreamWAV.LOOP_FORWARD
	player.stream = stream
	player.play()
	is_playing = true
	_last_any = Time.get_ticks_msec() / 1000.0
	GameState.set_track(current_track_id, str(track.title))
	track_started.emit(current_track_id)


func clear_stream_cache_for_test() -> void:
	_stream_cache.clear()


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


func _load_user_stream(path: String) -> AudioStream:
	var ext := path.get_extension().to_lower()
	var bytes := FileAccess.get_file_as_bytes(path)
	if bytes.is_empty():
		return null
	match ext:
		"mp3":
			var mp3 := AudioStreamMP3.new()
			mp3.data = bytes
			return mp3
		"ogg":
			var ogg := AudioStreamOggVorbis.load_from_buffer(bytes)
			return ogg
		"wav":
			# Prefer constructing from parsed header via temporary file load if possible.
			var wav := AudioStreamWAV.new()
			# Strip RIFF header — Godot expects raw PCM in .data for FORMAT_16_BITS.
			if bytes.size() > 44 and bytes[0] == 0x52:
				var channels := bytes.decode_u16(22)
				var rate := bytes.decode_u32(24)
				var bits := bytes.decode_u16(34)
				var data_off := 44
				var i := 12
				while i + 8 < bytes.size():
					var cid := String.chr(bytes[i]) + String.chr(bytes[i + 1]) + String.chr(bytes[i + 2]) + String.chr(bytes[i + 3])
					var sz := bytes.decode_u32(i + 4)
					if cid == "data":
						data_off = i + 8
						break
					i += 8 + sz
				wav.data = bytes.slice(data_off)
				wav.mix_rate = rate
				wav.stereo = channels > 1
				wav.format = AudioStreamWAV.FORMAT_8_BITS if bits <= 8 else AudioStreamWAV.FORMAT_16_BITS
				return wav
	return null


func _load_library() -> void:
	_imports.clear()
	if not FileAccess.file_exists(LIBRARY_PATH):
		return
	var f := FileAccess.open(LIBRARY_PATH, FileAccess.READ)
	if f == null:
		return
	var data = JSON.parse_string(f.get_as_text())
	if typeof(data) != TYPE_ARRAY:
		return
	for item in data:
		if typeof(item) != TYPE_DICTIONARY:
			continue
		var path := str(item.get("path", ""))
		if path.is_empty() or not FileAccess.file_exists(path):
			continue
		item["type"] = "import"
		_imports.append(item)


func _save_library() -> void:
	DirAccess.make_dir_recursive_absolute(IMPORT_DIR)
	var f := FileAccess.open(LIBRARY_PATH, FileAccess.WRITE)
	if f == null:
		return
	f.store_string(JSON.stringify(_imports, "\t"))


func _slug(text: String) -> String:
	var out := ""
	for c in text.to_lower():
		var ch := String(c)
		if ch >= "a" and ch <= "z" or ch >= "0" and ch <= "9":
			out += ch
		elif ch == " " or ch == "-" or ch == "_":
			out += "_"
	if out.is_empty():
		out = "track"
	return out.substr(0, 40)
