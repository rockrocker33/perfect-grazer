extends SceneTree
## Capture Phaser start overlay SYSTEM READY chrome.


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
	for _i in 10:
		await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no scene")
		quit(1)
		return
	var tut = game.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	var start = game.get("_start_overlay")
	if start == null:
		printerr("[capture] start overlay missing")
		quit(1)
		return
	start.call("show_for_test", 4500)
	for _j in 8:
		await process_frame
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/start_overlay_chrome.png")
	img.save_png("/opt/cursor/artifacts/start_overlay_chrome.png")
	print(
		"[capture] start overlay chrome OK title=", start.call("get_title_text"),
		" title_px=", start.call("get_title_font_size"),
		" target=", start.call("get_target_label_text"), " ", start.call("get_target_value_text"),
		" hint=", start.call("get_hint_text")
	)
	quit(0)
