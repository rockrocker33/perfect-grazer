extends SceneTree
## Focused smoke: TrackSelector unselected hover:border-gray-600.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	get_root().get_node("LanguageManager").call("set_language", "en")
	var err := change_scene_to_file("res://scenes/level_editor.tscn")
	if err != OK:
		printerr("[smoke-track] load failed")
		quit(1)
		return
	for _i in 16:
		await process_frame
	var editor := current_scene
	if editor == null or not editor.has_method("hover_track_for_test"):
		printerr("[smoke-track] no editor helpers")
		quit(1)
		return
	if not bool(editor.call("has_tracks_sidebar")):
		printerr("[smoke-track] sidebar missing")
		quit(1)
		return
	var n: int = int(editor.call("get_sidebar_track_count"))
	if n < 2:
		printerr("[smoke-track] expect >=2 tracks got=", n)
		quit(1)
		return
	var idx := 1
	var idle_b: Color = editor.call("get_sidebar_track_border_color", idx)
	if absf(idle_b.r - 0.12) > 0.05 or absf(idle_b.g - 0.14) > 0.05:
		printerr("[smoke-track] idle gray-800 bad=", idle_b)
		quit(1)
		return
	editor.call("hover_track_for_test", idx)
	await process_frame
	if not bool(editor.call("is_track_hovered", idx)):
		printerr("[smoke-track] hover meta missing")
		quit(1)
		return
	var hot_b: Color = editor.call("get_sidebar_track_border_color", idx)
	if absf(hot_b.r - 0.294) > 0.05 or absf(hot_b.g - 0.333) > 0.05:
		printerr("[smoke-track] hover gray-600 bad=", hot_b)
		quit(1)
		return
	print("[smoke-track] OK idle=", idle_b, " hot=", hot_b, " n=", n)
	quit(0)
