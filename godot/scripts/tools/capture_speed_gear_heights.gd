extends SceneTree
## Capture SPEED GEAR bar heights (locked 6 / current 16 / other 8).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	var sm: Node = get_root().get_node("SaveManager")
	lang.call("set_language", "en")
	var unlocked: Dictionary = sm.get("starmap_unlocked")
	unlocked["unlock_gear"] = 1
	unlocked["unlock_gear_1"] = 1
	unlocked["unlock_gear_4"] = 1
	unlocked["heat_unlock"] = 1
	sm.set("starmap_unlocked", unlocked)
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
	var ch = root.get("_combat_hud")
	if ch == null:
		printerr("[capture] no combat hud")
		quit(1)
		return
	ch.call("set_gear", 3, 1, 4, true)
	ch.call("refresh_labels")
	for _j in 6:
		await process_frame
	if absf(float(ch.call("get_gear_bar_height", 3)) - 16.0) > 0.5:
		printerr("[capture] current gear h bad got=", ch.call("get_gear_bar_height", 3))
		quit(1)
		return
	if absf(float(ch.call("get_gear_bar_height", 1)) - 8.0) > 0.5:
		printerr("[capture] filled other h bad got=", ch.call("get_gear_bar_height", 1))
		quit(1)
		return
	if absf(float(ch.call("get_gear_bar_height", 5)) - 6.0) > 0.5:
		printerr("[capture] locked h bad got=", ch.call("get_gear_bar_height", 5))
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/hud_speed_gear_heights.png")
	img.save_png("/opt/cursor/artifacts/hud_speed_gear_heights.png")
	print(
		"[capture] gear heights OK cur=", ch.call("get_gear_bar_height", 3),
		" fill=", ch.call("get_gear_bar_height", 1),
		" lock=", ch.call("get_gear_bar_height", 5)
	)
	quit(0)
