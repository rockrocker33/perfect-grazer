extends SceneTree
## Capture combat HUD without legacy EventLabel / Hint (Phaser GameHUD parity).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm = get_root().get_node("SaveManager")
	var tuts = sm.get("tutorials")
	tuts["settlementGuideSeen"] = true
	tuts["introSeen"] = true
	tuts["grazeSeen"] = true
	sm.set("tutorials", tuts)
	sm.call("unlock_node", "heat_unlock")
	sm.call("unlock_node", "heat_capacity", 8)
	get_root().get_node("LanguageManager").call("set_language", "en")
	change_scene_to_file("res://scenes/game.tscn")
	for _i in 12:
		await process_frame
	var game = current_scene
	game.call("_on_run_started")
	get_root().get_node("GameState").set("is_paused", false)
	var start = game.get("_start_overlay")
	if start:
		start.call("hide_overlay")
	var tut = game.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	var hud = game.get("_combat_hud")
	hud.call("refresh_labels")
	hud.call("set_survival", 42.5)
	hud.call("set_score", 8888, 120)
	hud.call("set_heat", 450.0, 1000.0)
	hud.call("set_multipliers", 2.0, 1.5, 1.5, 1.0)
	for _j in 8:
		await process_frame
	var event_lbl := game.get_node_or_null("HUD/Root/EventLabel") as CanvasItem
	var hint_lbl := game.get_node_or_null("HUD/Root/Hint") as CanvasItem
	if event_lbl != null and event_lbl.visible:
		printerr("[capture] EventLabel still visible")
		quit(1)
		return
	if hint_lbl != null and hint_lbl.visible:
		printerr("[capture] Hint still visible")
		quit(1)
		return
	var tex = get_root().get_viewport().get_texture()
	var img = tex.get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/combat_hud_no_hint.png")
	img.save_png("/opt/cursor/artifacts/combat_hud_no_hint.png")
	print("[capture] combat HUD no EventLabel/Hint OK")
	quit(0)
