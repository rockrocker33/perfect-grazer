extends SceneTree
## Capture star-map paid-upgrade confirm dialog.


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
	unlocked["heat_1"] = 0
	sm.set("starmap_unlocked", unlocked)
	var cur: Dictionary = sm.get("currency")
	cur["blue"] = maxi(int(cur.get("blue", 0)), 200)
	sm.set("currency", cur)

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 12:
		await process_frame
	var smap := current_scene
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
	for _j in 6:
		await process_frame
		if bool(smap.call("is_confirm_open")):
			break
	if not bool(smap.call("is_confirm_open")):
		printerr("[capture] confirm not open")
		quit(1)
		return
	# Show CANCEL focus then CONFIRM focus shots.
	if smap.has_method("select_confirm_for_test"):
		smap.call("select_confirm_for_test", false)
		for _c0 in 4:
			await process_frame
		_save("starmap_confirm_cancel_focus")
		var tex0 := get_root().get_viewport().get_texture()
		if tex0:
			var img0: Image = tex0.get_image()
			if img0:
				img0.save_png("/opt/cursor/artifacts/starmap_confirm_cancel_focus.png")
		smap.call("select_confirm_for_test", true)
		for _c1 in 4:
			await process_frame
	var border: Color = smap.call("get_confirm_border_color") if smap.has_method("get_confirm_border_color") else Color(0, 0, 0, 0)
	var cost_txt := str(smap.call("get_confirm_cost_text")) if smap.has_method("get_confirm_cost_text") else ""
	_save("starmap_confirm_upgrade")
	var tex := get_root().get_viewport().get_texture()
	if tex:
		var img: Image = tex.get_image()
		if img:
			img.save_png("/opt/cursor/artifacts/starmap_confirm_yellow_chrome.png")
			img.save_png("/opt/cursor/artifacts/starmap_confirm_selection_demo.png")
	print(
		"[capture] OK border=", border, " cost=", cost_txt,
		" sel=", smap.call("get_confirm_selection") if smap.has_method("get_confirm_selection") else "",
		" footer=", smap.call("get_confirm_footer_text") if smap.has_method("get_confirm_footer_text") else ""
	)
	quit(0)


func _save(name: String) -> void:
	var tex := get_root().get_viewport().get_texture()
	if tex == null:
		printerr("[capture] null tex ", name)
		return
	var img: Image = tex.get_image()
	if img == null:
		printerr("[capture] null img ", name)
		return
	var path := "/opt/cursor/artifacts/screenshots/%s.png" % name
	img.save_png(path)
	print("[capture] wrote ", path)
