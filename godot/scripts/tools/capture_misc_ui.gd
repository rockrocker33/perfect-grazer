extends SceneTree
## Capture matrix-rain starfield + main-menu quit confirm.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("mark_tutorial_seen", "introSeen")
	sm.call("mark_tutorial_seen", "grazeSeen")

	# Matrix rain in combat.
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game failed err=", err)
		quit(1)
		return
	for _i in 6:
		await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no game")
		quit(1)
		return
	game.call("_on_run_started")
	var gs: Node = get_root().get_node("GameState")
	gs.set("is_paused", false)
	var tut = game.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	var start_ov = game.get("_start_overlay")
	if start_ov:
		start_ov.call("hide_overlay")
	game.set("_waiting_for_start", false)
	var sf = game.get("starfield")
	if sf:
		sf.call("set_speed_boost", 1.6)
		sf.call("set_overload_mode", false)
	# Let rain drift a bit.
	for _w in 20:
		await process_frame
	_save("matrix_rain_starfield")

	# Overload grey rain.
	if sf:
		sf.call("set_overload_mode", true)
	for _w2 in 12:
		await process_frame
	_save("matrix_rain_overload")

	# Quit confirm on main menu.
	err = change_scene_to_file("res://scenes/main_menu.tscn")
	if err != OK:
		printerr("[capture] menu failed")
		quit(1)
		return
	for _m in 8:
		await process_frame
	var menu := current_scene
	menu.call("open_quit_confirm_for_test")
	await process_frame
	await process_frame
	_save("quit_confirm_dialog")

	print("[capture] OK")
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
	var path := "/opt/cursor/artifacts/screenshots/%s.png" % name
	print("[capture] saved ", path, " err=", img.save_png(path))
