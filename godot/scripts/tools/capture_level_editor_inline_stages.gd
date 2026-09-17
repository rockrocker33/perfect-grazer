extends SceneTree
## Capture Phaser DifficultyCurveEditor inline TIME/MAX/DELETE rows.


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
	if editor == null or not editor.has_method("has_inline_stages"):
		printerr("[capture] no inline stage helpers")
		quit(1)
		return
	editor.call("_localize")
	editor.call("add_stage_for_test")
	for _j in 6:
		await process_frame
	if not bool(editor.call("has_inline_stages")):
		printerr("[capture] inline stages missing")
		quit(1)
		return
	if not bool(editor.call("is_stages_list_hidden")) or not bool(editor.call("is_stage_edit_hidden")):
		printerr("[capture] legacy StagesList/StageEdit still visible")
		quit(1)
		return
	if str(editor.call("get_stage_header_action")) != "ACTION":
		printerr("[capture] ACTION header missing got=", editor.call("get_stage_header_action"))
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/level_editor_inline_stages.png")
	img.save_png("/opt/cursor/artifacts/level_editor_inline_stages.png")
	print(
		"[capture] inline DIFFICULTY CURVE OK action=", editor.call("get_stage_header_action"),
		" add=", editor.call("get_add_stage_text"),
		" rows=", editor.call("get_inline_stage_row_count"),
		" list_hidden=", editor.call("is_stages_list_hidden")
	)
	quit(0)
