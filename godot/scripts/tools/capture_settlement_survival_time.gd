extends SceneTree
## Capture settlement SURVIVAL TIME caption + MM:SS.mm clock chrome.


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

	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")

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
		"splits": {"survival": 1200, "graze": 2200, "plasma": 900},
		"blue": 25,
		"yellow": 5,
		"red": 0,
		"yellow_unlocked": true,
		"red_unlocked": false,
		"data_unlocked": true,
		"next_track_id": "across_city",
		"next_track_title": "02. ACROSS THE CITY",
	})
	sett.call("skip_animation")
	for _j in 12:
		await process_frame
	var cap: String = str(sett.call("get_survival_caption_text"))
	var clock: String = str(sett.call("get_survival_clock_text"))
	if cap != "SURVIVAL TIME":
		printerr("[capture] caption expect SURVIVAL TIME got=", cap)
		quit(1)
		return
	if not clock.begins_with("01:05"):
		printerr("[capture] clock expect 01:05.xx got=", clock)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settlement_survival_time_chrome.png")
	img.save_png("/opt/cursor/artifacts/settlement_survival_time_chrome.png")
	print(
		"[capture] settlement survival time OK caption=", cap,
		" clock=", clock,
		" px=", sett.call("get_survival_clock_font_size"),
		" ls=", sett.call("get_survival_caption_letter_spacing")
	)
	quit(0)
