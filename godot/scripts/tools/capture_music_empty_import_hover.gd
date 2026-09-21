extends SceneTree
## Capture music-select empty IMPORT hover (cyan-600 + scale-105).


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
	var ms := current_scene
	if ms == null:
		printerr("[capture] no music select")
		quit(1)
		return
	ms.call("force_empty_for_test", true)
	for _j in 12:
		await process_frame
	if not bool(ms.call("is_empty_state_visible")):
		printerr("[capture] empty state not visible")
		quit(1)
		return
	ms.call("focus_empty_import_for_test")
	for _k in 6:
		await process_frame
	if absf(float(ms.call("get_empty_import_scale")) - 1.05) > 0.02:
		printerr("[capture] empty import scale bad got=", ms.call("get_empty_import_scale"))
		quit(1)
		return
	var bg: Color = ms.call("get_empty_import_bg_color")
	if bg.g < 0.55:
		printerr("[capture] empty import cyan-600 weak got=", bg)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/music_empty_import_hover.png")
	img.save_png("/opt/cursor/artifacts/music_empty_import_hover.png")
	print(
		"[capture] music empty import hover OK scale=", ms.call("get_empty_import_scale"),
		" bg=", bg, " text=", ms.call("get_empty_import_text")
	)
	quit(0)
