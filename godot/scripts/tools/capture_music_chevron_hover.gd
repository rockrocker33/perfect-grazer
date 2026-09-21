extends SceneTree
## Capture music carousel chevron hover:bg-white/10.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/music_select.tscn")
	if err != OK:
		printerr("[capture] music select load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var ms := current_scene
	if ms == null:
		printerr("[capture] no music select")
		quit(1)
		return
	ms.call("hover_chevron_for_test", "next")
	for _j in 6:
		await process_frame
	var bg: Color = ms.call("get_chevron_bg_color", "next")
	if absf(bg.a - 0.1) > 0.02:
		printerr("[capture] chevron white/10 weak got=", bg)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/music_chevron_hover.png")
	img.save_png("/opt/cursor/artifacts/music_chevron_hover.png")
	print("[capture] music chevron hover OK bg=", bg)
	quit(0)
