extends SceneTree
## Capture Phaser GameHUD OVERLOAD BUSTER + FIRE banner chrome.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("mark_tutorial_seen", "introSeen")
	sm.call("mark_tutorial_seen", "grazeSeen")
	sm.call("unlock_node", "heat_unlock")
	sm.call("unlock_node", "heat_capacity", 8)
	sm.call("unlock_node", "overload_unlock")
	sm.call("unlock_node", "overload_buster")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 12:
		await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no scene")
		quit(1)
		return
	game.call("_on_run_started")
	var gs: Node = get_root().get_node("GameState")
	gs.set("is_paused", false)
	var start = game.get("_start_overlay")
	if start:
		start.call("hide_overlay")
	var tut = game.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	game.set("_waiting_for_start", false)
	var player = game.get("player")
	if player:
		player.call("revive", Vector2(640, 500))
	var heat = game.get("heat")
	heat.call("reset")
	heat.call("set_heat", 1000.0)
	game.call("_update_overload_banner")
	for _j in 10:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/overload_buster_ready_chrome.png")
	img.save_png("/opt/cursor/artifacts/overload_buster_ready_chrome.png")
	var banner = game.get("_overload_banner")
	print(
		"[capture] overload READY chrome OK title=", banner.call("get_ready_title_text"),
		" title_px=", banner.call("get_ready_title_font_size"),
		" sub=", banner.call("get_sub_text"),
		" state=", banner.call("get_state")
	)
	game.call("_cast_buster")
	for _k in 8:
		await process_frame
	var img2: Image = get_root().get_viewport().get_texture().get_image()
	img2.save_png("/opt/cursor/artifacts/screenshots/overload_buster_fire_chrome.png")
	img2.save_png("/opt/cursor/artifacts/overload_buster_fire_chrome.png")
	print(
		"[capture] overload FIRE chrome OK title=", banner.call("get_fire_title_text"),
		" title_px=", banner.call("get_fire_title_font_size"),
		" state=", banner.call("get_state")
	)
	quit(0)
