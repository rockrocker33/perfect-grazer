extends SceneTree
## Capture quit ConfirmationModal danger CONFIRM selected (red-500 + scale-105).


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
	menu.call("open_quit_confirm_for_test")
	for _j in 8:
		await process_frame
	var dlg = menu.call("_find_quit_confirm")
	if dlg == null:
		printerr("[capture] quit confirm missing")
		quit(1)
		return
	dlg.call("select_confirm_for_test")
	for _k in 4:
		await process_frame
	var bg: Color = dlg.call("get_confirm_btn_bg_color")
	if bg.r < 0.85:
		printerr("[capture] red-500 weak got=", bg)
		quit(1)
		return
	if absf(float(dlg.call("get_confirm_btn_scale")) - 1.05) > 0.02:
		printerr("[capture] scale-105 bad got=", dlg.call("get_confirm_btn_scale"))
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/quit_confirm_selected.png")
	img.save_png("/opt/cursor/artifacts/quit_confirm_selected.png")
	print(
		"[capture] quit CONFIRM selected OK bg=", bg,
		" scale=", dlg.call("get_confirm_btn_scale")
	)
	quit(0)
