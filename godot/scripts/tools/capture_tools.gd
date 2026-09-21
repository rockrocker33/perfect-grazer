extends SceneTree
## Capture Level Editor + Audio Forge screens for walkthrough.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var out_dir := "/opt/cursor/artifacts"
	DirAccess.make_dir_recursive_absolute(out_dir)

	var err := change_scene_to_file("res://scenes/main_menu.tscn")
	if err != OK:
		printerr("[capture] main menu failed ", err)
		quit(1)
		return
	for _i in 10:
		await process_frame
	await _shot(out_dir + "/main_menu_tools.png")

	err = change_scene_to_file("res://scenes/level_editor.tscn")
	if err != OK:
		printerr("[capture] editor failed")
		quit(1)
		return
	for _i in 12:
		await process_frame
	await _shot(out_dir + "/level_editor.png")

	err = change_scene_to_file("res://scenes/generate_music_menu.tscn")
	if err != OK:
		printerr("[capture] forge failed")
		quit(1)
		return
	for _i in 12:
		await process_frame
	await _shot(out_dir + "/audio_forge.png")

	print("[capture] tools OK")
	quit(0)


func _shot(path: String) -> void:
	await process_frame
	await process_frame
	var img := get_root().get_viewport().get_texture().get_image()
	if img == null:
		printerr("[capture] no image for ", path)
		return
	img.save_png(path)
	print("[capture] wrote ", path)
