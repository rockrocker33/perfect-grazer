extends SceneTree
## Capture Phaser StarMap level progress dots (maxLevel > 1).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var sm: Node = get_root().get_node("SaveManager")
	var tuts: Dictionary = sm.get("tutorials")
	tuts["dataIntroSeen"] = true
	tuts["starMapGuideSeen"] = true
	tuts["settlementGuideSeen"] = true
	sm.set("tutorials", tuts)
	var unlocked: Dictionary = sm.get("starmap_unlocked")
	unlocked["data_extractor"] = 1
	unlocked["Grazer"] = 1
	unlocked["burst_unlock"] = 1
	# Partial fill on a multi-level node so yellow + gray dots both show.
	unlocked["plasma_score_1"] = 2
	unlocked["plasma_score_2"] = 1
	unlocked["plasma_duplicate"] = 3
	sm.set("starmap_unlocked", unlocked)

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var smap := current_scene
	if smap == null or not smap.has_method("has_level_dots"):
		printerr("[capture] no level dots helpers")
		quit(1)
		return
	var tut = smap.get("_tutorial")
	if tut != null and tut.has_method("is_active") and bool(tut.call("is_active")):
		tut.call("hide_overlay")
	var focus_id := "plasma_score_1"
	if smap.has_method("_center_on"):
		smap.call("_center_on", focus_id)
	if smap.has_method("zoom_by"):
		smap.call("zoom_by", 1.4)
	smap.call("select_node_for_test", focus_id)
	# Hide tip so level dots under the node stay visible in the shot.
	if smap.has_method("hide_node_tip_for_test"):
		smap.call("hide_node_tip_for_test")
	for _j in 8:
		await process_frame
	if not bool(smap.call("has_level_dots", focus_id)):
		printerr("[capture] plasma_score_1 level dots missing")
		quit(1)
		return
	if int(smap.call("get_level_dots_filled", focus_id)) != 2:
		printerr("[capture] expect 2 filled dots got=", smap.call("get_level_dots_filled", focus_id))
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_level_dots.png")
	img.save_png("/opt/cursor/artifacts/starmap_level_dots.png")
	# Also write demo with unique name for walkthrough immutability.
	img.save_png("/opt/cursor/artifacts/starmap_level_dots_play.png")
	print(
		"[capture] level dots OK n=", smap.call("count_level_dot_nodes"),
		" filled=", smap.call("get_level_dots_filled", focus_id),
		"/", smap.call("get_level_dots_max", focus_id),
		" rows=", smap.call("get_level_dot_row_count", focus_id)
	)
	quit(0)
