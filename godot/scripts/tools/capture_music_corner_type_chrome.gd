extends SceneTree
## Capture music-select corner BACK/IMPORT chips + type badge.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("save_run_score", "neon_space", 12345, 42.0, true, 3)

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
	if scene.has_method("select_index"):
		scene.call("select_index", 0)
	for _j in 12:
		await process_frame
	var back_b: Color = scene.call("get_back_border_color")
	var imp_b: Color = scene.call("get_import_border_color")
	var type_txt := str(scene.call("get_type_badge_text"))
	if back_b.r < 0.7 or imp_b.g < 0.5 or type_txt != "DEFAULT_TRACK":
		printerr("[capture] corner/type chrome bad back=", back_b, " import=", imp_b, " type=", type_txt)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/music_corner_type_chrome.png")
	img.save_png("/opt/cursor/artifacts/music_corner_type_chrome.png")
	print(
		"[capture] corner/type OK back=", scene.call("get_back_text"),
		" import=", scene.call("get_import_text"),
		" type=", type_txt
	)
	quit(0)
