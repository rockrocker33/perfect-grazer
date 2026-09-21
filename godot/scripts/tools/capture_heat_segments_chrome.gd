extends SceneTree
## Capture Phaser GameHUD skewed heat segment bar chrome.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("mark_tutorial_seen", "introSeen")
	sm.call("mark_tutorial_seen", "grazeSeen")
	sm.call("unlock_node", "heat_unlock")
	sm.call("unlock_node", "heat_capacity", 8)
	get_root().get_node("LanguageManager").call("set_language", "en")
	change_scene_to_file("res://scenes/game.tscn")
	for _i in 12:
		await process_frame
	var game := current_scene
	game.call("_on_run_started")
	get_root().get_node("GameState").set("is_paused", false)
	for n in ["_start_overlay", "_tutorial"]:
		var o = game.get(n)
		if o and o.has_method("hide_overlay"):
			o.call("hide_overlay")
	game.set("_waiting_for_start", false)
	game.set_process(false)
	var hud = game.get("_combat_hud")
	hud.call("set_heat", 650.0, 1000.0)
	hud.call("set_survival", 33.3)
	hud.call("refresh_labels")
	hud.set("_displayed_heat", 650.0)
	hud.call("_apply_segments")
	for _j in 10:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/heat_segments_chrome.png")
	img.save_png("/opt/cursor/artifacts/heat_segments_chrome.png")
	print(
		"[capture] heat segments OK skew=", hud.call("get_heat_segment_rotation_deg", 0),
		" border=", hud.call("get_heat_segment_border_color", 0),
		" grad=", hud.call("uses_heat_segment_gradient", 0),
		" cols=", hud.call("get_heat_segment_fill_colors", 0)
	)
	quit(0)
