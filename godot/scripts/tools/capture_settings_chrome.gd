extends SceneTree
## Capture Settings panel SYSTEM SETTINGS + DISPLAY/AUDIO CONFIG chrome.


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
	img.save_png("/opt/cursor/artifacts/screenshots/settings_chrome.png")
	img.save_png("/opt/cursor/artifacts/settings_chrome.png")
	print(
		"[capture] settings chrome OK title=", menu.call("get_settings_title_text"),
		" title_px=", menu.call("get_settings_title_font_size"),
		" display=", menu.call("get_display_config_text"),
		" audio=", menu.call("get_audio_config_text")
	)
	quit(0)
