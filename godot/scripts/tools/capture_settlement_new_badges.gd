extends SceneTree
## Capture settlement yellow NEW badges (Phaser SettlementScreen).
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
		"survival": 88.5,
		"score": 12345,
		"new_record": true,
		"new_time": true,
		"splits": {"graze": 400, "plasma": 200, "flash_graze": 100},
		"blue": 20,
		"yellow": 3,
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
	img.save_png("/opt/cursor/artifacts/screenshots/settlement_new_badges.png")
	img.save_png("/opt/cursor/artifacts/settlement_new_badges.png")
	print("[capture] NEW badges OK time=", sett.call("get_new_time_badge_text"), " score=", sett.call("get_new_record_badge_text"), " visible=", sett.call("is_new_time_badge_visible"), "/", sett.call("is_new_record_badge_visible"))
	quit(0)
