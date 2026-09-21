extends SceneTree
## Capture Phaser StarMap zoom chrome ([R]/[E] + −/+).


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
	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 24:
		await process_frame
	var smap := current_scene
	if smap == null or not smap.has_method("has_zoom_chrome"):
		printerr("[capture] no zoom chrome helpers")
		quit(1)
		return
	var tut = smap.get("_tutorial")
	if tut != null and tut.has_method("is_active") and bool(tut.call("is_active")):
		tut.call("hide_overlay")
	if not bool(smap.call("has_zoom_chrome")):
		printerr("[capture] zoom chrome missing")
		quit(1)
		return
	smap.call("zoom_step", 0.2)
	for _j in 8:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_zoom_chrome.png")
	img.save_png("/opt/cursor/artifacts/starmap_zoom_chrome.png")
	print(
		"[capture] zoom chrome OK in=", smap.call("get_zoom_in_hint_text"),
		" out=", smap.call("get_zoom_out_hint_text"),
		" zoom=", smap.call("get_zoom")
	)
	quit(0)
