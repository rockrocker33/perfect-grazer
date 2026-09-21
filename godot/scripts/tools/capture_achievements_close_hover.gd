extends SceneTree
## Capture Achievements CLOSE yellow-500 hover.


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
	menu.call("open_achievements_for_test")
	for _j in 12:
		await process_frame
	if not bool(menu.call("is_achievements_open")):
		printerr("[capture] achievements not open")
		quit(1)
		return
	var idle: Color = menu.call("get_achievements_close_bg_color", false)
	if absf(idle.r - 0.792) > 0.05:
		printerr("[capture] CLOSE yellow-600 weak got=", idle)
		quit(1)
		return
	menu.call("hover_achievements_close_for_test")
	for _k in 4:
		await process_frame
	var hot: Color = menu.call("get_achievements_close_bg_color", false)
	if absf(hot.r - 0.918) > 0.05:
		printerr("[capture] CLOSE yellow-500 weak got=", hot)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/achievements_close_hover.png")
	img.save_png("/opt/cursor/artifacts/achievements_close_hover.png")
	print("[capture] achievements CLOSE hover OK idle=", idle, " hot=", hot)
	quit(0)
