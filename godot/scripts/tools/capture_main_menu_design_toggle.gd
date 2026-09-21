extends SceneTree
## Capture main-menu LEVEL DESIGN ↔ STAR MAP toggle slot (Phaser designMode).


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

	menu.call("set_design_mode_for_test", &"EDITOR")
	menu.call("focus_design_slot_for_test")
	for _j in 6:
		await process_frame
	var img_ed: Image = get_root().get_viewport().get_texture().get_image()
	img_ed.save_png("/opt/cursor/artifacts/screenshots/main_menu_design_level.png")
	img_ed.save_png("/opt/cursor/artifacts/main_menu_design_level.png")

	menu.call("set_design_mode_for_test", &"STARMAP")
	menu.call("focus_design_slot_for_test")
	for _k in 6:
		await process_frame
	var img_sm: Image = get_root().get_viewport().get_texture().get_image()
	img_sm.save_png("/opt/cursor/artifacts/screenshots/main_menu_design_starmap.png")
	img_sm.save_png("/opt/cursor/artifacts/main_menu_design_starmap.png")

	print(
		"[capture] design toggle OK editor=", menu.call("get_design_slot_text"),
		" (after starmap mode set)"
	)
	quit(0)
