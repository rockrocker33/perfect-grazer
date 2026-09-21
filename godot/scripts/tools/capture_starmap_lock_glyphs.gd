extends SceneTree
## Capture Phaser StarMap Lock glyph on unpurchased play-mode nodes.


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
	# Leave heat_1 / plasma_score_1 locked so Lock glyphs are visible nearby.
	sm.set("starmap_unlocked", unlocked)

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var smap := current_scene
	if smap == null or not smap.has_method("uses_lock_glyph"):
		printerr("[capture] no lock glyph helpers")
		quit(1)
		return
	var tut = smap.get("_tutorial")
	if tut != null and tut.has_method("is_active") and bool(tut.call("is_active")):
		tut.call("hide_overlay")
	if smap.has_method("_center_on"):
		smap.call("_center_on", "heat_1")
	if smap.has_method("zoom_by"):
		smap.call("zoom_by", 1.25)
	smap.call("select_node_for_test", "Grazer")
	for _j in 8:
		await process_frame
	if not bool(smap.call("uses_lock_glyph", "heat_1")):
		printerr("[capture] heat_1 should show lock glyph")
		quit(1)
		return
	if bool(smap.call("uses_lock_glyph", "Grazer")):
		printerr("[capture] Grazer should not show lock glyph")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_lock_glyphs.png")
	img.save_png("/opt/cursor/artifacts/starmap_lock_glyphs.png")
	print(
		"[capture] lock glyphs OK n=", smap.call("count_lock_glyphs"),
		" heat_1=", smap.call("uses_lock_glyph", "heat_1"),
		" grazer=", smap.call("uses_lock_glyph", "Grazer")
	)
	quit(0)
