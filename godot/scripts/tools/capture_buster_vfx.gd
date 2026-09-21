extends SceneTree
## Capture Overload Buster suck-in + mega laser juice + ship visual scale.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("mark_tutorial_seen", "introSeen")
	sm.call("mark_tutorial_seen", "grazeSeen")
	sm.call("unlock_node", "heat_capacity")
	sm.call("unlock_node", "overload_unlock")
	sm.call("unlock_node", "overload_buster")
	sm.call("unlock_node", "size_reduction", 2)
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] failed err=", err)
		quit(1)
		return
	for _i in 6:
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
	game.set("_waiting_for_start", false)
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")

	var player = game.get("player")
	player.call("apply_visual_scale", maxf(0.1, 1.0 - 2.0 * 0.1))
	player.call("revive", Vector2(640, 520))
	var heat = game.get("heat")
	heat.call("reset")
	heat.call("set_heat", 1000.0)
	var pool = game.get("bullet_pool")
	pool.call("clear_all")
	for i in 24:
		var ang := TAU * float(i) / 24.0
		var r := 160.0 + float(i % 5) * 40.0
		pool.call("fire", 640.0 + cos(ang) * r, 360.0 + sin(ang) * r, 90.0, 10.0, Color(1.0, 0.2, 0.1))

	# Absorb / suck-in frame.
	game.call("_cast_buster")
	await process_frame
	await process_frame
	_save("buster_suck_in")

	# Laser juice mid-beam.
	var bust = game.get("_buster")
	for _w in 80:
		await process_frame
		if bust != null and bool(bust.call("is_laser_phase")):
			break
	for _j in 12:
		await process_frame
	_save("buster_mega_laser")

	# Ship scale alone (stop buster, clear).
	if bust:
		bust.call("stop")
	pool.call("clear_all")
	heat.call("set_heat", 200.0)
	player.call("set_overload_visuals", false)
	player.call("set_heat_visuals", 200.0)
	player.call("revive", Vector2(640, 400))
	await process_frame
	_save("ship_visual_scale")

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
