extends SceneTree
## Capture music-select delete confirmation modal (Phaser ConfirmationModal).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	var music: Node = get_root().get_node("MusicController")
	lang.call("set_language", "zh")
	# Ensure an import exists so Delete is meaningful.
	for old_t in music.call("get_imported_tracks"):
		music.call("remove_imported", str(old_t.get("id", "")))
	var imported: Dictionary = music.call("import_file", "/tmp/smoke_audio/120bpm_click.wav", "Capture Delete")
	if imported.is_empty():
		printerr("[capture] import failed")
		quit(1)
		return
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
	scene.call("open_delete_confirm_for_test")
	for _j in 20:
		await process_frame
	if not bool(scene.call("is_delete_confirm_open")):
		printerr("[capture] delete confirm not open")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	var path := "/opt/cursor/artifacts/screenshots/music_select_delete_confirm_zh.png"
	var save_err := img.save_png(path)
	if save_err != OK:
		printerr("[capture] save failed ", save_err)
		quit(1)
		return
	print("[capture] wrote ", path, " title=", lang.call("t", "music.confirm_delete"))
	# Cleanup import.
	music.call("remove_imported", str(imported.get("id", "")))
	quit(0)
