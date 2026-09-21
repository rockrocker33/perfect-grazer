extends SceneTree
## Capture forge GENERATE cyan-500 hover fill + white ring + scale-105 (Phaser GenerateMusicMenu).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/generate_music_menu.tscn")
	if err != OK:
		printerr("[capture] forge scene load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var menu := current_scene
	if menu == null:
		printerr("[capture] no forge menu")
		quit(1)
		return

	# Idle cyan-600 shot for contrast.
	menu.call("clear_forge_cta_focus_for_test")
	for _a in 4:
		await process_frame
	var idle: Color = menu.call("get_forge_cta_bg_color", "generate")
	if absf(idle.g - 0.48) > 0.08:
		printerr("[capture] gen idle cyan-600 weak got=", idle)
		quit(1)
		return
	var img_idle: Image = get_root().get_viewport().get_texture().get_image()
	img_idle.save_png("/opt/cursor/artifacts/screenshots/forge_generate_idle.png")
	img_idle.save_png("/opt/cursor/artifacts/forge_generate_idle.png")

	menu.call("focus_forge_cta_for_test", "generate")
	for _k in 6:
		await process_frame
	if absf(float(menu.call("get_forge_cta_scale", "generate")) - 1.05) > 0.02:
		printerr("[capture] gen focus scale bad got=", menu.call("get_forge_cta_scale", "generate"))
		quit(1)
		return
	var hot: Color = menu.call("get_forge_cta_bg_color", "generate")
	if absf(hot.g - 0.714) > 0.05 or absf(hot.b - 0.831) > 0.05:
		printerr("[capture] gen cyan-500 weak got=", hot)
		quit(1)
		return
	var ring: Color = menu.call("get_forge_cta_border_color", "generate")
	if ring.r < 0.9:
		printerr("[capture] gen white ring weak got=", ring)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/forge_generate_hover.png")
	img.save_png("/opt/cursor/artifacts/forge_generate_hover.png")
	print("[capture] forge GENERATE hover OK idle=", idle, " hot=", hot, " ring=", ring)
	quit(0)
