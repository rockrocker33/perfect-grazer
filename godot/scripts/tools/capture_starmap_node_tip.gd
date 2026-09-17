extends SceneTree
## Capture Phaser StarMap play-mode node hover tip (MAXED/Cost/Lv).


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
	sm.set("starmap_unlocked", unlocked)
	# Seed blue currency so Cost: afford color is yellow when applicable.
	var cur: Dictionary = sm.get("currency")
	cur["blue"] = 200
	sm.set("currency", cur)

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var smap := current_scene
	if smap == null or not smap.has_method("has_node_tip"):
		printerr("[capture] no node tip helpers")
		quit(1)
		return
	var tut = smap.get("_tutorial")
	if tut != null and tut.has_method("is_active") and bool(tut.call("is_active")):
		tut.call("hide_overlay")
	if bool(smap.call("is_editing")):
		smap.call("_set_editing", false)
		for _w in 12:
			await process_frame
	# Prefer a non-maxed tip (Cost:) when available; else Grazer MAXED.
	var tip_id := "heat_1"
	if not bool(smap.call("show_node_tip_for_test", tip_id)):
		tip_id = "Grazer"
		if not bool(smap.call("show_node_tip_for_test", tip_id)):
			printerr("[capture] could not show tip")
			quit(1)
			return
	smap.call("select_node_for_test", tip_id)
	if smap.has_method("_center_on"):
		smap.call("_center_on", tip_id)
	for _k in 8:
		await process_frame
	if not bool(smap.call("is_node_tip_visible")):
		printerr("[capture] tip not visible")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_node_tip.png")
	img.save_png("/opt/cursor/artifacts/starmap_node_tip.png")
	print(
		"[capture] node tip OK id=", smap.call("get_node_tip_node_id"),
		" title=", smap.call("get_node_tip_title"),
		" cost=", smap.call("get_node_tip_cost_text"),
		" lv=", smap.call("get_node_tip_level_text")
	)
	quit(0)
