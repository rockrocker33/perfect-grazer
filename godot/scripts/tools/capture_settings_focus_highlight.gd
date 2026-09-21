extends SceneTree
## Capture Settings action-row keyboard focus highlight (ring-white + scale-105).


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
	for _j in 8:
		await process_frame
	menu.call("focus_settings_action_for_test", "achievements")
	for _k in 6:
		await process_frame
	if absf(float(menu.call("get_settings_action_scale", "achievements")) - 1.05) > 0.02:
		printerr("[capture] ach focus scale bad got=", menu.call("get_settings_action_scale", "achievements"))
		quit(1)
		return
	var ring: Color = menu.call("get_settings_action_border_color", "achievements")
	if ring.r < 0.9:
		printerr("[capture] ach focus white ring weak got=", ring)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settings_focus_highlight.png")
	img.save_png("/opt/cursor/artifacts/settings_focus_highlight.png")
	print(
		"[capture] settings focus highlight OK scale=", menu.call("get_settings_action_scale", "achievements"),
		" ring=", ring, " text=", menu.call("get_settings_action_text", "achievements")
	)
	quit(0)
