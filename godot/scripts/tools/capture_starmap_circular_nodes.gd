extends SceneTree
## Capture Phaser-parity circular icon-only star-map nodes.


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
	unlocked["plasma_score_1"] = 1
	unlocked["plasma_radius_1"] = 2
	unlocked["flash_safety"] = 1
	sm.set("starmap_unlocked", unlocked)

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var smap := current_scene
	if smap == null:
		printerr("[capture] no star map")
		quit(1)
		return
	var tut = smap.get("_tutorial")
	if tut != null and bool(tut.call("is_active")):
		tut.call("hide_overlay")
	if smap.has_method("hide_node_tip_for_test"):
		smap.call("hide_node_tip_for_test")
	if smap.has_method("_center_on"):
		smap.call("_center_on", "Grazer")
	if smap.has_method("zoom_by"):
		smap.call("zoom_by", 1.35)
	smap.call("select_node_for_test", "Grazer")
	for _j in 10:
		await process_frame
	var disc: Vector2 = smap.call("get_node_disc_size")
	var radius: int = int(smap.call("get_node_corner_radius", "Grazer"))
	if disc != Vector2(64, 64) or radius < 30:
		printerr("[capture] circular disc chrome bad size=", disc, " r=", radius)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_circular_nodes.png")
	img.save_png("/opt/cursor/artifacts/starmap_circular_nodes.png")
	print(
		"[capture] circular nodes OK size=", disc, " r=", radius,
		" glyph=", smap.call("get_node_button_text", "Grazer"),
		" border=", smap.call("get_node_border_color", "Grazer")
	)
	quit(0)
