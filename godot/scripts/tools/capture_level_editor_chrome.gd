extends SceneTree
## Capture Phaser LevelEditorScreen header + CTA chrome.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/level_editor.tscn")
	if err != OK:
		printerr("[capture] level editor load failed")
		quit(1)
		return
	for _i in 12:
		await process_frame
	var editor := current_scene
	if editor == null:
		printerr("[capture] no editor")
		quit(1)
		return
	editor.call("_localize")
	for _j in 6:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/level_editor_chrome.png")
	img.save_png("/opt/cursor/artifacts/level_editor_chrome.png")
	print(
		"[capture] level editor chrome OK header=", editor.call("get_header_title_text"),
		" save=", editor.call("get_save_text"),
		" reset=", editor.call("get_reset_text"),
		" export=", editor.call("get_export_text"),
		" exit=", editor.call("get_exit_text")
	)
	quit(0)
