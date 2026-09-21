extends SceneTree
## Capture Phaser StarMap unlock double-circle rings.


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
	sm.set("starmap_unlocked", unlocked)

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var smap := current_scene
	if smap == null or not smap.has_method("has_unlock_ring"):
		printerr("[capture] no unlock ring helpers")
		quit(1)
		return
	var tut = smap.get("_tutorial")
	if tut != null and tut.has_method("is_active") and bool(tut.call("is_active")):
		tut.call("hide_overlay")
	if smap.has_method("_center_on"):
		smap.call("_center_on", "Grazer")
	if smap.has_method("zoom_by"):
		smap.call("zoom_by", 1.2)
	smap.call("select_node_for_test", "Grazer")
	for _j in 8:
		await process_frame
	if not bool(smap.call("has_unlock_ring", "Grazer")):
		printerr("[capture] Grazer unlock ring missing")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_unlock_rings.png")
	img.save_png("/opt/cursor/artifacts/starmap_unlock_rings.png")
	print(
		"[capture] unlock rings OK n=", smap.call("count_unlock_rings"),
		" grazer=", smap.call("get_unlock_ring_border_color", "Grazer"),
		" heat=", smap.call("has_unlock_ring", "heat_unlock")
	)
	quit(0)
