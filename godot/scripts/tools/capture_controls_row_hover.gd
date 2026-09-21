extends SceneTree
## Capture Controls ControlRow group-hover cyan-300 action label.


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
		printerr("[capture] no main menu")
		quit(1)
		return
	menu.call("_on_controls")
	for _k in 12:
		await process_frame
	if int(menu.call("get_controls_bind_chip_count")) < 4:
		printerr("[capture] controls not open chip_n=", menu.call("get_controls_bind_chip_count"))
		quit(1)
		return
	var row_n: int = int(menu.call("get_controls_row_count"))
	if row_n < 4:
		printerr("[capture] controls rows missing n=", row_n, " chips=", menu.call("get_controls_bind_chip_count"))
		quit(1)
		return
	menu.call("hover_controls_row_for_test", 0)
	for _m in 4:
		await process_frame
	if not bool(menu.call("is_controls_row_hovered", 0)):
		printerr("[capture] controls row hover meta not set rows=", row_n)
		quit(1)
		return
	var hover_c: Color = menu.call("get_controls_row_action_color", 0)
	if hover_c.g < 0.75:
		printerr("[capture] controls row hover cyan weak got=", hover_c, " rows=", row_n)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/controls_row_hover.png")
	img.save_png("/opt/cursor/artifacts/controls_row_hover.png")
	print("[capture] controls row hover OK color=", hover_c, " rows=", row_n)
	quit(0)
