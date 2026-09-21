extends SceneTree
## Capture START MISSION → Music Select vinyl routing (Phaser handleStartGame).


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
	menu.call("_on_start")
	var deadline: int = Time.get_ticks_msec() + 3000
	while Time.get_ticks_msec() < deadline:
		await process_frame
		if current_scene != null and str(current_scene.scene_file_path).ends_with("music_select.tscn"):
			break
	if current_scene == null or not str(current_scene.scene_file_path).ends_with("music_select.tscn"):
		printerr("[capture] did not reach music select")
		quit(1)
		return
	for _j in 12:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/start_mission_music_select.png")
	img.save_png("/opt/cursor/artifacts/start_mission_music_select.png")
	print("[capture] START MISSION → music select OK path=", current_scene.scene_file_path)
	quit(0)
