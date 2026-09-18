extends SceneTree
## Capture Settings AUDIO volume slider chrome (cyan mono + % + gray/cyan track).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("set_volume", "master", 42.0)
	sm.call("set_volume", "bgm", 33.0)
	sm.call("set_volume", "sfx", 55.0)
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
	menu.call("_refresh_volume_labels")
	for _k in 4:
		await process_frame
	var val: String = str(menu.call("get_volume_value_text", "master"))
	if not val.ends_with("%"):
		printerr("[capture] volume %% missing got=", val)
		quit(1)
		return
	var fill: Color = menu.call("get_volume_slider_fill_color", "master")
	if fill.g < 0.5:
		printerr("[capture] volume fill cyan weak got=", fill)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settings_volume_sliders.png")
	img.save_png("/opt/cursor/artifacts/settings_volume_sliders.png")
	print(
		"[capture] settings volume sliders OK master=", val,
		" bgm=", menu.call("get_volume_value_text", "bgm"),
		" sfx=", menu.call("get_volume_value_text", "sfx"),
		" fill=", fill
	)
	quit(0)
