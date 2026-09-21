extends SceneTree
## Capture Phaser graze tutorial yellow SYSTEM ALERT chrome.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 10:
		await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no scene")
		quit(1)
		return
	var start = game.get("_start_overlay")
	if start:
		start.call("hide_overlay")
	var tut = game.get("_tutorial")
	if tut == null:
		printerr("[capture] tutorial missing")
		quit(1)
		return
	tut.call("show_graze_for_test")
	for _j in 8:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/tutorial_graze_chrome.png")
	img.save_png("/opt/cursor/artifacts/tutorial_graze_chrome.png")
	print(
		"[capture] graze tutorial chrome OK alert=", tut.call("get_alert_text"),
		" title_px=", tut.call("get_alert_font_size"),
		" tag=", tut.call("get_tag_text"),
		" tag_px=", tut.call("get_tag_font_size"),
		" cta=", tut.call("get_cta_text"),
		" body=", tut.call("get_rich_body_text")
	)
	quit(0)
