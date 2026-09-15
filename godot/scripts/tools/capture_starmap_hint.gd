extends SceneTree
## Capture star-map ZH idle hint (starmap.hint i18n).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm: Node = get_root().get_node("SaveManager")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "zh")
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
	for _j in 4:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	var path := "/opt/cursor/artifacts/screenshots/starmap_hint_zh.png"
	var save_err := img.save_png(path)
	if save_err != OK:
		printerr("[capture] save failed ", save_err)
		quit(1)
		return
	var info = smap.get("info")
	print("[capture] wrote ", path, " hint=", info.text if info else "?")
	quit(0)
