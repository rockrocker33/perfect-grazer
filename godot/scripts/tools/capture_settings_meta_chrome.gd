extends SceneTree
## Capture Settings footer meta chrome (AUDIO_ENGINE / SYSTEM_RES / LOCALE / nav).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var sm: Node = get_root().get_node("SaveManager")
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
	menu.call("_refresh_settings_meta")
	for _k in 4:
		await process_frame
	if not bool(menu.call("has_settings_meta")):
		printerr("[capture] settings meta missing")
		quit(1)
		return
	var meta: String = str(menu.call("get_settings_meta_text"))
	if meta.find("AUDIO_ENGINE") < 0 or meta.find("1920x1080") < 0:
		printerr("[capture] settings meta bad got=", meta)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settings_meta_chrome.png")
	img.save_png("/opt/cursor/artifacts/settings_meta_chrome.png")
	print(
		"[capture] settings meta chrome OK text=", meta.replace("\n", " | "),
		" px=", menu.call("get_settings_meta_font_size"),
		" color=", menu.call("get_settings_meta_font_color")
	)
	quit(0)
