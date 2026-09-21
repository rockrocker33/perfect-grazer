extends SceneTree
## Capture Phaser TrackSelector left TRACKS rail in level editor.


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
	for _i in 12:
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
	# Dirty + discard modal chrome.
	editor.call("apply_clear_score_for_test", 9999)
	editor.call("select_track_for_test", 1)
	for _k in 8:
		await process_frame
	var img_modal: Image = get_root().get_viewport().get_texture().get_image()
	img_modal.save_png("/opt/cursor/artifacts/screenshots/level_editor_tracks_discard.png")
	img_modal.save_png("/opt/cursor/artifacts/level_editor_tracks_discard.png")
	editor.call("cancel_discard_for_test")
	for _m in 4:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/level_editor_tracks_sidebar.png")
	img.save_png("/opt/cursor/artifacts/level_editor_tracks_sidebar.png")
	print(
		"[capture] TRACKS sidebar OK title=", editor.call("get_tracks_sidebar_title"),
		" n=", editor.call("get_sidebar_track_count"),
		" track=", editor.call("current_track_id"),
		" row_hidden=", editor.call("is_track_row_hidden")
	)
	quit(0)
