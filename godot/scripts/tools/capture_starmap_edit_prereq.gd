extends SceneTree
## Capture star-map EDITING MODE prereq badges on edges.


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
	for _j in 12:
		await process_frame
	# Bump a few badges so they read as non-zero.
	smap.call("cycle_prereq_for_test", "data_extractor", "Grazer")
	smap.call("cycle_prereq_for_test", "data_extractor", "Grazer")
	smap.call("cycle_prereq_for_test", "data_extractor", "Grazer")
	smap.call("select_node_for_test", "Grazer")
	if smap.has_method("zoom_by"):
		smap.call("zoom_by", 1.05)
	for _k in 6:
		await process_frame
	if int(smap.call("count_prereq_badges")) < 50:
		printerr("[capture] badges missing count=", smap.call("count_prereq_badges"))
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_edit_prereq.png")
	img.save_png("/opt/cursor/artifacts/starmap_edit_prereq.png")
	print(
		"[capture] prereq badges OK count=", smap.call("count_prereq_badges"),
		" ge=", smap.call("get_prereq_level", "data_extractor", "Grazer")
	)
	quit(0)
