extends SceneTree
## Capture forge Download/Loader CTA + RETURN ArrowLeft (Phaser GenerateMusicMenu).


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
	if not bool(forge.call("has_return_arrow_glyph")):
		printerr("[capture] return ArrowLeft missing got=", forge.call("get_return_text"))
		quit(1)
		return
	if not bool(forge.call("has_generate_download_glyph")):
		printerr("[capture] Download glyph missing got=", forge.call("get_generate_glyph"))
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/forge_chrome.png")
	img.save_png("/opt/cursor/artifacts/forge_chrome.png")
	img.save_png("/opt/cursor/artifacts/forge_cta_glyphs.png")
	print(
		"[capture] forge chrome OK return=", forge.call("get_return_text"),
		" gen=", forge.call("get_generate_text"),
		" glyph=", forge.call("get_generate_glyph"),
		" title=", forge.call("get_title_display"),
		" title_px=", forge.call("get_title_font_size")
	)

	forge.call("set_busy_chrome_for_test", true)
	for _j in 10:
		await process_frame
	if not bool(forge.call("has_generate_loader_glyph")):
		printerr("[capture] Loader glyph missing got=", forge.call("get_generate_glyph"))
		quit(1)
		return
	img = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/forge_synthesizing.png")
	img.save_png("/opt/cursor/artifacts/forge_synthesizing.png")
	print("[capture] forge synthesizing OK gen=", forge.call("get_generate_text"), " glyph=", forge.call("get_generate_glyph"))
	quit(0)
