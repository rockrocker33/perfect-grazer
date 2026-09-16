extends SceneTree
## Capture main-menu Phaser chrome: SYSTEM READY + START MISSION / SYSTEM SETTINGS / TERMINATE.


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
	# Let subtitle pulse sit mid-cycle for a readable frame.
	await process_frame
	await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/main_menu_chrome.png")
	img.save_png("/opt/cursor/artifacts/main_menu_chrome.png")
	var footer_cap: String = str(menu.call("get_version_footer_text")).replace("\n", " | ")
	print(
		"[capture] main menu chrome OK start=", menu.get("start_btn").text,
		" settings=", menu.get("settings_btn").text,
		" quit=", menu.get("quit_btn").text,
		" sub=", menu.call("get_subtitle_text"),
		" footer=", footer_cap
	)
	quit(0)
