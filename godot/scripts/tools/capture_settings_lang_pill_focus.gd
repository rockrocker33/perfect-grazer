extends SceneTree
## Capture Settings language pill focus (ring-white + scale-105 + gray-700).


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
	for _j in 8:
		await process_frame
	# Focus non-selected zh pill so gray-700 focus is obvious vs cyan selected EN.
	menu.call("focus_lang_pill_for_test", "zh")
	for _k in 6:
		await process_frame
	if absf(float(menu.call("get_lang_pill_scale", "zh")) - 1.05) > 0.02:
		printerr("[capture] zh focus scale bad got=", menu.call("get_lang_pill_scale", "zh"))
		quit(1)
		return
	var ring: Color = menu.call("get_lang_pill_border_color", "zh")
	if ring.r < 0.9:
		printerr("[capture] zh focus white ring weak got=", ring)
		quit(1)
		return
	var bg: Color = menu.call("get_lang_pill_bg_color", "zh")
	if bg.r < 0.15 or bg.g < 0.18:
		printerr("[capture] zh focus gray-700 weak got=", bg)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settings_lang_pill_focus.png")
	img.save_png("/opt/cursor/artifacts/settings_lang_pill_focus.png")
	print(
		"[capture] settings lang pill focus OK scale=", menu.call("get_lang_pill_scale", "zh"),
		" ring=", ring, " bg=", bg
	)
	quit(0)
