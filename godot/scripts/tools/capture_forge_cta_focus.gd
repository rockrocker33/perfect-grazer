extends SceneTree
## Capture forge RETURN/GENERATE focus highlight (ring-white + scale-105).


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
	menu.call("focus_forge_cta_for_test", "generate")
	for _k in 6:
		await process_frame
	if absf(float(menu.call("get_forge_cta_scale", "generate")) - 1.05) > 0.02:
		printerr("[capture] gen focus scale bad got=", menu.call("get_forge_cta_scale", "generate"))
		quit(1)
		return
	var ring: Color = menu.call("get_forge_cta_border_color", "generate")
	if ring.r < 0.9:
		printerr("[capture] gen focus white ring weak got=", ring)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/forge_cta_focus.png")
	img.save_png("/opt/cursor/artifacts/forge_cta_focus.png")
	print(
		"[capture] forge CTA focus OK scale=", menu.call("get_forge_cta_scale", "generate"),
		" ring=", ring, " text=", menu.call("get_generate_text")
	)
	quit(0)
