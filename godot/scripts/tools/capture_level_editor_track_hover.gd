extends SceneTree
## Capture Phaser TrackSelector unselected hover:border-gray-600.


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
	if editor == null or not editor.has_method("has_tracks_sidebar"):
		printerr("[capture] no editor / sidebar helpers")
		quit(1)
		return
	editor.call("_localize")
	for _j in 6:
		await process_frame
	if not bool(editor.call("has_tracks_sidebar")):
		printerr("[capture] tracks sidebar missing")
		quit(1)
		return
	var side_n: int = int(editor.call("get_sidebar_track_count"))
	if side_n < 2:
		printerr("[capture] expect >=2 tracks got=", side_n)
		quit(1)
		return

	var idx := 1
	var idle_b: Color = editor.call("get_sidebar_track_border_color", idx)
	if absf(idle_b.r - 0.12) > 0.05:
		printerr("[capture] idle gray-800 weak got=", idle_b)
		quit(1)
		return
	var img_idle: Image = get_root().get_viewport().get_texture().get_image()
	img_idle.save_png("/opt/cursor/artifacts/screenshots/level_editor_track_idle.png")
	img_idle.save_png("/opt/cursor/artifacts/level_editor_track_idle.png")

	editor.call("hover_track_for_test", idx)
	for _h in 4:
		await process_frame
	var hot_b: Color = editor.call("get_sidebar_track_border_color", idx)
	if absf(hot_b.r - 0.294) > 0.05 or absf(hot_b.g - 0.333) > 0.05:
		printerr("[capture] hover gray-600 weak got=", hot_b)
		quit(1)
		return
	if not bool(editor.call("is_track_hovered", idx)):
		printerr("[capture] hover meta missing")
		quit(1)
		return
	var img_hot: Image = get_root().get_viewport().get_texture().get_image()
	img_hot.save_png("/opt/cursor/artifacts/screenshots/level_editor_track_hover.png")
	img_hot.save_png("/opt/cursor/artifacts/level_editor_track_hover.png")

	print(
		"[capture] TRACKS hover OK idle=", idle_b, " hot=", hot_b,
		" n=", side_n, " idx=", idx
	)
	quit(0)
