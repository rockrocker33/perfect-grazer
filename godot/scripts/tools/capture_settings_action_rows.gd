extends SceneTree
## Capture Settings ACHIEVEMENTS/CONTROLS/RESET bordered action-row chrome.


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
	for _j in 10:
		await process_frame
	var ach_b: Color = menu.call("get_settings_action_border_color", "achievements")
	if ach_b.r < 0.7:
		printerr("[capture] achievements yellow weak got=", ach_b)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settings_action_rows.png")
	img.save_png("/opt/cursor/artifacts/settings_action_rows.png")
	print(
		"[capture] settings action rows OK ach=", menu.call("get_settings_action_text", "achievements"),
		" ctrl=", menu.call("get_settings_action_text", "controls"),
		" reset=", menu.call("get_settings_action_text", "reset"),
		" border=", ach_b
	)
	quit(0)
