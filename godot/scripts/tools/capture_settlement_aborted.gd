extends SceneTree
## Capture pause Exit → ABORTED settlement (Phaser isManualExit).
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
	heat.call("add_score", 888.0, &"GRAZE")
	game.set("_survival", 33.0)
	game.set("_game_over", false)
	game.set("_currency_granted", false)
	get_root().get_node("GameState").set("is_paused", true)
	game.get("pause_layer").visible = true
	game.call("_do_pause_exit_to_settlement")
	for _j in 10:
		await process_frame
	var sett = game.get("_settlement")
	var tex = get_root().get_viewport().get_texture()
	var img = tex.get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settlement_status_aborted.png")
	img.save_png("/opt/cursor/artifacts/settlement_status_aborted.png")
	print("[capture] pause exit ABORTED OK badge=", sett.call("get_status_badge_text"), " phase=", sett.call("get_phase"), " title=", sett.get("_title").text)
	quit(0)
