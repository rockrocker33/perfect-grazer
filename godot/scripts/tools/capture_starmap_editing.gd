extends SceneTree
## Capture star-map EDITING MODE chrome (Phaser isEditing).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm: Node = get_root().get_node("SaveManager")
	var tuts: Dictionary = sm.get("tutorials")
	tuts["dataIntroSeen"] = true
	tuts["starMapGuideSeen"] = true
	tuts["settlementGuideSeen"] = true
	sm.set("tutorials", tuts)
	var unlocked: Dictionary = sm.get("starmap_unlocked")
	unlocked["data_extractor"] = 1
	unlocked["Grazer"] = 1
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
		printerr("[capture] no star map")
		quit(1)
		return
	var tut = smap.get("_tutorial")
	if tut != null and bool(tut.call("is_active")):
		tut.call("hide_overlay")
	smap.call("set_editing_for_test", true)
	for _j in 16:
		await process_frame
	if not bool(smap.call("is_editing")):
		printerr("[capture] editing not active")
		quit(1)
		return
	if smap.has_method("zoom_by"):
		smap.call("zoom_by", 0.85)
	for _k in 4:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_editing_mode.png")
	img.save_png("/opt/cursor/artifacts/starmap_editing_mode.png")
	print(
		"[capture] EDITING MODE OK toggle=", smap.call("get_mode_toggle_text"),
		" banner=", smap.call("get_design_banner_text"),
		" border=", smap.call("get_map_frame_border_color")
	)
	quit(0)
