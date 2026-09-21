extends SceneTree
## Capture star-map edit prereq badge hover:scale-110 (Phaser StarMap).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm_mgr: Node = get_root().get_node("SaveManager")
	var tuts: Dictionary = sm_mgr.get("tutorials")
	tuts["dataIntroSeen"] = true
	tuts["starMapGuideSeen"] = true
	tuts["settlementGuideSeen"] = true
	sm_mgr.set("tutorials", tuts)
	var unlocked: Dictionary = sm_mgr.get("starmap_unlocked")
	unlocked["data_extractor"] = 1
	unlocked["Grazer"] = 1
	sm_mgr.set("starmap_unlocked", unlocked)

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
	if int(smap.call("count_prereq_badges")) < 1:
		printerr("[capture] no prereq badges")
		quit(1)
		return
	if smap.has_method("zoom_by"):
		smap.call("zoom_by", 0.85)
	for _z in 4:
		await process_frame
	smap.call("hover_prereq_badge_for_test", 0)
	for _k in 4:
		await process_frame
	var sc: float = float(smap.call("get_prereq_badge_scale", 0))
	if absf(sc - 1.1) > 0.01:
		printerr("[capture] prereq badge scale-110 weak got=", sc)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_prereq_badge_hover.png")
	img.save_png("/opt/cursor/artifacts/starmap_prereq_badge_hover.png")
	print("[capture] prereq badge hover OK scale=", sc, " count=", smap.call("count_prereq_badges"))
	quit(0)
