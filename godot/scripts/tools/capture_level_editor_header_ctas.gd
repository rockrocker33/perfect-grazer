extends SceneTree
## Capture Phaser header CTAs + scrollable LEVEL SETTINGS body.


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
	if editor == null or not editor.has_method("has_header_ctas"):
		printerr("[capture] no header CTA helpers")
		quit(1)
		return
	editor.call("_localize")
	for _j in 6:
		await process_frame
	if not bool(editor.call("has_header_ctas")):
		printerr("[capture] header CTAs missing")
		quit(1)
		return
	if not bool(editor.call("has_editor_scroll")):
		printerr("[capture] editor scroll missing")
		quit(1)
		return
	if str(editor.call("get_settings_header_text")) != "LEVEL SETTINGS":
		printerr("[capture] LEVEL SETTINGS missing")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/level_editor_header_ctas.png")
	img.save_png("/opt/cursor/artifacts/level_editor_header_ctas.png")
	print(
		"[capture] header CTAs OK save=", editor.call("get_save_text"),
		" header=", editor.call("get_header_title_text"),
		" settings=", editor.call("get_settings_header_text"),
		" scroll=", editor.call("has_editor_scroll")
	)
	quit(0)
