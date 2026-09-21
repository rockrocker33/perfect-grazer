extends SceneTree
## Capture music-select active vinyl border-white rim focus.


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
	menu.call("focus_vinyl_for_test")
	for _k in 6:
		await process_frame
	if not bool(menu.call("is_vinyl_rim_focused")):
		printerr("[capture] vinyl rim not focused")
		quit(1)
		return
	var rim: Color = menu.call("get_vinyl_rim_color")
	if rim.r < 0.9:
		printerr("[capture] vinyl rim expect white got=", rim)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/music_vinyl_rim_focus.png")
	img.save_png("/opt/cursor/artifacts/music_vinyl_rim_focus.png")
	print("[capture] music vinyl rim focus OK rim=", rim)
	quit(0)
