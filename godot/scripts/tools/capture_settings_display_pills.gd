extends SceneTree
## Capture Settings fullscreen ENABLED pill + resolution cyan selected pills.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("set_fullscreen", true)
	sm.call("set_resolution", "1920x1080")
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
	menu.call("_refresh_fullscreen_label")
	menu.call("_refresh_resolution_labels")
	for _k in 4:
		await process_frame
	var fs_on: Color = menu.call("get_fullscreen_pill_bg_color")
	if fs_on.g < 0.5:
		printerr("[capture] ENABLED pill cyan weak got=", fs_on)
		quit(1)
		return
	var res_sel: Color = menu.call("get_resolution_pill_bg_color", "1920x1080")
	if res_sel.g < 0.5:
		printerr("[capture] resolution selected cyan weak got=", res_sel)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settings_display_pills.png")
	img.save_png("/opt/cursor/artifacts/settings_display_pills.png")
	print(
		"[capture] settings display pills OK fs=", menu.call("get_fullscreen_label_text"),
		" fs_bg=", fs_on,
		" res=", menu.call("get_draft_resolution"),
		" res_bg=", res_sel
	)
	quit(0)
