extends SceneTree
## Capture music-select empty dashed NO AUDIO DATA chrome (Phaser MusicSelectMenu).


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
	if not bool(ms.call("has_empty_dashed_border")):
		printerr("[capture] empty dashed panel missing")
		quit(1)
		return
	if str(ms.call("get_empty_title_text")) != "NO AUDIO DATA":
		printerr("[capture] empty title bad got=", ms.call("get_empty_title_text"))
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/music_empty_dashed.png")
	img.save_png("/opt/cursor/artifacts/music_empty_dashed.png")
	print(
		"[capture] music empty dashed OK title=", ms.call("get_empty_title_text"),
		" import=", ms.call("get_empty_import_text"),
		" abort=", ms.call("get_empty_abort_text"),
		" border=", ms.call("get_empty_panel_border_color")
	)
	quit(0)
