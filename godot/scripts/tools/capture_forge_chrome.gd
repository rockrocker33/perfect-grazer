extends SceneTree
## Capture Procedural Audio Forge chrome (Phaser GenerateMusicMenu).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/generate_music_menu.tscn")
	if err != OK:
		printerr("[capture] forge menu load failed")
		quit(1)
		return
	for _i in 16:
		await process_frame
	var forge := current_scene
	if forge == null:
		printerr("[capture] no forge")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/forge_chrome.png")
	img.save_png("/opt/cursor/artifacts/forge_chrome.png")
	print(
		"[capture] forge chrome OK return=", forge.call("get_return_text"),
		" gen=", forge.call("get_generate_text"),
		" title=", forge.call("get_title_display"),
		" title_px=", forge.call("get_title_font_size"),
		" hint=", forge.call("get_hint_text"),
		" nav=", forge.call("get_nav_text")
	)

	forge.call("set_busy_chrome_for_test", true)
	for _j in 6:
		await process_frame
	img = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/forge_synthesizing.png")
	img.save_png("/opt/cursor/artifacts/forge_synthesizing.png")
	print("[capture] forge synthesizing OK gen=", forge.call("get_generate_text"))
	quit(0)
