extends SceneTree
## Capture Settings language EN/中文/日本語 cyan selected pills.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/main_menu.tscn")
	if err != OK:
		printerr("[capture] main menu load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var menu := current_scene
	if menu == null:
		printerr("[capture] no menu")
		quit(1)
		return
	menu.call("open_settings_for_test")
	for _j in 10:
		await process_frame
	menu.call("_refresh_lang_pill_chrome")
	for _k in 4:
		await process_frame
	var en_bg: Color = menu.call("get_lang_pill_bg_color", "en")
	if en_bg.g < 0.5 or en_bg.b < 0.6:
		printerr("[capture] EN pill cyan weak got=", en_bg)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settings_lang_pills.png")
	img.save_png("/opt/cursor/artifacts/settings_lang_pills.png")
	print(
		"[capture] settings lang pills OK en_bg=", en_bg,
		" en_border=", menu.call("get_lang_pill_border_color", "en"),
		" zh_idle=", menu.call("get_lang_pill_bg_color", "zh")
	)
	quit(0)
