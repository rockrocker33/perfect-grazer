extends SceneTree
## Capture boss shatter streaks + shockwave (Phaser clear cinematic).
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
	game.set_process(false)
	var bw = game.get("_boss_widget")
	bw.call("reset_visual")
	bw.set("_intro_t", 1.0)
	bw.set("_bar_width", 380.0)
	bw.call("set_clear_progress", 3000.0, 3000.0)
	bw.call("play_condense")
	var wait0: int = Time.get_ticks_msec() + 180
	while Time.get_ticks_msec() < wait0:
		await process_frame
	bw.call("play_shatter")
	var fx = game.get("boss_shatter_fx")
	var boss = game.get_node("BossTarget")
	fx.call("explode", boss.global_position, 180)
	var wait1: int = Time.get_ticks_msec() + 120
	while Time.get_ticks_msec() < wait1:
		await process_frame
	var tex = get_root().get_viewport().get_texture()
	var img = tex.get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/boss_shatter.png")
	img.save_png("/opt/cursor/artifacts/boss_shatter.png")
	print("[capture] boss shatter OK streaks=", fx.call("get_active_count"), " shock=", fx.call("is_shocking"))
	quit(0)
