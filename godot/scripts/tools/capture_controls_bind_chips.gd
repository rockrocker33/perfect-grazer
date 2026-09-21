extends SceneTree
## Capture ControlsMenu bordered keybind input chips (cyan highlight / gray idle).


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
	for _j in 6:
		await process_frame
	menu.call("_on_controls")
	for _k in 12:
		await process_frame
	var n: int = int(menu.call("get_controls_bind_chip_count"))
	if n < 8:
		printerr("[capture] bind chips missing n=", n)
		quit(1)
		return
	var hi: Color = menu.call("get_controls_bind_chip_border_color", true)
	if hi.b < 0.55:
		printerr("[capture] highlight chip cyan weak got=", hi)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/controls_bind_chips.png")
	img.save_png("/opt/cursor/artifacts/controls_bind_chips.png")
	print(
		"[capture] controls bind chips OK n=", n,
		" hi=", hi,
		" idle=", menu.call("get_controls_bind_chip_border_color", false),
		" txt=", menu.call("get_controls_highlight_bind_text")
	)
	quit(0)
