extends SceneTree
## Capture settlement skip hint Keyboard glyph + caption (Phaser lucide Keyboard).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("mark_tutorial_seen", "introSeen")
	sm.call("mark_tutorial_seen", "grazeTutorialSeen")
	sm.call("mark_tutorial_seen", "grazeSeen")
	sm.call("mark_tutorial_seen", "settlementGuideSeen")
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 20:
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
	root.set("_waiting_for_start", false)
	var sett = root.get("_settlement")
	if sett == null:
		printerr("[capture] settlement missing")
		quit(1)
		return
	var tut = sett.get("_tutorial")
	if tut and tut.has_method("hide_overlay"):
		tut.call("hide_overlay")
	sett.call("show_result", {
		"cleared": true,
		"stars": 2,
		"survival": 45.0,
		"score": 5000,
		"splits": {"graze": 100},
		"blue": 5,
		"yellow": 1,
		"red": 0,
		"next_track_id": "across_city",
		"next_track_title": "02. ACROSS THE CITY",
	})
	# Keep animating in TIME so skip hint stays visible; suppress guide.
	if tut and tut.has_method("hide_overlay"):
		tut.call("hide_overlay")
	for _j in 30:
		await process_frame
		if tut and tut.has_method("hide_overlay"):
			tut.call("hide_overlay")
	if not bool(sett.call("is_skip_hint_visible")):
		printerr("[capture] skip hint not visible")
		quit(1)
		return
	if not bool(sett.call("has_skip_hint_keyboard_glyph")):
		printerr("[capture] skip hint expect Keyboard glyph got=", sett.call("get_skip_hint_glyph"))
		quit(1)
		return
	var hint_txt := str(sett.call("get_skip_hint_text"))
	if hint_txt.find("SKIP") < 0 and hint_txt.find("skip") < 0:
		printerr("[capture] EN skip hint expect SKIP got=", hint_txt)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settlement_skip_keyboard.png")
	img.save_png("/opt/cursor/artifacts/settlement_skip_keyboard.png")
	print(
		"[capture] settlement skip keyboard OK glyph=",
		sett.call("get_skip_hint_glyph"),
		" hint=",
		hint_txt,
		" phase=",
		sett.call("get_phase")
	)
	quit(0)
