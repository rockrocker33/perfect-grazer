extends SceneTree
## Capture Phaser PatternConfigPanel paired BULLET PATTERNS grid.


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
	for _i in 14:
		await process_frame
	var editor := current_scene
	if editor == null or not editor.has_method("has_pattern_panel"):
		printerr("[capture] no pattern panel helpers")
		quit(1)
		return
	editor.call("_localize")
	for _j in 6:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/level_editor_bullet_patterns.png")
	img.save_png("/opt/cursor/artifacts/level_editor_bullet_patterns.png")
	print(
		"[capture] BULLET PATTERNS OK header=", editor.call("get_schedule_header_text"),
		" rows=", editor.call("get_pattern_row_count"),
		" cat0=", editor.call("get_pattern_category_at", 0),
		" list_hidden=", editor.call("is_schedule_list_hidden"),
		" checkbox=", editor.call("is_pattern_enable_checkbox", "HOMING")
	)
	quit(0)
