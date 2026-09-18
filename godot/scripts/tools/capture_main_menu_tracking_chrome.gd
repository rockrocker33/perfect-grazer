extends SceneTree
## Capture main-menu tracking chrome: SYSTEM READY 0.8em + row w-3/4 text-lg widest.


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
	menu.call("force_neon_z", true)
	menu.call("focus_menu_row_for_test", "start")
	for _j in 8:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/main_menu_tracking_chrome.png")
	img.save_png("/opt/cursor/artifacts/main_menu_tracking_chrome.png")
	print(
		"[capture] main menu tracking chrome OK sub=", menu.call("get_subtitle_text"),
		" sub_ls=", menu.call("get_subtitle_letter_spacing"),
		" row_w=", menu.call("get_menu_row_min_width"),
		" row_px=", menu.call("get_menu_row_font_size"),
		" row_ls=", menu.call("get_menu_row_letter_spacing"),
		" start=", menu.call("get_menu_row_text", "start")
	)
	quit(0)
