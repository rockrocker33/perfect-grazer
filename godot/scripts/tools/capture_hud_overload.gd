extends SceneTree
## Capture combat HUD >>> SYSTEM OVERLOAD <<< chrome.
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
	sm.call("unlock_node", "overload_unlock")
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
	var heat = game.get("heat")
	heat.call("reset")
	heat.call("set_heat", 950.0)
	var hud = game.get("_combat_hud")
	hud.call("refresh_labels")
	hud.call("set_survival", 42.5)
	hud.call("set_score", 8888, 120)
	hud.call("set_heat", 950.0, 1000.0)
	hud.call("set_multipliers", 2.0, 1.5, 1.5, 1.0)
	for _j in 8:
		await process_frame
	var tex = get_root().get_viewport().get_texture()
	var img = tex.get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/hud_overload_chrome.png")
	img.save_png("/opt/cursor/artifacts/hud_overload_chrome.png")
	print(
		"[capture] HUD overload OK status=", hud.call("get_heat_status_text"),
		" title=", hud.get("_timer_title").text,
		" heat_title_col=", hud.call("get_heat_title_color"),
		" ice_row=", hud.call("is_ice_chip_on_status_row")
	)
	quit(0)
