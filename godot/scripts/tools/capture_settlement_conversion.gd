extends SceneTree
## Capture settlement SCORE CONVERSION chrome (Phaser scoreConversion).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	var sm: Node = get_root().get_node("SaveManager")
	lang.call("set_language", "zh")
	sm.call("unlock_node", "data_extractor")
	sm.call("unlock_node", "data_extractor_yellow")
	var tuts: Dictionary = sm.get("tutorials")
	for k in ["settlementGuideSeen", "dataIntroSeen", "starMapGuideSeen", "controlsSeen"]:
		tuts[k] = true
	# Mark common tutorial keys if present.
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
		if start.has_method("dismiss"):
			start.call("dismiss")
		elif start.has_method("hide_overlay"):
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
	# Also suppress settlement's own tutorial overlay.
	var sett_tut = sett.get("_tutorial")
	if sett_tut != null:
		if sett_tut.has_method("hide_overlay"):
			sett_tut.call("hide_overlay")
		sett_tut.visible = false
	sett.call("show_result", {
		"cleared": true,
		"stars": 2,
		"survival": 45.0,
		"score": 5000,
		"splits": {"graze": 100, "plasma": 500},
		"blue": 5,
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
	# Ensure settlement guide stays dismissed after DONE.
	if sett_tut != null:
		if sett_tut.has_method("hide_overlay"):
			sett_tut.call("hide_overlay")
		sett_tut.visible = false
	for _j in 20:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	var path := "/opt/cursor/artifacts/screenshots/settlement_score_conversion_zh.png"
	var save_err := img.save_png(path)
	if save_err != OK:
		printerr("[capture] save failed ", save_err)
		quit(1)
		return
	print(
		"[capture] wrote ",
		path,
		" title=",
		sett.call("get_conversion_title_text"),
		" status=",
		sett.call("get_conversion_status_text"),
		" gains=",
		sett.call("get_gains_text"),
		" rows=",
		sett.call("count_gains_rows") if sett.has_method("count_gains_rows") else -1,
		" glyph0=",
		sett.call("get_gains_row_glyph", 0) if sett.has_method("get_gains_row_glyph") else "",
		" sub=",
		sett.call("get_upgrade_sub_text")
	)
	# Also EN demo artifact for walkthrough.
	lang.call("set_language", "en")
	sett.call("_refresh_conversion", 1.0)
	await process_frame
	var img_en: Image = get_root().get_viewport().get_texture().get_image()
	img_en.save_png("/opt/cursor/artifacts/settlement_conversion_glyphs_demo.png")
	img_en.save_png("/opt/cursor/artifacts/screenshots/settlement_conversion_glyphs_demo.png")
	quit(0)
