extends SceneTree
## Capture music-select HIGH SCORE | CLEAR! rounded-full stats pill.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("save_run_score", "neon_space", 1234567, 88.0, true, 3)
	var err := change_scene_to_file("res://scenes/music_select.tscn")
	if err != OK:
		printerr("[capture] music select load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var menu := current_scene
	if menu == null:
		printerr("[capture] no music select")
		quit(1)
		return
	# Prefer cleared neon_space if present.
	var tracks: Array = menu.get("_tracks") if menu.get("_tracks") != null else []
	for i in tracks.size():
		if str(tracks[i].get("id", "")) == "neon_space":
			menu.call("select_index", i)
			break
	for _j in 8:
		await process_frame
	if not bool(menu.call("has_stats_pill")):
		printerr("[capture] stats pill missing")
		quit(1)
		return
	var r: int = int(menu.call("get_stats_pill_corner_radius"))
	if r < 20:
		printerr("[capture] stats pill not rounded-full r=", r)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/music_stats_pill.png")
	img.save_png("/opt/cursor/artifacts/music_stats_pill.png")
	print(
		"[capture] music stats pill OK caption=", menu.call("get_high_score_caption"),
		" status=", menu.call("get_status_text"),
		" score=", menu.call("get_score_text"),
		" r=", r
	)
	quit(0)
