extends SceneTree
## Capture level-editor header CTA hover fills (Phaser LevelEditorScreen).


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
	if editor == null:
		printerr("[capture] no editor")
		quit(1)
		return
	editor.call("_localize")
	for _j in 6:
		await process_frame
	# Dirty so SAVE is enabled for cyan-500 hover.
	if editor.has_method("set_clear_score_for_test"):
		editor.call("set_clear_score_for_test", 9999)
	elif editor.get("_clear_spin"):
		var spin = editor.get("_clear_spin")
		spin.value = float(spin.value) + 100.0
	for _d in 4:
		await process_frame

	editor.call("hover_cta_for_test", "export")
	for _k in 4:
		await process_frame
	var export_bg: Color = editor.call("get_cta_bg_color", "export", false)
	if absf(export_bg.b - 0.965) > 0.08:
		printerr("[capture] EXPORT blue-500 weak got=", export_bg)
		quit(1)
		return
	var img_ex: Image = get_root().get_viewport().get_texture().get_image()
	img_ex.save_png("/opt/cursor/artifacts/screenshots/level_editor_export_hover.png")
	img_ex.save_png("/opt/cursor/artifacts/level_editor_export_hover.png")

	editor.call("hover_cta_for_test", "exit")
	for _e in 4:
		await process_frame
	var exit_bg: Color = editor.call("get_cta_bg_color", "exit", false)
	if exit_bg.r < 0.95:
		printerr("[capture] EXIT white weak got=", exit_bg)
		quit(1)
		return
	var img_exit: Image = get_root().get_viewport().get_texture().get_image()
	img_exit.save_png("/opt/cursor/artifacts/screenshots/level_editor_exit_hover.png")
	img_exit.save_png("/opt/cursor/artifacts/level_editor_exit_hover.png")

	if bool(editor.call("is_save_enabled")):
		editor.call("hover_cta_for_test", "save")
		for _s in 4:
			await process_frame
		var save_bg: Color = editor.call("get_cta_bg_color", "save", false)
		if absf(save_bg.g - 0.714) > 0.08:
			printerr("[capture] SAVE cyan-500 weak got=", save_bg)
			quit(1)
			return
		var img_save: Image = get_root().get_viewport().get_texture().get_image()
		img_save.save_png("/opt/cursor/artifacts/screenshots/level_editor_save_hover.png")
		img_save.save_png("/opt/cursor/artifacts/level_editor_save_hover.png")

	editor.call("hover_cta_for_test", "reset")
	for _r in 4:
		await process_frame
	var reset_bg: Color = editor.call("get_cta_bg_color", "reset", false)
	if reset_bg.a < 0.15:
		printerr("[capture] RESET red-900/20 weak got=", reset_bg)
		quit(1)
		return
	var img_reset: Image = get_root().get_viewport().get_texture().get_image()
	img_reset.save_png("/opt/cursor/artifacts/screenshots/level_editor_reset_hover.png")
	img_reset.save_png("/opt/cursor/artifacts/level_editor_reset_hover.png")

	print(
		"[capture] editor CTA hover OK export=", export_bg,
		" exit=", exit_bg, " reset=", reset_bg
	)
	quit(0)
