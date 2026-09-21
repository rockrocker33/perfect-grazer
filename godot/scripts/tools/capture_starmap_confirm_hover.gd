extends SceneTree
## Capture upgrade-confirm CANCEL gray-800 + CONFIRM yellow-500 idle hover (Phaser StarMap).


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
	unlocked["heat_1"] = 0
	sm.set("starmap_unlocked", unlocked)
	var cur: Dictionary = sm.get("currency")
	cur["blue"] = maxi(int(cur.get("blue", 0)), 200)
	sm.set("currency", cur)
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
	smap.call("_on_node", {
		"id": "heat_1",
		"label": "Heat Decay I",
		"cost": 40,
		"currency": "blue",
		"max": 1,
		"req": ["data_extractor"],
		"desc": "-1 heat decay",
	})
	for _j in 8:
		await process_frame
		if bool(smap.call("is_confirm_open")):
			break
	if not bool(smap.call("is_confirm_open")):
		printerr("[capture] confirm not open")
		quit(1)
		return

	# CONFIRM stays selected; paint CANCEL gray-800 hover.
	smap.call("hover_confirm_cancel_for_test")
	for _c in 4:
		await process_frame
	var cancel_bg: Color = smap.call("get_confirm_cancel_bg_color", false)
	if absf(cancel_bg.r - 0.122) > 0.05 or absf(cancel_bg.g - 0.161) > 0.05:
		printerr("[capture] CANCEL gray-800 weak got=", cancel_bg)
		quit(1)
		return
	var img_cancel: Image = get_root().get_viewport().get_texture().get_image()
	img_cancel.save_png("/opt/cursor/artifacts/screenshots/starmap_confirm_cancel_hover.png")
	img_cancel.save_png("/opt/cursor/artifacts/starmap_confirm_cancel_hover.png")

	# Idle CONFIRM yellow-500 hover (CANCEL selected under the hood).
	smap.call("hover_confirm_ok_for_test")
	for _o in 4:
		await process_frame
	var ok_bg: Color = smap.call("get_confirm_ok_bg_color", false)
	if absf(ok_bg.r - 0.918) > 0.05 or absf(ok_bg.g - 0.702) > 0.05:
		printerr("[capture] CONFIRM yellow-500 weak got=", ok_bg)
		quit(1)
		return
	var img_ok: Image = get_root().get_viewport().get_texture().get_image()
	img_ok.save_png("/opt/cursor/artifacts/screenshots/starmap_confirm_ok_hover.png")
	img_ok.save_png("/opt/cursor/artifacts/starmap_confirm_ok_hover.png")

	print("[capture] confirm idle hover OK cancel=", cancel_bg, " ok=", ok_bg)
	quit(0)
