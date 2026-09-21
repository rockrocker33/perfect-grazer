extends SceneTree
## Capture Settings volume row focus (ring-white + gray-700).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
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
	for _j in 8:
		await process_frame
	var scroll := menu.find_child("BodyScroll", true, false) as ScrollContainer
	var shell := menu.find_child("VolShell_master", true, false) as Control
	if scroll and shell:
		scroll.ensure_control_visible(shell)
		for _s in 4:
			await process_frame
	menu.call("focus_volume_row_for_test", "master")
	for _k in 6:
		await process_frame
	var ring: Color = menu.call("get_volume_row_border_color", "master")
	if ring.r < 0.9:
		printerr("[capture] master vol focus white ring weak got=", ring)
		quit(1)
		return
	if absf(float(menu.call("get_volume_row_scale", "master")) - 1.05) > 0.02:
		printerr("[capture] master vol focus scale bad got=", menu.call("get_volume_row_scale", "master"))
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settings_volume_row_focus.png")
	img.save_png("/opt/cursor/artifacts/settings_volume_row_focus.png")
	print(
		"[capture] settings volume row focus OK scale=", menu.call("get_volume_row_scale", "master"),
		" ring=", ring
	)
	quit(0)
