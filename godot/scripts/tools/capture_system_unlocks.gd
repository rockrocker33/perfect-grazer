extends SceneTree
## Capture star-map system unlock tutorial overlays.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var sm: Node = get_root().get_node("SaveManager")
	var tuts: Dictionary = sm.get("tutorials")
	tuts["dataIntroSeen"] = true
	tuts["starMapGuideSeen"] = true
	sm.set("tutorials", tuts)
	var unlocked: Dictionary = sm.get("starmap_unlocked")
	unlocked["data_extractor"] = 1
	sm.set("starmap_unlocked", unlocked)
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map failed")
		quit(1)
		return
	for _i in 8:
		await process_frame
	var smap := current_scene
	var tut = smap.get("_tutorial")
	if tut != null and bool(tut.call("is_active")):
		tut.call("hide_overlay")

	smap.call("_after_unlock", "flash_unlock", true)
	await process_frame
	await process_frame
	_save("system_unlock_flash")

	smap.call("_after_unlock", "overload_unlock", true)
	await process_frame
	await process_frame
	_save("system_unlock_overload")

	print("[capture] OK")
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
	print("[capture] saved ", path, " err=", img.save_png(path))
