extends SceneTree
## Capture main-menu justify-between accent rows (caption left, trailing icon right).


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
	menu.call("set_design_mode_for_test", &"EDITOR")
	menu.call("focus_menu_row_for_test", "start")
	for _j in 8:
		await process_frame
	if not bool(menu.call("get_menu_row_is_justify_between", "start")):
		printerr("[capture] start expect justify-between")
		quit(1)
		return
	var start_b: Color = menu.call("get_menu_row_border_color", "start")
	if start_b.b < 0.7:
		printerr("[capture] start accent weak got=", start_b)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/main_menu_accent_rows.png")
	img.save_png("/opt/cursor/artifacts/main_menu_accent_rows.png")
	img.save_png("/opt/cursor/artifacts/main_menu_justify_between.png")
	print(
		"[capture] accent rows OK start=", menu.call("get_menu_row_text", "start"),
		" design=", menu.call("get_menu_row_text", "design"),
		" settings=", menu.call("get_menu_row_text", "settings"),
		" quit=", menu.call("get_menu_row_text", "quit"),
		" justify=", menu.call("get_menu_row_is_justify_between", "start"),
		" border=", start_b,
		" nudge=", menu.call("get_menu_row_nudge", "start"),
		" scale=", menu.call("get_menu_row_scale", "start"),
		" rot=", menu.call("get_menu_row_icon_rotation", "start")
	)
	quit(0)
