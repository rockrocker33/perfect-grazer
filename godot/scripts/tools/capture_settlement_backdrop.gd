extends SceneTree
## Capture settlement Phaser bg-black/95 backdrop (no combat HUD bleed).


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
		"splits": {
			"survival": 1200,
			"graze": 2200,
			"plasma": 900,
			"overload_buster": 708,
		},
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
	for _j in 12:
		await process_frame
	if not bool(sett.call("is_backdrop_near_opaque")):
		printerr("[capture] backdrop not near-opaque ", sett.call("get_backdrop_color"))
		quit(1)
		return
	var hud = game.get("_combat_hud")
	if hud != null and bool(hud.visible):
		printerr("[capture] combat HUD still visible")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settlement_backdrop_chrome.png")
	img.save_png("/opt/cursor/artifacts/settlement_backdrop_chrome.png")
	print(
		"[capture] settlement backdrop OK alpha=", sett.call("get_backdrop_color").a,
		" hud_visible=", hud.visible if hud else false,
		" cols=", sett.call("get_layout_column_count")
	)
	quit(0)
