extends SceneTree
## Capture EDIT NODE CANCEL gray-700 + APPLY green-500 hover (Phaser StarMap).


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
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")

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
	if str(smap.call("get_edit_apply_text")) != "APPLY":
		printerr("[capture] APPLY text bad got=", smap.call("get_edit_apply_text"))
		quit(1)
		return

	smap.call("hover_edit_apply_for_test")
	for _a in 4:
		await process_frame
	var apply_bg: Color = smap.call("get_edit_apply_bg_color", false)
	if absf(apply_bg.g - 0.773) > 0.05:
		printerr("[capture] APPLY green-500 weak got=", apply_bg)
		quit(1)
		return
	var img_apply: Image = get_root().get_viewport().get_texture().get_image()
	img_apply.save_png("/opt/cursor/artifacts/screenshots/starmap_edit_apply_hover.png")
	img_apply.save_png("/opt/cursor/artifacts/starmap_edit_apply_hover.png")

	# Re-open clean for CANCEL hover shot.
	smap.call("hide_edit_node_for_test")
	for _h in 4:
		await process_frame
	smap.call("open_edit_node_for_test", "flash_safety")
	for _r in 8:
		await process_frame
	smap.call("hover_edit_cancel_for_test")
	for _c in 4:
		await process_frame
	var cancel_bg: Color = smap.call("get_edit_cancel_bg_color", false)
	if absf(cancel_bg.r - 0.216) > 0.05:
		printerr("[capture] CANCEL gray-700 weak got=", cancel_bg)
		quit(1)
		return
	var img_cancel: Image = get_root().get_viewport().get_texture().get_image()
	img_cancel.save_png("/opt/cursor/artifacts/screenshots/starmap_edit_cancel_hover.png")
	img_cancel.save_png("/opt/cursor/artifacts/starmap_edit_cancel_hover.png")

	print("[capture] EDIT NODE CTA hover OK apply=", apply_bg, " cancel=", cancel_bg)
	quit(0)
