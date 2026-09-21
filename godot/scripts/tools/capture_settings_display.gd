extends SceneTree
## Capture Settings DISPLAY: ENABLED/DISABLED, resolution grid, BACK/CONFIRM footer.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	var sm: Node = get_root().get_node("SaveManager")
	lang.call("set_language", "en")
	sm.call("set_fullscreen", false)
	sm.call("set_resolution", "1920x1080")
	var err := change_scene_to_file("res://scenes/main_menu.tscn")
	if err != OK:
		printerr("[capture] main menu load failed")
		quit(1)
		return
	for _i in 16:
		await process_frame
	var menu := current_scene
	if menu == null:
		printerr("[capture] no menu")
		quit(1)
		return
	menu.call("open_settings_for_test")
	for _j in 8:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settings_display_enabled.png")
	img.save_png("/opt/cursor/artifacts/settings_display_enabled.png")
	print(
		"[capture] settings display OK fullscreen=", menu.call("get_fullscreen_label_text"),
		" res_hdr=", menu.call("get_resolution_header_text"),
		" confirm=", menu.call("get_confirm_button_text")
	)

	menu.call("select_resolution_for_test", "2560x1440")
	for _k in 4:
		await process_frame
	img = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settings_resolution_confirm.png")
	img.save_png("/opt/cursor/artifacts/settings_resolution_confirm.png")
	print(
		"[capture] settings resolution draft=", menu.call("get_draft_resolution"),
		" confirm=", menu.call("get_confirm_button_text")
	)
	quit(0)
