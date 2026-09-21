extends SceneTree
## Capture HUD multiplier yellow-500 chip (Phaser text-2xl / no border).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	var sm: Node = get_root().get_node("SaveManager")
	lang.call("set_language", "en")
	var unlocked: Dictionary = sm.get("starmap_unlocked")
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
	hud.call("set_multipliers", 2.50, 1.5, 1.3, 1.0)
	hud.call("set_survival", 42.0)
	hud.call("set_score", 9001, 12)
	hud.call("set_heat", 250.0, 1000.0)
	for _j in 8:
		await process_frame
	var bg: Color = hud.call("get_mult_total_bg_color")
	if absf(bg.r - 0.918) > 0.05:
		printerr("[capture] yellow-500 weak got=", bg)
		quit(1)
		return
	if int(hud.call("get_mult_total_border_width")) != 0:
		printerr("[capture] border should be 0 got=", hud.call("get_mult_total_border_width"))
		quit(1)
		return
	if int(hud.call("get_mult_total_font_size")) != 24:
		printerr("[capture] font size expect 24 got=", hud.call("get_mult_total_font_size"))
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/hud_mult_yellow_chip.png")
	img.save_png("/opt/cursor/artifacts/hud_mult_yellow_chip.png")
	print(
		"[capture] mult yellow chip OK text=", hud.call("get_mult_total_text"),
		" bg=", bg, " fs=", hud.call("get_mult_total_font_size")
	)
	quit(0)
