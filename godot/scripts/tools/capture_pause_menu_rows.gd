extends SceneTree
## Capture PauseMenu justify-between rows (caption left, accent icon right).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("mark_tutorial_seen", "introSeen")
	sm.call("mark_tutorial_seen", "grazeTutorialSeen")
	sm.call("mark_tutorial_seen", "grazeSeen")
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 30:
		await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no game")
		quit(1)
		return
	game.call("_on_run_started")
	var gs: Node = get_root().get_node("GameState")
	gs.set("is_paused", false)
	var tut = game.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	var start_ov = game.get("_start_overlay")
	if start_ov:
		start_ov.call("hide_overlay")
	game.call("_refresh_labels")
	for _j in 10:
		await process_frame
	gs.set("is_paused", true)
	game.get("pause_layer").visible = true
	for _k in 6:
		await process_frame
	game.call("_refresh_pause_row_labels")
	game.call("focus_pause_row_for_test", "resume")
	for _m in 6:
		await process_frame
	if not bool(game.call("get_pause_row_is_justify_between", "resume")):
		printerr("[capture] pause resume expect justify-between layout")
		quit(1)
		return
	var border: Color = game.call("get_pause_row_border_color", "resume")
	if border.r < 0.7:
		printerr("[capture] selected yellow weak got=", border)
		quit(1)
		return
	var icon_col: Color = game.call("get_pause_row_icon_color", "resume")
	if icon_col.r < 0.7 or icon_col.g < 0.55:
		printerr("[capture] selected resume icon expect yellow got=", icon_col)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/pause_menu_rows.png")
	img.save_png("/opt/cursor/artifacts/pause_menu_rows.png")
	print(
		"[capture] pause menu rows OK resume=", game.call("get_pause_row_text", "resume"),
		" restart=", game.call("get_pause_row_text", "restart"),
		" exit=", game.call("get_pause_row_text", "exit"),
		" justify=", game.call("get_pause_row_is_justify_between", "resume"),
		" icon=", icon_col, " sel=", border,
		" scale=", game.call("get_pause_row_scale", "resume")
	)
	quit(0)
