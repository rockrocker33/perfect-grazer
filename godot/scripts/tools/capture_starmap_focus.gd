extends SceneTree
## Capture star-map yellow focus chrome (Phaser play-mode selectedNodeId).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var sm: Node = get_root().get_node("SaveManager")
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")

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
		smap.call("zoom_by", 1.15)
	smap.call("select_node_for_test", "data_extractor")
	if smap.has_method("_center_on"):
		smap.call("_center_on", "data_extractor")
	for _j in 10:
		await process_frame

	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_yellow_focus.png")
	img.save_png("/opt/cursor/artifacts/starmap_yellow_focus.png")
	print(
		"[capture] starmap yellow focus OK id=", smap.call("get_selected_node_id"),
		" glow=", smap.call("get_focus_glow_visible"),
		" border=", smap.call("get_focus_border_color", "data_extractor"),
	)
	quit(0)
