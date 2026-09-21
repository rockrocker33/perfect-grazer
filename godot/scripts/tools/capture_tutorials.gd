extends SceneTree
## Capture star-map dataIntro and settlement guide overlays.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var sm: Node = get_root().get_node("SaveManager")
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")

	# dataIntro on star map (extractor unlocked, flag clear).
	var tuts: Dictionary = sm.get("tutorials")
	tuts["dataIntroSeen"] = false
	tuts["starMapGuideSeen"] = true
	tuts["settlementGuideSeen"] = true
	sm.set("tutorials", tuts)
	var unlocked: Dictionary = sm.get("starmap_unlocked")
	unlocked["data_extractor"] = 1
	sm.set("starmap_unlocked", unlocked)
	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 10:
		await process_frame
	_save("starmap_data_intro")

	# starMapGuide with locked extractor.
	tuts = sm.get("tutorials")
	tuts["dataIntroSeen"] = true
	tuts["starMapGuideSeen"] = false
	sm.set("tutorials", tuts)
	unlocked = sm.get("starmap_unlocked")
	unlocked["data_extractor"] = 0
	sm.set("starmap_unlocked", unlocked)
	err = change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map reload failed")
		quit(1)
		return
	for _j in 10:
		await process_frame
	_save("starmap_guide")

	# Settlement guide.
	unlocked = sm.get("starmap_unlocked")
	unlocked["data_extractor"] = 1
	sm.set("starmap_unlocked", unlocked)
	tuts = sm.get("tutorials")
	tuts["introSeen"] = true
	tuts["grazeSeen"] = true
	tuts["settlementGuideSeen"] = false
	sm.set("tutorials", tuts)
	err = change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _k in 8:
		await process_frame
	var game := current_scene
	game.call("_on_run_started")
	var gs: Node = get_root().get_node("GameState")
	gs.set("is_paused", false)
	var start_ov = game.get("_start_overlay")
	if start_ov:
		start_ov.call("hide_overlay")
	var tut = game.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	var sett = game.get("_settlement")
	sett.call("show_result", {
		"cleared": true,
		"stars": 2,
		"survival": 45.0,
		"score": 8888,
		"new_record": true,
		"splits": {"graze": 400, "plasma": 200},
		"blue": 25,
		"yellow": 5,
		"red": 0,
	})
	for _w in 40:
		await process_frame
		var tg = sett.get("_tutorial")
		if tg != null and bool(tg.call("is_active")):
			break
	_save("settlement_guide")

	print("[capture] OK")
	quit(0)


func _save(name: String) -> void:
	var tex := get_root().get_viewport().get_texture()
	if tex == null:
		printerr("[capture] null tex ", name)
		return
	var img: Image = tex.get_image()
	if img == null:
		printerr("[capture] null img ", name)
		return
	var path := "/opt/cursor/artifacts/screenshots/%s.png" % name
	print("[capture] saved ", path, " err=", img.save_png(path))
