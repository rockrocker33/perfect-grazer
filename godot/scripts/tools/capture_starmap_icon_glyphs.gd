extends SceneTree
## Capture Phaser getNodeIcon richer glyphs across branches.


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
	unlocked["flash_unlock"] = 1
	unlocked["unlock_gear"] = 1
	unlocked["unlock_ice_fire"] = 1
	unlocked["freeze_duration_1"] = 1
	unlocked["thunderstorm_unlock"] = 1
	sm.set("starmap_unlocked", unlocked)

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var smap := current_scene
	if smap == null or not smap.has_method("get_node_icon_glyph"):
		printerr("[capture] no icon glyph helpers")
		quit(1)
		return
	var tut = smap.get("_tutorial")
	if tut != null and tut.has_method("is_active") and bool(tut.call("is_active")):
		tut.call("hide_overlay")
	if smap.has_method("hide_node_tip_for_test"):
		smap.call("hide_node_tip_for_test")
	# Frame a cluster with distinct glyphs: Grazer ✦, freeze ❄, gear ▣, burst ◎.
	if smap.has_method("_center_on"):
		smap.call("_center_on", "Grazer")
	if smap.has_method("zoom_by"):
		smap.call("zoom_by", 1.15)
	smap.call("select_node_for_test", "Grazer")
	for _j in 8:
		await process_frame
	if str(smap.call("get_node_icon_glyph", "Grazer")) != "✦":
		printerr("[capture] Grazer glyph bad got=", smap.call("get_node_icon_glyph", "Grazer"))
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_icon_glyphs.png")
	img.save_png("/opt/cursor/artifacts/starmap_icon_glyphs.png")
	img.save_png("/opt/cursor/artifacts/starmap_icon_glyphs_demo.png")
	print(
		"[capture] icon glyphs OK",
		" grazer=", smap.call("get_node_icon_glyph", "Grazer"),
		" freeze=", smap.call("catalog_icon_glyph", "freeze_duration_1"),
		" gear=", smap.call("catalog_icon_glyph", "unlock_gear"),
		" thunder=", smap.call("catalog_icon_glyph", "thunderstorm_unlock"),
		" burst=", smap.call("get_node_icon_glyph", "burst_unlock")
	)
	quit(0)
