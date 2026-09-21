extends SceneTree
## Capture settlement UPGRADE focus (ring-white + scale-110).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm: Node = get_root().get_node("SaveManager")
	var tuts: Dictionary = sm.get("tutorials")
	tuts["settlementGuideSeen"] = true
	tuts["introSeen"] = true
	tuts["grazeSeen"] = true
	tuts["dataIntroSeen"] = true
	tuts["starMapGuideSeen"] = true
	sm.set("tutorials", tuts)

	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 12:
		await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no game")
		quit(1)
		return
	game.call("_on_run_started")
	get_root().get_node("GameState").set("is_paused", false)
	var start = game.get("_start_overlay")
	if start:
		start.call("hide_overlay")
	var tut = game.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	var sett = game.get("_settlement")
	if sett == null:
		printerr("[capture] no settlement")
		quit(1)
		return
	sett.call("show_result", {
		"cleared": true,
		"stars": 2,
		"survival": 65.0,
		"score": 8888,
		"new_record": true,
		"new_time": true,
		"splits": {"graze": 400, "plasma": 200, "survival": 300},
		"blue": 25,
		"yellow": 5,
		"red": 1,
		"yellow_unlocked": true,
		"red_unlocked": true,
		"data_unlocked": true,
		"next_track_id": "across_city",
		"next_track_title": "02. ACROSS THE CITY",
	})
	sett.call("skip_animation")
	for _j in 8:
		await process_frame
	sett.call("focus_settlement_cta_for_test", "upgrade")
	for _k in 6:
		await process_frame
	if absf(float(sett.call("get_settlement_cta_scale", "upgrade")) - 1.1) > 0.02:
		printerr("[capture] upgrade focus scale bad got=", sett.call("get_settlement_cta_scale", "upgrade"))
		quit(1)
		return
	var ring: Color = sett.call("get_settlement_cta_border_color", "upgrade")
	if ring.r < 0.9:
		printerr("[capture] upgrade white ring weak got=", ring)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settlement_cta_focus.png")
	img.save_png("/opt/cursor/artifacts/settlement_cta_focus.png")
	print(
		"[capture] settlement CTA focus OK scale=", sett.call("get_settlement_cta_scale", "upgrade"),
		" ring=", ring, " text=", sett.call("get_upgrade_text")
	)
	quit(0)
