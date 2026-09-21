extends SceneTree
## Capture settlement SCORE BREAKDOWN categories (Survival / Graze / Weapons + %).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	var sm: Node = get_root().get_node("SaveManager")
	lang.call("set_language", "en")
	sm.call("unlock_node", "data_extractor")
	var tuts: Dictionary = sm.get("tutorials")
	for k in tuts.keys():
		tuts[k] = true
	sm.set("tutorials", tuts)
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 24:
		await process_frame
	var root := current_scene
	if root == null:
		printerr("[capture] no game")
		quit(1)
		return
	var start = root.get("_start_overlay")
	if start != null:
		if start.has_method("hide_overlay"):
			start.call("hide_overlay")
		start.visible = false
	root.set("_waiting_for_start", false)
	var tut = root.get("_tutorial")
	if tut != null:
		if tut.has_method("hide_overlay"):
			tut.call("hide_overlay")
		tut.visible = false
	var sett = root.get("_settlement")
	if sett == null:
		printerr("[capture] settlement missing")
		quit(1)
		return
	var sett_tut = sett.get("_tutorial")
	if sett_tut != null:
		if sett_tut.has_method("hide_overlay"):
			sett_tut.call("hide_overlay")
		sett_tut.visible = false
	sett.call("show_result", {
		"cleared": true,
		"stars": 3,
		"survival": 92.0,
		"score": 10000,
		"new_record": true,
		"new_time": true,
		"splits": {
			"survival": 2200,
			"time_thunder": 800,
			"thunderstorm": 400,
			"graze": 2500,
			"freeze_graze": 900,
			"flash_graze": 700,
			"plasma": 1500,
			"overload_buster": 1000,
		},
		"blue": 8,
		"yellow": 1,
		"red": 0,
		"blue_rate": 100.0,
		"yellow_rate": 10000.0,
		"red_rate": 1000000.0,
		"yellow_unlocked": true,
		"red_unlocked": false,
		"data_unlocked": true,
		"next_track_id": "across_city",
		"next_track_title": "02. ACROSS THE CITY",
	})
	sett.call("skip_animation")
	await process_frame
	if sett_tut != null:
		if sett_tut.has_method("hide_overlay"):
			sett_tut.call("hide_overlay")
		sett_tut.visible = false
	for _j in 16:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settlement_score_breakdown.png")
	img.save_png("/opt/cursor/artifacts/settlement_score_breakdown.png")
	print("[capture] settlement SCORE BREAKDOWN OK text=\n", sett.call("get_splits_text"))
	quit(0)
