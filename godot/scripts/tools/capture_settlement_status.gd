extends SceneTree
## Capture settlement RESULT + CLEAR status badge (Phaser SettlementScreen).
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
	get_root().get_node("LanguageManager").call("set_language", "en")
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
	var sett = game.get("_settlement")
	sett.call("show_result", {
		"cleared": true,
		"stars": 3,
		"survival": 99.0,
		"score": 24680,
		"new_record": true,
		"new_time": true,
		"splits": {"graze": 500, "plasma": 300},
		"blue": 30,
		"yellow": 4,
		"red": 1,
		"yellow_unlocked": true,
		"red_unlocked": true,
		"data_unlocked": true,
	})
	sett.call("skip_animation")
	for _j in 10:
		await process_frame
	var tex = get_root().get_viewport().get_texture()
	var img = tex.get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settlement_status_clear.png")
	img.save_png("/opt/cursor/artifacts/settlement_status_clear.png")
	print(
		"[capture] status CLEAR OK title=", sett.call("get_result_title_text"),
		" title_px=", sett.call("get_result_title_font_size"),
		" badge=", sett.call("get_status_badge_text"),
		" badge_px=", sett.call("get_status_badge_font_size"),
	)
	# Also capture FAILED for contrast.
	sett.call("show_result", {
		"cleared": false,
		"manual_exit": false,
		"stars": 0,
		"survival": 12.0,
		"score": 420,
		"splits": {"graze": 40},
		"blue": 1,
		"yellow": 0,
		"red": 0,
		"data_unlocked": true,
	})
	sett.call("skip_animation")
	for _k in 8:
		await process_frame
	tex = get_root().get_viewport().get_texture()
	img = tex.get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settlement_status_failed.png")
	img.save_png("/opt/cursor/artifacts/settlement_status_failed.png")
	print("[capture] status FAILED OK badge=", sett.call("get_status_badge_text"))
	quit(0)
