extends SceneTree
## Capture SPEED GEAR shell hover:bg-black/60.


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
	var hud = root.get("_combat_hud")
	if hud == null:
		printerr("[capture] no combat hud")
		quit(1)
		return
	hud.call("set_gear", 3, 1, 4, true)
	hud.call("refresh_labels")
	hud.call("hover_gear_shell_for_test")
	for _j in 6:
		await process_frame
	var bg: Color = hud.call("get_gear_shell_bg_color")
	if absf(bg.a - 0.6) > 0.05:
		printerr("[capture] gear shell hover alpha bad got=", bg)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/hud_gear_shell_hover.png")
	img.save_png("/opt/cursor/artifacts/hud_gear_shell_hover.png")
	print("[capture] gear shell hover OK bg=", bg)
	quit(0)
