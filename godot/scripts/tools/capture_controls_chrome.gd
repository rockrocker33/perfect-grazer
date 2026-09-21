extends SceneTree
## Capture Phaser ControlsMenu chrome: CONTROLS CONFIGURATION + KEYBOARD/GAMEPAD + CLOSE.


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
	for _k in 10:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/controls_configuration.png")
	img.save_png("/opt/cursor/artifacts/controls_configuration.png")
	print(
		"[capture] controls chrome OK title=", menu.call("get_controls_title_text"),
		" title_px=", menu.call("get_controls_title_font_size"),
		" kb=", menu.call("get_controls_keyboard_header"),
		" pad=", menu.call("get_controls_gamepad_header"),
		" close=", menu.call("get_controls_close_text")
	)
	quit(0)
