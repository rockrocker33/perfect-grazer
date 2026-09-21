extends SceneTree
## Capture music-select italic SELECT TRACK + track title chrome.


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
	var scene := current_scene
	if scene == null:
		printerr("[capture] no scene")
		quit(1)
		return
	if scene.has_method("select_index"):
		scene.call("select_index", 0)
	for _j in 16:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/music_select_title_chrome.png")
	img.save_png("/opt/cursor/artifacts/music_select_title_chrome.png")
	print(
		"[capture] music title chrome OK header=", scene.call("get_header_title_text"),
		" header_px=", scene.call("get_header_title_font_size"),
		" track=", scene.call("get_track_title_text"),
		" track_px=", scene.call("get_track_title_font_size"),
	)
	quit(0)
