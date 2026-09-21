extends SceneTree
## Capture Settings AUDIO Music glyph + DISPLAY/AUDIO section underlines.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("set_volume", "master", 42.0)
	sm.call("set_volume", "bgm", 33.0)
	sm.call("set_volume", "sfx", 55.0)
	var err := change_scene_to_file("res://scenes/main_menu.tscn")
	if err != OK:
		printerr("[capture] main menu load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var menu := current_scene
	if menu == null:
		printerr("[capture] no menu")
		quit(1)
		return
	menu.call("open_settings_for_test")
	for _j in 12:
		await process_frame
	menu.call("_refresh_volume_labels")
	# Scroll body so AUDIO CONFIG (Music glyph) is in view.
	var scroll := menu.find_child("BodyScroll", true, false) as ScrollContainer
	var audio := menu.find_child("AudioHeader", true, false) as Control
	if scroll and audio:
		scroll.ensure_control_visible(audio)
	for _k in 6:
		await process_frame
	if not bool(menu.call("has_audio_music_glyph")):
		printerr("[capture] audio Music glyph missing")
		quit(1)
		return
	if not bool(menu.call("has_audio_section_underline")):
		printerr("[capture] audio underline missing")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settings_volume_sliders.png")
	img.save_png("/opt/cursor/artifacts/settings_volume_sliders.png")
	img.save_png("/opt/cursor/artifacts/settings_audio_music_header.png")
	print(
		"[capture] settings audio header OK title=", menu.call("get_audio_config_text"),
		" glyph=♫ px=", menu.call("get_audio_header_font_size"),
		" display=", menu.call("get_display_config_text"),
		" master=", menu.call("get_volume_value_text", "master")
	)
	quit(0)
