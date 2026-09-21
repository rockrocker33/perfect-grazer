extends SceneTree
## Capture music-select 3-disc carousel (active + ghost neighbors + cyan chevrons).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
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
	# Prefer mid index so both neighbors show when library is rich enough.
	var n: int = int(scene.call("get_track_count")) if scene.has_method("get_track_count") else 0
	if n >= 3:
		scene.call("select_index", 1)
	else:
		scene.call("select_index", 0)
	for _j in 12:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/music_select_carousel.png")
	img.save_png("/opt/cursor/artifacts/music_select_carousel.png")
	print(
		"[capture] music carousel OK tracks=", n,
		" neighbors=", scene.call("get_carousel_neighbor_count"),
		" active_scl=", scene.call("get_active_vinyl_scale"),
		" neigh_scl=", scene.call("get_neighbor_vinyl_scale"),
		" chevron_px=", scene.call("get_chevron_font_size")
	)
	quit(0)
