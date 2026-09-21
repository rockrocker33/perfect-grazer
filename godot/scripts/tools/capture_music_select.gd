extends SceneTree
## Capture music-select carousel card.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var err := change_scene_to_file("res://scenes/music_select.tscn")
	if err != OK:
		printerr("[capture] music select load failed")
		quit(1)
		return
	for _i in 12:
		await process_frame
	var scene := current_scene
	if scene and scene.has_method("select_index"):
		scene.call("select_index", 1)
	for _j in 4:
		await process_frame
	var tex := get_root().get_viewport().get_texture()
	if tex == null:
		printerr("[capture] null tex")
		quit(1)
		return
	var img: Image = tex.get_image()
	if img == null:
		printerr("[capture] null img")
		quit(1)
		return
	var path := "/opt/cursor/artifacts/screenshots/music_select_carousel.png"
	img.save_png(path)
	img.save_png("/opt/cursor/artifacts/music_select_carousel.png")
	print("[capture] wrote ", path)
	quit(0)
