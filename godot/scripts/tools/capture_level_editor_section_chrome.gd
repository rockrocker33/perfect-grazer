extends SceneTree
## Capture Phaser section header underlines + CLEAR SCORE: + body pad.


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
	if editor == null or not editor.has_method("has_section_rules"):
		printerr("[capture] no section chrome helpers")
		quit(1)
		return
	editor.call("_localize")
	for _j in 6:
		await process_frame
	if not bool(editor.call("has_section_rules")):
		printerr("[capture] section rules missing")
		quit(1)
		return
	if str(editor.call("get_clear_score_label_text")) != "CLEAR SCORE:":
		printerr("[capture] CLEAR SCORE: missing got=", editor.call("get_clear_score_label_text"))
		quit(1)
		return
	if not bool(editor.call("has_editor_pad")):
		printerr("[capture] editor pad missing")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/level_editor_section_chrome.png")
	img.save_png("/opt/cursor/artifacts/level_editor_section_chrome.png")
	print(
		"[capture] section chrome OK clear=", editor.call("get_clear_score_label_text"),
		" patterns=", editor.call("get_schedule_header_text"),
		" stages=", editor.call("get_stages_header_text"),
		" pad=", editor.call("has_editor_pad")
	)
	quit(0)
