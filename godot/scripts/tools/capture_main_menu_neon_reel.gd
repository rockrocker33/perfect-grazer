extends SceneTree
## Sample cyber-title flicker-Z frames → PNG sequence for demo reel.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	DirAccess.make_dir_recursive_absolute("/tmp/neon_flicker_frames")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/main_menu.tscn")
	if err != OK:
		printerr("[capture] main menu load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var menu := current_scene
	if menu == null:
		quit(1)
		return

	# Crop-friendly full frames across one flicker burst (0.75→1.05s of 4s loop).
	var times: Array[float] = [0.70, 0.80, 0.84, 0.88, 0.92, 0.96, 1.00, 1.10, 2.18, 2.22, 2.28]
	var fi := 0
	for t in times:
		menu.call("seek_neon_t_for_test", t)
		await process_frame
		menu.call("seek_neon_t_for_test", t)
		await process_frame
		var img: Image = get_root().get_viewport().get_texture().get_image()
		var path := "/tmp/neon_flicker_frames/frame_%02d.png" % fi
		img.save_png(path)
		fi += 1

	print("[capture] neon flicker frames n=", fi)
	quit(0)
