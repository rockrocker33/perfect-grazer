extends SceneTree
## Capture SAVE JSON blue-500 + zoom gray-700 hover (Phaser StarMap).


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
	if not bool(smap.call("is_save_json_visible")):
		printerr("[capture] SAVE JSON not visible")
		quit(1)
		return

	smap.call("hover_save_json_for_test")
	for _k in 4:
		await process_frame
	var sj: Color = smap.call("get_save_json_bg_color", false)
	if absf(sj.b - 0.965) > 0.05:
		printerr("[capture] SAVE JSON blue-500 weak got=", sj)
		quit(1)
		return
	var img_sj: Image = get_root().get_viewport().get_texture().get_image()
	img_sj.save_png("/opt/cursor/artifacts/screenshots/starmap_save_json_hover.png")
	img_sj.save_png("/opt/cursor/artifacts/starmap_save_json_hover.png")

	smap.call("hover_zoom_btn_for_test", "in")
	for _z in 4:
		await process_frame
	var zb: Color = smap.call("get_zoom_btn_bg_color", "in", false)
	if absf(zb.r - 0.216) > 0.05:
		printerr("[capture] zoom gray-700 weak got=", zb)
		quit(1)
		return
	var img_z: Image = get_root().get_viewport().get_texture().get_image()
	img_z.save_png("/opt/cursor/artifacts/screenshots/starmap_zoom_hover.png")
	img_z.save_png("/opt/cursor/artifacts/starmap_zoom_hover.png")

	print("[capture] SAVE JSON + zoom hover OK sj=", sj, " zoom=", zb)
	quit(0)
