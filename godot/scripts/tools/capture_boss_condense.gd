extends SceneTree
## Capture boss vinyl during Phaser-parity condense phase.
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
	# Pause root so heat/HUD sync does not fight the cinematic pose.
	game.set_process(false)
	var bw = game.get("_boss_widget")
	bw.call("reset_visual")
	bw.set("_intro_t", 1.0)
	bw.set("_bar_width", 380.0)
	bw.call("set_clear_progress", 3000.0, 3000.0)
	bw.call("_apply_bar")
	bw.call("play_condense")
	# Let condense pulse run so the overlay is visible in the shot.
	var deadline: int = Time.get_ticks_msec() + 220
	while Time.get_ticks_msec() < deadline:
		await process_frame
	var tex = get_root().get_viewport().get_texture()
	var img = tex.get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/boss_condense.png")
	img.save_png("/opt/cursor/artifacts/boss_condense.png")
	print("[capture] boss condense OK condensing=", bw.call("is_condensing"))
	quit(0)
