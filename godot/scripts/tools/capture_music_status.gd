extends SceneTree
## Capture music-select CLEAR! / FAILED status badges.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	var sm: Node = get_root().get_node("SaveManager")
	lang.call("set_language", "zh")
	var err := change_scene_to_file("res://scenes/music_select.tscn")
	if err != OK:
		printerr("[capture] music select load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var scene := current_scene
	if scene == null:
		printerr("[capture] no scene")
		quit(1)
		return
	# Prefer an uncleared track for FAILED shot.
	var count: int = int(scene.call("get_track_count"))
	var fail_idx := 0
	for i in count:
		scene.call("select_index", i)
		await process_frame
		if not bool(scene.call("is_track_cleared")):
			fail_idx = i
			break
	scene.call("select_index", fail_idx)
	for _j in 20:
		await process_frame
	var img_fail: Image = get_root().get_viewport().get_texture().get_image()
	var path_fail := "/opt/cursor/artifacts/screenshots/music_select_failed_zh.png"
	var save_fail := img_fail.save_png(path_fail)
	if save_fail != OK:
		printerr("[capture] FAILED save failed ", save_fail)
		quit(1)
		return
	# Seed CLEAR! on the same track and refresh.
	var music: Node = get_root().get_node("MusicController")
	var tracks: Array = music.call("get_tracks")
	var tid := str(tracks[fail_idx].get("id", "neon_space"))
	sm.call("save_run_score", tid, 8888, 60.0, true, 3)
	scene.call("select_index", fail_idx)
	for _k in 25:
		await process_frame
	var img_clear: Image = get_root().get_viewport().get_texture().get_image()
	var path_clear := "/opt/cursor/artifacts/screenshots/music_select_clear_zh.png"
	var save_clear := img_clear.save_png(path_clear)
	if save_clear != OK:
		printerr("[capture] CLEAR save failed ", save_clear)
		quit(1)
		return
	print(
		"[capture] wrote ",
		path_fail,
		" + ",
		path_clear,
		" status=",
		scene.call("get_status_text"),
		" cleared=",
		scene.call("is_track_cleared")
	)
	quit(0)
