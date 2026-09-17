extends SceneTree
## Capture star-map EDIT NODE modal (design double-click green shell).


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
	if not bool(smap.call("open_edit_node_for_test", "flash_safety")):
		printerr("[capture] EDIT NODE open failed")
		quit(1)
		return
	for _k in 8:
		await process_frame
	if not bool(smap.call("is_edit_node_open")):
		printerr("[capture] EDIT NODE not open")
		quit(1)
		return
	# Multi-level chrome visible (Lv1/Lv2/Lv3).
	smap.call("select_edit_level_for_test", 1)
	for _m in 4:
		await process_frame
	var border: Color = smap.call("get_edit_panel_border_color")
	var title := str(smap.call("get_edit_node_title"))
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_edit_node.png")
	img.save_png("/opt/cursor/artifacts/starmap_edit_node.png")
	print(
		"[capture] EDIT NODE OK title=", title,
		" border=", border,
		" cost=", smap.call("get_edit_cost_value"),
		" cur=", smap.call("get_edit_currency"),
		" lv=", smap.call("get_edit_level")
	)
	quit(0)
