extends SceneTree
## Capture star-map with ZH node labels (i18n proof).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var sm: Node = get_root().get_node("SaveManager")
	var lang: Node = get_root().get_node("LanguageManager")
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")

	lang.call("set_language", "zh")

	var tuts: Dictionary = sm.get("tutorials")
	tuts["dataIntroSeen"] = true
	tuts["starMapGuideSeen"] = true
	tuts["settlementGuideSeen"] = true
	sm.set("tutorials", tuts)
	var unlocked: Dictionary = sm.get("starmap_unlocked")
	unlocked["data_extractor"] = 1
	unlocked["Grazer"] = 1
	unlocked["heat_1"] = 1
	unlocked["plasma_unlock"] = 1
	sm.set("starmap_unlocked", unlocked)

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 16:
		await process_frame
	var smap := current_scene
	if smap == null:
		printerr("[capture] no star map scene")
		quit(1)
		return
	var tut = smap.get("_tutorial")
	if tut != null and bool(tut.call("is_active")):
		tut.call("hide_overlay")
	if smap.has_method("zoom_by"):
		smap.call("zoom_by", 0.9)
	if smap.has_method("pan_by"):
		smap.call("pan_by", Vector2(20, -10))
	for _j in 4:
		await process_frame

	var img: Image = get_root().get_viewport().get_texture().get_image()
	var path := "/opt/cursor/artifacts/screenshots/starmap_i18n_zh.png"
	var save_err := img.save_png(path)
	if save_err != OK:
		printerr("[capture] save failed ", save_err)
		quit(1)
		return
	print("[capture] wrote ", path)
	quit(0)
