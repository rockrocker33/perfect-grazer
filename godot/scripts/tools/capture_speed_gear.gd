extends SceneTree
## Capture SPEED GEAR HUD label + bars (Phaser speedGear).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	var sm: Node = get_root().get_node("SaveManager")
	lang.call("set_language", "zh")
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
	root.set("_waiting_for_start", false)
	if root.has_method("_set_gear"):
		root.call("_set_gear", 3, false)
	var hud = root.get("_combat_hud")
	if hud == null:
		printerr("[capture] combat hud missing")
		quit(1)
		return
	hud.call("set_gear", 3, 1, 4, true)
	hud.call("refresh_labels")
	hud.call("set_survival", 42.0)
	hud.call("set_score", 9001, 12)
	hud.call("set_heat", 250.0, 1000.0)
	for _j in 20:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	var path := "/opt/cursor/artifacts/screenshots/combat_speed_gear_zh.png"
	var save_err := img.save_png(path)
	if save_err != OK:
		printerr("[capture] save failed ", save_err)
		quit(1)
		return
	print(
		"[capture] wrote ",
		path,
		" label=",
		hud.call("get_gear_label_text"),
		" gear=",
		hud.call("get_current_gear")
	)
	quit(0)
