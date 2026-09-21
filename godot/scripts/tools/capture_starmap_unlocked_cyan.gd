extends SceneTree
## Capture Phaser StarMap unlocked/maxed cyan node chrome.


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
	unlocked["heat_unlock"] = 1
	unlocked["burst_unlock"] = 1
	# Partial upgrade so non-maxed cyan pulse chrome is visible.
	unlocked["plasma_score_1"] = 1
	unlocked["plasma_radius_1"] = 2
	sm.set("starmap_unlocked", unlocked)

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var smap := current_scene
	if smap == null or not smap.has_method("get_node_border_color"):
		printerr("[capture] no cyan chrome helpers")
		quit(1)
		return
	var tut = smap.get("_tutorial")
	if tut != null and tut.has_method("is_active") and bool(tut.call("is_active")):
		tut.call("hide_overlay")
	if smap.has_method("hide_node_tip_for_test"):
		smap.call("hide_node_tip_for_test")
	if smap.has_method("_center_on"):
		smap.call("_center_on", "Grazer")
	if smap.has_method("zoom_by"):
		smap.call("zoom_by", 1.2)
	# Focus a locked neighbor so unlocked cyan borders stay readable.
	smap.call("select_node_for_test", "heat_1")
	for _j in 10:
		await process_frame
	var maxed_c: Color = smap.call("get_node_border_color", "data_extractor")
	var unlocked_c: Color = smap.call("get_node_border_color", "plasma_score_1")
	if maxed_c.b < 0.7:
		printerr("[capture] maxed cyan weak got=", maxed_c)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_unlocked_cyan.png")
	img.save_png("/opt/cursor/artifacts/starmap_unlocked_cyan.png")
	img.save_png("/opt/cursor/artifacts/starmap_unlocked_cyan_demo.png")
	print(
		"[capture] unlocked cyan OK maxed=", maxed_c,
		" partial=", unlocked_c,
		" grazer_maxed=", smap.call("is_node_chrome_maxed", "Grazer")
	)
	quit(0)
