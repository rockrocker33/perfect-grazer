extends SceneTree
## Capture combat HUD HEAT SYSTEM OFFLINE (Phaser heatOffline).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	var sm: Node = get_root().get_node("SaveManager")
	lang.call("set_language", "zh")
	var unlocked: Dictionary = sm.get("starmap_unlocked")
	unlocked["heat_unlock"] = 0
	unlocked["heat_capacity"] = 0
	unlocked["overload_unlock"] = 0
	sm.set("starmap_unlocked", unlocked)
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var root := current_scene
	if root == null:
		printerr("[capture] no game")
		quit(1)
		return
	# Dismiss start overlay if present.
	var start = root.get("_start_overlay")
	if start != null and start.has_method("is_active") and bool(start.call("is_active")):
		if start.has_method("dismiss"):
			start.call("dismiss")
		elif start.has_method("hide_overlay"):
			start.call("hide_overlay")
	var tut = root.get("_tutorial")
	if tut != null and tut.has_method("hide_overlay"):
		tut.call("hide_overlay")
	var hud = root.get("_combat_hud")
	if hud == null:
		printerr("[capture] combat hud missing")
		quit(1)
		return
	hud.call("set_heat", 0.0, 0.0)
	hud.call("set_multipliers", 1.0, 1.0, 1.0, 1.0)
	hud.call("set_survival", 12.34)
	hud.call("set_score", 0, 0)
	for _j in 20:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	var path := "/opt/cursor/artifacts/screenshots/combat_heat_offline_zh.png"
	var save_err := img.save_png(path)
	if save_err != OK:
		printerr("[capture] save failed ", save_err)
		quit(1)
		return
	print(
		"[capture] wrote ",
		path,
		" offline=",
		hud.call("is_heat_offline"),
		" text=",
		hud.call("get_heat_status_text")
	)
	quit(0)
