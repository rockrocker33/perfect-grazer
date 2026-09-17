extends SceneTree
## Capture music-select meta after MP3 import with auto BPM (not hardcoded 120).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	DirAccess.make_dir_recursive_absolute("/tmp/smoke_audio")
	var wav := "/tmp/smoke_audio/120bpm_click.wav"
	var mp3 := "/tmp/smoke_audio/120bpm_click.mp3"
	if not FileAccess.file_exists(mp3):
		var out: Array = []
		OS.execute(
			"ffmpeg",
			PackedStringArray(["-y", "-i", wav, "-codec:a", "libmp3lame", "-q:a", "4", mp3]),
			out,
			true,
			true
		)
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var music: Node = get_root().get_node("MusicController")
	for old_t in music.call("get_imported_tracks"):
		music.call("remove_imported", str(old_t.get("id", "")))
	var entry: Dictionary = music.call("import_file", mp3, "BPM Capture MP3")
	var bpm := float(entry.get("bpm", 0))
	print("[capture] imported MP3 bpm=", bpm, " id=", entry.get("id", ""))
	var err := change_scene_to_file("res://scenes/music_select.tscn")
	if err != OK:
		printerr("[capture] music select failed")
		quit(1)
		return
	for _i in 12:
		await process_frame
	var msel := current_scene
	if msel and msel.has_method("select_track_id_for_test"):
		msel.call("select_track_id_for_test", str(entry.get("id", "")))
	elif msel and msel.has_method("select_index"):
		# Walk to imported track (usually last).
		var n: int = int(msel.call("get_track_count"))
		msel.call("select_index", maxi(0, n - 1))
	for _j in 8:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/music_import_mp3_bpm.png")
	img.save_png("/opt/cursor/artifacts/music_import_mp3_bpm.png")
	print("[capture] MP3 auto BPM OK bpm=", bpm)
	quit(0 if absf(bpm - 120.0) <= 12.0 else 1)
