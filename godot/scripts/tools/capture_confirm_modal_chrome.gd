extends SceneTree
## Capture Phaser ConfirmationModal chrome: danger shell + [A/D] SELECT [J] CONFIRM.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")

	# Quit danger modal on main menu.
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
	menu.call("open_quit_confirm_for_test")
	for _j in 8:
		await process_frame
	_save("confirm_modal_quit_danger")
	print(
		"[capture] quit modal footer=", menu.call("get_quit_footer_text"),
		" border=", menu.call("get_quit_border_color")
	)

	# Pause restart confirm.
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("mark_tutorial_seen", "introSeen")
	sm.call("mark_tutorial_seen", "grazeSeen")
	err = change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _g in 12:
		await process_frame
	var root := current_scene
	if root == null:
		printerr("[capture] no game")
		quit(1)
		return
	var gs: Node = get_root().get_node("GameState")
	gs.set("is_paused", true)
	root.get("pause_layer").visible = true
	var tut = root.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	var start_ov = root.get("_start_overlay")
	if start_ov:
		start_ov.call("hide_overlay")
	root.set("_waiting_for_start", false)
	root.call("_on_restart_pressed")
	for _p in 8:
		await process_frame
	_save("confirm_modal_pause_restart")
	var dlg = root.get_node_or_null("PauseLayer/PauseConfirm")
	print(
		"[capture] pause modal footer=",
		dlg.call("get_footer_text") if dlg else "missing"
	)
	quit(0)


func _save(name: String) -> void:
	var tex := get_root().get_viewport().get_texture()
	if tex == null:
		printerr("[capture] null tex ", name)
		return
	var img: Image = tex.get_image()
	if img == null:
		printerr("[capture] null img ", name)
		return
	img.save_png("/opt/cursor/artifacts/screenshots/%s.png" % name)
	img.save_png("/opt/cursor/artifacts/%s.png" % name)
	print("[capture] saved ", name)
