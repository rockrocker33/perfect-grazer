extends SceneTree
## Capture Controls sticky chrome: header title+X, column glyphs, footer CLOSE.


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
	for _j in 4:
		await process_frame
	menu.call("_on_controls")
	for _k in 12:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/controls_header_chrome.png")
	img.save_png("/opt/cursor/artifacts/controls_header_chrome.png")
	print(
		"[capture] controls header chrome OK title=", menu.call("get_controls_title_text"),
		" title_px=", menu.call("get_controls_title_font_size"),
		" header_x=", menu.call("get_controls_header_close_text"),
		" w=", menu.call("get_controls_panel_width"),
		" kb=", menu.call("get_controls_keyboard_header"),
		" pad=", menu.call("get_controls_gamepad_header"),
		" close=", menu.call("get_controls_close_text")
	)
	quit(0)
