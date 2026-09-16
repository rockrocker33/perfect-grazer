extends SceneTree
## Capture Achievements menu Phaser chrome (yellow shell + UNLOCKED badge + CLOSE).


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
	for _j in 10:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/achievements_menu.png")
	img.save_png("/opt/cursor/artifacts/achievements_menu.png")
	print(
		"[capture] achievements menu OK open=", menu.call("is_achievements_open"),
		" title=", menu.call("get_achievements_title_text"),
		" title_px=", menu.call("get_achievements_title_font_size"),
		" cards=", menu.call("get_achievement_card_count"),
		" badges=", menu.call("count_unlocked_badges"),
		" close=", menu.call("get_achievements_close_text")
	)
	quit(0)
