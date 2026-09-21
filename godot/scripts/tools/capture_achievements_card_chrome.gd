extends SceneTree
## Capture Achievements card chrome: max-w-4xl, 3-col grid, absolute UNLOCKED, header X.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	var sm: Node = get_root().get_node("SaveManager")
	lang.call("set_language", "en")
	sm.call("unlock_achievement", "ACH_FIRST_DEATH")
	var err := change_scene_to_file("res://scenes/main_menu.tscn")
	if err != OK:
		printerr("[capture] main menu load failed")
		quit(1)
		return
	for _i in 16:
		await process_frame
	var menu := current_scene
	if menu == null:
		printerr("[capture] no menu")
		quit(1)
		return
	menu.call("open_achievements_for_test")
	for _j in 12:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/achievements_card_chrome.png")
	img.save_png("/opt/cursor/artifacts/achievements_card_chrome.png")
	print(
		"[capture] achievements card chrome OK open=", menu.call("is_achievements_open"),
		" title=", menu.call("get_achievements_title_text"),
		" cols=", menu.call("get_achievements_grid_columns"),
		" w=", menu.call("get_achievements_panel_width"),
		" absolute_badge=", menu.call("is_unlocked_badge_absolute"),
		" header_x=", menu.call("get_achievements_header_close_text"),
		" icon=", menu.call("get_first_achievement_icon_glyph"),
		" badge=", menu.call("get_first_unlocked_badge_text"),
		" close=", menu.call("get_achievements_close_text")
	)
	quit(0)
