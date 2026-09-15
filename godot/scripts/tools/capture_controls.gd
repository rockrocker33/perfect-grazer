extends SceneTree
## Capture settings controls + fullscreen buttons.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var err := change_scene_to_file("res://scenes/main_menu.tscn")
	if err != OK:
		printerr("[capture] main menu load failed")
		quit(1)
		return
	for _i in 12:
		await process_frame
	var menu := current_scene
	if menu == null:
		printerr("[capture] no menu")
		quit(1)
		return
	menu.call("_on_settings")
	await process_frame
	await process_frame
	_save("settings_fullscreen_controls")
	menu.call("_on_controls")
	for _j in 6:
		await process_frame
	_save("controls_reference")
	print("[capture] OK")
	quit(0)


func _save(name: String) -> void:
	var tex := get_root().get_viewport().get_texture()
	if tex == null:
		printerr("[capture] null tex ", name)
		return
	var img: Image = tex.get_image()
	if img == null:
		printerr("[capture] null img ", name)
		return
	var path := "/opt/cursor/artifacts/screenshots/%s.png" % name
	img.save_png(path)
	img.save_png("/opt/cursor/artifacts/%s.png" % name)
	print("[capture] wrote ", path)
