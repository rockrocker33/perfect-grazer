extends SceneTree
## Capture graze ACKNOWLEDGE yellow-500 hover (no scale).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 24:
		await process_frame
	var root := current_scene
	if root == null:
		printerr("[capture] no game")
		quit(1)
		return
	var start = root.get("_start_overlay")
	if start != null:
		if start.has_method("dismiss"):
			start.call("dismiss")
		elif start.has_method("hide_overlay"):
			start.call("hide_overlay")
	var tut = root.get("_tutorial")
	if tut == null:
		printerr("[capture] no tutorial")
		quit(1)
		return
	tut.call("show_graze")
	for _j in 10:
		await process_frame
	var idle: Color = tut.call("get_cta_bg_color")
	if absf(idle.r - 0.792) > 0.05:
		printerr("[capture] yellow-600 idle weak got=", idle)
		quit(1)
		return
	tut.call("focus_cta_for_test")
	for _k in 6:
		await process_frame
	var hot: Color = tut.call("get_cta_bg_color")
	if absf(hot.r - 0.918) > 0.05:
		printerr("[capture] yellow-500 hover weak got=", hot)
		quit(1)
		return
	if absf(float(tut.call("get_cta_scale")) - 1.0) > 0.02:
		printerr("[capture] graze should not scale got=", tut.call("get_cta_scale"))
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/graze_acknowledge_hover.png")
	img.save_png("/opt/cursor/artifacts/graze_acknowledge_hover.png")
	print("[capture] graze ACKNOWLEDGE hover OK idle=", idle, " hot=", hot)
	quit(0)
