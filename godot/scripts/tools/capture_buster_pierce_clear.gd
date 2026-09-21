extends SceneTree
## Capture Overload Buster pierce-laser clear (beam extended past boss).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm = get_root().get_node("SaveManager")
	var tuts = sm.get("tutorials")
	tuts["settlementGuideSeen"] = true
	tuts["introSeen"] = true
	tuts["grazeSeen"] = true
	sm.set("tutorials", tuts)
	sm.call("unlock_node", "heat_unlock")
	sm.call("unlock_node", "heat_capacity", 8)
	sm.call("unlock_node", "overload_unlock")
	sm.call("unlock_node", "overload_buster")
	change_scene_to_file("res://scenes/game.tscn")
	for _i in 12:
		await process_frame
	var game = current_scene
	game.call("_on_run_started")
	get_root().get_node("GameState").set("is_paused", false)
	var start = game.get("_start_overlay")
	if start:
		start.call("hide_overlay")
	var tut = game.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	game.set("_waiting_for_start", false)
	var player = game.get_node("Player")
	player.global_position = Vector2(640, 520)
	player.visible = true
	player.set("is_disabled", true)
	var bw = game.get("_boss_widget")
	bw.call("reset_visual")
	bw.set("_intro_t", 1.0)
	bw.set("_bar_width", 380.0)
	bw.call("set_clear_progress", 3000.0, 3000.0)
	var heat = game.get("heat")
	heat.call("reset")
	heat.call("set_heat", 1000.0)
	var pool = game.get("bullet_pool")
	for i in 16:
		var ang := TAU * float(i) / 16.0
		pool.call("fire", 640.0 + cos(ang) * 180.0, 400.0 + sin(ang) * 120.0, 90.0, 20.0, Color(1.0, 0.25, 0.1))
	game.call("_cast_buster")
	var bust = game.get("_buster")
	var laser_dl: int = Time.get_ticks_msec() + 1500
	while Time.get_ticks_msec() < laser_dl:
		await process_frame
		if bust != null and bool(bust.call("is_laser_phase")):
			break
	game.set("_game_over", false)
	game.set("_level_clearing", false)
	game.call("_on_clear")
	# Wait until tip has pierced past the boss.
	var tip0: Vector2 = bust.call("get_beam_end") if bust else Vector2.ZERO
	var pierce_dl: int = Time.get_ticks_msec() + 1200
	while Time.get_ticks_msec() < pierce_dl:
		await process_frame
		if bust != null and bool(bust.call("is_pierce_clear")):
			var tip: Vector2 = bust.call("get_beam_end")
			if tip.distance_to(tip0) > 150.0:
				break
	var tex = get_root().get_viewport().get_texture()
	var img = tex.get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/buster_pierce_clear.png")
	img.save_png("/opt/cursor/artifacts/buster_pierce_clear.png")
	var tip_final: Vector2 = bust.call("get_beam_end") if bust else Vector2.ZERO
	var prog: float = float(bust.call("get_pierce_progress")) if bust else -1.0
	print(
		"[capture] buster pierce clear OK tip=", tip_final,
		" prog=", prog,
		" pierce=", bust.call("is_pierce_clear") if bust else false,
		" hyper=", game.get("_clear_hyper_dashing")
	)
	quit(0)
