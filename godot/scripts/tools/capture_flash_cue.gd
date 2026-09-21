extends SceneTree
## Capture Flash combo window cue screenshots (shrink ring + yellow orb).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var sm_boot: Node = get_root().get_node("SaveManager")
	sm_boot.call("mark_tutorial_seen", "introSeen")
	sm_boot.call("mark_tutorial_seen", "grazeSeen")
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] failed to load game scene err=", err)
		quit(1)
		return
	await process_frame
	await process_frame
	await process_frame
	await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no current scene")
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
	game.set_process(false)
	var player = game.get("player")
	if player == null:
		player = game.get_node_or_null("Player")
	var vfx = game.get("skill_vfx")
	if player == null or vfx == null:
		printerr("[capture] missing player/vfx player=", player, " vfx=", vfx)
		quit(1)
		return
	player.global_position = Vector2(640, 360)
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")

	vfx.call("set_flash_phase", 0.2, 0.0, player.global_position)
	await process_frame
	await process_frame
	_save_viewport("flash_cue_shrink_ring")

	vfx.call("set_flash_phase", 0.0, 0.5, player.global_position)
	await process_frame
	await process_frame
	_save_viewport("flash_cue_combo_orb")

	print("[capture] OK")
	quit(0)


func _save_viewport(name: String) -> void:
	var tex := get_root().get_viewport().get_texture()
	if tex == null:
		printerr("[capture] null viewport texture for ", name)
		return
	var img: Image = tex.get_image()
	if img == null:
		printerr("[capture] null viewport image for ", name)
		return
	var path := "/opt/cursor/artifacts/screenshots/%s.png" % name
	var err := img.save_png(path)
	print("[capture] saved ", path, " size=", img.get_width(), "x", img.get_height(), " err=", err)
