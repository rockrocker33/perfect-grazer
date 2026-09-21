extends SceneTree
## Capture combat HUD survival timer flash (cyan-300 + scale-110 + glow).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm: Node = get_root().get_node("SaveManager")
	var tuts: Dictionary = sm.get("tutorials")
	tuts["introSeen"] = true
	tuts["grazeSeen"] = true
	tuts["settlementGuideSeen"] = true
	tuts["starMapGuideSeen"] = true
	tuts["dataIntroSeen"] = true
	sm.set("tutorials", tuts)
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 16:
		await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no game")
		quit(1)
		return
	game.call("_on_run_started")
	get_root().get_node("GameState").set("is_paused", false)
	var start = game.get("_start_overlay")
	if start:
		start.call("hide_overlay")
	var tut = game.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	var hud = game.get("_combat_hud")
	if hud == null:
		printerr("[capture] no combat hud")
		quit(1)
		return
	hud.call("set_survival", 65.42)
	hud.call("flash_survival_for_test")
	for _k in 4:
		await process_frame
	if absf(float(hud.call("get_survival_timer_scale")) - 1.1) > 0.02:
		printerr("[capture] timer flash scale bad got=", hud.call("get_survival_timer_scale"))
		quit(1)
		return
	var fc: Color = hud.call("get_survival_timer_font_color")
	if fc.b < 0.9 or fc.r > 0.8:
		printerr("[capture] timer flash expect cyan-300 got=", fc)
		quit(1)
		return
	if int(hud.call("get_survival_timer_outline_size")) < 10:
		printerr("[capture] timer flash outline weak got=", hud.call("get_survival_timer_outline_size"))
		quit(1)
		return
	if float(hud.call("get_survival_timer_nudge_x")) < 2.0:
		printerr("[capture] timer flash translate-x weak got=", hud.call("get_survival_timer_nudge_x"))
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/hud_survival_flash.png")
	img.save_png("/opt/cursor/artifacts/hud_survival_flash.png")
	print(
		"[capture] survival flash OK scale=", hud.call("get_survival_timer_scale"),
		" nudge=", hud.call("get_survival_timer_nudge_x"),
		" outline=", hud.call("get_survival_timer_outline_size"),
		" color=", fc
	)
	quit(0)
