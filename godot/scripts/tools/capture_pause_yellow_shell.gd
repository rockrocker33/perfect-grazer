extends SceneTree
## Capture Phaser PauseMenu yellow shell + gradient PAUSED title.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var sm_boot: Node = get_root().get_node("SaveManager")
	sm_boot.call("mark_tutorial_seen", "introSeen")
	sm_boot.call("mark_tutorial_seen", "grazeSeen")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] failed to load game err=", err)
		quit(1)
		return
	for _i in 8:
		await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no scene")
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
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")

	gs.set("is_paused", true)
	game.get("pause_layer").visible = true
	for _j in 6:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/pause_yellow_shell.png")
	img.save_png("/opt/cursor/artifacts/pause_yellow_shell.png")
	print(
		"[capture] pause yellow shell OK title=", game.call("get_pause_title_text"),
		" title_px=", game.call("get_pause_title_font_size"),
		" border=", game.call("get_pause_shell_border_color"),
		" title_col=", game.call("get_pause_title_color")
	)
	quit(0)
