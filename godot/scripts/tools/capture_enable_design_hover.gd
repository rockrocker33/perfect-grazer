extends SceneTree
## Capture ENABLE DESIGN MODE yellow-500 hover chrome.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 24:
		await process_frame
	var sm := current_scene
	if sm == null:
		printerr("[capture] no star map")
		quit(1)
		return
	if not bool(sm.call("is_enable_design_visible")):
		printerr("[capture] ENABLE DESIGN not visible")
		quit(1)
		return
	var idle: Color = sm.call("get_enable_design_bg_color", false)
	if absf(idle.r - 0.792) > 0.05:
		printerr("[capture] yellow-600 idle weak got=", idle)
		quit(1)
		return
	sm.call("hover_enable_design_for_test")
	for _j in 6:
		await process_frame
	var hot: Color = sm.call("get_enable_design_bg_color", false) # normal swapped to hover
	if absf(hot.r - 0.918) > 0.05:
		printerr("[capture] yellow-500 hover weak got=", hot)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_enable_design_hover.png")
	img.save_png("/opt/cursor/artifacts/starmap_enable_design_hover.png")
	print("[capture] ENABLE DESIGN hover OK idle=", idle, " hot=", hot)
	quit(0)
