extends SceneTree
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
	for _i in 10:
		await process_frame
	var game = current_scene
	game.call("_on_run_started")
	get_root().get_node("GameState").set("is_paused", false)
	var start = game.get("_start_overlay")
	if start: start.call("hide_overlay")
	var tut = game.get("_tutorial")
	if tut: tut.call("hide_overlay")
	var sett = game.get("_settlement")
	sett.call("show_result", {
		"cleared": true, "stars": 2, "survival": 65.0, "score": 8888,
		"new_record": true, "splits": {"graze": 400, "plasma": 200},
		"blue": 25, "yellow": 5, "red": 1,
		"next_track_id": "across_city",
		"next_track_title": "02. ACROSS THE CITY",
	})
	sett.call("skip_animation")
	for _j in 8:
		await process_frame
	var tex = get_root().get_viewport().get_texture()
	var img = tex.get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settlement_next_track.png")
	img.save_png("/opt/cursor/artifacts/settlement_next_track.png")
	print("[capture] OK")
	quit(0)
