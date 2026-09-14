extends SceneTree
## Capture Flash Safety early combo handoff (yellow orb + invuln overlap).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("mark_tutorial_seen", "introSeen")
	sm.call("mark_tutorial_seen", "grazeSeen")
	sm.call("unlock_node", "flash_unlock")
	sm.call("unlock_node", "unlock_beat_flash")
	sm.call("unlock_node", "flash_safety", 3)
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] load failed")
		quit(1)
		return
	for _i in 6:
		await process_frame
	var game := current_scene
	game.call("_on_run_started")
	var gs: Node = get_root().get_node("GameState")
	gs.set("is_paused", false)
	var start_ov = game.get("_start_overlay")
	if start_ov:
		start_ov.call("hide_overlay")
	var tut = game.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	game.set_process(false)
	var player = game.get("player")
	if player == null:
		player = game.get_node_or_null("Player")
	player.global_position = Vector2(640, 360)
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")

	# Simulate post-handoff: combo orb visible, overlap invuln active.
	game.set("_flash_left", 0.0)
	game.set("_combo_window_left", 0.45)
	game.set("_flash_invuln_overlap", 0.28)
	var vfx = game.get("skill_vfx")
	vfx.call("set_flash_phase", 0.0, 0.45, player.global_position)
	await process_frame
	await process_frame
	_save("flash_safety_combo_overlap")

	print("[capture] OK offset=", game.call("get_flash_safety_offset_sec"))
	quit(0)


func _save(name: String) -> void:
	var tex := get_root().get_viewport().get_texture()
	if tex == null:
		printerr("[capture] null tex")
		return
	var img: Image = tex.get_image()
	if img == null:
		printerr("[capture] null img")
		return
	var path := "/opt/cursor/artifacts/screenshots/%s.png" % name
	print("[capture] saved ", path, " err=", img.save_png(path))
