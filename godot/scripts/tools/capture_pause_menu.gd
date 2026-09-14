extends SceneTree
## Capture pause menu with Restart + confirm dialog.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var sm_boot: Node = get_root().get_node("SaveManager")
	sm_boot.call("mark_tutorial_seen", "introSeen")
	sm_boot.call("mark_tutorial_seen", "grazeSeen")
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] failed to load game err=", err)
		quit(1)
		return
	await process_frame
	await process_frame
	await process_frame
	await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no scene")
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
	game.call("_refresh_labels")
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")

	gs.set("is_paused", true)
	game.get("pause_layer").visible = true
	await process_frame
	await process_frame
	_save("pause_menu_restart")

	game.call("_on_restart_pressed")
	await process_frame
	await process_frame
	_save("pause_restart_confirm")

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
