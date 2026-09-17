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
	var border: Color = smap.call("get_confirm_border_color") if smap.has_method("get_confirm_border_color") else Color(0, 0, 0, 0)
	var cost_txt := str(smap.call("get_confirm_cost_text")) if smap.has_method("get_confirm_cost_text") else ""
	_save("starmap_confirm_upgrade")
	# Unique walkthrough name (immutable artifacts).
	var tex := get_root().get_viewport().get_texture()
	if tex:
		var img: Image = tex.get_image()
		if img:
			img.save_png("/opt/cursor/artifacts/starmap_confirm_yellow_chrome.png")
	print("[capture] OK border=", border, " cost=", cost_txt, " warn=", smap.call("has_confirm_warn_icon") if smap.has_method("has_confirm_warn_icon") else false)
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
