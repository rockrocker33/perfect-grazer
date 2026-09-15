extends SceneTree
## Capture music-select vinyl disc (Phaser groove parity).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "zh")
	var err := change_scene_to_file("res://scenes/music_select.tscn")
	if err != OK:
		printerr("[capture] music select load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var scene := current_scene
	if scene == null:
		printerr("[capture] no scene")
		quit(1)
		return
	if scene.has_method("select_index"):
		scene.call("select_index", 0)
	for _j in 30:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	var path := "/opt/cursor/artifacts/screenshots/music_select_vinyl_zh.png"
	var save_err := img.save_png(path)
	if save_err != OK:
		printerr("[capture] save failed ", save_err)
		quit(1)
		return
	print("[capture] wrote ", path, " vinyl=", scene.call("has_vinyl") if scene.has_method("has_vinyl") else "?")
	quit(0)
