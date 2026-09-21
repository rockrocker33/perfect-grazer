extends SceneTree
## Capture star-map EDITING MODE node drag (MOVING HUD + green cursor).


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
	var raw0: Vector2 = smap.call("get_local_raw", "Grazer")
	smap.call("begin_drag_for_test", "Grazer")
	smap.call("drag_node_to_for_test", "Grazer", Vector2(raw0.x + 150.0, raw0.y - 50.0))
	smap.call("select_node_for_test", "Grazer")
	for _k in 6:
		await process_frame
	if not bool(smap.call("is_moving_hud_visible")):
		printerr("[capture] MOVING HUD missing")
		quit(1)
		return
	if smap.has_method("zoom_by"):
		smap.call("zoom_by", 0.9)
	for _m in 4:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_edit_drag.png")
	img.save_png("/opt/cursor/artifacts/starmap_edit_drag.png")
	print(
		"[capture] edit drag OK hud=", smap.call("get_moving_hud_text").replace("\n", " | "),
		" pos=", smap.call("get_local_raw", "Grazer")
	)
	quit(0)
