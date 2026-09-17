extends SceneTree
## Capture Phaser StarMap type modifier badges (clock/plus/chevrons-up).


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
	unlocked["plasma_score_1"] = 1
	unlocked["plasma_radius_1"] = 1
	unlocked["freeze_duration_1"] = 1
	sm.set("starmap_unlocked", unlocked)

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var smap := current_scene
	if smap == null or not smap.has_method("has_type_modifier"):
		printerr("[capture] no type modifier helpers")
		quit(1)
		return
	var tut = smap.get("_tutorial")
	if tut != null and tut.has_method("is_active") and bool(tut.call("is_active")):
		tut.call("hide_overlay")
	# Frame a cluster with clock + plus + up badges visible.
	var focus_id := "plasma_radius_1"
	if smap.has_method("_center_on"):
		smap.call("_center_on", focus_id)
	if smap.has_method("zoom_by"):
		smap.call("zoom_by", 1.35)
	smap.call("select_node_for_test", focus_id)
	for _j in 8:
		await process_frame
	if not bool(smap.call("has_type_modifier", "plasma_radius_1")):
		printerr("[capture] plasma_radius_1 type mod missing")
		quit(1)
		return
	if not bool(smap.call("has_type_modifier", "plasma_score_1")):
		printerr("[capture] plasma_score_1 type mod missing")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_type_mods.png")
	img.save_png("/opt/cursor/artifacts/starmap_type_mods.png")
	print(
		"[capture] type mods OK n=", smap.call("count_type_modifiers"),
		" radius=", smap.call("get_type_modifier_kind", "plasma_radius_1"),
		" score=", smap.call("get_type_modifier_kind", "plasma_score_1"),
		" freeze=", smap.call("get_type_modifier_kind", "freeze_duration_1")
	)
	quit(0)
