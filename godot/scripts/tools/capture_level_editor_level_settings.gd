extends SceneTree
## Capture Phaser LEVEL SETTINGS panel (CLEAR SCORE + helper; Stars hidden).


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
	if editor == null or not editor.has_method("has_level_settings_panel"):
		printerr("[capture] no level settings helpers")
		quit(1)
		return
	editor.call("_localize")
	for _j in 6:
		await process_frame
	if not bool(editor.call("has_level_settings_panel")):
		printerr("[capture] LEVEL SETTINGS panel missing")
		quit(1)
		return
	if str(editor.call("get_clear_help_text")).find("Next Track") < 0:
		printerr("[capture] CLEAR SCORE helper missing got=", editor.call("get_clear_help_text"))
		quit(1)
		return
	if not bool(editor.call("is_stars_row_hidden")):
		printerr("[capture] StarsRow still visible")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/level_editor_level_settings.png")
	img.save_png("/opt/cursor/artifacts/level_editor_level_settings.png")
	print(
		"[capture] LEVEL SETTINGS OK header=", editor.call("get_settings_header_text"),
		" help=", editor.call("get_clear_help_text"),
		" stars_hidden=", editor.call("is_stars_row_hidden")
	)
	quit(0)
