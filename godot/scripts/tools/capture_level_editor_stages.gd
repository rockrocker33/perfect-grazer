extends SceneTree
## Capture level editor + ADD STAGE / DELETE chrome.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	get_root().get_node("LanguageManager").call("set_language", "en")
	var err := change_scene_to_file("res://scenes/level_editor.tscn")
	if err != OK:
		printerr("[capture] level editor load failed")
		quit(1)
		return
	for _i in 16:
		await process_frame
	var editor := current_scene
	if editor == null:
		printerr("[capture] no editor")
		quit(1)
		return
	editor.call("add_stage_for_test")
	for _j in 4:
		await process_frame
	if str(editor.call("get_add_stage_text")) != "+ ADD STAGE":
		printerr("[capture] ADD STAGE missing")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/level_editor_add_stage.png")
	img.save_png("/opt/cursor/artifacts/level_editor_add_stage.png")
	print(
		"[capture] ADD/DELETE stage OK add=", editor.call("get_add_stage_text"),
		" del=", editor.call("get_delete_stage_text"),
		" n=", editor.call("get_stage_count")
	)
	quit(0)
