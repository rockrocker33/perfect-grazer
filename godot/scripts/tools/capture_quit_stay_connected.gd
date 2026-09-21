extends SceneTree
## Capture main-menu quit confirm: DISCONNECT + STAY CONNECTED (Phaser menu.cancel).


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
	for _i in 16:
		await process_frame
	var menu := current_scene
	if menu == null:
		printerr("[capture] no menu")
		quit(1)
		return
	menu.call("open_quit_confirm_for_test")
	for _j in 8:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/quit_stay_connected.png")
	img.save_png("/opt/cursor/artifacts/quit_stay_connected.png")
	print(
		"[capture] quit stay connected OK cancel=", menu.call("get_quit_cancel_text"),
		" confirm=", menu.call("get_quit_confirm_text")
	)
	quit(0)
