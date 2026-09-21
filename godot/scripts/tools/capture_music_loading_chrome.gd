extends SceneTree
## Capture Phaser GameCanvas ANALYZING AUDIO loading overlay.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var mc: Node = get_root().get_node("MusicController")
	mc.call("clear_stream_cache_for_test")
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 4:
		await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no scene")
		quit(1)
		return
	var overlay = game.get("_music_loading")
	if overlay == null:
		printerr("[capture] music loading overlay missing")
		quit(1)
		return
	mc.call("play_track", "neon_space")
	for _j in 6:
		await process_frame
	if not bool(overlay.call("is_blocking")):
		overlay.call("show_for_test")
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/music_loading_chrome.png")
	img.save_png("/opt/cursor/artifacts/music_loading_chrome.png")
	print(
		"[capture] music loading chrome OK headline=", overlay.call("get_headline_text"),
		" title_px=", overlay.call("get_headline_font_size"),
		" wait=", overlay.call("get_wait_text"),
		" wait_px=", overlay.call("get_wait_font_size"),
		" spin=", overlay.call("get_spinner_label_text"),
		" spin_px=", overlay.call("get_spinner_font_size")
	)
	quit(0)
