extends SceneTree
## Capture Phaser StarMap design cursor (dashed ring + MOVING tip on cursor).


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
	sm.set("starmap_unlocked", unlocked)

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var smap := current_scene
	if smap == null or not smap.has_method("has_design_ring"):
		printerr("[capture] no design cursor helpers")
		quit(1)
		return
	var tut = smap.get("_tutorial")
	if tut != null and tut.has_method("is_active") and bool(tut.call("is_active")):
		tut.call("hide_overlay")
	smap.call("set_editing_for_test", true)
	for _j in 12:
		await process_frame
	if smap.has_method("_center_on"):
		smap.call("_center_on", "Grazer")
	smap.call("begin_drag_for_test", "Grazer")
	# Nudge cursor into map so design cursor + MOVING tip are visible.
	if smap.has_method("_update_design_cursor"):
		# Place cursor near map center via synthetic global mouse is hard headless;
		# force design cursor visible at map mid for capture.
		var cursor = smap.get("_design_cursor")
		if cursor != null:
			var map_area = smap.get("map_area")
			if map_area != null:
				cursor.visible = true
				cursor.global_position = map_area.get_global_rect().get_center() - cursor.size * 0.5
	smap.call("_refresh_moving_hud")
	for _k in 8:
		await process_frame
	if not bool(smap.call("has_design_ring")):
		printerr("[capture] design ring missing")
		quit(1)
		return
	if not bool(smap.call("is_moving_hud_visible")):
		printerr("[capture] MOVING HUD not visible")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_design_cursor.png")
	img.save_png("/opt/cursor/artifacts/starmap_design_cursor.png")
	print(
		"[capture] design cursor OK ring=", smap.call("has_design_ring"),
		" on_cursor=", smap.call("is_moving_hud_on_cursor"),
		" drop=", smap.call("get_moving_drop_hint"),
		" hud=", smap.call("get_moving_hud_text")
	)
	quit(0)
