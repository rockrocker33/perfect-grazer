extends SceneTree
## Capture level editor START(s) + pattern ON checkbox / OFF schedule.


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
	if not bool(editor.call("select_pattern_for_test", "HOMING")):
		printerr("[capture] HOMING missing")
		quit(1)
		return
	editor.call("set_pattern_enabled_for_test", "HOMING", false)
	for _j in 4:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/level_editor_pattern_off.png")
	img.save_png("/opt/cursor/artifacts/level_editor_pattern_off.png")
	print(
		"[capture] pattern OFF OK start_label=", editor.call("get_start_label_text"),
		" item=", editor.call("find_schedule_item_text", "HOMING"),
		" val=", editor.call("get_pattern_start", "HOMING")
	)
	quit(0)
