extends SceneTree
## Capture Phaser DEATH MODE endless ramp + SAVE dirty-gate chrome.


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
	if editor == null or not editor.has_method("has_death_mode_panel"):
		printerr("[capture] no editor helpers")
		quit(1)
		return
	editor.call("_localize")
	editor.call("apply_clear_score_for_test", 8888)
	for _j in 6:
		await process_frame
	# Scroll main panel content toward death mode if possible.
	var vbox := editor.get_node_or_null("Panel/VBox") as VBoxContainer
	if vbox:
		vbox.queue_sort()
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/level_editor_death_mode.png")
	img.save_png("/opt/cursor/artifacts/level_editor_death_mode.png")
	# Reset confirm chrome.
	editor.call("request_reset_for_test")
	for _k in 6:
		await process_frame
	var img2: Image = get_root().get_viewport().get_texture().get_image()
	img2.save_png("/opt/cursor/artifacts/screenshots/level_editor_reset_confirm.png")
	img2.save_png("/opt/cursor/artifacts/level_editor_reset_confirm.png")
	print(
		"[capture] DEATH MODE OK title=", editor.call("get_death_mode_title"),
		" save_on=", editor.call("is_save_enabled"),
		" reset_modal=", editor.call("has_reset_confirm")
	)
	quit(0)
