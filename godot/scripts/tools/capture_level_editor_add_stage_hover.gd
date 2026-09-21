extends SceneTree
## Capture level-editor ADD STAGE dashed border + cyan hover (Phaser DifficultyCurveEditor).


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
	if not bool(editor.call("has_add_stage_dashed_border")):
		printerr("[capture] ADD STAGE dashed missing")
		quit(1)
		return

	editor.call("scroll_add_stage_into_view_for_test")
	for _s in 6:
		await process_frame

	# Idle dashed gray-700.
	var idle_b: Color = editor.call("get_add_stage_border_color", false)
	if absf(idle_b.r - 0.22) > 0.05:
		printerr("[capture] idle gray-700 weak got=", idle_b)
		quit(1)
		return
	var img_idle: Image = get_root().get_viewport().get_texture().get_image()
	img_idle.save_png("/opt/cursor/artifacts/screenshots/level_editor_add_stage_idle.png")
	img_idle.save_png("/opt/cursor/artifacts/level_editor_add_stage_idle.png")

	editor.call("hover_add_stage_for_test")
	for _h in 4:
		await process_frame
	var hot_b: Color = editor.call("get_add_stage_border_color", false)
	if absf(hot_b.g - 0.714) > 0.05:
		printerr("[capture] hover cyan-500 weak got=", hot_b)
		quit(1)
		return
	var img_hot: Image = get_root().get_viewport().get_texture().get_image()
	img_hot.save_png("/opt/cursor/artifacts/screenshots/level_editor_add_stage_hover.png")
	img_hot.save_png("/opt/cursor/artifacts/level_editor_add_stage_hover.png")

	print("[capture] ADD STAGE dashed hover OK idle=", idle_b, " hot=", hot_b)
	quit(0)
