extends SceneTree
## Capture settlement skip hint during cascade (Phaser settlement.skip).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "zh")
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
	# Let TIME phase run briefly so pulse is visible.
	for _j in 30:
		await process_frame
	if not bool(sett.call("is_skip_hint_visible")):
		printerr("[capture] skip hint not visible")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	var path := "/opt/cursor/artifacts/screenshots/settlement_skip_hint_zh.png"
	var save_err := img.save_png(path)
	if save_err != OK:
		printerr("[capture] save failed ", save_err)
		quit(1)
		return
	print(
		"[capture] wrote ",
		path,
		" phase=",
		sett.call("get_phase"),
		" hint=",
		sett.call("get_skip_hint_text")
	)
	quit(0)
