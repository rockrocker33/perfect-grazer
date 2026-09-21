extends SceneTree
## Capture clear hyper-dash mid-dash (cyan beam toward boss).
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
	var player = game.get_node("Player")
	var boss = game.get_node("BossTarget")
	player.global_position = Vector2(640, 520)
	player.visible = true
	player.set("is_disabled", true)
	var bw = game.get("_boss_widget")
	bw.call("reset_visual")
	bw.set("_intro_t", 1.0)
	bw.set("_bar_width", 380.0)
	bw.call("set_clear_progress", 3000.0, 3000.0)
	game.set("_game_over", false)
	game.set("_level_clearing", false)
	game.call("_on_clear")
	# Wait into the dash window (after wind-up ~1.4s).
	var deadline: int = Time.get_ticks_msec() + 1600
	while Time.get_ticks_msec() < deadline:
		await process_frame
		# Capture once the player has moved meaningfully toward the boss.
		if player.global_position.distance_to(Vector2(640, 520)) > 40.0:
			break
	# Prefer a mid-dash frame while still visible.
	var dash_deadline: int = Time.get_ticks_msec() + 900
	while Time.get_ticks_msec() < dash_deadline and player.visible:
		await process_frame
		if player.global_position.distance_to(boss.global_position) < 220.0:
			break
	var tex = get_root().get_viewport().get_texture()
	var img = tex.get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/clear_hyper_dash.png")
	img.save_png("/opt/cursor/artifacts/clear_hyper_dash.png")
	print("[capture] clear hyper-dash OK pos=", player.global_position, " visible=", player.visible, " condensing=", bw.call("is_condensing"))
	quit(0)
