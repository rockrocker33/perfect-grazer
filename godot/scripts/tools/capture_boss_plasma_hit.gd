extends SceneTree
## Capture boss vinyl plasma-hit chrome (yellow-400 / brightness-150 / scale-105).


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
	if tut != null and tut.has_method("hide_overlay"):
		tut.call("hide_overlay")
	root.set_process(false)
	var bw = root.get("_boss_widget")
	if bw == null:
		printerr("[capture] no boss widget")
		quit(1)
		return
	bw.call("reset_visual")
	bw.set("_intro_t", 1.0)
	bw.call("set_clear_progress", 900.0, 3000.0)
	bw.call("hold_hit_for_test", true)
	for _j in 8:
		await process_frame
	if absf(float(bw.call("get_vinyl_scale")) - 1.05) > 0.02:
		printerr("[capture] plasma scale bad got=", bw.call("get_vinyl_scale"))
		quit(1)
		return
	var rim: Color = bw.call("get_vinyl_rim_color")
	if rim.r < 0.9 or rim.b > 0.2:
		printerr("[capture] yellow-400 rim weak got=", rim)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/boss_plasma_hit.png")
	img.save_png("/opt/cursor/artifacts/boss_plasma_hit.png")
	print(
		"[capture] boss plasma hit OK scale=", bw.call("get_vinyl_scale"),
		" rim=", rim, " mod=", bw.call("get_vinyl_modulate")
	)
	quit(0)
