extends SceneTree
## Capture Settings ACHIEVEMENTS/CONTROLS/RESET + footer CONFIRM themed hover fills.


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
	for _j in 12:
		await process_frame

	menu.call("focus_settings_action_for_test", "achievements")
	for _a in 4:
		await process_frame
	var ach: Color = menu.call("get_settings_action_bg_color", "achievements")
	if absf(ach.r - 0.443) > 0.08 or ach.a < 0.2:
		printerr("[capture] ach yellow-900/30 weak got=", ach)
		quit(1)
		return
	var img_ach: Image = get_root().get_viewport().get_texture().get_image()
	img_ach.save_png("/opt/cursor/artifacts/screenshots/settings_achievements_hover.png")
	img_ach.save_png("/opt/cursor/artifacts/settings_achievements_hover.png")

	menu.call("focus_settings_action_for_test", "reset")
	for _r in 4:
		await process_frame
	var reset: Color = menu.call("get_settings_action_bg_color", "reset")
	if absf(reset.r - 0.863) > 0.08:
		printerr("[capture] reset red-600 weak got=", reset)
		quit(1)
		return
	var img_reset: Image = get_root().get_viewport().get_texture().get_image()
	img_reset.save_png("/opt/cursor/artifacts/screenshots/settings_reset_hover.png")
	img_reset.save_png("/opt/cursor/artifacts/settings_reset_hover.png")

	menu.call("focus_settings_action_for_test", "confirm")
	for _c in 4:
		await process_frame
	var conf: Color = menu.call("get_settings_action_bg_color", "confirm")
	if absf(conf.g - 0.714) > 0.08:
		printerr("[capture] confirm cyan-500 weak got=", conf)
		quit(1)
		return
	var img_conf: Image = get_root().get_viewport().get_texture().get_image()
	img_conf.save_png("/opt/cursor/artifacts/screenshots/settings_confirm_hover.png")
	img_conf.save_png("/opt/cursor/artifacts/settings_confirm_hover.png")

	print("[capture] settings action hover OK ach=", ach, " reset=", reset, " conf=", conf)
	quit(0)
