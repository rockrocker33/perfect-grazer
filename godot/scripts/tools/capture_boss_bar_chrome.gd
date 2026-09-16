extends SceneTree
## Capture Phaser BossWidget progress-bar border chrome (yellow→orange→red).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("mark_tutorial_seen", "introSeen")
	sm.call("mark_tutorial_seen", "grazeSeen")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 14:
		await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no scene")
		quit(1)
		return
	game.call("_on_run_started")
	var tut = game.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	var start = game.get("_start_overlay")
	if start:
		start.call("hide_overlay")
	game.set("_waiting_for_start", false)
	game.set_process(false)
	var bw = game.get("_boss_widget")
	if bw == null:
		printerr("[capture] boss widget missing")
		quit(1)
		return
	bw.call("reset_visual")
	bw.set("_intro_t", 1.0)
	bw.set("_bar_width", 380.0)
	bw.call("set_clear_progress", 1500.0, 3000.0)
	for _j in 8:
		await process_frame
	_save("boss_bar_mid_chrome")
	print("[capture] boss mid border=", bw.call("get_bar_border_color"), " prog=", bw.call("get_progress"))
	bw.call("set_clear_progress", 3000.0, 3000.0)
	for _k in 6:
		await process_frame
	_save("boss_bar_full_chrome")
	print("[capture] boss full border=", bw.call("get_bar_border_color"))
	quit(0)


func _save(name: String) -> void:
	var tex := get_root().get_viewport().get_texture()
	if tex == null:
		return
	var img: Image = tex.get_image()
	if img == null:
		return
	img.save_png("/opt/cursor/artifacts/screenshots/%s.png" % name)
	img.save_png("/opt/cursor/artifacts/%s.png" % name)
	print("[capture] saved ", name)
