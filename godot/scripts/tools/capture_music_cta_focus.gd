extends SceneTree
## Capture Music Select CTA keyboard focus highlight (ring-white + scale-110 + cyan-800).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/music_select.tscn")
	if err != OK:
		printerr("[capture] music select load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var menu := current_scene
	if menu == null:
		printerr("[capture] no music select")
		quit(1)
		return
	menu.call("focus_cta_for_test", "play")
	for _k in 6:
		await process_frame
	if absf(float(menu.call("get_cta_scale", "play")) - 1.1) > 0.02:
		printerr("[capture] play focus scale bad got=", menu.call("get_cta_scale", "play"))
		quit(1)
		return
	var ring: Color = menu.call("get_cta_border_color", "play")
	if ring.r < 0.9:
		printerr("[capture] play focus white ring weak got=", ring)
		quit(1)
		return
	var bg: Color = menu.call("get_cta_bg_color", "play")
	if bg.r > 0.2 or bg.g < 0.25:
		printerr("[capture] play focus cyan-800 weak got=", bg)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/music_cta_focus.png")
	img.save_png("/opt/cursor/artifacts/music_cta_focus.png")
	print(
		"[capture] music CTA focus OK scale=", menu.call("get_cta_scale", "play"),
		" ring=", ring, " bg=", bg, " text=", menu.call("get_play_text")
	)
	quit(0)
